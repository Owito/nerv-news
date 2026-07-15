import { Resend } from 'resend'

/** Envía el reporte por email vía Resend. Degrada con elegancia si no hay clave. */
export async function sendEmail(subject: string, html: string, text: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY
  const to = process.env.REPORT_TO_EMAIL
  if (!apiKey || !to) {
    console.log('  · Email omitido (falta RESEND_API_KEY o REPORT_TO_EMAIL)')
    return false
  }
  // Sin dominio verificado, Resend solo entrega desde onboarding@resend.dev al dueño de la cuenta.
  const from = process.env.RESEND_FROM || 'MAGI News Sync <onboarding@resend.dev>'

  try {
    const resend = new Resend(apiKey)
    const { data, error } = await resend.emails.send({ from, to, subject, html, text })
    if (error) throw new Error(error.message)
    console.log(`  · Email enviado (id ${data?.id})`)
    return true
  } catch (err) {
    console.warn(`  ⚠ Fallo al enviar email: ${(err as Error).message}`)
    return false
  }
}
