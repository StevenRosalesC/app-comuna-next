# App Comuna BC

Web application for managing a rural community. It combines a public-facing site (institutional info + news) with a private dashboard for day-to-day administrative operations such as member registry, annual fees, documents, cash management, and role-based access control.

Spanish version: [README.es.md](README.es.md)

## Screenshots

### Public website

![Home (light)](docs/screenshots/home-light.png)

![News listing (light)](docs/screenshots/notices-light.png)

![News detail (light)](docs/screenshots/notice-detail-light.png)

![About (light)](docs/screenshots/about-light.png)

![Contact (light)](docs/screenshots/contact-light.png)

![Not found (light)](docs/screenshots/not-found-light.png)

![Home (dark)](docs/screenshots/home-dark.png)

![News listing (dark)](docs/screenshots/notices-dark-updated.png)

![News detail (dark)](docs/screenshots/notice-detail-dark.png)

### Dashboard

![Overview (light)](docs/screenshots/dashboard-overview-light.png)

![Land plots cadastral map (light)](docs/screenshots/dashboard-land-plots-light.png)

![People registry (light)](docs/screenshots/dashboard-persons-light.png)

![Collections (light)](docs/screenshots/dashboard-collections-light.png)

![Community funds (light)](docs/screenshots/dashboard-funds-light.png)

![Fund Kardex detail (light)](docs/screenshots/dashboard-fund-detail-light.png)

![Cash management (light)](docs/screenshots/dashboard-cash-management-light.png)

![Notices backoffice (light)](docs/screenshots/dashboard-notices-light.png)

![Admin panel (light)](docs/screenshots/dashboard-admin-light.png)

![Roles & permissions matrix (light)](docs/screenshots/dashboard-roles-light.png)

![People analytics (light)](docs/screenshots/dashboard-analytics-light.png)

![Mobile bottom navigation & cards](docs/screenshots/dashboard-mobile-notices.png)

![Overview (dark)](docs/screenshots/dashboard-overview-collapsed.png)

## Key Features

### Public website

- Home page with dynamic institutional information, community leaders selector, neighborhood galleries, and FAQs
- News/posts listing and SEO-friendly detail pages
- About and Contact pages
- Fullscreen image lightbox and dark mode support

### Private dashboard (RBAC)

- Responsive layout with mobile Instagram-style bottom navigation bar and unified `ResponsiveDataTable` (mobile cards + desktop tables)
- People registry (persons) and community members management (including assigned land plots tab and dialog-based onboarding)
- Interactive cadastral land plots map (`/dashboard/land-plots`):
  - Draw and edit plot polygons directly on satellite/vector maps with live area (m²) and perimeter (m) measurements, vertex snapping, and self-intersection validation
  - Flexible map provider & layers via environment variables: free **MapLibre GL** (bundled HD satellite PMTiles in `public/maps/bambil.pmtiles` with HTTP byte-range support, MapTiler Streets v4 vector with house footprints, cloud-free Esri Wayback, OpenStreetMap) or optional **Google Maps HD**
  - Dynamic thematic coloring by plot status, neighborhood, or member annual fee payment status, plus neighborhood boundary/label overlays and consolidated map options menu
  - Automatic standardized plot code (`{BARRIO}-{USO}-{ESTADO}-{001}`) and suggested name generation
  - Filters, KPI cards, persistent map/list views, detail drawer, and GeoJSON export
- Annual fees tracking and member payments
- Solidarity collections (paginated table with 30-day date filter, external/non-member contributions) and community funds management (Kardex with pagination & filters)
- Centralized Admin panel (requirements, document types, annual fees, neighborhoods with image galleries & map boundaries, landing page settings, and FAQs editor)
- News backoffice (KPI summary, status filters, create, edit, preview, publish) with rich text editor
- Cash management (income/expense history, receipts/invoicing, improved PDF reports)
- Users and roles management with responsive module/action permissions matrix
- Reports/exports utilities

