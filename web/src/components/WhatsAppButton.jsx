import { getWhatsAppNumber } from '../config/whatsapp'

export default function WhatsAppButton({ message, variant = '', disabled = false }) {
  const number = getWhatsAppNumber()
  const className = `button whatsapp ${variant}`
  const label = (
    <>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
        <path fillRule="evenodd" d="M12 1.5a10.4 10.4 0 0 0-9.1 15.5l-1.5 5.7 5.8-1.5A10.4 10.4 0 1 0 12 1.5Zm0 1.8a8.6 8.6 0 1 1-4.5 16l-3.6.9.9-3.5A8.6 8.6 0 0 1 12 3.3Z" />
        <path d="M8.1 7c-.6 0-1.5 1.2-1.5 2.5 0 2.6 4.1 7.2 8 7.4 1.6 0 2.9-1.1 2.9-2.5 0-.3-2.6-1.6-2.9-1.5-.4.1-1 1.3-1.3 1.3-.7 0-3.2-1.8-3.8-3.2-.1-.4 1-1.1 1-1.5L9.4 7.2c-.1-.3-1-.2-1.3-.2Z" />
      </svg>
      <span>Consultar por WhatsApp</span>
    </>
  )

  if (disabled || !number) {
    return (
      <>
        <button className={className} disabled>{label}</button>
        {!number && !disabled && variant !== 'compact' && (
          <p role="status">La consulta por WhatsApp todavía no está disponible.</p>
        )}
      </>
    )
  }

  return (
    <a className={className} href={`https://wa.me/${number}?text=${encodeURIComponent(message)}`}
      target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  )
}
