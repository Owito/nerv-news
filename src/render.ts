import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { Category, Report } from './types'

const require = createRequire(import.meta.url)
// package.json "main" apunta al CSS → require.resolve devuelve el archivo.
const NERV_CSS = readFileSync(require.resolve('nerv-ui-css'), 'utf8')

const CAT_LABEL: Record<Category, string> = { anime: 'ANIME', manga: 'MANGA', games: 'VIDEOJUEGOS' }
const CAT_UNIT: Record<Category, string> = { anime: 'MELCHIOR', manga: 'BALTHASAR', games: 'CASPER' }
const CAT_KATA: Record<Category, string> = { anime: 'アニメ', manga: 'マンガ', games: 'ゲーム' }

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function fmtDate(iso: string): string {
  // Formato estable sin locale del entorno: YYYY-MM-DD HH:MM UTC
  return iso.replace('T', ' ').replace(/:\d\d\.\d+Z$/, ' UTC').replace(/:\d\d Z$/, ' UTC')
}

/** Página web completa con toda la estética NERV (usa nerv-ui-css). */
export function renderWeb(report: Report): string {
  const sections = report.sections
    .map((sec) => {
      const items = sec.items
        .map(
          (it) => `
        <article class="news">
          <div class="news-src"><span class="nerv-hi">${esc(it.sourceName)}</span> · <span class="nerv-dim">${it.lang === 'ja' ? '🇯🇵 JP' : '🇬🇧 EN'}</span></div>
          <a class="news-title" href="${esc(it.link)}" target="_blank" rel="noopener">${esc(it.titleEs)}</a>
          <div class="news-en nerv-dim">${esc(it.titleEn)}</div>
          <p class="news-sum">${esc(it.summaryEs)}</p>
        </article>`,
        )
        .join('')
      return `
      <section class="nerv-panel nerv-panel--tagged magi-sec" data-tag="${CAT_UNIT[sec.category]} · ${CAT_LABEL[sec.category]}">
        <div class="sec-kata nerv-kata">${CAT_KATA[sec.category]}</div>
        ${items}
      </section>`
    })
    .join('')

  const sources = report.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>`).join(' · ')

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>MAGI // NEWS SYNC — Noticiero de anime, manga y videojuegos</title>
<meta name="description" content="Noticias de anime, manga y videojuegos japoneses, traducidas a EN/ES automáticamente. Generado por MAGI // News Sync." />
<style>
${NERV_CSS}
/* ---- Layout del informe ---- */
body { margin: 0; }
.wrap { max-width: 900px; margin: 0 auto; padding: 28px 18px 60px; }
.masthead { text-align: center; margin: 10px 0 22px; }
.status { display: flex; flex-wrap: wrap; gap: 10px 24px; justify-content: center; margin-top: 14px; font-size: .74rem; letter-spacing: 1px; }
.exec { margin: 22px 0; }
.exec p { margin: 8px 0 0; }
.magi-sec { margin: 20px 0; position: relative; }
.sec-kata { position: absolute; top: 8px; right: 16px; }
.news { padding: 14px 0; border-top: 1px solid var(--nerv-line); }
.news:first-of-type { border-top: none; }
.news-src { font-size: .72rem; letter-spacing: 1px; }
.news-title { display: block; font-size: 1.06rem; line-height: 1.3; margin: 6px 0 2px; color: var(--nerv-amber-hi); text-decoration: none; }
.news-title:hover { text-shadow: var(--nerv-glow); }
.news-en { font-size: .82rem; letter-spacing: .5px; margin-bottom: 6px; }
.news-sum { margin: 0; font-size: .92rem; color: var(--nerv-amber); opacity: .92; }
.foot { text-align: center; margin-top: 34px; font-size: .72rem; line-height: 1.9; }
.foot a { text-decoration: none; }
</style>
</head>
<body class="nerv nerv-bg nerv-scanlines">
  <div class="nerv-hazard nerv-hazard--amber"></div>
  <div class="wrap">
    <header class="masthead">
      <span class="nerv-kicker">NERV // MAGI SYSTEM</span>
      <h1 class="nerv-title">NEWS SYNC</h1>
      <div class="nerv-eyebrow">アニメ・マンガ・ゲーム インテリジェンス</div>
      <div class="status">
        <span><span class="nerv-dim">SYNC:</span> ${esc(fmtDate(report.generatedAt))}</span>
        <span><span class="nerv-dim">MAGI:</span> ${report.aiUsed ? '<span style="color:var(--nerv-green)">3/3 ONLINE</span>' : '<span style="color:var(--nerv-red)">MODO RESPALDO</span>'}</span>
        <span><span class="nerv-dim">TRAD:</span> JP → EN / ES</span>
      </div>
    </header>

    <section class="nerv-panel nerv-panel--tagged exec" data-tag="RESUMEN EJECUTIVO">
      <p class="nerv-hi">${esc(report.execEs)}</p>
      <p class="nerv-dim">${esc(report.execEn)}</p>
    </section>

    ${sections}

    <footer class="foot">
      <div class="nerv-dim">FUENTES</div>
      <div>${sources}</div>
      <div class="nerv-dim" style="margin-top:14px">MAGI // News Sync · se arma y se envía solo · homenaje fan-made, no afiliado a Khara/Gainax</div>
    </footer>
  </div>
  <div class="nerv-hazard"></div>
</body>
</html>`
}

