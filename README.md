# Aarohan Admin Portal

Light-theme appointments and counsellors management portal for **Aarohan Counselling & Guidance Center**, deployed on Cloudflare Pages (`https://aarohan-admin.pages.dev`) sharing the `aarohan-db` Cloudflare D1 database.

## Local Development
```bash
npm install
npm run dev
```

## Deploy to Cloudflare Pages
```bash
npm run build
npx wrangler pages deploy dist --project-name=aarohan-admin --branch=main
```
