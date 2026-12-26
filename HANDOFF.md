# IMBUE • Start here and keep this file current

**Required for every contributor, human or agent, in every workspace** — read this file before making changes. Resume from the latest checkpoint below. Continue the existing repository and services. Do not restart the project. Update this same file as you work, on new user inputs, decisions, code or infrastructure changes, checks and failures, and before pausing or handing off. Preserve earlier entries. At the end of each session record the next concrete step and any unresolved risks, and commit the updated log together with the work. Keep secrets, passwords, customer details and private links out of this file and all commits.

## Resume checklist

1. Read the latest entry at the bottom, `AGENTS.md`, `IMPLEMENTATION-PROMPT.md`, `README.md` and `BACKEND.md`. Compare `git status -sb`, `git log -5 --oneline` and `git remote -v` with the log. Fetch the remote first and preserve any uncommitted work.
2. Source of truth is [gowthamaidata/IMBUE](https://github.com/gowthamaidata/IMBUE), branch `main`. Use Node 24, `npm ci`, `npm run dev`. For local admin use private environment variables per BACKEND.md. Use isolated local data for write tests. Never load real Supabase credentials during destructive tests.
3. Use the existing Vercel project **imbue-creations** and Supabase **blgimjpndpjvvxecivxw** (Mumbai) for this demo. Look up deployment status in Vercel and verify the actual URL. Do not create duplicate projects, overwrite cloud data or buy a plan. The user wants the option to transfer GitHub, hosting, database and photos to the client's accounts after approval.
4. Verify the build, desktop and mobile UX, accessible motion controls, product viewer, catalogue, cart, WhatsApp draft and admin isolation. Never actually send a WhatsApp message while testing. Log what was checked and any limits. Respond to the owner in conversational Tamil, with English technical names.

## Owner brief and decisions, in order

- Use [Meiyra](https://meiyra.store/) as a shopping-flow reference. IMBUE, “Shape Your Ideas”, sells 3D-printed items. Use the supplied blue logo reference, Excel product list in INR, WhatsApp catalogue [919344898682](https://wa.me/c/919344898682) and the provided Instagram, YouTube and Facebook links. No online payment. A customer reviews and sends an editable WhatsApp order.
- Client photos will follow. Design previews are illustrative. No access to personal WhatsApp chats is needed. Build now with eight rows from Imbue_Products.xlsx. Plan for roughly 500 products and compressed photos. A signed-in admin manages product data and uploads. Start on free services.
- Use the owner's existing **IMBUE** repository. Build and deploy a temporary Vercel demo, with Supabase database and storage. Do not send the client anything directly.
- Owner disliked the original childish rotating hero. Remove decorative stars and doodles. Use realistic materials and printing motion. Write an implementation prompt and execute it. Provide two separate online-sourced 3D keychain samples, with rotation, zoom, colour and replaceable files. Star Keychain remains a real product in the spreadsheet.
- [Draftly presets](https://www.draftly.space/#presets) and [Scrolltide Ora](https://www.scrolltide.co/#t-ora) inspired cinematic camera movement, restrained typography, technical details and deep blue lighting. Adapt the construction example (logo object, travel tied to scroll, physical motion, portal, timelapse, phase counter and level picker) to printing. It is a creative reference, not a request for trucks or towers.
- Install and apply [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) and use [React Bits](https://github.com/DavidHDev/react-bits) alongside it. Maintain this ongoing Markdown record for future workspaces. Every successor must update it.

## Work log

### 01 · Initial storefront
Local commits 5d6e609 and c5d40d6 implemented the Next.js store, catalogue seed, editable bag, wishlist, search, custom quote, WhatsApp order, admin interface, initial Three.js viewer and tests. Product data lives in lib/products.json and supabase/seed.sql. No original product photos yet.

### 02 · Design revision and service setup
Reviewed existing code and wrote IMPLEMENTATION-PROMPT.md. Modelled and rendered a branded printer laying filament on a twisted vase with Blender. Added a muted macro loop and poster, visibility and reduced-motion handling. Began product-specific loaders and tests. Installed UI UX Pro Max locally under .agents/skills/ui-ux-pro-max at upstream revision 6ee57c6. Ran the design-system search for a 3D studio storefront with motion level 9. Chose scroll storytelling, geometric hierarchy and direct shop shortcuts. Reviewed the requested references and fetched React Bits at 43b7952.

Created and configured the free demo Supabase and Vercel projects. Applied schema and seed, confirmed eight rows across four categories. Vercel stores SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. Admin access requires Supabase Auth plus public.imbue_admins membership. Cloud deployment and sign-in still to be verified. Next, finish the sample assets, interactive print sequence and checks.

### 03 · Keychains, access and continuity
Added the mandatory continuation instructions in AGENTS.md and this file. Provisioned a dedicated demo admin, verified Supabase Auth, one admin membership and eight readable products. Credentials are shared separately. Generated both self-contained keychain models and WebP previews with Blender. Fixed an inverted rig and cropped framing by rotating around the world origin. Sources, licences, art pipeline and swap procedure are in artwork/sources. Began a second lighting pass for the cinematic hero.

### 04 · Interactive print room
Implemented an original dark studio and Playfair Display typography, with a lightweight, accessible adaptation of React Bits BlurText and the supplier's licence. The Blender and Three.js surfaces use the same radius function. A native scroll section builds the ribbed form across 160 simulated layers and four chapters. Hover to preview a chapter, click or use the range input to seek. A brass tip follows the changing cross-section. The final camera move travels into the vase to find the extruded IMBUE mark. This is a visual time-lapse, not a slicer or manufacturing toolpath. Reduced motion and short screens use manual selection. Direct shopping skips the sequence. Initial TypeScript check passed. Inspected desktop and mobile poster layouts. Production and interaction checks in progress.

### 05 · Review and integration checks
Reviewed actual 3D frames on a desktop and phone, corrected the slider styling and base material, and drew six distinct line illustrations for items that lack client photos. Their photo-pending labels remain, and a photo supplied through admin takes precedence. A local, isolated API check confirmed login, denied anonymous writing, product creation with a WebP, a price update, deletion, image cleanup, logout and eight remaining records. It did not change the live Supabase catalogue.

The first local browser run competed with Blender and the build. It was interrupted after timeouts. Added focused process tests for both user-controlled and scroll-driven motion. The first build passed. Fixed a test-only TypeScript DOM type, then started a fresh release build. Continue by checking the final run and the production URL before delivery.

The completed dark studio loop is a silent 72-frame, 864 × 576 H.264 export at 16 fps. The final typecheck passed. No secrets are tracked.

### 06 · Release verification in the new workspace
The owner requested continuation from checkpoint 05, permission to install needed dependencies, and ordered demo links after review. Fetched main at 070d3b8. UI UX Pro Max was already present. Used Node 24 and a writable temporary npm cache after the default cache failed. Production build and typecheck passed. All 26 local Playwright tests passed in desktop and mobile Chromium, including scroll, manual controls, both keychains, fallback rendering, playback, cart and WhatsApp drafts. A separate local server with temporary credentials confirmed anonymous writes returned 401, login worked and logout cleared the cookie.

Vercel production matched 070d3b8. Checked the homepage and admin responses, confirmed eight public items and anonymous Supabase mode, and reviewed live hero screenshots at 390 and 1440 px with no horizontal overflow. Chromium rejected the workspace certificate chain. Used a temporary browser-only HTTPS exception for public checks after curl succeeded with verification enabled. No cloud credentials entered, catalogue writes or WhatsApp messages.

All 12 live storefront checks passed on desktop and mobile. No application edits needed. Next verify authenticated production admin access with owner credentials in a trusted browser, then replace illustrations with approved photos and confirm seller details before customer launch.

### 07 · Studio edition
The owner requested a UI-only client demo with subtle premium grading and interactive 3D across the site. Read the existing brief and handoff, inspected the storefront and rendering code, ran the bundled UI UX Pro Max design search, reviewed Draftly, Scrolltide and Three.js references, and wrote DESIGN-PROMPT.md before implementation.

Added Lagoon, Amethyst and Pewter treatments to the hero, connected the finish to the print study and material viewer, and added a mipmapped filament bump profile. The hero grades the rendered footage as a whole. The scroll scene changes the mesh material. Six new Blender design studies complete the eight on-demand previews. Uploaded photos still take priority. Rendering sources and replacement notes are under artwork. Updated the collection, about section and responsive controls without changing prices or backend behavior. Inspected layouts at 320, 390, 800 and 1440 CSS pixels. Fixed selection during curve conversion in Blender and replaced a self-intersecting heart edge with a scaled contour. Release build and typecheck passed.

All 30 desktop and mobile Playwright tests passed, including finish continuity and opening each of the six additional models. The standalone demo also built and displayed the interactive heart frame over loopback HTTP. The managed browser blocked file URLs. Next check the production alias after push. Owner-approved photographs and authenticated cloud admin verification are still pending. No WhatsApp messages were sent.

Production verification completed for 8555ac5 on the existing Vercel project. The public homepage had the new finish control. All eight GLBs and eight WebPs matched local files byte for byte over verified HTTPS. All six additional live browser checks passed across desktop and mobile for finish selection, the six new model previews and a personalised WhatsApp draft. The public Chromium tests used the same temporary certificate exception as checkpoint 06. Next review the sample designs with the owner before replacing them with client imagery.
