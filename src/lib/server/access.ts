import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { getServerClient, getServerToken } from './sanity';

const ADMIN_COOKIE = 'admin_ghost';
const ADMIN_MAX_AGE = 60 * 60 * 12;
const ALBUM_MAX_AGE = 60 * 60 * 24 * 30;

// Valores que já foram públicos no repositório: nunca mais são aceitos
const LEAKED_DEFAULTS = new Set(['adminartur', 'artur-lr-2026']);

// Galeria antiga, criada antes da exigência de e-mail
const LEGACY_NO_EMAIL_SLUG = 'paula-carvalho-sqn-304';

type Payload = { k: 'album' | 'admin'; s?: string; e?: string; p: string; x: number };

function signingKey(): Buffer {
  const secret = process.env.SESSION_SECRET || getServerToken();
  if (!secret) throw new Error('Sem segredo de servidor para assinar sessões.');
  return createHash('sha256').update(`sessao-area-cliente:${secret}`).digest();
}

const hmac = (value: string) => createHmac('sha256', signingKey()).update(value).digest('base64url');

export function safeEqual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

function seal(payload: Payload): string {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${body}.${hmac(body)}`;
}

function open(value: string | undefined): Payload | null {
  if (!value) return null;
  const [body, sig] = value.split('.');
  if (!body || !sig || !safeEqual(sig, hmac(body))) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Payload;
    return payload.x > Date.now() ? payload : null;
  } catch {
    return null;
  }
}

const albumCookie = (slug: string) =>
  `album_${createHash('sha256').update(slug).digest('hex').slice(0, 16)}`;

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge,
});

function usable(value?: string | null): string | null {
  const clean = (value || '').trim();
  return clean && !LEAKED_DEFAULTS.has(clean) ? clean : null;
}

type SiteSecrets = { adminMasterPassword?: string; lightroomApiKey?: string };

async function getSecrets(): Promise<{ admin: string | null; lightroom: string | null }> {
  let cfg: SiteSecrets | null = null;
  try {
    cfg = await getServerClient().fetch<SiteSecrets | null>(
      `*[_type == "siteConfig"][0]{ adminMasterPassword, lightroomApiKey }`
    );
  } catch {
    // Sem configuração no Studio, valem as variáveis de ambiente
  }
  return {
    admin: usable(cfg?.adminMasterPassword) || usable(process.env.ADMIN_MASTER_PASSWORD),
    lightroom: usable(cfg?.lightroomApiKey) || usable(process.env.LIGHTROOM_API_KEY),
  };
}

/** Sem senha de admin configurada, o modo admin fica desligado. */
export async function isAdminPassword(password: string): Promise<boolean> {
  const { admin } = await getSecrets();
  return Boolean(admin) && safeEqual(password.trim(), admin!);
}

export async function isLightroomKey(key: string): Promise<boolean> {
  const { admin, lightroom } = await getSecrets();
  return [lightroom, admin].some((valid) => valid !== null && safeEqual(key.trim(), valid));
}

export async function startAdminSession(password: string) {
  const payload: Payload = {
    k: 'admin',
    p: hmac(`admin:${password.trim()}`),
    x: Date.now() + ADMIN_MAX_AGE * 1000,
  };
  (await cookies()).set(ADMIN_COOKIE, seal(payload), cookieOptions(ADMIN_MAX_AGE));
}

export async function endAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function hasAdminSession(): Promise<boolean> {
  const raw = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!raw) return false;
  const payload = open(raw);
  if (payload?.k !== 'admin') return false;
  const { admin } = await getSecrets();
  // Trocar a senha de admin encerra as sessões abertas
  return Boolean(admin) && safeEqual(payload.p, hmac(`admin:${admin}`));
}

export type AlbumAccess = { title: string; slug: string; password?: string; requireEmail?: boolean };

export async function getAlbumAccess(slug: string): Promise<AlbumAccess | null> {
  return getServerClient().fetch<AlbumAccess | null>(
    `*[_type == "clientAlbum" && slug.current == $slug][0]{ title, "slug": slug.current, password, requireEmail }`,
    { slug }
  );
}

export const albumRequiresEmail = (album: { slug: string; requireEmail?: boolean }) =>
  album.slug !== LEGACY_NO_EMAIL_SLUG && album.requireEmail !== false;

export async function startAlbumSession(album: AlbumAccess, email: string) {
  const payload: Payload = {
    k: 'album',
    s: album.slug,
    e: email,
    p: hmac(`album:${album.slug}:${album.password}`),
    x: Date.now() + ALBUM_MAX_AGE * 1000,
  };
  (await cookies()).set(albumCookie(album.slug), seal(payload), cookieOptions(ALBUM_MAX_AGE));
}

export async function getAlbumSession(album: AlbumAccess): Promise<{ email: string } | null> {
  const raw = (await cookies()).get(albumCookie(album.slug))?.value;
  if (!raw || !album.password) return null;
  const payload = open(raw);
  if (payload?.k !== 'album' || payload.s !== album.slug) return null;
  // Trocar a senha do álbum encerra os acessos antigos
  if (!safeEqual(payload.p, hmac(`album:${album.slug}:${album.password}`))) return null;
  if (albumRequiresEmail(album) && !payload.e) return null;
  return { email: payload.e || '' };
}
