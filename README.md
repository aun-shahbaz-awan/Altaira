# Altaira 3D residences

Interactive 3D sales experience for Altaira, a fictional 47-storey waterfront tower. All prices, availability and dates are sample data.

## Open it

Double-click `index.html`. It needs an internet connection the first time, to load three.js (r128) and the fonts.

## Files

- `index.html` is the finished page. It is generated; do not edit it by hand.
- `src/page.html` holds the markup and all CSS.
- `src/a_core.js` holds the data: unit types, apartment layouts and furniture, floor slots, pricing, amenities, finishes, payment plans, app state.
- `src/b_engine.js` holds the renderer, orbit and walk cameras, pointer input, labels, the sun and sky.
- `src/c_tower.js` builds the tower scene: setting, tower, level highlight, floor plate.
- `src/d_interior.js` builds an apartment from its layout: walls, glazing, floors, furniture, lights, outside view.
- `src/e_app.js` holds the views, side panel, level rail, shortlist, enquiry form and boot.
- `build.sh` joins `src/` into `index.html`.

## Change it

Edit files in `src/`, then run `bash build.sh` in this folder.

Common edits, all in `src/a_core.js`:

- Project size and prices: `TYPES` (rate per sq ft), `SLOTS` (units per level), `floorKind` (which levels are podium, pool, sky villas, crown).
- Apartment plans: `LAYOUTS` (rooms in metres, doors, furniture positions).
- Finishes: `PALETTES`, `FLOORS_OPT`, `KITCHEN_OPT`, `ACCENT_OPT`.
- Payment plans: `PLANS`.
