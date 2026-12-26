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
| `lib/availability.ts` | Loads availability. Replace with a database or CMS call when sales goes live |
| `lib/leads.ts` | Where viewing requests are stored or forwarded |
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

## Common changes

- Mark a residence sold or change its price: edit `data/availability.json`, for example `"18B": { "status": "sold" }`.
- Change rates, layouts, finishes or payment plans: edit `data/altaira.ts`.
- Send leads to a CRM or WhatsApp gateway: set the `LEAD_WEBHOOK_URL` environment variable. Each request is POSTed there as JSON.

## Known limits

- Leads are also appended to `.data/leads.jsonl`. That file does not persist on serverless hosts such as Vercel, so set the webhook or swap in a database before going live.
- Availability is read at build time. A live sales team needs a database or CMS behind `lib/availability.ts`.
- The engine is JavaScript on three.js r128, kept as is so the look matches the prototype. Moving it to TypeScript and a current three.js is a separate job because newer versions changed colour and lighting.
- The app serves one project. Supporting several means passing the project data into the engine instead of importing it.
- There is no admin screen and no login.
