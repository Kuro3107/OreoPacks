# OreoPacks

A Vietnamese, touch-friendly pack simulator built with React, TypeScript, Tailwind, Motion and Vite. Includes an unlimited local guest album, a searchable set picker, history, favorites and an optional invite-only Supabase album.

## Play locally

Use Node 24. Run `npm ci`, then `npm run dev`. Run `npm test` and `npm run build` before deploying. On Vercel import this repo with the Vite preset and output directory `dist`. No secrets are required for guest play. Local albums belong to a single browser origin and do not migrate to cloud accounts.

Select Pocket (5 cards) or Traditional (10), then tap the set name to search. Tap ×1 or ×10 and drag across the center pack or press Open. Swipe cards, tap through, or reveal the batch. The batch is saved before the first reveal.

## Data

[TCGdex](https://tcgdex.dev/) supplies English names, set codes, card IDs and rarity labels. The checked-in metadata snapshot contains 23,919 cards across 217 nonempty sets. The interface uses typography and CSS foil effects. It contains no card scans or character illustrations. Unofficial fan project. Names belong to their respective owners.

The simulator draws with replacement. Early slots use tier 0, the two penultimate slots use tier 1 and the last uses tiers 2/3/4 with 77/21/2 percent probabilities. Empty tiers fall back to the nearest populated tier, preferring the lower tier in a tie. These are custom odds. Promo sets are included for exploration. See [draw.ts](supabase/functions/oreo-open/draw.ts).

To refresh the snapshot run `python3 scripts/catalog.py` with curl and Python 3.9+, review changes and run the tests. Keep old IDs for existing histories. Release the same snapshot to the web app and Edge Function.

## Optional private group

1. Use a new or shared Supabase project. Keep the existing Site URL and redirect allowlist entries for other apps. Run [setup.sql](supabase/setup.sql) once in SQL Editor and insert lowercase verified emails into public.oreo_invites using Table Editor. Never commit the list.
2. Enable Google in Auth, configure Google's authorized redirect URI using the callback shown by Supabase, and add your exact app origin to Supabase URL Configuration.
3. Run `npx supabase login`, `npx supabase link --project-ref YOUR_PROJECT_REF`, then `npx supabase functions deploy oreo-open --no-verify-jwt`. The function validates the bearer token via auth.getUser and checks the verified email against the invite table before drawing. The service role stays in Supabase Edge Functions.
4. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY on Vercel or in .env.local. Rebuild. Never put a service role or Google secret into VITE variables.
5. Test an invited account on two devices, reload to fetch the latest history, and check that another account has no access. Guest mode remains public. For a private website restrict hosting access separately.

Cloud mode has no daily cap. Monitor quotas before expanding beyond a small group. Social trading and rankings are outside this release.

## Live data

The simulator refreshes display names from the selected set and fetches individual metadata on detail views. The versioned catalog remains authoritative for pack composition and odds. The independent /tra-cuu.html reference page queries TCGdex directly and displays available unaltered images from its CDN. It has no game state, login, storage or pack logic.
