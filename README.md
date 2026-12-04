# Nourish AI — installable PWA starter

This is a working mobile-first Progressive Web App foundation. It includes:
- Camera capture and gallery upload
- Server-side AI image recognition endpoint
- USDA FoodData Central food search endpoint
- Meal journal with local persistence
- Profile preferences stored on-device
- PWA manifest, service worker, custom icon and standalone display
- Dark premium responsive interface

## Important limitations
This project is a deployable starter, not a hosted public service. AI scanning and USDA lookup require API keys configured on a server. Authentication and cloud sync are not enabled in this starter; journal/profile data are stored locally in the browser on that device. Do not use local storage for sensitive medical data.

The assistant currently provides safe general nutrition guidance rather than a connected generative chat. History is currently scoped to the current day in the dashboard. Add a secure database and authenticated accounts before public release.

For teen safety, the app deliberately does not calculate calorie targets or provide bulking/cutting plans. For users under 18 it focuses on balanced eating and growth. AI calorie values are estimates only.

## Run locally
1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env`.
3. Add your OpenAI API key and USDA API key to `.env`.
4. Run `npm install`.
5. Run `npm start`.
6. Open `http://localhost:3000`.

Camera access generally requires HTTPS on a deployed site (or localhost during development).

## Deploy
Deploy the project to a Node.js host that supports environment variables and HTTPS. Set the variables from `.env.example` in the host dashboard. Never put API keys in `public/app.js`.

## Install on Samsung Galaxy S24
1. Open your deployed HTTPS app URL in Chrome on the phone.
2. Open Chrome's ⋮ menu.
3. Tap **Install app** or **Add to Home screen** (wording can vary).
4. Confirm. Nourish AI will appear with its own icon and open in standalone app mode.

On iPhone, open the HTTPS URL in Safari, tap Share, then **Add to Home Screen**.

## Before public launch
Add Supabase Auth + database policies, cloud sync, account deletion/export, rate limiting, image retention/deletion controls, nutrition-database attribution, accessibility testing, and a privacy policy. Have nutrition and privacy claims reviewed by qualified professionals.
