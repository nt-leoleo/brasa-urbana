# Restaurante Landing + API 24/7

Stack:
- Frontend: React + Vite
- Backend: Node.js + Express + JWT
- DB: PostgreSQL

## Desarrollo local

1. Copia variables:

```bash
cp .env.example .env
```

2. Levanta DB + API con Docker:

```bash
docker compose up -d db api
```

3. Levanta frontend:

```bash
npm install
npm run dev:client
```

4. Frontend en `http://localhost:5173`, API en `http://localhost:4000`.

## Modo administrador

- Atajo: `Ctrl + Shift + A`
- Login con `ADMIN_USER` y `ADMIN_PASSWORD`
- CRUD del menu protegido por JWT y rol `admin`

## Endpoints

- `GET /api/health`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/menu`
- `POST /api/menu` (admin)
- `PUT /api/menu/:id` (admin)
- `DELETE /api/menu/:id` (admin)

## Produccion 24/7

Recomendado:
1. Deploy API en Render/Railway/Fly.io (always-on plan).
2. Deploy PostgreSQL gestionado (Neon/Supabase/Render Postgres).
3. Configurar variables:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `ADMIN_USER`
   - `ADMIN_PASSWORD`
   - `FRONTEND_ORIGIN`
4. En frontend, configurar `VITE_API_URL` apuntando a tu API publica.

## Seguridad minima ya incluida

- JWT con expiracion
- Helmet
- Rate limiting
- CORS por lista blanca de origenes
- Password hash con bcrypt
