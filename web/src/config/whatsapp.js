export function getWhatsAppNumber() {
  const number = import.meta.env.VITE_WHATSAPP_NUMBER?.trim()
  return /^[1-9]\d{6,14}$/.test(number) ? number : ''
}
