# Altaira web

The Altaira 3D sales experience as a Next.js app. Altaira is a fictional tower and all prices, availability and dates are sample data.

## Run it

You need Node.js 20 or newer and pnpm.

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

For production: `pnpm build` then `pnpm start`. The repository deploys to Netlify through the `netlify.toml` one level up; the live site is https://altaira-residences.0xaun.dev/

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
| `engine/` | The 3D engine in plain three.js: `core.js` (cameras, input, sun), `render.js` (post-processing, reflections, textures, clouds, quality levels), `tower.js`, `interior.js`, `models.js` (loads `.glb` models), `pano.js` (360° viewer), `index.js` (the API the UI calls) |
| `public/models/`, `public/panos/` | Third-party 3D models and the sample panorama, with `CREDITS.txt` |
| `engine/types.ts` | The typed contract between the UI and the engine |
| `components/` | React UI: `Experience` mounts the engine; `Panel`, `Chrome` (top bar, level rail, mode bar, tooltip), `Overlays` (shortlist, enquiry, toast) |
| `app/` | Routes, API endpoints, global CSS |

## Rendering quality

- Reflections come from an environment map rebuilt from the sky whenever the time of day changes.
- Laptops get ambient occlusion, bloom and 2048 px shadows. Phones and touch devices skip ambient occlusion and use 1024 px shadows.
- If frames stay slow, the engine drops ambient occlusion, then resolution, on its own.
- Add `?q=high` or `?q=low` to any address to force a level and turn that automatic step-down off.
- The engine runs on three.js r187 in linear colour with real light levels; tone mapping happens once at the end.
- Surface textures (wood, marble, fabric, water, skyline, art) are generated in code.

## 3D models

On laptops, four artist-made models replace the code-built sofa, accent chair, plants and table flowers. Phones keep the lighter built-in pieces. The sofa and chair change colour with the finish choices through the colour variants stored in the models. Sources and licences are in `public/models/CREDITS.txt`, which the site links to; two of them are CC BY 4.0, so that credit must stay.

To add or replace a model:

1. Compress it: `npx @gltf-transform/cli optimize in.glb out.glb --texture-size 1024 --texture-compress webp --compress meshopt`
2. Put it in `public/models/`.
3. Point an entry in `SWAP` in `engine/interior.js` at it. Models should face +Z and use metres.

## 360° panoramas

`engine/pano.js` is a panorama viewer with room-to-room hotspots, for pre-rendered photoreal interiors. A residence shows a "360°" button only when its type has panoramas listed in `PANOS` in `data/altaira.ts`, so it is hidden until you add real renders (2:1 equirectangular JPG or WebP in `public/panos/`). To try the viewer now, add `?pano=sample` to a residence address; it shows a stock interior that is not an Altaira home.

## Sales admin

`/admin` is where a sales team works. It needs a password:

1. Copy `.env.example` to `.env.local`.
2. Set `ADMIN_PASSWORD` to 8 characters or more. There is no default password; without one the screen stays locked.
3. Restart the app and open `/admin`.

- **Residences:** change a status, or type a new price and press Enter. The site shows it on the next page load. Edited rows are marked and can be reset.
- **Viewing requests:** every request from the form, newest first, with the buyer's chosen finishes and payment plan. Mark each one new, contacted or closed.

## Database

Availability and leads go through `lib/db.ts`, which has two back ends:

- **Local file (default):** `.data/db.json`. No setup. Good for a laptop. It does not persist on serverless hosts such as Netlify or Vercel.
- **Supabase:** create a project, run `supabase/schema.sql` once in its SQL editor, then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` (and in your host's environment variables). The key is used on the server only. Row level security is on with no policies, so the public cannot read the tables.

`data/availability.json` still works as a starting point; anything saved from the admin screen wins over it. Set `LEAD_WEBHOOK_URL` to also forward each request to a CRM or WhatsApp gateway.

## Common changes

- Mark a residence sold or change its price: use `/admin`.
- Change rates, layouts, finishes or payment plans: edit `data/altaira.ts`.

## Known limits

- The Supabase back end is written against Supabase's REST API but has not been run against a live project yet. Test it once after you add the keys.
- The admin has one shared password and no per-user accounts or audit trail.
- Buyers see availability as of their last page load; it does not update live while a page is open.
- The engine is JavaScript behind a typed interface (`engine/types.ts`). Converting its internals to TypeScript is still to do.
- three.js is pinned to 0.187.0, one release behind the newest, because the newest dropped the ambient-occlusion pass the engine uses.
- The tower, the rooms and most furniture are still built in code. Photoreal results need a real building model and rendered panoramas.
- The app serves one project. Supporting several means passing the project data into the engine instead of importing it.
