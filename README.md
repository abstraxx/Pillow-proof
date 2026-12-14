# Pillow Proof

Parents take a photo of their child's bed, tap the pillow, and get a night "security camera" video of the tooth fairy swapping the tooth for a coin. The video is made by an AI image-to-video model with the room photo as the first frame.

Working name. Check the name for trademarks before launch.

## How it works

1. **App** (Expo, iOS and Android): the parent picks a photo, taps the pillow, and chooses a scene, fairy glow and camera look. Each install signs in anonymously, so there is no sign-up form.
2. **`create-clip`** (Supabase Edge Function): checks the request, takes one credit, and sends the photo and the prompt from `supabase/functions/_shared/prompt.ts` to fal.ai's queue.
3. **`clip-status`**: the app asks every 5 seconds. When fal.ai is done, the video is copied into the private `clips` bucket and the room photo is deleted. If anything fails, the credit is given back.
4. **`revenuecat-webhook`**: adds credits when a pack or a Tooth Club renewal is bought.

Until the keys are added, the app runs in **demo mode**: the whole flow works, but no video is made.

## Run it

```bash
npm install
cp .env.example .env   # fill in later; demo mode works without it
npx expo start
```

Open it in Expo Go to try the screens. In-app purchases need a development build (`npx eas-cli@latest build --profile development`).

## Connect the backend

1. Create a Supabase project. Turn on **Anonymous sign-ins** under Authentication.
2. `npx supabase link --project-ref <ref>` then `npx supabase db push` (creates the tables, credit functions and buckets).
3. `npx supabase secrets set FAL_KEY=<fal.ai key> REVENUECAT_WEBHOOK_SECRET=<any long random string>`
4. `npx supabase functions deploy create-clip clip-status` and `npx supabase functions deploy revenuecat-webhook --no-verify-jwt`
5. Put the project URL and anon key in `.env`.

## Store setup

- App Store Connect / Google Play: consumable products `clips_3` and `clips_10`, and a monthly subscription `tooth_club_monthly`.
- RevenueCat: add the products to a "default" offering, put the public SDK keys in `.env`, and add a webhook to `https://<ref>.supabase.co/functions/v1/revenuecat-webhook` with the Authorization header `Bearer <REVENUECAT_WEBHOOK_SECRET>`.
- Credits per product are set in `CREDIT_PRODUCTS` (default 3, 10 and 4).

## Video model

Default: `fal-ai/veo3.1/lite/image-to-video`, 8 seconds, 720p, with sound. About $0.03 to $0.05 a second on fal.ai, so roughly $0.40 a clip. Change it with the `FAL_MODEL` secret. If you switch models, check that model's input names in `create-clip`.

## Rules to keep

- Parents buy, not kids. List the app in Photo & Video or Entertainment, not the Kids category.
- Room photos are deleted after each clip. The prompt asks for no people in the video.
- Stay clear of other apps' names, characters and branding.
