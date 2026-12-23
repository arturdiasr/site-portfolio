import React, { useCallback, useEffect, useState } from 'react'
import { useClient } from 'sanity'
import { EXPOSED_QUERY, PRIVATE_TYPES, moveToPrivate } from '../privacy'

const LABELS: Record<string, string> = {
  clientAlbum: 'Álbuns da Área do Cliente',
  delivery: 'Entregas de fotos finais',
  clientSelection: 'Seleções dos clientes',
  siteConfig: 'Configurações e senha de admin',
}

type ExposedDoc = { _id: string; _type: string } & Record<string, unknown>

/** Mostra o que ainda pode ser lido sem login e move tudo para IDs privados. */
export function ProtectDataTool() {
  const client = useClient({ apiVersion: '2024-01-01' })
  const [docs, setDocs] = useState<ExposedDoc[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const load = useCallback(
    () => client.fetch<ExposedDoc[]>(EXPOSED_QUERY, { types: PRIVATE_TYPES }).then(setDocs),
    [client]
  )

  useEffect(() => {
    load().catch(() => setMessage('Erro ao consultar o Sanity. Recarregue a página.'))
  }, [load])

  const protect = async () => {
    if (!docs?.length) return
    setBusy(true)
    let failed = 0
    for (const [i, doc] of docs.entries()) {
      setMessage(`Protegendo ${i + 1} de ${docs.length}...`)
      try {
        await moveToPrivate(client, doc)
      } catch (error) {
        failed++
        console.error('Erro ao proteger documento:', doc._id, error)
      }
    }
    setMessage(failed ? `${failed} documento(s) não foram movidos. Tente de novo.` : 'Pronto.')
    await load().catch(() => {})
    setBusy(false)
  }

  return (
    <div style={{ padding: 32, maxWidth: 640, fontFamily: 'inherit' }}>
      <h2 style={{ marginTop: 0 }}>Proteger dados de clientes</h2>
      <p>Itens abaixo podem ser lidos por qualquer pessoa, sem login. O botão move todos para a área privada.</p>
      {docs === null ? (
        <p>Consultando...</p>
      ) : docs.length === 0 ? (
        <p><strong>✓ Nenhum documento de cliente exposto.</strong></p>
      ) : (
        <>
          <ul>
            {PRIVATE_TYPES.map((type) => {
              const count = docs.filter((d) => d._type === type).length
              return count ? <li key={type}>{LABELS[type]}: {count}</li> : null
            })}
          </ul>
          <button
            type="button"
            onClick={protect}
            disabled={busy}
            style={{ padding: '12px 18px', borderRadius: 4, border: 'none', background: '#111827', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
          >
            {busy ? 'Protegendo...' : `Proteger ${docs.length} documento(s)`}
          </button>
        </>
      )}
      <p aria-live="polite">{message}</p>
    </div>
  )
}
