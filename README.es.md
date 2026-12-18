# App Comuna BC

Aplicación web para gestionar una comunidad rural. Combina un sitio público (información institucional + noticias) con un dashboard privado para operaciones administrativas como registro de comuneros, cuotas anuales, documentos, caja y control de acceso por roles.

## Capturas

### Sitio público

![Inicio (claro)](docs/screenshots/home-light.png)

![Noticias (claro)](docs/screenshots/notices-light.png)

![Detalle de noticia (claro)](docs/screenshots/notice-detail-light.png)

![Acerca de (claro)](docs/screenshots/about-light.png)

![Contacto (claro)](docs/screenshots/contact-light.png)

![No encontrado (claro)](docs/screenshots/not-found-light.png)

![Inicio (oscuro)](docs/screenshots/home-dark.png)

![Noticias (oscuro)](docs/screenshots/notices-dark-updated.png)

![Detalle de noticia (oscuro)](docs/screenshots/notice-detail-dark.png)

### Dashboard

![Resumen (claro)](docs/screenshots/dashboard-overview-light.png)

![Mapa catastral de terrenos (claro)](docs/screenshots/dashboard-land-plots-light.png)

![Personas (claro)](docs/screenshots/dashboard-persons-light.png)

![Colectas (claro)](docs/screenshots/dashboard-collections-light.png)

![Fondos comunitarios (claro)](docs/screenshots/dashboard-funds-light.png)

![Kardex de fondo (claro)](docs/screenshots/dashboard-fund-detail-light.png)

![Caja (claro)](docs/screenshots/dashboard-cash-management-light.png)

![Noticias backoffice (claro)](docs/screenshots/dashboard-notices-light.png)

![Panel de administración (claro)](docs/screenshots/dashboard-admin-light.png)

![Roles y matriz de permisos (claro)](docs/screenshots/dashboard-roles-light.png)

![Analítica de personas (claro)](docs/screenshots/dashboard-analytics-light.png)

![Navegación móvil y tarjetas](docs/screenshots/dashboard-mobile-notices.png)

![Resumen (oscuro)](docs/screenshots/dashboard-overview-collapsed.png)

## Funcionalidades Principales

### Sitio público

- Página de inicio dinámica con información institucional, dirigentes vinculados a comuneros, galerías de barrios y preguntas frecuentes (FAQs)
- Listado de noticias/publicaciones y páginas de detalle con SEO
- Páginas de Acerca de y Contacto
- Visor de imágenes en pantalla completa y soporte de modo oscuro

### Dashboard privado (RBAC)

- Diseño responsivo con barra de navegación inferior estilo móvil y componente unificado `ResponsiveDataTable` (tarjetas en móvil + tablas en escritorio)
- Registro de personas (persons) y gestión de comuneros (pestaña de terrenos asignados y alta en diálogo modal)
- Mapa catastral interactivo de terrenos (`/dashboard/land-plots`):
  - Dibujo y edición de polígonos sobre mapa satelital/vectorial con cálculo en vivo de área (m²) y perímetro (m), *snapping* de vértices y validación de auto-intersecciones
  - Proveedor y capas configurables por variables de entorno: **MapLibre GL** gratuito (ortofoto satelital HD autocontenida en `public/maps/bambil.pmtiles` con soporte HTTP byte-range, MapTiler Streets v4 vectorial con huellas de viviendas, Esri Wayback sin nubes y OpenStreetMap) o **Google Maps HD** opcional
  - Coloración temática dinámica por estado del terreno, barrio o estado de cuotas anuales del comunero, más límites/etiquetas de barrios y menú de opciones del mapa
  - Generación automática estandarizada de código de lote (`{BARRIO}-{USO}-{ESTADO}-{001}`) y nombre sugerido
  - Filtros, tarjetas KPI, vista Mapa/Lista persistente, panel lateral de detalle y exportación GeoJSON
- Control de cuotas anuales y pagos de miembros
- Colectas solidarias (tabla paginada con filtro de 30 días, aportes externos y no comuneros) y fondos comunitarios (Kardex con paginación y filtros)
- Panel de Administración centralizado (requisitos, tipos de documento, cuotas anuales, barrios con galería de fotos y límites en mapa, ajustes de página de inicio y editor de FAQs)
- Backoffice de noticias (KPIs, filtros por estado, crear, editar, previsualizar, publicar) con editor de texto enriquecido
- Gestión de caja (historial de ingresos/egresos, recibos/facturación y reportes PDF mejorados)
- Gestión de usuarios y roles con matriz responsiva de permisos por módulo/acción
- Utilidades de reportes/exportación

