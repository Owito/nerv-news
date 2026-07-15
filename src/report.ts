import type { Category, NewsItem, Report } from './types'
import { SOURCES, MAX_PER_CATEGORY } from './sources'
import { fetchAll } from './fetch'
import { enrich } from './ai'

const ORDER: Category[] = ['anime', 'manga', 'games']

/** Corre el pipeline completo: descarga → IA → agrupa por categoría. */
export async function buildReport(nowIso: string): Promise<Report> {
  const raw = await fetchAll()
  console.log(`  · ${raw.length} noticias recolectadas`)
  const { items, execEs, execEn, aiUsed } = await enrich(raw)

  const sections = ORDER.map((category) => ({
    category,
    items: items.filter((it: NewsItem) => it.category === category).slice(0, MAX_PER_CATEGORY),
  })).filter((s) => s.items.length > 0)

  return {
    generatedAt: nowIso,
    execEs,
    execEn,
    aiUsed,
    sections,
    sources: SOURCES.map((s) => ({ name: s.name, url: s.url })),
  }
}
