import OpenAI from 'openai'
import type { NewsItem, RawItem } from './types'

/**
 * IA agnóstica de proveedor (compatible con OpenAI). Por defecto usa la API
 * GRATUITA de Google Gemini (gratis indefinido, sin tarjeta). Se puede cambiar
 * a cualquier proveedor compatible con OpenAI vía variables de entorno:
 *   AI_API_KEY   clave del proveedor (obligatoria para activar la IA)
 *   AI_BASE_URL  endpoint (default: Gemini)
 *   AI_MODEL     modelo (default: gemini-2.5-flash)
 * Alternativas gratis: Groq (https://api.groq.com/openai/v1, llama-3.3-70b-versatile),
 * GitHub Models (https://models.github.ai/inference, openai/gpt-4o-mini).
 */
const BASE_URL = process.env.AI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta/openai/'
const MODEL = process.env.AI_MODEL || 'gemini-2.5-flash'

interface AiResult {
  execEs: string
  execEn: string
  items: { id: number; titleEn: string; titleEs: string; summaryEs: string }[]
}

/** Fallback sin IA: usa los títulos originales y el snippet como resumen. */
function fallback(raw: RawItem[]): { items: NewsItem[]; execEs: string; execEn: string; aiUsed: false } {
  return {
    aiUsed: false,
    execEs: 'Resumen ejecutivo no disponible (configura AI_API_KEY para activar la IA).',
    execEn: 'Executive summary unavailable (set AI_API_KEY to enable AI).',
    items: raw.map((it) => ({ ...it, titleEn: it.title, titleEs: it.title, summaryEs: it.snippet || '—' })),
  }
}

/** Extrae el objeto JSON aunque venga envuelto en ```json ... ```. */
function parseJson(text: string): AiResult {
  const cleaned = text.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim()
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  return JSON.parse(cleaned.slice(start, end + 1)) as AiResult
}

/** Traduce y resume las noticias con una IA gratuita. Degrada con elegancia si no hay clave o falla. */
export async function enrich(
  raw: RawItem[],
): Promise<{ items: NewsItem[]; execEs: string; execEn: string; aiUsed: boolean }> {
  if (!process.env.AI_API_KEY || raw.length === 0) return fallback(raw)

  const client = new OpenAI({ apiKey: process.env.AI_API_KEY, baseURL: BASE_URL })
  const payload = raw.map((it, i) => ({
    id: i,
    category: it.category,
    lang: it.lang,
    title: it.title,
    snippet: it.snippet.slice(0, 200),
  }))

  const system =
    'Eres el editor de MAGI // News Sync, un noticiero de anime, manga y videojuegos japoneses ' +
    'para una empresa de anime y manga digital. Recibes noticias en japonés e inglés y respondes ' +
    'SOLO con un objeto JSON válido (sin markdown, sin texto extra) con esta forma exacta: ' +
    '{"execEs": string, "execEn": string, "items": [{"id": number, "titleEn": string, "titleEs": string, "summaryEs": string}]}. ' +
    'Para cada noticia: traduce el titular a inglés (titleEn) y a español neutro (titleEs), y escribe un ' +
    'resumen en español neutro de una o dos frases (summaryEs) con lo importante, sin inventar datos que ' +
    'no estén en el titular o el snippet. "execEs" y "execEn" son un resumen ejecutivo del día (2-3 frases) ' +
    'en español e inglés, destacando lo más relevante en conjunto. Incluye un item por cada id recibido.'

  try {
    const completion = await client.chat.completions.create({
      model: MODEL,
      temperature: 0.3,
      max_tokens: 6000,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: `Noticias (JSON):\n${JSON.stringify(payload)}` },
      ],
    })

    const content = completion.choices[0]?.message?.content
    if (!content) throw new Error('respuesta vacía')
    const parsed = parseJson(content)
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
