import { mkdirSync, writeFileSync } from 'node:fs'
import { buildReport } from './report'
import { renderWeb, renderEmail } from './render'
import { sendEmail } from './email'

const REPORT_URL = process.env.REPORT_URL || 'https://owito.github.io/nerv-news/'

async function main() {
  console.log('⛭ MAGI // News Sync — iniciando sincronización')
  const nowIso = new Date().toISOString()

  const report = await buildReport(nowIso)
  console.log(`  · IA: ${report.aiUsed ? 'ACTIVA (traducción real)' : 'RESPALDO (sin ANTHROPIC_API_KEY)'}`)
  const total = report.sections.reduce((n, s) => n + s.items.length, 0)
  console.log(`  · ${total} noticias en ${report.sections.length} secciones`)

  // 1) Publica el informe web (para GitHub Pages).
  mkdirSync('public', { recursive: true })
  writeFileSync('public/index.html', renderWeb(report), 'utf8')
  console.log('  · public/index.html generado')

  // 2) Envía el email con el enlace al informe.
  const { subject, html, text } = renderEmail(report, REPORT_URL)
  await sendEmail(subject, html, text)

  console.log('✔ Sincronización completa')
}

main().catch((err) => {
  console.error('✖ Error fatal:', err)
  process.exit(1)
})
