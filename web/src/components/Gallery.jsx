import { useState } from 'react'
import Photo from './Photo'

export default function Gallery({ fotos, nombre }) {
  const [index, setIndex] = useState(0)
  const ordered = [...fotos].sort((a, b) => a.orden - b.orden)
  const foto = ordered[index]

  if (!foto) return <Photo description="Todavía no hay fotos de esta cabaña." />

  return (
    <section className="gallery" aria-label="Galería de fotos">
      <Photo key={foto.id} foto={foto} description={nombre || "Foto de la cabaña"} />
      {ordered.length > 1 && (
        <div className="gallery-controls">
          <button className="round" type="button" aria-label="Foto anterior"
            onClick={() => setIndex((index + ordered.length - 1) % ordered.length)}>
            ←
          </button>
          <span aria-live="polite" aria-atomic="true">Foto {index + 1} de {ordered.length}</span>
          <button className="round" type="button" aria-label="Foto siguiente"
            onClick={() => setIndex((index + 1) % ordered.length)}>
            →
          </button>
        </div>
      )}
    </section>
  )
}
