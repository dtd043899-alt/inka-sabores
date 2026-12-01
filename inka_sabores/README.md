# Inka Sabores: sistema web de reservas y gestión de salón

Proyecto final grupal de **Desarrollo de Interfaces 2 (IDAT)**.

Es una Single Page Application en **React + Vite** que consume una **API REST en Laravel 12** conectada a **MySQL (XAMPP)**. Permite:

- **Al cliente:** ver la carta, que sale de la base de datos, y reservar una mesa en tiempo real. Las mesas ocupadas, bloqueadas o con pocas sillas se deshabilitan.
- **Al administrador:** hacer CRUD de **Mesas**, de la **Carta (platos)** y de las **Reservas**, validar pagos de garantía y bloquear mesas por incidentes.

---

## Arquitectura

```
proyecto_final/
├── inka_sabores/        → Frontend React (este proyecto)
│   └── src/
│       ├── services/api.js            → todas las llamadas fetch a Laravel
│       ├── context/RestauranteContext → estado global (Context + useReducer)
│       ├── context/restauranteReducer → reducer (acciones CARGA_EXITOSA, SET_MESAS...)
│       ├── components/admin/          → GestionMesas y GestionPlatos (CRUD)
│       ├── utils/disponibilidad.js    → funciones puras (mesa ocupada / bloqueada)
│       └── __tests__/                 → pruebas con Jest + Testing Library
└── inka_sabores_api/    → Backend Laravel 12
    ├── app/Models/                    → Mesa, Plato, Cliente, Reserva, Bloqueo
    ├── app/Http/Controllers/          → un controller por modelo (CRUD)
    ├── routes/api.php                 → rutas de la API
    └── database/inkasabores.sql       → script de la BD + procedimientos almacenados
```

### Endpoints de la API

Base: `http://localhost:8081/inka_sabores_api/public/api`

| Recurso | Listar | Registrar | Ver | Actualizar | Eliminar |
|---|---|---|---|---|---|
| Mesas | `GET /mesas` | `POST /mesas` | `GET /mesas/{id}` | `PUT /mesas/{id}` | `DELETE /mesas/{id}` |
| Platos | `GET /platos` | `POST /platos` | `GET /platos/{id}` | `PUT /platos/{id}` | `DELETE /platos/{id}` |
| Reservas | `GET /reservas` (procedimiento `sp_listar_reservas`) | `POST /reservas` | `GET /reservas/{id}` | `PUT /reservas/{id}` y `PUT /reservas/{id}/estado` | `DELETE /reservas/{id}` |
| Bloqueos | `GET /bloqueos` (procedimiento `sp_listar_bloqueos`) | `POST /bloqueos` | — | — | `DELETE /bloqueos/{id}` |

---

## Requisitos

- **XAMPP 8.2**, que trae Apache, PHP 8.2 y MySQL/MariaDB. En nuestro equipo Apache usa el **puerto 8081**, como en clase.
- **Node.js 18 o superior** y npm.

## Cómo levantar el proyecto

### 1. Base de datos
1. Abre el **XAMPP Control Panel** y pulsa **Start** en **Apache** y en **MySQL**.
2. Entra a phpMyAdmin (`http://localhost:8081/phpmyadmin`), ve a **Importar** y elige `inka_sabores_api/database/inkasabores.sql`.
   El script crea la BD `inkasabores` con las tablas `mesa`, `plato`, `cliente`, `reserva` y `bloqueo`, los datos de ejemplo y los procedimientos almacenados.

### 2. Backend (Laravel)
La carpeta `inka_sabores_api` debe estar dentro de `C:\xampp\htdocs`. Puedes copiarla o crear un enlace desde PowerShell:

```powershell
New-Item -ItemType Junction -Path "C:\xampp\htdocs\inka_sabores_api" -Target "<ruta>\proyecto_final\inka_sabores_api"
```

Para comprobarlo, abre `http://localhost:8081/inka_sabores_api/public/api/test`. Debe mostrar *api inka sabores funcionando*.

> El archivo `.env` ya apunta a la BD `inkasabores` (usuario `root`, sin contraseña).

### 3. Frontend (React)
```powershell
cd inka_sabores
npm install
npm run dev
```
Abre `http://localhost:5173`.

- **Admin:** botón *LOGIN ADMIN*, usuario `admin` y contraseña `inka123` (credencial de demostración).

### 4. Pruebas
```powershell
npm test
```
Son 22 pruebas en 5 archivos: funciones de disponibilidad, reducer, servicio de la API (fetch simulado), componente `PlatoCard` y el CRUD completo de `GestionMesas`.

---

## Qué aplicamos de cada sesión (rúbrica)

| Criterio de la rúbrica | Dónde está en el código |
|---|---|
| Componentes reutilizables con JSX, `useState` y `useEffect` | `PlatoCard`, `FilaMesa`, `FilaPlato`, `SeccionReserva`, `ModalPagoGarantia` |
| Estado global (sesión 8: Redux / Context) con **`useReducer` + `useContext`** | `context/RestauranteContext.jsx` y `context/restauranteReducer.js` (mismo patrón que `counterReducer` de clase) |
| Consumo de API (sesión 9) con `fetch` y **CRUD completo** | `services/api.js`, `GestionMesas`, `GestionPlatos` y `PanelAdministrador` (reservas, pagos, bloqueos) |
| Backend Laravel 12 + MySQL + procedimientos almacenados (sesión 10) | `inka_sabores_api` y `database/inkasabores.sql` |
| Optimización (sesión 10): **`React.memo`, `useMemo`, `useCallback`** | `PlatoCard` y `FilaMesa`/`FilaPlato` con `memo`; filtros con `useMemo`; handlers con `useCallback` |
| Pruebas (sesión 11): **Jest + Testing Library** | `src/__tests__/*` |
| Experiencia de usuario | Confirmaciones con SweetAlert2, mesas deshabilitadas según capacidad u ocupación, buscadores y filtros, avisos de carga y de error de conexión con botón *Reintentar* |
