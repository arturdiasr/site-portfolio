import { normalizePhotoComments, stripExt } from '@/lib/photoComments';
import { getServerClient, PRIVATE_PREFIX } from './sanity';

const idPart = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');

/** Grava a seleção do cliente em um documento privado (um por álbum + e-mail). */
export async function saveSelection(input: {
  albumSlug: string;
  albumTitle: string;
  email: string;
  selectedFiles: unknown;
  photoComments: unknown;
  submitted: boolean;
}) {
  const clientEmail = input.email || 'cliente-direto';
  const files = Array.isArray(input.selectedFiles)
    ? input.selectedFiles.map((f) => stripExt(String(f)))
    : [];
  const now = new Date().toISOString();

  await getServerClient().createOrReplace({
    _id: `${PRIVATE_PREFIX}selection_${idPart(input.albumSlug)}_${idPart(clientEmail)}`.slice(0, 120),
    _type: 'clientSelection',
    albumSlug: input.albumSlug,
    albumTitle: input.albumTitle || input.albumSlug,
    clientEmail,
    selectedFiles: files,
    photoComments: normalizePhotoComments(input.photoComments),
    photoCount: files.length,
    status: input.submitted ? 'submitted' : 'in_progress',
    lastActivityAt: now,
    ...(input.submitted ? { submittedAt: now } : {}),
  });

  return files.length;
}
