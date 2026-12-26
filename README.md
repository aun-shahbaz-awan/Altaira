# Altaira 3D residences

An interactive 3D sales experience for a residential tower, built with Next.js and three.js. A buyer explores the building, picks a home, walks through it and requests a viewing, all in the browser.

**Live demo:** https://altaira-residences.0xaun.dev/

Altaira is a concept project. The tower is fictional and all prices, availability and dates are sample data.

## What it does

- **Explore:** orbit a 47-storey tower in its setting, pick any level, and see each home as available, reserved or sold.
- **Step inside:** view a residence as a dollhouse, a floor plan, a first-person walk-through or a guided tour.
- **Personalise:** change flooring, kitchen and textile finishes live, and move the sun from sunrise to night.
- **Buy:** review payment plans, shortlist and compare homes, and send a viewing request.
- **Sell:** a password-protected admin screen for changing availability and prices and managing viewing requests.

## Built with

- Next.js (App Router), React and TypeScript
- three.js for the 3D, with ambient occlusion, bloom and sky-driven reflections
- Supabase for availability and leads, with a local-file fallback for development
- Netlify for hosting

Every texture is generated in code. There are no image or model files in the project.

## Repository layout

| Path | What it is |
| --- | --- |
| `web/` | The Next.js app. This is the product and what is deployed. |
| `netlify.toml` | Netlify build settings, pointing at `web/`. |
| `index.html`, `src/`, `build.sh` | The original single-page prototype, kept for reference. It is not deployed. |

## Run it locally

You need Node.js 20 or newer and pnpm.

```bash
cd web
pnpm install
cp .env.example .env.local   # then set ADMIN_PASSWORD, and the Supabase values if you use them
pnpm dev                     # http://localhost:3000
```

The app runs without any environment variables: availability and leads are then kept in a local file and the admin screen stays locked.

See [`web/README.md`](web/README.md) for the full guide: where everything lives, the admin screen, the database, rendering quality and known limits.

## Deploy

The repository deploys to Netlify as it is. Set `ADMIN_PASSWORD`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the site's environment variables, and run `web/supabase/schema.sql` once in the Supabase SQL editor.

## The prototype

The first version was one self-contained HTML page. To open it, double-click `index.html`. To rebuild it from `src/`, run `bash build.sh`.