## Stack Tecnológico

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 + shadcn/ui (Radix UI)
- Mapas y GIS: MapLibre GL JS (`react-map-gl`), PMTiles (`pmtiles`), Terra Draw, Turf.js y soporte opcional `@vis.gl/react-google-maps`
- Auth.js (NextAuth v5 beta)
- TanStack Query + TanStack Table
- React Hook Form + Zod
- next-themes (theme switcher)
- Proveedores de almacenamiento opcionales: MinIO (compatible S3) e ImageKit

## Estructura del Proyecto

```text
src/
  app/
    (page)/                 # Sitio público (home, notices, about, contact)
    auth/                   # Páginas de autenticación (login, reset password, etc.)
    dashboard/              # Dashboard privado (members, land-plots, collections, funds, cash, etc.)
    api/                    # Rutas API de Next.js (ej. images proxy)
  components/               # Componentes compartidos y UI del sitio/dashboard
  features/                 # Módulos por feature (overview, profile, products, kanban, etc.)
  hooks/                    # Hooks compartidos (react-query hooks, utilities)
  lib/                      # Utilidades core (api client, auth config, helpers)
  services/                 # Capa de servicios (persons, members, notices, cash, etc.)
  constants/                # Constantes (permissions, navigation, translations)
  types/                    # Tipos TypeScript compartidos
```

## Inicio Rápido (Local)

### Requisitos

- Node.js + pnpm
- API backend corriendo (por defecto: `http://localhost:8000/api`)
- (Opcional) MinIO corriendo (por defecto: `http://localhost:9000`) si `STORAGE_PROVIDER=minio`

### Instalación

```bash
pnpm install
```

### Variables de Entorno

Copia el archivo de ejemplo y ajusta los valores según tu entorno:

```bash
cp .env.example .env.local
```

Variables comunes:

| Variable | Descripción |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | URL pública de la app (usada en SEO/canonical) |
| `NEXT_PUBLIC_API_URL` | Base URL del backend API |
| `NEXT_PUBLIC_CACHE_REVALIDATE` | Intervalo de revalidación de caché (segundos) |
| `STORAGE_PROVIDER` | `minio` u otro proveedor |
| `NEXT_IMAGE_REMOTE_HOSTS` | Hosts remotos permitidos para imágenes |
| `MINIO_ENDPOINT` | URL del endpoint de MinIO |
| `MINIO_PUBLIC_URL` | URL pública para resolver objetos |
| `MINIO_ACCESS_KEY` | Access key de MinIO |
| `MINIO_SECRET_KEY` | Secret key de MinIO |
| `MINIO_BUCKET` | Nombre del bucket |
| `MINIO_REGION` | Región del bucket |
| `IMAGEKIT_URL_ENDPOINT` | Endpoint de ImageKit (opcional) |
| `IMAGEKIT_PUBLIC_KEY` | Public key de ImageKit (opcional) |
| `IMAGEKIT_PRIVATE_KEY` | Private key de ImageKit (opcional) |
| `NEXT_PUBLIC_MAP_PROVIDER` | Motor de mapa: `maplibre` (gratis/por defecto, usa `/maps/bambil.pmtiles` integrado) o `google` (requiere API key de Google Maps) |
| `NEXT_PUBLIC_MAPTILER_API_KEY` | Clave gratuita opcional de MapTiler para vista vectorial Streets v4 con huellas de casas |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | API key opcional de Google Maps JS (solo se usa con `NEXT_PUBLIC_MAP_PROVIDER=google`) |
| `NEXT_PUBLIC_MAP_DEFAULT_LAT` | Latitud inicial del centro del mapa |
| `NEXT_PUBLIC_MAP_DEFAULT_LNG` | Longitud inicial del centro del mapa |
| `NEXT_PUBLIC_MAP_DEFAULT_ZOOM` | Nivel de zoom inicial del mapa |
| `NEXT_PUBLIC_MAP_SATELLITE_TILES_URL` | URL opcional para sobreescribir la capa satelital de respaldo |

### Ejecutar

```bash
pnpm dev
```

Abrir `http://localhost:3000`.

## Scripts

```bash
pnpm dev
pnpm build
pnpm start
pnpm lint
pnpm lint:fix
pnpm format
```

## Notas

- El sistema de diseño usa tokens de Tailwind (`bg-background`, `text-foreground`, etc.) para mantener consistencia entre modo claro/oscuro.
- Evita commitear secretos. Mantén `.env.local` solo en local y usa `.env.example` como referencia.
