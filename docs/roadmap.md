# Roadmap

Cada tarea es un PR. Para tomarla, poné tu nombre en **Quién** en tu rama: `Claude`, `Codex` o `Facu`.
Las tareas del mismo bloque se pueden hacer en paralelo; un bloque espera al anterior.

Estados: ⬜ libre · 🟡 en curso · ✅ mergeada

> **Alcance (actualizado):** web de disponibilidad de *Pedacito de Pueblo* (dos lugares: Rancho del río y
> Chacra). Sin precios y sin reserva desde la web: el cliente mira los días libres y consulta por WhatsApp.
> Los dueños marcan las reservas desde el panel.

## Bloque 0: base
| # | Tarea | Área | Quién | Estado |
|---|---|---|---|---|
| 0.1 | AGENTS.md, contrato de la API, roadmap, `.gitignore`, `.env.example` | docs | Claude | ✅ |
| 0.2 | Reorientar docs al alcance nuevo (lugares, sin precios, solo WhatsApp) | docs | Claude | ✅ |
| 0.3 | `docs/DESIGN.md`: paleta, tipografías, espaciados y componentes, a partir de la maqueta aprobada | docs | Claude | 🟡 |

## Bloque 1: esqueletos
| # | Tarea | Área | Quién | Estado |
|---|---|---|---|---|
| 1.1 | Esqueleto de la API: Express, conexión a Mongo, errores, CORS, helmet, limiters, ESLint y Jest | api | Claude | ✅ |
| 1.2 | Esqueleto del front: Vite + React, Router, Redux, `api.config.js`, `errors.js`, ESLint | web | Codex | ✅ |

## Bloque 2: lo público (en paralelo)
| # | Tarea | Área | Quién | Estado |
|---|---|---|---|---|
| 2.1 | Modelos base Cabaña y Reserva, `GET /cabanas`, `GET /cabanas/:slug`, seed | api | Claude | ✅ |
| 2.2 | Adaptar al alcance nuevo: modelo `Lugar`, sacar precios, `GET /lugares`, `GET /lugares/:slug`, `GET /cabanas/:id/disponibilidad`, service de solapamiento, seed de Pedacito de Pueblo y tests | api | Claude | ✅ |
| 2.3 | Home, página de cada lugar y detalle de cabaña con galería, con datos mock (`src/mocks/`) con la forma del contrato | web | Codex | ✅ |
| 2.4 | Calendario de disponibilidad con selección de fechas y botón "Consultar por WhatsApp" con el mensaje ya armado | web | Codex | 🟡 |
| 2.5 | Aplicar `docs/DESIGN.md` a la web pública: variables en `styles.css`, tipografías, header, hero, tarjetas, calendario, "Cómo reservar" y footer; revisar a 375, 768 y 1280px | web | Codex | ⬜ |

## Bloque 3: admin (en paralelo)
| # | Tarea | Área | Quién | Estado |
|---|---|---|---|---|
| 3.1 | Login, `GET /users/me`, script para crear los usuarios admin | api | Claude | 🟡 |
| 3.2 | Endpoints `/admin/reservas` (listar, marcar reserva o bloqueo con transacción, editar, cancelar) | api | Claude | ✅ |
| 3.3 | Endpoints `/admin/lugares` y `/admin/cabanas` y subida de fotos a Cloudinary | api | Claude | ✅ |
| 3.4 | Panel admin mobile: login, agenda por cabaña, detalle y cancelar | web | Codex | 🟡 |
| 3.5 | Panel admin: "Marcar reserva", bloqueo de fechas y gestión de lugares, cabañas y fotos | web | Codex | 🟡 |
| 3.6 | Prueba real de la API contra Atlas y Cloudinary (`npm run probar`): sesión, reservas, doble carga y fotos | api | Claude | ✅ |

## Bloque 4: salida
| # | Tarea | Área | Quién | Estado |
|---|---|---|---|---|
| 4.1 | Conectar el front a la API real, sacar los mocks y probar todo el flujo | web | Codex | ⬜ |
| 4.2 | SEO y velocidad: prerender de las páginas públicas, título y descripción por página, JSON-LD, `sitemap.xml`, `robots.txt` e imágenes optimizadas (ver `AGENTS.md`) | web | Codex | ⬜ |
| 4.3 | Deploy hook: al editar lugares, cabañas o fotos, la API avisa a Vercel para regenerar las páginas | api | Claude | 🟡 |
| 4.4 | Deploy: Vercel (web), Render (api), Atlas y dominio | — | Facu | ⬜ |
| 4.5 | Google Business Profile de Pedacito de Pueblo (lo crean los dueños) y alta en Google Search Console | — | Facu y los dueños | ⬜ |

## Después (si lo piden)
- Pedido de reserva desde la web, con aviso por email o WhatsApp a los dueños.
- Precios por temporada.
- Aviso automático por WhatsApp (WhatsApp Cloud API).

## Pendiente de los dueños
- [ ] Fotos de cada lugar y de cada cabaña: horizontales, con luz de día, interiores y exteriores
- [ ] Descripción y ubicación de cada lugar (la Chacra todavía falta detallarla)
- [ ] Nombre, capacidad, dormitorios, baños y servicios de cada cabaña
- [ ] Número de WhatsApp único para los dos lugares
- [ ] Quiénes van a cargar reservas (cuántos usuarios admin) y sus emails
- [ ] ¿Quieren dominio propio?
- [ ] Texto real de cada lugar y de cada cabaña que mencione San Gregorio de Polanco (qué hay cerca, cómo llegar, mejores épocas): es lo que más ayuda en Google
