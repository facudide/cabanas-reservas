import Card from '../components/Card'
import { getLugares } from '../mocks/catalogo'

export default function Home() {
  const { items } = getLugares()

  return (
    <>
      <header className="intro">
        <h1>Elegí tu lugar</h1>
        <p>Conocé nuestras cabañas junto al río y en el campo.</p>
      </header>
      <div className="cards">
        {items.map((lugar) => (
          <Card key={lugar.id} item={lugar} to={`/lugares/${lugar.slug}`} />
        ))}
      </div>
    </>
  )
}
