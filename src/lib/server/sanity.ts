import { createClient } from 'next-sanity';

/**
 * Uso exclusivo no servidor (rotas de API e Server Components).
 * Documentos com ponto no _id (ex: "private.abc") não aparecem para quem consulta
 * o dataset público sem token, por isso dados de clientes são lidos por aqui.
 */
export const PRIVATE_PREFIX = 'private.';

export function getServerToken(): string | undefined {
  return (
    process.env.SANITY_API_WRITE_TOKEN ||
    process.env.SANITY_TOKEN ||
    process.env.SANITY_API_TOKEN ||
    undefined
  );
}

export function getServerClient() {
  const token = getServerToken();
  if (!token) {
    console.warn('SANITY_API_WRITE_TOKEN não configurado: dados privados não podem ser lidos.');
  }
  return createClient({
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || '0rdhamr8',
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
    apiVersion: '2024-01-01',
    useCdn: false,
    // Com token, o padrão dessa versão da API incluiria rascunhos
    perspective: 'published',
    token,
  });
}
