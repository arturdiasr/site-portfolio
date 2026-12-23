import { NextResponse } from 'next/server';
import { getAlbumAccess, getAlbumSession } from '@/lib/server/access';
import { saveSelection } from '@/lib/server/selections';

export async function POST(req: Request) {
  try {
    const { albumSlug, selectedFiles, photoComments, status } = await req.json();
    const album = albumSlug ? await getAlbumAccess(String(albumSlug)) : null;
    const session = album ? await getAlbumSession(album) : null;

    if (!album || !session) {
      return NextResponse.json({ error: 'Acesso não autorizado' }, { status: 401 });
    }

    const count = await saveSelection({
      albumSlug: album.slug,
      albumTitle: album.title,
      email: session.email,
      selectedFiles,
      photoComments,
      submitted: status === 'submitted',
    });

    return NextResponse.json({ success: true, count });
  } catch (error) {
    console.error('Erro ao salvar seleção de fotos:', error);
    return NextResponse.json({ error: 'Erro ao salvar seleção' }, { status: 500 });
  }
}
