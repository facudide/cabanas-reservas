import sauce from './fotos/sauce.webp'
import sala from './fotos/sala.webp'
import orilla from './fotos/orilla.webp'
import dormitorio from './fotos/dormitorio.webp'
import casona from './fotos/casona.webp'
import comedor from './fotos/comedor.webp'
import pradera from './fotos/pradera.webp'
import cuarto from './fotos/cuarto.webp'

const rancho = {
  id: '665a00000000000000000001',
  slug: 'rancho-del-rio',
  nombre: 'Rancho del río',
}

const chacra = {
  id: '665a00000000000000000002',
  slug: 'chacra',
  nombre: 'Chacra',
}

const lugares = [
  {
    ...rancho,
    descripcionCorta: 'Cabañas a orillas del río, a la sombra de los sauces.',
    descripcion: 'Pasá la tarde junto al agua, caminá por la orilla o descansá bajo los sauces. Las dos cabañas tienen acceso al río.',
    ubicacion: 'A orillas del río, a 5 minutos del pueblo.',
    fotos: [
      { id: 'r1', url: sauce, alt: 'Cabaña entre los árboles a orillas del río', orden: 0 },
    ],
    orden: 0,
    activo: true,
  },
  {
    ...chacra,
    descripcionCorta: 'Cabañas de campo entre praderas y eucaliptos.',
    descripcion: 'Disfrutá del campo a tu ritmo. Hay senderos para caminar entre los árboles y galerías para tomar mate al atardecer.',
    ubicacion: 'Por el camino rural, a 10 minutos del pueblo.',
    fotos: [
      { id: 'c1', url: casona, alt: 'Casa de campo rodeada de praderas', orden: 0 },
    ],
    orden: 1,
    activo: true,
  },
]

const cabanas = [
  {
    id: '665f00000000000000000001',
    slug: 'cabana-del-sauce',
    lugar: rancho,
    nombre: 'Cabaña del Sauce',
    descripcionCorta: 'Frente al río, con un muelle de madera.',
    descripcion: 'Desde la galería se ve el río entre los sauces. La sala y la cocina comparten un ambiente y los dos dormitorios dan al jardín.',
    capacidad: 4,
    dormitorios: 2,
    banos: 1,
    servicios: ['wifi', 'parrillero', 'aire acondicionado'],
    fotos: [
      { id: 's1', url: sauce, alt: 'Cabaña del Sauce vista desde el río', orden: 0 },
      { id: 's2', url: sala, alt: 'Sala de estar con vista al río', orden: 1 },
    ],
    activa: true,
  },
  {
    id: '665f00000000000000000002',
    slug: 'la-orilla',
    lugar: rancho,
    nombre: 'La Orilla',
    descripcionCorta: 'Un rincón para dos junto al agua.',
    descripcion: 'Una cabaña para dos con dormitorio doble y cocina integrada. El deck de madera da a un sendero que baja a la orilla.',
    capacidad: 2,
    dormitorios: 1,
    banos: 1,
    servicios: ['wifi', 'parrillero', 'hamaca paraguaya'],
    fotos: [
      { id: 'o1', url: orilla, alt: 'Galería de madera de La Orilla', orden: 0 },
      { id: 'o2', url: dormitorio, alt: 'Dormitorio doble de La Orilla', orden: 1 },
    ],
    activa: true,
  },
  {
    id: '665f00000000000000000003',
    slug: 'la-casona',
    lugar: chacra,
    nombre: 'La Casona',
    descripcionCorta: 'Una casa amplia para venir en familia.',
    descripcion: 'La mesa del comedor reúne a toda la familia. Afuera hay una galería techada y espacio para jugar a la sombra de los árboles.',
    capacidad: 6,
    dormitorios: 3,
    banos: 2,
    servicios: ['wifi', 'parrillero', 'cochera', 'aire acondicionado'],
    fotos: [
      { id: 'c2', url: casona, alt: 'La Casona y su galería frente al campo', orden: 0 },
      { id: 'c3', url: comedor, alt: 'Comedor de La Casona', orden: 1 },
    ],
    activa: true,
  },
  {
    id: '665f00000000000000000004',
    slug: 'la-pradera',
    lugar: chacra,
    nombre: 'La Pradera',
    descripcionCorta: 'Una cabaña de madera con vista al campo.',
    descripcion: 'Al final del camino, la cabaña tiene un dormitorio doble y una cocina pequeña. Desde el porche podés ver cómo cae el sol sobre la pradera.',
    capacidad: 2,
    dormitorios: 1,
    banos: 1,
    servicios: ['parrillero', 'cochera', 'cocina equipada'],
    fotos: [
      { id: 'p1', url: pradera, alt: 'Cabaña de madera en la pradera', orden: 0 },
      { id: 'p2', url: cuarto, alt: 'Dormitorio de La Pradera', orden: 1 },
    ],
    activa: true,
  },
]

export function getLugares() {
  const items = lugares.filter((lugar) => lugar.activo).sort((a, b) => a.orden - b.orden)
  return { message: 'Lugares encontrados', items }
}

export function getLugar(slug) {
  const lugar = lugares.find((item) => item.activo && item.slug === slug)
  if (!lugar) return { message: 'Lugar no encontrado' }

  return {
    message: 'Lugar encontrado',
    lugar,
    cabanas: cabanas
      .filter((item) => item.activa && item.lugar.id === lugar.id)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  }
}

export function getCabana(slug) {
  const cabana = cabanas.find((item) => item.activa && item.slug === slug)
  if (!cabana) return { message: 'Cabaña no encontrada' }

  return { message: 'Cabaña encontrada', cabana }
}
