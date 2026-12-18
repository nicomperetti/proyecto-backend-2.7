# Plataforma de Eventos e Inscripciones — Pre-entrega 7

API REST construida con Node.js, Express 5, MongoDB/Mongoose, Passport.js, JWT en cookie HTTP-only y autorización por roles. Esta entrega incorpora el CRUD de eventos, reglas de negocio, filtros, paginación y ordenamiento.

## Requisitos e instalación

- Node.js 20 o superior.
- MongoDB local o Atlas.

```bash
npm install
cp .env.example .env
npm run dev
```

Configurar `MONGO_URL` y `JWT_SECRET` en `.env`. No subir `.env`, `node_modules` ni credenciales al repositorio.

## Roles y permisos

| Acción | user | organizer | admin |
|---|:---:|:---:|:---:|
| Consultar eventos publicados | ✅ | ✅ | ✅ |
| Crear eventos | ❌ | ✅ | ✅ |
| Modificar eventos propios | ❌ | ✅ | ✅ |
| Modificar eventos ajenos | ❌ | ❌ | ✅ |
| Cambiar estado de eventos propios | ❌ | ✅ | ✅ |
| Administrar cualquier evento | ❌ | ❌ | ✅ |
| Ver todos los usuarios | ❌ | ❌ | ✅ |

El registro público siempre crea usuarios con `role: user`; el campo `role` enviado en el body se ignora. Para pruebas, un administrador debe asignar el rol correspondiente en la base de datos.

## Autenticación y autorización

- `401`: no existe una sesión válida (cookie ausente, JWT inválido/expirado o usuario inexistente).
- `403`: hay sesión válida, pero el rol o la propiedad del recurso no permite la acción.
- `auth.middleware.js` valida JWT y establece `req.user`.
- `authorize.middleware.js` recibe roles permitidos, por ejemplo `authorize('organizer', 'admin')`.
- La propiedad del evento se valida en `services/events.service.js`: un organizer solo administra sus propios eventos; admin puede administrar cualquiera.

## Modelo Event

| Campo | Tipo / regla |
|---|---|
| `title` | String obligatorio |
| `description` | String obligatorio |
| `category` | String obligatorio |
| `date` | Date obligatorio |
| `location` | String obligatorio |
| `capacity` | Number mayor que 0 |
| `price` | Number mayor o igual que 0 |
| `status` | `draft`, `published`, `cancelled`, `finished` |
| `organizer` | ObjectId con referencia a `User`, asignado desde `req.user` |

El estado inicial es `draft`. El campo `organizer` nunca se toma del body y no se puede cambiar al actualizar. Los eventos cancelados no se pueden modificar y nunca se eliminan físicamente.

## Endpoints

### Sesiones
| Método | Ruta | Acceso |
|---|---|---|
| POST | `/api/sessions/register` | Público |
| POST | `/api/sessions/login` | Público |
| POST | `/api/sessions/logout` | Público |
| GET | `/api/sessions/current` | Autenticado |
| GET | `/api/sessions/users` | Admin |

