# Roadmap

Cada tarea es un PR. Para tomarla, poné tu nombre en **Quién** en tu rama: `Claude`, `Codex` o `Facu`.
Las tareas del mismo bloque se pueden hacer en paralelo; un bloque espera al anterior.

Estados: ⬜ libre · 🟡 en curso · ✅ mergeada

## Bloque 0: base
| # | Tarea | Área | Quién | Estado |
|---|---|---|---|---|
| 0.1 | AGENTS.md, contrato de la API, roadmap, `.gitignore`, `.env.example` | docs | Claude | ✅ |
| 0.2 | `docs/DESIGN.md`: paleta, tipografías, espaciados y componentes, más una maqueta de la home | docs | Claude | ⬜ |

## Bloque 1: esqueletos (en paralelo)
| # | Tarea | Área | Quién | Estado |
|---|---|---|---|---|
| 1.1 | Esqueleto de la API: Express, conexión a Mongo, manejo de errores, CORS, helmet, limiters, ESLint y Jest | api | Claude | ⬜ |
| 1.2 | Esqueleto del front: Vite + React, Router, Redux, `api.config.js`, `errors.js`, ESLint y variables de `DESIGN.md` en `styles.css` | web | Codex | 🟡 |

## Bloque 2: lo público (en paralelo)
| # | Tarea | Área | Quién | Estado |
|---|---|---|---|---|
| 2.1 | Modelos Cabaña y Reserva, `GET /cabanas`, `GET /cabanas/:slug` y seed con cabañas de ejemplo | api | Claude | ⬜ |
| 2.2 | Disponibilidad y `POST /reservas` con transacción, solapamiento y tests | api | Claude | ⬜ |
| 2.3 | Home, listado y detalle de cabaña con galería, usando datos mock con la forma del contrato | web | Codex | ⬜ |
| 2.4 | Calendario de disponibilidad, formulario de reserva y pantalla de "solicitud enviada" | web | Codex | ⬜ |

## Bloque 3: admin (en paralelo)
| # | Tarea | Área | Quién | Estado |
|---|---|---|---|---|
| 3.1 | Login, `GET /users/me`, script para crear el admin | api | Claude | ⬜ |
| 3.2 | Endpoints `/admin/reservas` (listar, cargar manual, bloquear, confirmar, rechazar, cancelar, editar) | api | Claude | ⬜ |
| 3.3 | Endpoints `/admin/cabanas` y subida de fotos a Cloudinary | api | Claude | ⬜ |
| 3.4 | Panel admin mobile: login, agenda de reservas, detalle y acciones | web | Codex | ⬜ |
| 3.5 | Panel admin: "Nueva reserva" (WhatsApp/teléfono), bloqueo de fechas y gestión de cabañas y fotos | web | Codex | ⬜ |

## Bloque 4: avisos y salida
| # | Tarea | Área | Quién | Estado |
|---|---|---|---|---|
| 4.1 | Email a los dueños por cada solicitud nueva, y al cliente al recibirla y al confirmarla | api | Claude | ⬜ |
| 4.2 | Conectar el front a la API real, sacar los mocks y probar todo el flujo | web | Codex | ⬜ |
| 4.3 | Deploy: Vercel (web), Render (api), Atlas y dominio | — | Facu | ⬜ |

## Después
- Aviso por WhatsApp (WhatsApp Cloud API).
- Seña online con Mercado Pago, si los dueños la quieren.
- Precios por temporada y mínimo de noches.
- Vencimiento automático de las solicitudes pendientes.

## Pendiente de los dueños
- [ ] Fotos de cada cabaña: horizontales, con luz de día, interiores y exteriores
- [ ] Nombre, capacidad, dormitorios, baños, servicios y precio de cada una
- [ ] Número de WhatsApp y email para los avisos
- [ ] ¿Seña online o pago por fuera?
- [ ] ¿Cuánto tiempo esperan para confirmar una solicitud?
- [ ] Nombre del complejo y si quieren dominio propio
