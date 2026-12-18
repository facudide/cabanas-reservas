# Contrato de la API (v1)

Base: `/api/v1`. Todo es JSON.

**Cómo funciona el producto:** la web es una vidriera. Los clientes ven los lugares, las cabañas y
qué días están libres u ocupados, y para reservar escriben por WhatsApp. **Nadie reserva desde la web.**
Los dueños marcan las reservas desde el panel de admin. No hay precios.

**Convenciones**
- Los errores responden `{ message }` con el status que corresponda: 400 validación, 401 sin token,
  403 sin permiso, 404 no existe, 409 fechas ocupadas, 429 demasiadas solicitudes.
- Las fechas van en formato `YYYY-MM-DD`. `desde` es el día de entrada y `hasta` el de salida
  (la noche de `hasta` no se cuenta).
- Los listados paginados reciben `?page=1&limit=20` (`limit` máximo 50) y devuelven
  `{ message, items, totalPages, currentPage }`.
- Las rutas marcadas **[admin]** llevan el header `Authorization: Bearer <token>` y el rol `admin`.
- El número de WhatsApp de contacto **no** viene de la API: el front lo toma de `VITE_WHATSAPP_NUMBER`.

---

## Modelos

### Lugar
Pedacito de Pueblo se divide en dos lugares: el Rancho del río y la Chacra.
```json
{
  "id": "665a...",
  "slug": "rancho-del-rio",
  "nombre": "Rancho del río",
  "descripcionCorta": "Cabañas a orillas del río",
  "descripcion": "Texto largo...",
  "ubicacion": "Texto libre con cómo llegar",
  "fotos": [{ "id": "f1", "url": "https://res.cloudinary.com/...", "alt": "El río al atardecer", "orden": 0 }],
  "orden": 0,
  "activo": true
}
```

### Cabaña
Pertenece a un lugar. **No tiene precio.**
```json
{
  "id": "665f...",
  "slug": "cabana-del-sauce",
  "lugar": { "id": "665a...", "slug": "rancho-del-rio", "nombre": "Rancho del río" },
  "nombre": "Cabaña del Sauce",
  "descripcionCorta": "Para 4, frente al río",
  "descripcion": "Texto largo...",
  "capacidad": 4,
  "dormitorios": 2,
  "banos": 1,
  "servicios": ["wifi", "parrillero", "aire acondicionado"],
  "fotos": [{ "id": "f1", "url": "https://res.cloudinary.com/...", "alt": "Frente de la cabaña", "orden": 0 }],
  "activa": true
}
```
El `slug` de la cabaña es único en toda la web.

### Reserva
Solo la cargan los dueños. Una reserva ocupa las noches de `desde` a `hasta` (sin contar `hasta`).
```json
{
  "id": "6660...",
  "cabana": { "id": "665f...", "nombre": "Cabaña del Sauce", "slug": "cabana-del-sauce", "lugar": "Rancho del río" },
  "tipo": "reserva",
  "desde": "2027-01-10",
  "hasta": "2027-01-14",
  "noches": 4,
  "estado": "activa",
  "cliente": { "nombre": "Ana Pérez", "telefono": "+59899123456" },
  "huespedes": 3,
  "notas": "Llegan tarde, tipo 22 h",
  "createdAt": "2026-12-16T18:00:00.000Z"
}
```
- `tipo`: `"reserva"` (de un cliente) o `"bloqueo"` (mantenimiento, uso propio: sin cliente).
- `estado`: `"activa"` o `"cancelada"`. Una cancelada libera las fechas.
- `cliente` (con `nombre` y `telefono`) y `huespedes` son opcionales: a veces los dueños solo quieren marcar el día.

---

## Público

### `GET /lugares`
Lugares activos, ordenados por `orden`. No incluye las cabañas.
→ `200 { message, items: [Lugar] }`

### `GET /lugares/:slug`
El lugar con sus cabañas activas (ordenadas por `nombre`).
→ `200 { message, lugar: Lugar, cabanas: [Cabaña] }` · `404` si no existe o no está activo.

### `GET /cabanas/:slug`
→ `200 { message, cabana: Cabaña }` · `404` si no existe o no está activa.

### `GET /cabanas/:id/disponibilidad?desde=YYYY-MM-DD&hasta=YYYY-MM-DD`
Rangos ocupados que tocan esa ventana (máximo 12 meses). **Nunca devuelve datos de clientes**:
solo fechas. Une en un solo rango las reservas y bloqueos activos, para que el calendario no
muestre de qué se trata.
→ `200 { message, ocupado: [{ "desde": "2027-01-10", "hasta": "2027-01-14" }] }`

> `GET /cabanas` (listado plano) existe desde la tarea 2.1; el front usa `GET /lugares/:slug`.

---

## Auth

### `POST /auth/login`  · limiter: `authLimiter`
`{ "email": "...", "password": "..." }` → `200 { message, token, user }`

### `GET /users/me`  [admin]
→ `200 { message, user }` (siempre pasa por `formatUser`: `{ id, nombre, email, role }`)

---

