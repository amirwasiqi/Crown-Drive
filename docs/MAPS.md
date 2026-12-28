# Google Maps

Branch pages show an embedded map and location details. Maps are optional; without a key the UI falls back to a static address block and an external “Open in Google Maps” link.

## Configuration

```env
GOOGLE_MAPS_API_KEY=AIza...
```

Add the key to `backend/.env`. The backend exposes the key to the frontend only through public settings when configured; no other secrets are included.

## Google Cloud setup

1. Open Google Cloud Console → APIs & Services.
2. Enable **Maps JavaScript API** (and **Geocoding API** if you plan server-side geocoding).
3. Create an API key under Credentials.
4. Restrict the key:
   - Application restriction: HTTP referrers
   - Allowed referrers: `http://localhost:5173/*`, `https://your-domain.com/*`
   - API restriction: Maps JavaScript API only
5. Optionally set a billing budget and quota alerts.
6. Restart the backend and reload a branch page.

## Data

Each branch stores `lat` and `lng` in PostgreSQL and is editable in **Admin → Branches**. Updating coordinates changes the map marker immediately. Six seeded US branches include real coordinates.

## Fallback behaviour

If `GOOGLE_MAPS_API_KEY` is empty:

- No Google script is loaded.
- Branch pages still render the address, phone, hours and a link to Google Maps.
- No console errors or broken layout.

## Production notes

- Use separate keys for development and production.
- Never expose a server key in the frontend; only the browser-restricted Maps key is public.
- If you add Places or Geocoding, enable those APIs explicitly and restrict quotas.
