# Altaira web

The Altaira 3D sales experience as a Next.js app. Altaira is a fictional tower and all prices, availability and dates are sample data.

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

For production: `npm run build` then `npm start`, or deploy the folder to Vercel.

## What the app does

- `/` is the tower. `/level/18` opens a level. `/residences/18b` opens a residence. Each has its own title and description for link previews and search.
- The 3D view is one canvas that stays mounted while the address changes, so moving between tower, level and residence is instant. The browser back button works.
- `POST /api/leads` receives viewing requests from the form. `GET /api/units` returns every residence with status and price.

## Where things live

| Path | What it is |
| --- | --- |
| `data/altaira.ts` | The project: unit types and rates, apartment layouts and furniture, units per level, shared spaces, finishes, payment plans |
| `data/availability.json` | Per-residence overrides for status and price |
| `lib/units.ts` | Builds the list of residences from the data and the overrides |
| `lib/db.ts` | Storage for availability and leads: Supabase or a local file |
| `lib/availability.ts` | Loads availability from the database on every request |
| `lib/auth.ts`, `lib/admin.ts` | Admin sign-in and the data the admin screen shows |
| `lib/leads.ts` | Saves a viewing request and forwards it to the webhook |
| `lib/store.ts` | UI state (zustand) |
| `engine/` | The 3D engine in plain three.js: `core.js` (cameras, input, sun), `render.js` (post-processing, reflections, textures, clouds, quality levels), `tower.js`, `interior.js`, `index.js` (the API the UI calls) |
| `engine/types.ts` | The typed contract between the UI and the engine |
| `components/` | React UI: `Experience` mounts the engine; `Panel`, `Chrome` (top bar, level rail, mode bar, tooltip), `Overlays` (shortlist, enquiry, toast) |
| `app/` | Routes, API endpoints, global CSS |

## Rendering quality

- Reflections come from an environment map rebuilt from the sky whenever the time of day changes.
- Laptops get ambient occlusion, bloom and 2048 px shadows. Phones and touch devices skip ambient occlusion and use 1024 px shadows.
- If frames stay slow, the engine drops ambient occlusion, then resolution, on its own.
- Add `?q=high` or `?q=low` to any address to force a level and turn that automatic step-down off.
- Every texture (wood, marble, fabric, water, skyline, art) is generated in code. There are no image or model files in the project yet.

## Sales admin

`/admin` is where a sales team works. It needs a password:

1. Copy `.env.example` to `.env.local`.
2. Set `ADMIN_PASSWORD` to 8 characters or more. There is no default password; without one the screen stays locked.
3. Restart the app and open `/admin`.

- **Residences:** change a status, or type a new price and press Enter. The site shows it on the next page load. Edited rows are marked and can be reset.
- **Viewing requests:** every request from the form, newest first, with the buyer's chosen finishes and payment plan. Mark each one new, contacted or closed.

## Database

Availability and leads go through `lib/db.ts`, which has two back ends:

- **Local file (default):** `.data/db.json`. No setup. Good for a laptop. It does not persist on serverless hosts such as Vercel.
- **Supabase:** create a project, run `supabase/schema.sql` once in its SQL editor, then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` (and in your host's environment variables). The key is used on the server only. Row level security is on with no policies, so the public cannot read the tables.

`data/availability.json` still works as a starting point; anything saved from the admin screen wins over it. Set `LEAD_WEBHOOK_URL` to also forward each request to a CRM or WhatsApp gateway.

## Common changes

- Mark a residence sold or change its price: use `/admin`.
- Change rates, layouts, finishes or payment plans: edit `data/altaira.ts`.

## Known limits

- The Supabase back end is written against Supabase's REST API but has not been run against a live project yet. Test it once after you add the keys.
- The admin has one shared password and no per-user accounts or audit trail.
- Buyers see availability as of their last page load; it does not update live while a page is open.
- The engine is JavaScript on three.js r128. Moving it to TypeScript and a current three.js is a separate job because newer versions changed colour and lighting.
- The app serves one project. Supporting several means passing the project data into the engine instead of importing it.