## Tech Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 + shadcn/ui (Radix UI)
- Mapping & GIS: MapLibre GL JS (`react-map-gl`), PMTiles (`pmtiles`), Terra Draw, Turf.js, optional `@vis.gl/react-google-maps`
- Auth.js (NextAuth v5 beta)
- TanStack Query + TanStack Table
- React Hook Form + Zod
- next-themes (theme switcher)
- Optional storage providers: MinIO (S3-compatible) and ImageKit

## Project Structure

```text
src/
  app/
    (page)/                 # Public site (home, notices, about, contact)
    auth/                   # Auth pages (login, reset password, etc.)
    dashboard/              # Private admin dashboard (members, land-plots, collections, funds, cash, etc.)
    api/                    # Next.js API routes (e.g. images proxy)
  components/               # Shared and page/dashboard UI components
  features/                 # Feature modules (overview, profile, products, kanban, etc.)
  hooks/                    # Shared hooks (react-query hooks, utilities)
  lib/                      # Core utilities (api client, auth config, helpers)
  services/                 # API service layer (persons, members, notices, cash, etc.)
  constants/                # App constants (permissions, navigation, translations)
  types/                    # Shared TypeScript types
```

## Getting Started (Local)

### Prerequisites

- Node.js + pnpm
- Backend API running (default: `http://localhost:8000/api`)
- (Optional) MinIO running (default: `http://localhost:9000`) if `STORAGE_PROVIDER=minio`

### Install

```bash
pnpm install
```

### Environment Variables

Copy the example file and edit values as needed:

```bash
cp .env.example .env.local
```

Common variables:

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public app URL (used for SEO/canonical) |
| `NEXT_PUBLIC_API_URL` | Backend API base URL |
| `NEXT_PUBLIC_CACHE_REVALIDATE` | Cache revalidation interval (seconds) |
| `STORAGE_PROVIDER` | `minio` or other provider |
| `NEXT_IMAGE_REMOTE_HOSTS` | Allowed remote hosts for images |
| `MINIO_ENDPOINT` | MinIO endpoint URL |
| `MINIO_PUBLIC_URL` | Public URL used to resolve objects |
| `MINIO_ACCESS_KEY` | MinIO access key |
| `MINIO_SECRET_KEY` | MinIO secret key |
| `MINIO_BUCKET` | Bucket name |
| `MINIO_REGION` | Bucket region |
| `IMAGEKIT_URL_ENDPOINT` | ImageKit endpoint (optional) |
| `IMAGEKIT_PUBLIC_KEY` | ImageKit public key (optional) |
| `IMAGEKIT_PRIVATE_KEY` | ImageKit private key (optional) |
| `NEXT_PUBLIC_MAP_PROVIDER` | Map engine: `maplibre` (free/default, serves bundled `/maps/bambil.pmtiles`) or `google` (requires Google Maps API key) |
| `NEXT_PUBLIC_MAPTILER_API_KEY` | Optional free MapTiler key to enable Streets v4 vector view with building footprints |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Optional Google Maps JS API key (only used when `NEXT_PUBLIC_MAP_PROVIDER=google`) |
| `NEXT_PUBLIC_MAP_DEFAULT_LAT` | Initial map center latitude |
| `NEXT_PUBLIC_MAP_DEFAULT_LNG` | Initial map center longitude |
| `NEXT_PUBLIC_MAP_DEFAULT_ZOOM` | Initial map zoom level |
| `NEXT_PUBLIC_MAP_SATELLITE_TILES_URL` | Optional override for fallback satellite raster tiles |

### Run

```bash
pnpm dev
```

Open `http://localhost:3000`.

## Scripts

```bash
pnpm dev
pnpm build
pnpm start
pnpm lint
pnpm lint:fix
pnpm format
```

## Notes

- The UI design system uses Tailwind theme tokens (`bg-background`, `text-foreground`, etc.) to ensure consistent light/dark modes.
- Avoid committing secrets. Keep `.env.local` local and use `.env.example` as a reference.
