import type { SanityClient, SanityDocument } from 'sanity'

/**
 * No dataset público, documentos com ponto no _id só são lidos com login ou token.
 * Tudo que tem dado de cliente ou senha precisa ficar em "private.<id>".
 */
export const PRIVATE_PREFIX = 'private.'
export const PRIVATE_TYPES = ['clientAlbum', 'delivery', 'clientSelection', 'siteConfig']

export const isPrivateId = (id: string) => id.startsWith(PRIVATE_PREFIX)

type RawDoc = Pick<SanityDocument, '_id' | '_type'> & Record<string, unknown>

function contentOf(doc: RawDoc) {
  const content: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(doc)) {
    if (!key.startsWith('_') || key === '_createdAt') content[key] = value
  }
  return content
}

/** Publica o conteúdo no ID privado e remove as versões antigas, em uma única transação. */
export async function publishAsPrivate(client: SanityClient, publicId: string, doc: RawDoc, hasPublished: boolean) {
  const privateId = `${PRIVATE_PREFIX}${publicId}`
  const tx = client
    .transaction()
    .createOrReplace({ ...contentOf(doc), _id: privateId, _type: doc._type })
    .delete(`drafts.${publicId}`)
  if (hasPublished) tx.delete(publicId)
  await tx.commit()
  return privateId
}

export const EXPOSED_QUERY = `*[_type in $types && !(_id in path("drafts.**")) && !(_id in path("versions.**")) && !(_id in path("private.**"))]`

/** Move um documento já publicado (e o rascunho dele, se houver) para o ID privado. */
export async function moveToPrivate(client: SanityClient, doc: RawDoc) {
  const privateId = `${PRIVATE_PREFIX}${doc._id}`
  const draft = await client.getDocument(`drafts.${doc._id}`)
  // createIfNotExists: se o site já gravou uma versão privada mais nova, ela é mantida
  const tx = client.transaction().createIfNotExists({ ...contentOf(doc), _id: privateId, _type: doc._type })
  if (draft) {
    tx.createIfNotExists({ ...contentOf(draft as RawDoc), _id: `drafts.${privateId}`, _type: doc._type })
    tx.delete(draft._id)
  }
  tx.delete(doc._id)
  await tx.commit()
}
