# ⛭ MAGI // News Sync

**El noticiero de anime, manga y videojuegos que se arma y se envía solo.**

Proyecto del **Proyecto 6 de The Vibecoders League** (Platzi): "El reporte que se arma y se envía solo".

Cada mañana, un cron recolecta noticias de fuentes japonesas abiertas, la IA de Claude las
**traduce a inglés y español** y escribe un **resumen ejecutivo**, y el resultado se publica como un
**informe web con estética NERV** y se **envía por email** — todo automático, sin que nadie lo dispare.

- 🌐 **Informe web:** https://owito.github.io/nerv-news/
- 🗞️ Pensado para una empresa de anime/manga digital que necesita el pulso del mercado japonés cada día.

---

## Cómo cumple el reto

| Requisito | Cómo |
|---|---|
| **Fuente de datos real** | 5 feeds RSS abiertos (sin API key): Anime News Network, AnimeAnime 🇯🇵, Gematsu, AUTOMATON 🇯🇵, 4Gamer 🇯🇵 |
| **Transformación con criterio** | No reenvía crudo: deduplica, agrupa por categoría, **traduce JP→EN/ES** y genera un **resumen ejecutivo** con una IA **gratuita** (Google Gemini, sin tarjeta) |
| **Envío programado a destino real** | **GitHub Actions** (cron diario) → **email** vía Resend + publica el informe web |
| **Corre solo** | El historial de ejecuciones de GitHub Actions es la prueba pública |

Las tres verticales son las tres MAGI de Evangelion: **MELCHIOR** (anime) · **BALTHASAR** (manga) · **CASPER** (videojuegos).

## Arquitectura

```
GitHub Actions (cron 08:00 CO)
   └─ npm start  (tsx src/main.ts)
        ├─ fetch.ts    descarga los RSS en paralelo
        ├─ ai.ts       IA gratuita traduce JP→EN/ES + resumen ejecutivo (fallback sin llave)
        ├─ render.ts   informe web (nerv-ui-css) + email NERV
        ├─ email.ts    envío por Resend                              (fallback sin llave)
        └─ escribe public/index.html
   └─ deploy-pages → publica el informe web
```

**Degradación elegante:** sin `AI_API_KEY` corre en modo respaldo (títulos originales, sin
traducción); sin `RESEND_API_KEY` omite el email. El informe web se genera siempre.

## Stack

- **TypeScript** (Node 20, ejecutado con `tsx`)
- **openai** SDK apuntando a una **IA gratuita** compatible con OpenAI (por defecto **Google Gemini** `gemini-2.5-flash`; agnóstico de proveedor)
- **rss-parser** — lectura de feeds
- **resend** — envío de email
- **nerv-ui-css** — sistema de diseño MAGI / Neon Genesis Evangelion
- **GitHub Actions** — cron + GitHub Pages

### La IA es gratuita y cambiable

El paso de IA usa cualquier endpoint compatible con OpenAI. Opciones **gratis, sin tarjeta**:

| Proveedor | `AI_BASE_URL` | `AI_MODEL` | Clave gratis en |
|---|---|---|---|
| **Google Gemini** (default) | `https://generativelanguage.googleapis.com/v1beta/openai/` | `gemini-2.5-flash` | aistudio.google.com |
| **Groq** | `https://api.groq.com/openai/v1` | `llama-3.3-70b-versatile` | console.groq.com |
| **GitHub Models** | `https://models.github.ai/inference` | `openai/gpt-4o-mini` | github.com (PAT «Models: read») |

Con Gemini basta con crear una API key gratuita en Google AI Studio (sin tarjeta, gratis indefinido) y ponerla en `AI_API_KEY`.

## Correr localmente

```bash
npm install
npm run typecheck          # verifica tipos
npm start                  # genera public/index.html (y envía email si hay llaves)
npx serve public           # (o cualquier servidor estático) para ver el informe
```

Sin variables de entorno corre en modo respaldo. Para el modo completo:

| Variable | Dónde | Para qué |
|---|---|---|
| `AI_API_KEY` | secret | Clave de la IA gratuita (Gemini/Groq/GitHub Models) |
| `AI_BASE_URL` | var (opcional) | Endpoint del proveedor (default: Gemini) |
| `AI_MODEL` | var (opcional) | Modelo (default: `gemini-2.5-flash`) |
| `RESEND_API_KEY` | secret | Envío de email |
| `REPORT_TO_EMAIL` | secret | Destinatario del reporte |
| `RESEND_FROM` | var (opcional) | Remitente (requiere dominio verificado en Resend) |
| `REPORT_URL` | var (opcional) | URL del informe web para el botón del email |

## Puesta en marcha (una vez)

1. En el repo → **Settings → Pages → Source: GitHub Actions**.
2. **Settings → Secrets and variables → Actions**: agregar los secrets `AI_API_KEY`
   (clave gratuita de Gemini/Groq/GitHub Models), `RESEND_API_KEY`, `REPORT_TO_EMAIL`
   (y las `vars` opcionales `AI_BASE_URL`/`AI_MODEL` si no usas Gemini).
3. **Actions → MAGI News Sync → Run workflow** para probarlo en el momento; luego corre solo cada día.

---

## Estructura

```
src/
  types.ts     Tipos del dominio (Category, RawItem, NewsItem, Report)
  sources.ts   Definición de las fuentes RSS abiertas
  fetch.ts     Descarga y normaliza los feeds
  ai.ts        IA gratuita (OpenAI-compat): traduce JP→EN/ES + resumen ejecutivo (con fallback)
  report.ts    Ensambla el reporte (agrupa por categoría)
  render.ts    Informe web (nerv-ui-css) + email NERV
  email.ts     Envío por Resend
  main.ts      Orquestador
.github/workflows/report.yml   Cron + publicación en Pages
```

## Licencia

MIT. Estética NERV/MAGI: homenaje fan-made, no afiliado a Khara/Gainax.
