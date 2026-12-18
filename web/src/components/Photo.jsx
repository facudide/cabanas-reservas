import { useState } from 'react'

export default function Photo({ foto, description }) {
  const [failed, setFailed] = useState(false)

  return (
    <div className="photo">
      {foto && !failed ? (
        <img src={foto.url} alt={foto.alt} width="800" height="600" loading="lazy"
          onError={() => setFailed(true)} />
      ) : <span>{foto?.alt || description}</span>}
    </div>
  )
}
