# Cool Library — Backend

JSON API for the Cool Library book management app: signup/login, a book
catalog with authors, tags and members, and cover-image uploads to
S3-compatible storage via presigned URLs.

The SPA that consumes this API lives in
[`sample_app1_fe`](https://github.com/ajchambeaud/sample_app1_fe).

## Stack

- Node.js + TypeScript, Express
- Sequelize + SQLite
- Passport (local + JWT)
- MinIO / S3 accessed with presigned URLs

## Run locally

```bash
npm install
cp .env.example .env
npm run dev            # http://localhost:3901
```

Build and run compiled output:

```bash
npm run build
npm start
```

### Storage dependency

Cover uploads need an S3-compatible endpoint. In development, MinIO:

```bash
docker run -d --name minio \
  -p 3902:9000 -p 3903:9001 \
  -e MINIO_ROOT_USER=minioadmin \
  -e MINIO_ROOT_PASSWORD=minioadmin \
  -e MINIO_API_CORS_ALLOW_ORIGIN=http://localhost:3900 \
  minio/minio:latest server /data --console-address ":9001"
```

Then create the bucket named in `S3_BUCKET` (default `covers`) — either from
the console at http://localhost:3903 (`minioadmin` / `minioadmin`) or with
`mc mb local/covers`. The bucket stays private; all browser access is through
presigned URLs.

## Configuration

See `.env.example`. Notable variables:

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `3901` | |
| `JWT_SECRET` | `change-me-in-production` | |
| `DATABASE_PATH` | `./data/library.sqlite` | Directory is created on boot |
| `S3_ENDPOINT` | `http://localhost:3902` | Used by the server process |
| `S3_PUBLIC_ENDPOINT` | `http://localhost:3902` | Baked into presigned URLs sent to browsers |
| `PRESIGN_PUT_TTL` | `300` | Seconds |
| `PRESIGN_GET_TTL` | `600` | Seconds |
| `CORS_ORIGIN` | `http://localhost:3900` | Frontend origin |

`S3_ENDPOINT` and `S3_PUBLIC_ENDPOINT` differ whenever the server reaches
storage over a private network the browser cannot resolve.

## How uploads work

This is a pure JSON API — cover bytes never flow through it:

1. `POST /uploads/cover-url` with `{ filename, contentType }` (JWT required) →
   `{ uploadUrl, key }`, where `uploadUrl` is a presigned `PUT`.
2. The browser `PUT`s the file directly to storage at `uploadUrl`.
3. The browser calls `POST /books` (or `PUT /books/:id`) with the book fields
   plus `coverKey`. Only the key is stored.

Reads work the same way: every book response includes a short-lived `coverUrl`
computed by a serializer.

Allowed cover MIME types: `image/jpeg`, `image/png`, `image/webp`.

## API reference

[`openapi.yaml`](./openapi.yaml) is the full OpenAPI 3.0 description of this
API — every route, status code, request schema and response shape. Browse it
with any Swagger UI, for example:

```bash
docker run --rm -p 8080:8080 \
  -e SWAGGER_JSON=/spec/openapi.yaml \
  -v "$PWD:/spec" swaggerapi/swagger-ui
```

The summary below is a quick index; the spec is the source of truth.

## API surface

Auth:
- `POST /auth/signup` `{ email, password, name }` → `{ token, user }`
- `POST /auth/login` `{ email, password }` → `{ token, user }`
- `GET /auth/me` (JWT)

Uploads:
- `POST /uploads/cover-url` (JWT) `{ filename, contentType }` → `{ uploadUrl, key, expiresIn }`

Books:
- `GET /books?q=&page=&limit=`
- `GET /books/:id`
- `POST /books` (JWT) `{ title, author, description, isbn?, coverKey? }`
- `PUT /books/:id` (JWT, owner only)
- `DELETE /books/:id` (JWT, owner only)

Authors and members expose analogous CRUD routes under `/authors` and
`/members`.

## Layout

```
src/
  auth/        JWT helpers, Passport strategies
  config/      env, Sequelize, S3 client
  middleware/  auth, error handling, validation
  models/      Sequelize models
  routes/      Express routers
  services/    business logic, storage access
```

## Development notes

- The schema is created with `sequelize.sync()` on boot — no migrations.
  Appropriate for this scaffold only; adopt real migrations (e.g. `umzug`)
  before running anything real.
