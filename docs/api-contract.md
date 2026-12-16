# Contrato de la API (v1)

Base: `/api/v1`. Todo es JSON.

**Convenciones**
- Los errores responden `{ message }` con el status que corresponda: 400 validación, 401 sin token,
  403 sin permiso, 404 no existe, 409 fechas ocupadas, 429 demasiadas solicitudes.
- Las fechas van en formato `YYYY-MM-DD`. `desde` es el día de entrada y `hasta` el de salida
  (la noche de `hasta` no se cuenta).
- Los listados paginados reciben `?page=1&limit=20` (`limit` máximo 50) y devuelven
  `{ message, items, totalPages, currentPage }`.
- Las rutas marcadas **[admin]** llevan el header `Authorization: Bearer <token>` y el rol `admin`.

---

## Modelos

### Cabaña
```json
{
  "id": "665f...",
  "slug": "rancho-del-arroyo",
  "nombre": "Rancho del Arroyo",
  "descripcionCorta": "Para 4, a 200 m de la playa",
  "descripcion": "Texto largo...",
  "capacidad": 4,
  "dormitorios": 2,
  "banos": 1,
  "precioNoche": 3500,
  "moneda": "UYU",
  "servicios": ["wifi", "parrillero", "aire acondicionado", "cochera"],
  "fotos": [{ "id": "f1", "url": "https://res.cloudinary.com/...", "alt": "Fachada al atardecer", "orden": 0 }],
  "activa": true
}
```

### Reserva
```json
{
  "id": "6660...",
  "codigo": "RA-7K3P",
  "cabana": { "id": "665f...", "nombre": "Rancho del Arroyo", "slug": "rancho-del-arroyo" },
  "tipo": "reserva",
  "desde": "2027-01-10",
  "hasta": "2027-01-14",
  "noches": 4,
  "huespedes": 3,
  "cliente": { "nombre": "Ana Pérez", "telefono": "+59899123456", "email": "ana@mail.com" },
  "origen": "web",
  "estado": "pendiente",
  "precioTotal": 14000,
  "notas": "Llegan tarde, tipo 22 h",
  "createdAt": "2026-12-16T18:00:00.000Z"
}
```
- `tipo`: `"reserva"` o `"bloqueo"`. Un bloqueo (mantenimiento, uso propio) no tiene cliente.
- `origen`: `"web"`, `"whatsapp"`, `"telefono"` o `"otro"`.
- `estado`: `"pendiente"`, `"confirmada"`, `"rechazada"` o `"cancelada"`.

---

## Público

### `GET /cabanas`
Cabañas activas, ordenadas por `nombre`.
→ `200 { message, items: [Cabaña] }`

### `GET /cabanas/:slug`
→ `200 { message, cabana: Cabaña }` · `404` si no existe o no está activa.

### `GET /cabanas/:id/disponibilidad?desde=YYYY-MM-DD&hasta=YYYY-MM-DD`
Rangos ocupados entre esas fechas (máximo 12 meses). No devuelve datos de clientes.
→ `200 { message, ocupado: [{ "desde": "2027-01-10", "hasta": "2027-01-14" }] }`

### `POST /reservas`  · limiter: `reservaLimiter`
Crea una **solicitud** (`estado: "pendiente"`, `origen: "web"`) y avisa a los dueños.
```json
{
  "cabanaId": "665f...",
  "desde": "2027-01-10",
  "hasta": "2027-01-14",
  "huespedes": 3,
  "cliente": { "nombre": "Ana Pérez", "telefono": "+59899123456", "email": "ana@mail.com" },
  "notas": "opcional, máx. 500"
}
```
Reglas: `desde` desde hoy en adelante, `hasta > desde`, `huespedes` entre 1 y la `capacidad`.
→ `201 { message, reserva: { codigo, cabana, desde, hasta, noches, precioTotal, estado } }`
· `409 { message: "Esas fechas ya no están disponibles" }`

> **A definir con los dueños:** si se cobra una seña online (por ejemplo con Mercado Pago) y
> cuánto dura una solicitud `pendiente` sin confirmar antes de liberar las fechas.

---

## Auth

### `POST /auth/login`  · limiter: `authLimiter`
`{ "email": "...", "password": "..." }` → `200 { message, token, user }`

### `GET /users/me`  [admin]
→ `200 { message, user }` (siempre pasa por `formatUser`: `{ id, nombre, email, role }`)

---

## Admin: reservas

### `GET /admin/reservas?estado=&cabanaId=&desde=&hasta=&page=&limit=`  [admin]
Paginado y ordenado por `desde`, de la más próxima a la más lejana. Incluye datos del cliente.

### `GET /admin/reservas/:id`  [admin]
→ `200 { message, reserva: Reserva }`

### `POST /admin/reservas`  [admin]
Carga manual, por ejemplo de una reserva que llegó por WhatsApp. Se crea directo como `confirmada`.
Mismo body que `POST /reservas` más `origen` (`whatsapp` | `telefono` | `otro`); `email` es opcional.
También sirve para bloquear fechas: `{ "tipo": "bloqueo", "cabanaId", "desde", "hasta", "notas" }`.
→ `201 { message, reserva }` · `409` si choca.

### `PATCH /admin/reservas/:id/confirmar`  [admin]
De `pendiente` a `confirmada`.

### `PATCH /admin/reservas/:id/rechazar`  [admin]
De `pendiente` a `rechazada`. Body opcional: `{ "motivo": "..." }`.

### `PATCH /admin/reservas/:id/cancelar`  [admin]
De `pendiente` o `confirmada` a `cancelada`. Libera las fechas.

### `PATCH /admin/reservas/:id`  [admin]
Edita fechas, huéspedes, datos del cliente o notas. Si cambian las fechas, vuelve a validar el solapamiento (`409`).

Todas responden `200 { message, reserva }`. Un cambio de estado que no corresponde responde `400`.

---

## Admin: cabañas

| Método | Ruta | Qué hace |
|---|---|---|
| `GET` | `/admin/cabanas` | Lista todas, activas e inactivas |
| `POST` | `/admin/cabanas` | Crea una cabaña |
| `PATCH` | `/admin/cabanas/:id` | Edita datos o la activa/desactiva (`activa`) |
| `POST` | `/admin/cabanas/:id/fotos` | Sube fotos (multipart, campo `fotos`, máx. 10, JPG/PNG/WebP de hasta 8 MB) · `uploadLimiter` |
| `PATCH` | `/admin/cabanas/:id/fotos/orden` | `{ "orden": ["f3", "f1", "f2"] }` |
| `DELETE` | `/admin/cabanas/:id/fotos/:fotoId` | Borra la foto, también de Cloudinary |

Todas son [admin] y responden `{ message, cabana }`. Las cabañas no se borran: se desactivan,
para no perder el historial de reservas.
