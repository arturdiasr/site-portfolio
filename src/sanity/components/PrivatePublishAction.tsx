import { useState } from 'react'
import {
  useClient,
  useValidationStatus,
  type DocumentActionComponent,
  type DocumentActionProps,
} from 'sanity'
import { useRouter } from 'sanity/router'
import { isPrivateId, publishAsPrivate } from '../privacy'

/** Troca o "Publicar" dos tipos com dados de cliente: o documento é publicado já no ID privado. */
export function withPrivatePublish(original: DocumentActionComponent): DocumentActionComponent {
  function PublishPrivately(props: DocumentActionProps) {
    const client = useClient({ apiVersion: '2024-01-01' })
    const router = useRouter()
    const [busy, setBusy] = useState(false)
    const { validation, isValidating } = useValidationStatus(`drafts.${props.id}`, props.type, true)
    const hasErrors = validation.some((marker) => marker.level === 'error')

    return {
      label: busy ? 'Publicando...' : 'Publicar (privado)',
      tone: 'primary' as const,
      title: hasErrors ? 'Corrija os campos obrigatórios antes de publicar' : undefined,
      disabled:
        busy || !props.draft || isValidating || hasErrors || Boolean(props.transactionSyncLock?.enabled),
      onHandle: async () => {
        if (!props.draft) return
        setBusy(true)
        try {
          const id = await publishAsPrivate(client, props.id, props.draft, Boolean(props.published))
          props.onComplete()
          router.navigateIntent('edit', { id, type: props.type })
        } catch (error) {
          console.error('Erro ao publicar documento privado:', error)
          window.alert('Não foi possível publicar. Nada foi alterado, tente de novo.')
          setBusy(false)
        }
      },
    }
  }

  // Os dois são sempre chamados para a ordem dos hooks não mudar ao trocar de documento
  const Wrapped: DocumentActionComponent = (props) => {
    const standard = original(props)
    const privately = PublishPrivately(props)
    return isPrivateId(props.id) ? standard : privately
  }
  Wrapped.action = 'publish'
  return Wrapped
}
