type SendEmailInput = {
  to: string
  subject: string
  html: string
  text: string
}

function getRequiredEmailConfig() {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.EMAIL_FROM

  if (!apiKey || !from) {
    return null
  }

  return { apiKey, from }
}

export function emailNotificationsEnabled() {
  return Boolean(getRequiredEmailConfig())
}

export async function sendEmail({ to, subject, html, text }: SendEmailInput) {
  const config = getRequiredEmailConfig()

  if (!config) {
    return { sent: false, skipped: true as const }
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: config.from,
      to: [to],
      subject,
      html,
      text,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(errorText || 'Email provider request failed.')
  }

  return { sent: true as const, skipped: false as const }
}
