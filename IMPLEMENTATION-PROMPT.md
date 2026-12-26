# IMBUE Creations · Storefront brief

Build a premium, mobile-first studio storefront in the existing Next.js App Router project. Let customers see how a print is made, inspect individual models and order through WhatsApp. Keep the logo, navy and cyan palette, supplied products and INR pricing. Preserve the search, wishlist, bag, custom order and admin journeys.

## Homepage

Replace the spinning toy group and decorative stars, dashed lines and doodles with a cinematic close-up of a 3D printer laying filament along a fluted vessel. Let one gentle camera move reveal the real geometry. Show the brass nozzle, ridges, brushed metal and contact shadows. Use a single typographic hierarchy, ample negative space, crisp labels and editorial studio imagery. Include a visible pause button, a reduced motion poster and a deliberate switch from print footage to interactive 3D. Keep the buttons and headline legible at phone and desktop sizes. Review the entire page for a consistent visual language.

## Product inspection

In components/ShopUI.tsx and components/Store.tsx, let two existing products open their own interactive model via View in 3D. Prefer Pinwheel Keychain if a suitable reusable model is available. Download two reusable 3D source assets, document licences and authors, and adapt them as self-contained GLBs. Distinguish design previews from actual product photography. Reuse Three.js and the existing viewer controls. Support full rotation, zoom, reset and colour selection. Keep the customer’s selection, notes and quantity when returning to the item. Provide fallback previews for WebGL failures. Use a simple per-product mapping so the owner can replace the examples later without changing the viewer.

## Delivery

Preserve Supabase row-level security, admin editing, image upload and WhatsApp drafts. Verify mobile and desktop interaction, draft content, graceful fallbacks and production build. Publish the tested code to gowthamaidata/IMBUE and deploy the demo to the existing Vercel project imbue-creations. Keep credentials out of Git and public bundles.

## Art direction and interaction revision

Translate the owner's construction scroll examples to the physics of a print. Move from the branded macro shot to a dark blue studio where scrolling builds a spiral vessel, one layer at a time. Tie the toolpath to the same surface as the print. Offer accessible phase jumps, a live layer gauge and a camera transition into the opening. Keep the shop one click away. Use Ora's restrained contrast and technical typography as inspiration and adapt React Bits motion with a reduced motion alternative.