### Eventos
| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/api/events` | organizer/admin | Crear evento |
| GET | `/api/events` | Público | Listar eventos publicados |
| GET | `/api/events/:id` | Público | Consultar evento publicado |
| PUT | `/api/events/:id` | Dueño u admin | Actualizar datos del evento |
| PATCH | `/api/events/:id/status` | Dueño u admin | Cambiar estado |

No hay DELETE: cancelar es cambiar `status` a `cancelled`.

## Crear evento

`POST /api/events` requiere cookie `currentUser` de un usuario organizer o admin.

Ejemplo de body:

```json
{
  "title": "Congreso Tech 2026",
  "description": "Encuentro de tecnología y desarrollo.",
  "category": "workshop",
  "date": "2027-05-20T14:00:00.000Z",
  "location": "Córdoba, Argentina",
  "capacity": 120,
  "price": 15000,
  "status": "published"
}
```

El servidor asigna `organizer` automáticamente. Aunque el cliente envíe `organizer`, ese valor se ignora.

Respuesta `201`:

```json
{
  "status": "success",
  "payload": {
    "id": "6690...",
    "title": "Congreso Tech 2026",
    "organizer": "665f2a...",
    "status": "published"
  }
}
```

## Listado, filtros, paginación y ordenamiento

`GET /api/events` admite:

- `status`: filtro de estado. El endpoint público solo muestra `published`.
- `category`: coincidencia parcial sin distinguir mayúsculas/minúsculas.
- `location`: coincidencia parcial sin distinguir mayúsculas/minúsculas.
- `dateFrom` y `dateTo`: rango inclusivo de fechas.
- `page`: página (por defecto `1`).
- `limit`: elementos por página (por defecto `10`, máximo `100`).
- `sort`: `date`, `title`, `price`, `createdAt` o `category`. Prefijo `-` para descendente, por ejemplo `sort=-date`.

Ejemplo:

```http
GET /api/events?status=published&category=workshop&page=2&limit=5&sort=date
```

Respuesta:

```json
{
  "status": "success",
  "data": [],
  "page": 2,
  "limit": 5,
  "total": 0,
  "totalPages": 0
}
```

## Actualización y cambios de estado

`PUT /api/events/:id` actualiza datos del evento. El body puede incluir `title`, `description`, `category`, `date`, `location`, `capacity` y `price`. El estado se cambia exclusivamente mediante PATCH.

`PATCH /api/events/:id/status`:

```json
{ "status": "cancelled" }
```

También admite `draft`, `published` y `finished`, respetando las reglas de negocio.

## Reglas de negocio

1. No se crean eventos con fecha pasada.
2. `capacity` debe ser mayor que cero.
3. `price` no puede ser negativo.
4. Título, descripción, categoría, fecha y ubicación son obligatorios al crear.
5. Los estados admitidos son `draft`, `published`, `cancelled` y `finished`.
6. No se puede publicar un evento finalizado, cancelado o con fecha pasada.
7. Los eventos cancelados no pueden volver a modificarse ni cambiar de estado.
8. Un organizer solo puede modificar/cancelar sus eventos; admin puede hacerlo con cualquier evento.
9. Los eventos no se eliminan físicamente.
10. Los eventos públicos listados y consultables son únicamente los publicados.

Las validaciones de dominio están en `services/events.service.js`; los controllers solo coordinan request/response. La persistencia está separada en repository y DAO.

## Casos de prueba recomendados

1. `POST /api/events` con rol `user` → `403`.
2. Crear como organizer con fecha pasada → `400`.
3. Crear con `capacity: 0` → `400`.
4. Organizer modifica evento propio → éxito.
5. Organizer modifica evento ajeno → `403`.
6. Admin modifica evento ajeno → éxito.
7. Intentar cambiar el estado de un evento cancelado → `400`.
8. `GET /api/events?status=published&category=workshop&page=2&limit=5` → respuesta paginada.
9. Consultar ID inexistente → `404`.
10. Cualquier ruta privada sin cookie válida → `401`.

## Arquitectura

```text
Route → Middleware → Controller → Service → Repository → DAO → Model
```

- **Routes:** definen endpoints y aplican middlewares.
- **Middlewares:** autentican y autorizan.
- **Controllers:** manejan request/response.
- **Services:** concentran reglas y validaciones de negocio.
- **Repositories/DAO:** acceso y consultas a MongoDB.
- **Models:** esquemas y restricciones de persistencia.


# Pre-entrega 7 — Tickets, inscripciones y control de cupos

Esta versión incorpora inscripciones con tickets referenciados, control de disponibilidad, cancelación lógica y notificación por correo mediante Nodemailer.

## Modelo Ticket

| Campo | Regla |
|---|---|
| `user` | ObjectId ref `User`; usuario autenticado |
| `event` | ObjectId ref `Event` |
| `status` | `confirmed`, `pending` o `cancelled` (por defecto `confirmed`) |
| `quantity` | Entero mayor que cero |
| `reservationCode` | Código único generado por el servidor |
| `createdAt` | Fecha de creación automática |
| `cancelledAt` | Fecha de cancelación; `null` mientras está activo |

El ticket almacena únicamente referencias a usuario y evento, nunca documentos embebidos. Se consideran activos los estados `confirmed` y `pending`; los tickets `cancelled` no consumen cupos. El evento mantiene `reservedSeats` como contador interno: la reserva y liberación se hacen con actualizaciones atómicas para evitar sobreventa ante solicitudes simultáneas.

## Endpoints de tickets

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/api/events/:eid/tickets` | Autenticado | Inscribirse en un evento. `quantity` es opcional y por defecto vale 1. |
| GET | `/api/tickets/my-tickets` | Autenticado | Consultar tickets propios; el evento incluye `title`, `date` y `location`. |
| GET | `/api/events/:eid/tickets` | Organizer dueño del evento o admin | Consultar tickets de un evento; el usuario común recibe 403. |
| PATCH | `/api/tickets/:tid/cancel` | Dueño del ticket o admin | Cancelar sin eliminar el documento. |

