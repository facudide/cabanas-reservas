# Cabañas Reservas: guía para agentes (Claude y Codex)

Web de reservas para las cabañas de alquiler de una familia en un pueblo turístico de Uruguay.
Los clientes reservan desde la web y los dueños gestionan todo desde el celular, incluidas
las reservas que les llegan por WhatsApp.

Este archivo lo leen **Codex** (`AGENTS.md`) y **Claude** (`CLAUDE.md` lo importa).
Si cambiás una convención, cambiala acá y en ningún otro lado.

## Cómo trabajamos en paralelo

- Nunca se commitea directo a `main`: todo entra por pull request y Facu revisa y mergea.
- Ramas: `claude/<tema>` o `codex/<tema>`, por ejemplo `codex/pagina-cabanas`.
- Cada PR toca **una sola área** (`api/` o `web/`) y una sola tarea de `docs/roadmap.md`.
  Si una tarea necesita tocar las dos, se parte en dos PRs.
- `docs/api-contract.md` es la fuente de verdad entre front y back. Si hay que cambiarlo,
  primero va un PR que cambia **solo el contrato**; front y back se adaptan después.
- Antes de empezar una tarea, marcala en `docs/roadmap.md` con tu nombre en la misma rama.
- Commits chicos, en español, en imperativo: `Agrega validación de solapamiento`.

## Estructura

```
api/   Node + Express + Mongoose + Joi (MongoDB Atlas, Cloudinary, email)
web/   React + Vite + Redux Toolkit + React Router + react-hook-form
docs/  contrato de la API, roadmap y diseño
```

## Estilo general

- Antes de escribir algo, leé un archivo parecido del proyecto y copiá su forma.
- Al corregir, cambiá solo lo que está mal: no reorganices, no renombres y no agregues helpers nuevos.
- Comentarios en español rioplatense, cortos y explicando el porqué.
- Los textos que ve el usuario van en español de Uruguay, con voseo ("Elegí tus fechas").

## Backend (`api/`)

Estructura `src/v1/`: routes -> middlewares -> controllers -> services -> models.
Los validators Joi van en `src/v1/validators/`.

**Services**: tienen la lógica y tiran errores así, sin clases ni helpers:

```js
const error = new Error("Cabaña no encontrada");
error.status = 404;
throw error;
```

- Nombres `algoService`. Validan los ids con `isValidObjectId`.
- La paginación usa `limit` (máximo 50) y `page`, y devuelve `{ items, totalPages, currentPage }`.

**Controllers**:
- Firma `async (req, res, next)` con `try { ... } catch (error) { next(error); }`.
- Leen el body de `req.validatedBody` (lo deja `validateBodyMiddleware`) y el usuario de `req.user.id` / `req.user.role`.
- Responden `{ message, ...datos }`.
- Un usuario siempre sale por `formatUser(user)`, nunca el documento entero.

**Routes**:
- Usan `express.Router({ mergeParams: true })`.
- El orden es: limiter (si aplica), `authorizeRoles(["admin"])`, `validateBodyMiddleware(schema)` y por último el controller.
- Las rutas públicas van antes de `authenticateToken`.

**Validators Joi**: un schema exportado por caso (`crearReservaSchema`, `loginSchema`...), con `.messages({...})` en español para cada regla.

**Rate limit**: los limiters van en `rateLimiter.middleware.js`, que tiene `authLimiter`, `reservaLimiter` y `uploadLimiter`.

**Config**: los secretos siempre por `process.env`, y cada variable nueva va también a `api/.env.example`.

### Reglas de negocio que no se negocian

1. **Fechas**: `desde` es el día de entrada y `hasta` el de salida. La noche de `hasta` no se cuenta,
   así que una reserva puede salir el mismo día que entra la siguiente. Se guardan como fecha
   sin hora (medianoche UTC).
2. **Solapamiento**: una reserva choca con otra de la misma cabaña si
   `nueva.desde < existente.hasta && nueva.hasta > existente.desde`.
   Bloquean fechas las reservas en estado `pendiente` o `confirmada` y los bloqueos (`tipo: "bloqueo"`).
   Las `cancelada` y `rechazada` no bloquean.
3. **Doble reserva**: el chequeo y la creación van **dentro de una transacción de Mongo** que además
   actualiza un campo de la cabaña (`reservasVersion`). Así dos solicitudes simultáneas para la misma
   cabaña no pasan las dos. No alcanza con validar en el front.
4. **Datos de clientes**: los endpoints públicos nunca devuelven nombres, teléfonos ni emails de otras
   reservas. La disponibilidad solo devuelve rangos ocupados.
5. **Avisos**: si falla el envío de un email o WhatsApp, la reserva igual se guarda; el error se loguea.

## Frontend (`web/`)

- Las llamadas usan la instancia `api` de `src/config/api.config.js`, en estilo `.then().catch().finally()`.
- Los errores del back se leen con `getErrorMessage(error)` de `src/config/errors.js` y se muestran con `<ErrorAlert message={serverError} />`.
- Formularios: `useForm({ resolver: joiResolver(schema), mode: 'onChange' })`, campos con
  `<FormField ... registration={register('campo')} error={errors.campo?.message} />` y el botón
  deshabilitado con `!isValid || loading`.
- Los schemas Joi del front van en `src/validators/`, con las mismas reglas que el back. Los campos que
  solo existen en el front llevan `.strip()`.
- Sesión del admin: token en `localStorage` y Redux `auth.slice` (`login`, `logout`, `setUser`).
  `Container` recarga el usuario con `GET /users/me`.
- Rutas del admin con `ProtectedRouteHOC(Page, ['admin'])`, armadas afuera del componente `App`.
- **Diseño**: lo manda `docs/DESIGN.md`, que se arma antes de las pantallas. Se usan sus variables
  CSS y clases; no se inventan colores, tipografías ni sombras nuevas.
- **Mobile first**: el panel admin se usa sobre todo desde el celular. Todo tiene que andar bien a 375px de ancho.

## Antes de abrir un PR

- `npm run lint` y `npm test` en el área que tocaste, sin errores.
- Si agregaste un endpoint, ya tiene que estar en `docs/api-contract.md`.
- Sin secretos, sin `.env` y sin `node_modules` en el commit.
