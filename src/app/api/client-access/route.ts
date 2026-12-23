import { NextResponse } from 'next/server';
import {
  albumRequiresEmail,
  getAlbumAccess,
  getAlbumSession,
  isAdminPassword,
  safeEqual,
  startAdminSession,
  startAlbumSession,
} from '@/lib/server/access';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Confere a senha no servidor e abre a sessão do álbum (ou do admin) em cookie httpOnly. */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const slug = String(body.slug || '');
    const password = String(body.password || '');
    const email = String(body.email || '').trim().toLowerCase();

    if (!password) {
      return NextResponse.json({ ok: false, reason: 'password' }, { status: 400 });
    }

    if (await isAdminPassword(password)) {
      await startAdminSession(password);
      return NextResponse.json({ ok: true, mode: 'admin' });
    }

    const album = slug ? await getAlbumAccess(slug) : null;
    if (!album?.password || !safeEqual(password, album.password)) {
      await new Promise((r) => setTimeout(r, 600)); // desacelera tentativas em série
      return NextResponse.json({ ok: false, reason: 'password' }, { status: 401 });
    }

    if (albumRequiresEmail(album) && !EMAIL.test(email)) {
      const session = await getAlbumSession(album);
      if (session) return NextResponse.json({ ok: true, mode: 'client' });
      return NextResponse.json({ ok: false, reason: 'email' }, { status: 422 });
    }

    await startAlbumSession(album, albumRequiresEmail(album) ? email : '');
    return NextResponse.json({ ok: true, mode: 'client' });
  } catch (error) {
    console.error('Erro em /api/client-access:', error);
    return NextResponse.json({ ok: false, reason: 'server' }, { status: 500 });
  }
}
