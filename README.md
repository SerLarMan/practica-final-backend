# Práctica Final Coworking API – Backend

API REST para gestionar un sistema de coworking con sedes, recursos (salas, cabinas, etc.) y reservas.
Incluye autenticación JWT, validaciones, subida de imágenes de usuario y seed desde CSV.

## URL de la pagina subida vercel

[https://practica-final-backend.vercel.app/](https://practica-final-backend.vercel.app/)

## ¿Qúe realiza esta API?

- CRUD de Usuarios, Sedes (Locations) y Recursos (Resources)
- Reservas con flujo de aprobación: pending → confirmed / cancelled
- Disponibilidad por recurso con intervalos configurables
- Autenticación JWT (roles: user y admin)
- Subida de imagen de perfil (multipart + Cloudinary opcional)
- Seed de la base de datos desde ficheros CSV

## Librerias core que se han utilizado

- Node.js + Express — servidor HTTP y ruteo.
- Mongoose — modelado ODM y acceso a datos.
- Zod — validación de requests en rutas.
- JWT — autenticación vía Authorization: Bearer <token>.
- bcryptjs — hash de contraseñas.
- multer Cloudinary — subida/gestión de imágenes de usuario.
- csv-parse — importación desde CSV para el seed.

## Puesta en marcha

Este proyecto requiere [Node.js](https://nodejs.org/) v20+ para funcionar.

Instala las dependencias y las dependencias de desarrollo.

```sh
cd practica-final-backend
npm i
```

Para poblar la base de datos con todas las colecciones.

```sh
npm run seed
```

Para arrancar el servidor.

```sh
npm run start
```

## Endpoints

### Users

```sh
URL/users
```

| Método | Ruta      | Cuerpo      | Descripción                               |
| ------ | --------- | ----------- | ----------------------------------------- |
| GET    | /         |             | Obtiene todos los usuarios                |
| GET    | /:id      |             | Obtiene el usuario seleccionado por la id |
| GET    | /me       |             | Devuelve el usuario autenticado           |
| POST   | /register | Objeto User | Registra un usuario                       |
| POST   | /login    | Objeto User | Logea un usuario                          |
| PATCH  | /:id      | Objeto User | Actualiza un usuario por su id            |
| DELETE | /:id      |             | Borra un usuario por su id                |

### Locations

```sh
URL/locations
```

| Método | Ruta | Cuerpo          | Descripción                                |
| ------ | ---- | --------------- | ------------------------------------------ |
| GET    | /    |                 | Obtiene todas las locations                |
| GET    | /:id |                 | Obtiene la location seleccionada por la id |
| POST   | /    | Objeto Location | Crea una location                          |
| PATCH  | /:id | Objeto Location | Actualiza una location por su id           |
| DELETE | /:id |                 | Borra una location por su id               |

### Resources

```sh
URL/resources
```

| Método | Ruta                                                             | Cuerpo                                                   | Descripción                                |
| ------ | ---------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------ |
| GET    | /                                                                |                                                          | Obtiene todas los resources                |
| GET    | /:id                                                             |                                                          | Obtiene el resource seleccionada por la id |
| GET    | /:id/availability?date=YYYY-MM-DD&slot=30&open=09:00&close=19:00 | Devuelve bloques de horas libres para la fecha indicada. |
| POST   | /                                                                | Objeto Resource                                          | Crea un resource                           |
| PATCH  | /:id                                                             | Objeto Resource                                          | Actualiza un resource por su id            |
| DELETE | /:id                                                             |                                                          | Borra un resource por su id                |

### Bookings

```sh
URL/bookings
```

#### Usuario

| Método | Ruta        | Cuerpo         | Descripción                               |
| ------ | ----------- | -------------- | ----------------------------------------- |
| GET    | /me         |                | Obtiene todas las booking del usuario     |
| GET    | /:id        |                | Obtiene la booking seleccionada por la id |
| POST   | /           | Objeto Booking | Crea una booking                          |
| PATCH  | /:id        | Objeto Booking | Actualiza una booking por su id           |
| PATCH  | /:id/cancel |                | Cancela una reserva                       |

#### Admin

| Método | Ruta         | Cuerpo         | Descripción                   |
| ------ | ------------ | -------------- | ----------------------------- |
| GET    | /            |                | Obtiene todas las booking     |
| PATCH  | /:id/approve | Objeto Booking | Aprueba una booking pendiente |
| PATCH  | /:id/deny    | Objeto Booking | Deniega una booking pendiente |

## Licencia

MIT