### Inscripción

Ejemplo:

```http
POST /api/events/66a.../tickets
Cookie: currentUser=<JWT>
Content-Type: application/json
```

```json
{ "quantity": 2 }
```

La API valida en `services/tickets.service.js` que el evento exista, esté publicado y todavía no haya comenzado; valida una cantidad entera positiva, evita una segunda inscripción activa del mismo usuario y comprueba los cupos ocupados sumando `quantity` de tickets `confirmed` y `pending`. El `user` se toma exclusivamente de la sesión autenticada.

La respuesta contiene el ticket y el estado del envío de email en `notification.sent`. Si SMTP no está configurado o el proveedor falla, la inscripción queda confirmada y la respuesta informa que el email no pudo enviarse; esto evita que el cliente repita el alta y genere una inscripción duplicada.

### Cancelación

`PATCH /api/tickets/:tid/cancel` cambia el estado a `cancelled` y completa `cancelledAt`. No se elimina físicamente el ticket. Desde ese momento su cantidad deja de contarse como ocupada y el cupo queda disponible.

## Configuración de email

Copiá `.env.example` a `.env` y configurá las credenciales SMTP. Variables utilizadas:

- `MAIL_HOST`: servidor SMTP.
- `MAIL_PORT`: puerto SMTP (465 usa conexión segura; otros puertos usan STARTTLS según el servidor).
- `MAIL_USER` y `MAIL_PASS`: credenciales SMTP.
- `MAIL_FROM`: remitente que aparecerá en el correo.

No se guardan credenciales en el código ni se debe subir `.env` al repositorio. Nodemailer se configura en `src/config/mailer.js`. Si las variables no están completas, la API sigue permitiendo inscripciones pero informa que el correo no fue enviado.

## Reglas y respuestas

- Sin sesión en rutas privadas: `401`.
- Usuario sin permisos para consultar/cancelar un recurso ajeno: `403`.
- Evento o ticket inexistente: `404`.
- Evento no publicado, iniciado/finalizado, duplicado, cantidad inválida o cupo insuficiente: error de negocio (`400` o `409`, con mensaje explicativo).
- La regla del proyecto es una inscripción activa por usuario y evento. Para volver a inscribirse, primero debe cancelarse el ticket anterior.
- Los tickets cancelados se conservan para trazabilidad y no consumen cupos.

## Casos de prueba adicionales

1. Inscripción válida con SMTP configurado → `201` y email recibido.
2. Inscripción sin sesión → `401`.
3. Evento inexistente → `404`.
4. Evento cancelado, finalizado, no publicado o ya comenzado → error de negocio.
5. Cantidad no entera, cero o negativa → `400`.
6. Cupo insuficiente → `409` con disponibilidad y cantidad solicitada.
7. Segunda inscripción activa del mismo usuario → `409`.
8. Cancelar ticket propio → estado `cancelled`; luego otro usuario puede usar ese cupo.
9. Cancelar ticket ajeno como `user` → `403`.
10. Consultar tickets de evento como `user` → `403`.
11. Organizer consulta evento de otro organizer → `403`; admin puede consultar cualquiera.
12. `GET /api/tickets/my-tickets` solo devuelve tickets del usuario autenticado y datos públicos del evento.

## Estructura adicional

```text
src/
  config/mailer.js
  controllers/tickets.controller.js
  dao/tickets.dao.js
  models/Ticket.js
  repositories/tickets.repository.js
  routes/tickets.router.js
  services/tickets.service.js
```

El flujo mantiene la arquitectura `Route → Middleware → Controller → Service → Repository → DAO → Model`. Las reglas de cupos, duplicados, propiedad y cancelación están en el service; controllers y routes no contienen lógica de negocio.
