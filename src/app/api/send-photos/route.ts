import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { escapeHtml, normalizePhotoComments, stripExt } from '@/lib/photoComments';
import { getAlbumAccess, getAlbumSession } from '@/lib/server/access';
import { saveSelection } from '@/lib/server/selections';

export async function POST(req: Request) {
  try {
    const { albumSlug, selectedFiles, photoComments } = await req.json();
    const album = albumSlug ? await getAlbumAccess(String(albumSlug)) : null;
    const session = album ? await getAlbumSession(album) : null;

    if (!album || !session) {
      return NextResponse.json({ error: 'Acesso não autorizado.' }, { status: 401 });
    }

    const albumTitle = album.title;
    const emailIdentifier = session.email;

    if (!selectedFiles || selectedFiles.length === 0) {
      return NextResponse.json({ error: 'Nenhuma foto selecionada.' }, { status: 400 });
    }

    const cleanSelectedFiles: string[] = selectedFiles.map((f: unknown) =>
      stripExt(String(f))
    );
    const normalizedComments = normalizePhotoComments(photoComments);

    // 1. Atualiza o status da seleção no Sanity (o e-mail segue mesmo se isso falhar)
    try {
      await saveSelection({
        albumSlug: album.slug,
        albumTitle,
        email: emailIdentifier,
        selectedFiles,
        photoComments,
        submitted: true,
      });
    } catch (err) {
      console.error('Erro ao atualizar seleção no Sanity via send-photos:', err);
    }

    // 2. Envio de e-mail de notificação
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const fileList = cleanSelectedFiles.join(', ');
    const commentsText =
      normalizedComments.length > 0
        ? `\n\nComentários por Foto (${normalizedComments.length}):\n` +
          normalizedComments.map((c) => `- ${c.filename}: ${c.comment}`).join('\n')
        : '';
    const commentsHtml =
      normalizedComments.length > 0
        ? `
        <p style="margin-top: 20px;"><strong>Comentários por Foto (${normalizedComments.length}):</strong></p>
        <ul style="background-color: #fffbeb; border: 1px solid #fde68a; padding: 15px 15px 15px 30px; border-radius: 5px; margin: 0;">
          ${normalizedComments
            .map(
              (c) =>
                `<li style="margin-bottom: 8px;"><strong>${escapeHtml(c.filename)}:</strong> ${escapeHtml(c.comment).replace(/\n/g, '<br />')}</li>`
            )
            .join('')}
        </ul>
      `
        : '';

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: 'arturdiasr@gmail.com',
      subject: `Seleção de Fotos: ${albumTitle}${emailIdentifier ? ` (${emailIdentifier})` : ''}`,
      text: `O cliente (${emailIdentifier || 'Não informado'}) finalizou a seleção de fotos do ensaio "${albumTitle}".\n\nE-mail do Cliente: ${emailIdentifier || 'Não informado'}\nQuantidade: ${cleanSelectedFiles.length} fotos.\n\nLista para o Lightroom:\n${fileList}${commentsText}`,
      html: `
        <h2>Seleção de Fotos: ${escapeHtml(String(albumTitle || ''))}</h2>
        <p>O cliente finalizou a seleção de fotos e enviou para edição.</p>
        <p><strong>E-mail do Cliente:</strong> ${escapeHtml(emailIdentifier || 'Não informado')}</p>
        <p><strong>Quantidade:</strong> ${cleanSelectedFiles.length} fotos.</p>
        <p><strong>Lista para o Lightroom:</strong></p>
        <div style="background-color: #f4f4f4; padding: 15px; border-radius: 5px; font-family: monospace; word-break: break-all;">
          ${escapeHtml(fileList)}
        </div>
        ${commentsHtml}
      `,
    };

    await transporter.sendMail(mailOptions);

    return NextResponse.json({ success: true, message: 'Email enviado com sucesso.' });
  } catch (error) {
    console.error('Erro ao enviar email:', error);
    return NextResponse.json({ error: 'Erro ao enviar email.' }, { status: 500 });
  }
}
