/** Las tres verticales = las tres MAGI. */
export type Category = 'anime' | 'manga' | 'games'

/** Definición de una fuente abierta (RSS). */
export interface Source {
  id: string
  name: string
  /** MAGI que representa esta fuente. */
  unit: 'MELCHIOR' | 'BALTHASAR' | 'CASPER'
  category: Category
  lang: 'ja' | 'en'
  url: string
}

/** Una noticia cruda tal como llega del feed. */
export interface RawItem {
  sourceId: string
  sourceName: string
  category: Category
  lang: 'ja' | 'en'
  title: string
  link: string
  /** Fecha de publicación en ISO; vacío si el feed no la trae. */
  isoDate: string
  snippet: string
}

/** Una noticia ya traducida y resumida por la IA (o por el fallback). */
export interface NewsItem extends RawItem {
  titleEn: string
  titleEs: string
  summaryEs: string
}

/** El reporte completo que se renderiza y envía. */
export interface Report {
  /** Fecha de generación en ISO (se estampa fuera del pipeline). */
  generatedAt: string
  /** Resumen ejecutivo bilingüe. */
  execEs: string
  execEn: string
  sections: { category: Category; items: NewsItem[] }[]
  sources: { name: string; url: string }[]
  /** true si la IA de Claude tradujo; false si corrió el fallback. */
  aiUsed: boolean
}
