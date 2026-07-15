import type { Source } from './types'

/**
 * Fuentes abiertas (RSS, sin API key). Verificadas alcanzables el 2026-07-15.
 * Las MAGI de Evangelion representan las tres verticales:
 *   MELCHIOR → anime · BALTHASAR → manga · CASPER → videojuegos
 */
export const SOURCES: Source[] = [
  {
    id: 'ann',
    name: 'Anime News Network',
    unit: 'MELCHIOR',
    category: 'anime',
    lang: 'en',
    url: 'https://www.animenewsnetwork.com/all/rss.xml',
  },
  {
    id: 'animeanime',
    name: 'アニメ！アニメ！ (AnimeAnime)',
    unit: 'BALTHASAR',
    category: 'manga',
    lang: 'ja',
    url: 'https://animeanime.jp/rss/index.rdf',
  },
  {
    id: 'gematsu',
    name: 'Gematsu',
    unit: 'CASPER',
    category: 'games',
    lang: 'en',
    url: 'https://www.gematsu.com/feed',
  },
  {
    id: 'automaton',
    name: 'AUTOMATON (JP)',
    unit: 'CASPER',
    category: 'games',
    lang: 'ja',
    url: 'https://automaton-media.com/feed/',
  },
  {
    id: '4gamer',
    name: '4Gamer.net',
    unit: 'CASPER',
    category: 'games',
    lang: 'ja',
    url: 'https://www.4gamer.net/rss/index.xml',
  },
]

/** Cuántas noticias tomar por fuente (las más recientes). */
export const ITEMS_PER_SOURCE = 4

/** Tope de noticias por categoría en el reporte final. */
export const MAX_PER_CATEGORY = 5
