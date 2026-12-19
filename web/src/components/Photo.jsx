import { useState } from 'react'

export default function Photo({ foto, description, portada = false }) {
  const [failed, setFailed] = useState(false)
  const width = portada ? 1600 : 800
  const image = foto && !failed && (
    <img src={foto.url.replace('/upload/', `/upload/f_auto,q_auto,w_${width}/`)}
      alt={foto.alt || description} width={width} height={portada ? 900 : 600}
      loading={portada ? 'eager' : 'lazy'} fetchPriority={portada ? 'high' : undefined}
      onError={() => setFailed(true)} />
  )

  if (portada) return image
  return <div className="photo">{image || <span>{foto?.alt || description}</span>}</div>
}
