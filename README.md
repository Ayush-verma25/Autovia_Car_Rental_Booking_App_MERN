# Autovia Car Rental

Autovia is a React/Vite car-rental frontend and an Express/MongoDB API. The
frontend and API are deployed as separate Vercel projects.

## Local development

1. Copy `client/.env.example` to `client/.env.local` and set `VITE_BASE_URL`
   to the local API URL.
2. Copy `server/.env.example` to `server/.env` and provide working MongoDB and
   ImageKit credentials. Use a unique random `JWT_SECRET`.
3. In `server`, run `yarn install` and `yarn start`.
4. In `client`, run `yarn install` and `yarn dev`.

## Deploy to Vercel

Create two Vercel projects from this repository:

### Frontend

- Set the project root to `client`.
- Use `yarn build` as the build command and `dist` as the output directory.
- Set `VITE_BASE_URL` to the public URL of the deployed API (without a trailing
  slash), and set `VITE_CURRENCY` to the desired display currency.
- Redeploy after changing either `VITE_` variable; Vite embeds these values in
  the public browser bundle.

### API

- Set the project root to `server`. The included `vercel.json` routes requests
  to the Express application as a Vercel Node function.
- Configure `MONGODB_URI`, `JWT_SECRET`, `IMAGEKIT_PRIVATE_KEY`,
  `IMAGEKIT_URL_ENDPOINT`, and `CLIENT_URLS` in the Vercel project settings.
- `CLIENT_URLS` is a comma-separated list of exact frontend origins, including
  any preview origins that need API access. `IMAGEKIT_PUBLIC_KEY` may also be
  set for ImageKit account configuration.
- Redeploy after setting environment variables.

## Environment safety

Never commit `.env` or `.env.*` files. The `.env.example` files contain
placeholders only. Values beginning with `VITE_` are public and must never
contain secrets. If a credential was ever committed or shared, rotate it
before deployment; removing a file does not erase it from Git history.
