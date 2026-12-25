// Contact form delivery through EmailJS' REST API, so no extra library is shipped.
// Set the three public IDs in Vercel (or .env.local). Template variables:
// from_name, from_email, subject, message.
const { VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, VITE_EMAILJS_PUBLIC_KEY } = import.meta.env

export const canSend = Boolean(VITE_EMAILJS_SERVICE_ID && VITE_EMAILJS_TEMPLATE_ID && VITE_EMAILJS_PUBLIC_KEY)

export async function sendMessage({ name, email, need, message }) {
  const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      service_id: VITE_EMAILJS_SERVICE_ID,
      template_id: VITE_EMAILJS_TEMPLATE_ID,
      user_id: VITE_EMAILJS_PUBLIC_KEY,
      template_params: { from_name: name, from_email: email, subject: `Portfolio: ${need}`, message },
    }),
  })
  if (!res.ok) throw new Error(`EmailJS responded with ${res.status}`)
}

export function mailtoLink(to, { name, email, need, message }) {
  const body = `${message}\n\n${name}\n${email}`
  return `mailto:${to}?subject=${encodeURIComponent(`Portfolio: ${need}`)}&body=${encodeURIComponent(body)}`
}
