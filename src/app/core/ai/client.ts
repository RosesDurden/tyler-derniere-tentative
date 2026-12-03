export const MODEL_COACH = 'claude-sonnet-5-5';
export const MODEL_LIGHT = 'claude-haiku-5-5';

export type AiBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; source: { type: 'base64'; media_type: 'image/jpeg'; data: string } };

export interface AiRequest {
  model: string;
  system: string;
  messages: { role: 'user' | 'assistant'; content: string | AiBlock[] }[];
  maxTokens: number;
}
export type AiErrorKind = 'no-key' | 'auth' | 'network' | 'rate' | 'server' | 'bad-response';
export class AiError extends Error {
  constructor(public kind: AiErrorKind) { super(kind); this.name = 'AiError'; }
}
export type Ask = (req: AiRequest) => Promise<string>;

/** Un seul appel POST non diffusé. Aucune journalisation de la clé ni du contenu. */
export function makeAsk(getApiKey: () => Promise<string | null>, fetchImpl: typeof fetch = (...a) => fetch(...a)): Ask {
  return async req => {
    const key = await getApiKey();
    if (!key) throw new AiError('no-key');
    let res: Response;
    try {
      res = await fetchImpl('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ model: req.model, system: req.system, messages: req.messages, max_tokens: req.maxTokens }),
      });
    } catch {
      throw new AiError('network');
    }
    if (res.status === 401 || res.status === 403) throw new AiError('auth');
    if (res.status === 429) throw new AiError('rate');
    if (res.status >= 500) throw new AiError('server');
    if (!res.ok) throw new AiError('bad-response');
    try {
      const data = await res.json();
      const block = (data?.content ?? []).find((b: { type?: string; text?: unknown }) => b?.type === 'text');
      if (block && typeof block.text === 'string') return block.text;
    } catch { /* tombe sur bad-response */ }
    throw new AiError('bad-response');
  };
}
