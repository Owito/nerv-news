import Parser from 'rss-parser'
import type { RawItem, Source } from './types'
import { SOURCES, ITEMS_PER_SOURCE } from './sources'

const parser = new Parser({
  timeout: 15000,
  headers: { 'User-Agent': 'Mozilla/5.0 (compatible; nerv-news/1.0; +https://github.com/Owito/nerv-news)' },
})

function clean(html: string | undefined): string {
  if (!html) return ''
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#\d+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300)
}

async function fetchSource(source: Source): Promise<RawItem[]> {
  try {
    const feed = await parser.parseURL(source.url)
    return (feed.items ?? []).slice(0, ITEMS_PER_SOURCE).map((item) => ({
      sourceId: source.id,
      sourceName: source.name,
      category: source.category,
      lang: source.lang,
      title: (item.title ?? '').trim(),
      link: item.link ?? '',
      isoDate: item.isoDate ?? '',
      snippet: clean(item.contentSnippet ?? item.content ?? item.summary),
    })).filter((it) => it.title && it.link)
  } catch (err) {
    console.warn(`  ⚠ ${source.name}: ${(err as Error).message}`)
    return []
  }
}

/** Descarga todas las fuentes en paralelo y devuelve las noticias crudas. */
export async function fetchAll(): Promise<RawItem[]> {
  const results = await Promise.all(SOURCES.map(fetchSource))
  const items = results.flat()
  // Ordena por fecha descendente (las sin fecha van al final).
  items.sort((a, b) => (b.isoDate || '').localeCompare(a.isoDate || ''))
  return items
}
