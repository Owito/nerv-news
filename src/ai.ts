import Anthropic from '@anthropic-ai/sdk'
import type { NewsItem, RawItem } from './types'

/** Modelo por defecto (configurable). claude-opus-4-8 es el recomendado;
 *  para bajar costo del cron se puede poner NEWS_MODEL=claude-haiku-4-5. */
const MODEL = process.env.NEWS_MODEL || 'claude-opus-4-8'

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    execEs: { type: 'string' },
    execEn: { type: 'string' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          id: { type: 'integer' },
          titleEn: { type: 'string' },
          titleEs: { type: 'string' },
          summaryEs: { type: 'string' },
        },
        required: ['id', 'titleEn', 'titleEs', 'summaryEs'],
      },
    },
  },
  required: ['execEs', 'execEn', 'items'],
} as const

interface AiResult {
  execEs: string
  execEn: string
  items: { id: number; titleEn: string; titleEs: string; summaryEs: string }[]
}

/** Fallback sin IA: usa los títulos originales y el snippet como resumen. */
function fallback(raw: RawItem[]): { items: NewsItem[]; execEs: string; execEn: string; aiUsed: false } {
  return {
    aiUsed: false,
    execEs: 'Resumen ejecutivo no disponible (configura ANTHROPIC_API_KEY para activar la IA).',
    execEn: 'Executive summary unavailable (set ANTHROPIC_API_KEY to enable AI).',
    items: raw.map((it) => ({
      ...it,
      titleEn: it.lang === 'en' ? it.title : it.title,
      titleEs: it.title,
      summaryEs: it.snippet || '—',
    })),
  }
}

/** Traduce y resume las noticias con Claude. Degrada con elegancia si no hay clave o falla. */
export async function enrich(
  raw: RawItem[],
): Promise<{ items: NewsItem[]; execEs: string; execEn: string; aiUsed: boolean }> {
  if (!process.env.ANTHROPIC_API_KEY || raw.length === 0) return fallback(raw)

  const client = new Anthropic()
  const payload = raw.map((it, i) => ({
    id: i,
    category: it.category,
    lang: it.lang,
    title: it.title,
    snippet: it.snippet.slice(0, 200),
  }))

  const system =
    'Eres el editor de MAGI // News Sync, un noticiero de anime, manga y videojuegos japoneses ' +
    'para una empresa de anime y manga digital. Recibes noticias en japonés e inglés. Para cada una: ' +
    'traduce el titular a inglés (titleEn) y a español neutro (titleEs), y escribe un resumen en español ' +
    'neutro de una o dos frases (summaryEs) con lo importante. No inventes datos que no estén en el titular ' +
    'o el snippet. Además, escribe un resumen ejecutivo del día en español (execEs) y en inglés (execEn), ' +
    'de dos o tres frases, destacando lo más relevante en conjunto. Devuelve SOLO el JSON del esquema.'

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 8000,
      system,
      output_config: {
        effort: 'low',
        format: { type: 'json_schema', schema: SCHEMA as unknown as Record<string, unknown> },
      },
      messages: [{ role: 'user', content: JSON.stringify(payload) }],
    })

    const textBlock = response.content.find((b) => b.type === 'text')
    if (!textBlock || textBlock.type !== 'text') throw new Error('sin bloque de texto')
    const parsed = JSON.parse(textBlock.text) as AiResult
    const byId = new Map(parsed.items.map((r) => [r.id, r]))

    const items: NewsItem[] = raw.map((it, i) => {
      const t = byId.get(i)
      return {
        ...it,
        titleEn: t?.titleEn || it.title,
        titleEs: t?.titleEs || it.title,
        summaryEs: t?.summaryEs || it.snippet || '—',
      }
    })
    return { items, execEs: parsed.execEs, execEn: parsed.execEn, aiUsed: true }
  } catch (err) {
    console.warn(`  ⚠ IA no disponible, usando fallback: ${(err as Error).message}`)
    return fallback(raw)
  }
}