/** Email NERV-simplificado (CSS en línea, seguro para clientes de correo) con enlace al informe web. */
export function renderEmail(report: Report, reportUrl: string): { subject: string; html: string; text: string } {
  const date = fmtDate(report.generatedAt).slice(0, 10)
  const subject = `🟠 MAGI // News Sync — ${date}`

  const rows = report.sections
    .map((sec) => {
      const items = sec.items
        .map(
          (it) => `
        <tr><td style="padding:10px 0;border-top:1px solid #3a2410;">
          <div style="font:11px monospace;color:#8a4d16;letter-spacing:1px;">${esc(it.sourceName)} · ${it.lang === 'ja' ? 'JP' : 'EN'}</div>
          <a href="${esc(it.link)}" style="font:bold 15px monospace;color:#FFB300;text-decoration:none;">${esc(it.titleEs)}</a>
          <div style="font:12px monospace;color:#8a4d16;">${esc(it.titleEn)}</div>
          <div style="font:13px monospace;color:#FF7A18;margin-top:4px;">${esc(it.summaryEs)}</div>
        </td></tr>`,
        )
        .join('')
      return `
      <tr><td style="padding:16px 0 4px;">
        <span style="font:bold 12px monospace;color:#FFB300;letter-spacing:2px;">▸ ${CAT_UNIT[sec.category]} · ${CAT_LABEL[sec.category]}</span>
      </td></tr>${items}`
    })
    .join('')

  const html = `<!doctype html><html><head><meta charset="utf-8"></head>
<body style="margin:0;background:#050503;">
  <div style="height:10px;background:repeating-linear-gradient(-45deg,#FF7A18 0 12px,#0a0a07 12px 24px);"></div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#050503;">
    <tr><td align="center" style="padding:24px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;">
        <tr><td style="text-align:center;padding-bottom:8px;">
          <div style="font:11px monospace;color:#8a4d16;letter-spacing:4px;">NERV // MAGI SYSTEM</div>
          <div style="font:bold 30px monospace;color:#FFB300;letter-spacing:2px;">NEWS SYNC</div>
          <div style="font:11px monospace;color:#8a4d16;">SYNC ${esc(fmtDate(report.generatedAt))} · ${report.aiUsed ? 'MAGI 3/3 ONLINE' : 'MODO RESPALDO'}</div>
        </td></tr>
        <tr><td style="padding:14px;background:#0a0a07;border:1px solid rgba(255,122,24,.32);">
          <div style="font:11px monospace;color:#FFB300;letter-spacing:2px;">RESUMEN EJECUTIVO</div>
          <div style="font:13px monospace;color:#FF7A18;margin-top:6px;">${esc(report.execEs)}</div>
        </td></tr>
        <tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr>
        <tr><td style="text-align:center;padding:26px 0;">
          <a href="${esc(reportUrl)}" style="display:inline-block;font:bold 15px monospace;letter-spacing:3px;color:#050503;background:#FF7A18;padding:14px 26px;text-decoration:none;">VER INFORME COMPLETO // MAGI ▸</a>
        </td></tr>
        <tr><td style="text-align:center;font:10px monospace;color:#8a4d16;line-height:1.8;">
          MAGI // News Sync · se arma y se envía solo<br>homenaje fan-made, no afiliado a Khara/Gainax
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`

  const text =
    `MAGI // NEWS SYNC — ${date}\n\n${report.execEs}\n\n` +
    report.sections
      .map(
        (sec) =>
          `== ${CAT_LABEL[sec.category]} ==\n` +
          sec.items.map((it) => `- ${it.titleEs}\n  ${it.link}`).join('\n'),
      )
      .join('\n\n') +
    `\n\nInforme completo: ${reportUrl}`

  return { subject, html, text }
}
