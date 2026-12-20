# Wear Today

A phone app (PWA) that turns your closet, today's weather and your Google Calendar into one outfit every morning,
and shows it on you.

Everything runs on the phone. There is no server and no AI API key:

| Part | How |
| --- | --- |
| Closet, photos, plans | IndexedDB on the phone. Nothing is uploaded. |
| Tag reading | Tesseract.js (English and Japanese) and ZXing barcodes, on the phone |
| Item colours | Read from the item photo on the phone |
| Outfit picks | Colour, weather, dress-level and rotation rules in `src/domain/outfit.ts` |
| Weather | [Open-Meteo](https://open-meteo.com), free, no key |
| Calendar | Google Calendar API with your own Google sign-in (read only) |
| Avatar cut-out | MediaPipe selfie segmenter, on the phone |
| Try-on picture | [Leffa](https://huggingface.co/spaces/franciszzj/Leffa) on Hugging Face, only when you tap **Put it on me** |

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

## Try-on

**Put it on me** sends your avatar photo and the outfit's item photos to the public Leffa Space on Hugging Face.
It dresses the top, then the bottom (or a dress). Shoes, accessories and an open jacket are shown beside the picture.
Free GPU time without a Hugging Face account is very short; a free account's read token (saved on the phone in **Me**)
gives more. Each picture is kept on the phone, so the same outfit is drawn once.
