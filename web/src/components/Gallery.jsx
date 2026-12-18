import { useState } from 'react'

export default function Gallery({ fotos }) {
  const [index, setIndex] = useState(0)
  const ordered = [...fotos].sort((a, b) => a.orden - b.orden)
  const foto = ordered[index]

  if (!foto) return <p>Todavía no hay fotos de esta cabaña.</p>

  return (
    <section className="gallery" aria-label="Galería de fotos">
      <img className="gallery-photo" src={foto.url} alt={foto.alt} />
      {ordered.length > 1 && (
        <div className="gallery-controls">
          <button type="button" aria-label="Foto anterior"
            onClick={() => setIndex((index + ordered.length - 1) % ordered.length)}>
            ←
          </button>
          <span aria-live="polite" aria-atomic="true">Foto {index + 1} de {ordered.length}</span>
          <button type="button" aria-label="Foto siguiente"
            onClick={() => setIndex((index + 1) % ordered.length)}>
            →
          </button>
        </div>
      )}
    </section>
  )
}
