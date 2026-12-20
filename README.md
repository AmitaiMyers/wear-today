# Wear Today

A phone app (PWA) that turns your closet, today's weather and your Google Calendar into one outfit every morning,
and draws it on a figure that looks like you.

Everything runs on the phone. There is no server and no AI API key:

| Part | How |
| --- | --- |
| Closet, photos, plans | IndexedDB on the phone. Nothing is uploaded. |
| Tag reading | Tesseract.js (English and Japanese) and ZXing barcodes, on the phone |
| Item colours | Read from the item photo on the phone |
| Outfit picks | Colour, weather, dress-level and rotation rules in `src/domain/outfit.ts` |
| Weather | [Open-Meteo](https://open-meteo.com), free, no key |
| Calendar | Google Calendar API with your own Google sign-in (read only) |
| Your figure | A drawn figure (skin, hair, build set in **Me**) wearing the outfit in its real colours: `src/drawing/` |
| Items without photos | Add by hand with a type and colour; drawn from those |
| Optional photo try-on | [Leffa](https://huggingface.co/spaces/franciszzj/Leffa) on Hugging Face, only with your own photo, when you tap **See it on my photo** |

## Run it

```sh
npm install
npm run dev
npm test
```

## Deploy

Every push to `main` builds and deploys to GitHub Pages (`.github/workflows/deploy.yml`).

## Google Calendar

1. In [Google Cloud Console](https://console.cloud.google.com), create a project and enable the **Google Calendar API**.
2. Set up the OAuth consent screen (External, Testing) and add your Google account as a test user.
3. Create an **OAuth client ID** of type **Web application** with the authorised JavaScript origin
   `https://amitaimyers.github.io`.
4. Add the client ID as the repository variable `GOOGLE_CLIENT_ID` (Settings → Secrets and variables → Actions → Variables)
   and re-run the deploy. The client ID is public by design; no client secret is used.

See `docs/design-system.md` for the design tokens and how the figure is drawn.

## Optional photo try-on

With a full-body photo added in **Me → AI try-on on your photo**, **See it on my photo** sends your avatar photo and the outfit's item photos to the public Leffa Space on Hugging Face.
It dresses the top, then the bottom (or a dress). Shoes, accessories and an open jacket are shown beside the picture.
Free GPU time without a Hugging Face account is very short; a free account's read token (saved on the device in **Me**)
gives more. Each picture is kept on the device, so the same outfit is drawn once.
