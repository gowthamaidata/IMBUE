# IMBUE catalogue and admin setup

The checked-in catalogue in `lib/products.json` contains the eight spreadsheet entries. A stock value of `null` means the quantity is untracked. Zero marks an item sold out. WhatsApp creates a draft for the buyer to send. The store does not reserve stock or store orders. After confirming a sale, update quantities on `/admin`.

## Pick a storage mode

- **Read-only preview** works with no environment variables. It uses the bundled catalogue. Sign-in and mutations are disabled.
- **Local editing** is for a single development server. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the untracked `.env.local`. Use a random password of at least 12 characters. Leave both Supabase variables unset and restart the server. Local data lives in the ignored `.imbue/` folder after the first edit. Back it up before switching modes. Vercel disables this option.
- **Supabase** takes precedence when both Supabase variables are set. The cloud database becomes the source of truth. A partial configuration disables editing. Changes in local mode are separate and do not sync automatically.

## Connect Supabase

1. Create a dedicated Supabase project in the intended owner's account. Run [the schema](supabase/schema.sql) in the SQL Editor, followed by [the seed](supabase/seed.sql) once. Re-running the seed restores deleted original products without overwriting edited rows.
2. In Authentication, disable new public sign-ups and create a confirmed admin user with a unique password or send an invitation through your own configured onboarding flow. Copy the user's UUID from Authentication → Users.
3. In the SQL Editor, allowlist that UUID using the following statement. Only a database administrator should be able to change this list.

   ```sql
   insert into public.imbue_admins (user_id) values ('REPLACE-WITH-USER-UUID');
   ```

4. Set `SUPABASE_URL` to the project URL and `SUPABASE_PUBLISHABLE_KEY` to the publishable key under Project Settings → API Keys. Use server environment variables in the Vercel project for the environments that should use this catalogue. Keep local admin variables off hosted deployments. Redeploy after configuration changes. **Never use the secret or service-role key here.** The application relies on row level security.
5. Check the storefront and log in at `/admin` over HTTPS. Add a test product with a photo, confirm it appears in a second browser, edit the price, then delete the test product. Check that the photo disappears from Storage. Try a non-admin account to verify that access is denied.

The admin session lasts up to one hour. Its cookie is HTTP-only and same-site. To revoke access, delete the corresponding `public.imbue_admins` row. The next write must pass both the API allowlist check and Supabase's row level security policies.

## Photos and handover

- Each product accepts up to five JPEG, PNG or WebP photos. Keep new files under 4 MB combined per save. The server checks the decoded file type, limits source images to 32 megapixels, applies orientation and writes WebP thumbnails up to 1400 pixels on the longest side. Use only public product imagery. Do not upload personal documents or private customer photos.
- Photo uploads and database changes use separate services. If an operation fails, the API attempts to remove orphaned images. Review server logs for cleanup warnings and verify unused files before removing them.
- To preserve catalogue data and storage URLs, transfer the Supabase project to the client's organisation when eligible. When migrating to a fresh project, reapply the schema, migrate the products and bucket contents, update the stored public image URLs to the new project, and grant the client's new auth UUID access. For local edits, the simplest handoff for a small set is to reapply changes and upload local WebPs in the connected dashboard.
- Transfer the GitHub repository and hosting project to the client, verify environment settings, remove previous admin memberships, and verify storefront, admin sign-in and the WhatsApp draft before switching the domain.
