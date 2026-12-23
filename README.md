# AfroDesk

AfroDesk is a responsive Next.js marketplace for digital products and creative services across West and Central Africa. The interface follows the mobile screens in `stitch_afrodesk_marketplace_prototype.zip` and uses FCFA pricing.

## Stack

- Next.js App Router, React, and TypeScript
- Tailwind CSS 4 with a small set of custom responsive styles
- Supabase Auth and Postgres for account sign-in and published listings

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`. Without them, the app displays labeled sample data and keeps newly created listings in the current preview session.

To configure Supabase, run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL editor. Email sign-in uses Supabase magic links; configure the project's Auth URL allow list to include your local and deployed app URLs.

## Test on the Android emulator

Start the app so the emulator can reach the development server:

```bash
npm run dev:android
```

In another terminal, launch the Pixel 6 emulator:

```bash
npm run android:emulator
```

Open Chrome in the emulator and visit `http://10.0.2.2:3001`. The emulator forwards that address to this computer.

## Available scripts

- `npm run dev` — start the development server
- `npm run dev:android` — start the development server for emulator access on port 3001
- `npm run android:emulator` — launch the AfroDesk Pixel 6 virtual device
- `npm run lint` — run ESLint
- `npm run build` — create a production build
