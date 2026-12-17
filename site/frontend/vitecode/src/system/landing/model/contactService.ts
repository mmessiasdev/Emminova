export interface ContactData {
    name: string
    email: string
    company: string
    phone: string
    message: string
}

/** Erro com mensagem que pode ser mostrada ao visitante. */
export class ContactError extends Error {}

const TIMEOUT_MS = 20000

/** Motivo, em linguagem do visitante, quando o servidor não explica a falha. O código ajuda o suporte. */
function reasonFor(status: number): string {
    if (status >= 200 && status < 300) return `o servidor não confirmou o envio (código ${status}).`
    if (status === 403) return 'o servidor bloqueou o envio (código 403).'
    if (status === 404) return 'o serviço de envio não foi encontrado no servidor (código 404).'
    if (status >= 500) return `o servidor está com problemas no momento (código ${status}).`
    return `o servidor recusou o envio (código ${status}).`
}

const failure = (reason: string) => new ContactError(`Não foi possível enviar: ${reason}`)

/** Envia o formulário de contato ao backend (POST /contact). Toda falha vira um ContactError. */
export async function sendContact(data: ContactData): Promise<void> {
    const baseUrl = String(import.meta.env.VITE_STRAPI_URL ?? '').replace(/\/+$/, '')
    if (!baseUrl) throw failure('o envio por e-mail não está configurado neste site.')

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)
    try {
        const response = await fetch(`${baseUrl}/contact`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(data),
            signal: controller.signal,
        })
        if (response.status === 429) {
            throw new ContactError('Muitos envios seguidos. Aguarde um pouco e tente novamente.')
        }
        const body = await response.json().catch(() => null)
        // Sucesso só com a confirmação do backend: um 200 qualquer (ex.: o index.html
        // devolvido por uma URL errada) não significa que a mensagem foi enviada.
        if (response.ok && body?.ok === true) return

        // Recusa explicada pelo backend (ok: false), seja qual for o código HTTP.
        if (body?.ok === false && typeof body.message === 'string') {
            throw new ContactError(body.message)
        }
        throw failure(reasonFor(response.status))
    } catch (error) {
        if (error instanceof ContactError) throw error
        if (controller.signal.aborted) throw failure('o servidor demorou demais para responder.')
        // fetch só rejeita sem resposta: sem internet, servidor fora do ar ou bloqueio de CORS.
        console.error('Sem resposta do servidor de contato:', error)
        throw failure('não conseguimos conectar ao servidor. Verifique sua internet.')
    } finally {
        clearTimeout(timeout)
    }
}
