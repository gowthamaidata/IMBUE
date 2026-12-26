# IMBUE Creations

IMBUE's Next.js storefront uses INR pricing and opens a prefilled WhatsApp chat with the business. The customer reviews and sends the message. The store takes no online payments and does not record orders. There is no Shopify dependency.

## Run

Use Node 22.13+ (tested with 24) and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The homepage and shopping flow work immediately from eight supplied spreadsheet records. Without credentials the admin is disabled. For admin editing, create an untracked .env.local using .env.example and follow [the backend guide](BACKEND.md). Never commit that file.

- **Storefront** at `/` includes search, sorting, category filters, photo galleries, saved items and a bag with per-item quantity, colour and notes. The wishlist and bag are local to the browser. The catalogue reloads on each new page request.
- **Admin** at `/admin` handles products, stock, categories and up to five compressed images per product. Choose a cover photo to replace the placeholder. Blank stock means untracked. Zero disables purchasing.
- **Custom prints** can be requested directly through Custom order. The 3D studio also prepares a design enquiry with selected shape and colour. The phone is configured in lib/shop.ts and the social links in components/Store.tsx.
- **Artwork** uses original illustrative Blender models, a WebP fallback and Three.js. These are concept illustrations, not photos of stock. The vector mark is an approximation of the supplied logo screenshot. The model source is artwork/export.py. To regenerate public/studio.glb with Blender 4.3 and the dev dependencies installed, run `npm run models`. The runtime honours reduced motion, pauses offscreen and defers 3D loading on data saver.
- **Accessibility** includes keyboard rotation, a pause control, native dialogs and labelled inputs. Without WebGL the static hero and all shopping functions remain available.

## Verify

```sh
npm run build
npm start
# from a second terminal
npm test -- --workers=2
```

Tests use Chromium from /usr/bin/chromium or a Playwright Chromium installation (`npx playwright install chromium`). Run against a fresh seeded catalogue. PLAYWRIGHT_BASE_URL overrides the default localhost URL. Tests inspect draft links without sending any messages.

## Deploy and transfer

Push this directory as the repository root. Import the private repository into Vercel with the Next.js preset. Use a plan that permits the intended use. Set the Supabase variables described in [BACKEND.md](BACKEND.md) and deploy. Without both variables a Vercel deployment shows a read-only preview from the seed. Do not expose a local admin password or a Supabase secret key to the browser.

Confirm the seller's number, item prices, delivery terms, product photos, logo and stock before sending the site to customers. The linked backend guide covers client transfer and migrating photographs.

## Standalone customer demo

Run `npm run demo` for a single IMBUE-Demo.html file. Open it directly in a modern browser. It contains the public seed, compressed models, textures and fonts. Admin sign-in and live Supabase data are excluded. Use an internet connection to open WhatsApp or external social links. Bag persistence on file URLs depends on browser privacy settings.
