export default function Features({ cabana }) {
  const { capacidad, dormitorios, banos } = cabana

  return (
    <p className="features">
      {capacidad} {capacidad === 1 ? 'persona' : 'personas'} · {' '}
      {dormitorios} {dormitorios === 1 ? 'dormitorio' : 'dormitorios'} · {' '}
      {banos} {banos === 1 ? 'baño' : 'baños'}
    </p>
  )
}