## Admin: reservas

### `GET /admin/reservas?cabanaId=&lugarId=&estado=&desde=&hasta=&page=&limit=`  [admin]
Paginado y ordenado por `desde`, de la más próxima a la más lejana. Incluye datos del cliente.
Por defecto trae solo las `activa`.

### `GET /admin/reservas/:id`  [admin]
→ `200 { message, reserva: Reserva }`

### `POST /admin/reservas`  [admin]
Marca una reserva o un bloqueo.
```json
{
  "tipo": "reserva",
  "cabanaId": "665f...",
  "desde": "2027-01-10",
  "hasta": "2027-01-14",
  "cliente": { "nombre": "Ana Pérez", "telefono": "+59899123456" },
  "huespedes": 3,
  "notas": "opcional, máx. 500"
}
```
Reglas: `hasta > desde`, `cliente` y `huespedes` opcionales (sin `cliente` en un `bloqueo`).
→ `201 { message, reserva }` · `409 { message: "Esas fechas ya están ocupadas" }`

### `PATCH /admin/reservas/:id`  [admin]
Edita fechas, cliente, huéspedes o notas. Si cambian las fechas, vuelve a validar el solapamiento (`409`).
→ `200 { message, reserva }`

### `PATCH /admin/reservas/:id/cancelar`  [admin]
De `activa` a `cancelada`; libera las fechas. Cancelar una ya cancelada responde `400`.
→ `200 { message, reserva }`

---

## Admin: lugares y cabañas

Todas son [admin]. Los lugares y las cabañas no se borran: se desactivan, para no perder el historial de reservas.

| Método | Ruta | Qué hace |
|---|---|---|
| `GET` | `/admin/lugares` | Lista todos, activos e inactivos → `{ message, items: [Lugar] }` |
| `POST` | `/admin/lugares` | Crea un lugar → `201 { message, lugar }` |
| `PATCH` | `/admin/lugares/:id` | Edita textos u orden, o lo activa/desactiva (`activo`) |
| `POST` | `/admin/lugares/:id/fotos` | Sube fotos (ver abajo) |
| `PATCH` | `/admin/lugares/:id/fotos/orden` | `{ "orden": ["f3", "f1", "f2"] }` |
| `PATCH` | `/admin/lugares/:id/fotos/:fotoId` | `{ "alt": "El río al atardecer" }` |
| `DELETE` | `/admin/lugares/:id/fotos/:fotoId` | Borra la foto, también de Cloudinary |
| `GET` | `/admin/cabanas?lugarId=` | Lista todas, activas e inactivas → `{ message, items: [Cabaña] }` |
| `POST` | `/admin/cabanas` | Crea una cabaña (`lugarId` obligatorio) → `201 { message, cabana }` |
| `PATCH` | `/admin/cabanas/:id` | Edita datos o la activa/desactiva (`activa`) |
| `POST` | `/admin/cabanas/:id/fotos` | Sube fotos (ver abajo) |
| `PATCH` | `/admin/cabanas/:id/fotos/orden` | `{ "orden": ["f3", "f1", "f2"] }` |
| `PATCH` | `/admin/cabanas/:id/fotos/:fotoId` | `{ "alt": "Frente de la cabaña" }` |
| `DELETE` | `/admin/cabanas/:id/fotos/:fotoId` | Borra la foto, también de Cloudinary |

**Campos que se mandan** (en el `PATCH` va cualquiera de ellos, pero al menos uno):
- Lugar: `nombre` (obligatorio al crear, máx. 100), `descripcionCorta` (máx. 160, es la descripción que ve Google),
  `descripcion` (máx. 5000), `ubicacion` (máx. 500), `orden` (entero, 0 o más) y, solo en el `PATCH`, `activo`.
- Cabaña: `lugarId` (solo al crear; una cabaña no cambia de lugar), `nombre` (obligatorio al crear, máx. 100),
  `descripcionCorta` (máx. 160), `descripcion` (máx. 5000), `capacidad` (1 a 50, obligatoria al crear),
  `dormitorios` y `banos` (0 a 20), `servicios` (hasta 30 textos de máx. 40) y, solo en el `PATCH`, `activa`.

**Slug:** sale del `nombre` al crear (sin tildes, en minúsculas y con guiones) y **no cambia después**, para no romper
las URLs que ya indexó Google. El de la cabaña es único en toda la web: si ya existe, se agrega `-2`, `-3`...

**Fotos:**
- Subida: multipart, campo `fotos`, máx. 10 por pedido, JPG/PNG/WebP de hasta 8 MB · `uploadLimiter`.
  Quedan al final del orden, con el `alt` igual al nombre del lugar o de la cabaña (se puede cambiar con el `PATCH` de la foto).
- Orden: `orden` tiene que traer **todos** los ids de las fotos y ninguno de más; si no, `400`.
- `url` es la dirección de Cloudinary sin transformaciones: el front agrega `f_auto,q_auto` y el ancho.
- Las respuestas son `{ message, lugar }` o `{ message, cabana }`, con las fotos ya ordenadas.
