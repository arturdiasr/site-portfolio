import { NextResponse } from 'next/server';
import { getServerClient } from '@/lib/server/sanity';
import { endAdminSession, hasAdminSession } from '@/lib/server/access';

/** Lista de álbuns do modo admin. A senha é conferida em /api/client-access. */
export async function GET() {
  try {
    if (!(await hasAdminSession())) {
      return NextResponse.json({ isAdmin: false }, { status: 401 });
    }

    const albums = await getServerClient().fetch(
      `*[_type == "clientAlbum"] | order(_createdAt desc) {
        _id,
        title,
        "slug": slug.current,
        password,
        requireEmail,
        _createdAt,
        "photoCount": count(coalesce(images, [])) + count(coalesce(videos, []))
      }`
    );

    return NextResponse.json({ isAdmin: true, albums: albums || [] });
  } catch (error) {
    console.error('Erro em /api/admin-albums:', error);
    return NextResponse.json({ isAdmin: false, error: 'Erro interno' }, { status: 500 });
  }
}

export async function DELETE() {
  await endAdminSession();
  return NextResponse.json({ ok: true });
}
