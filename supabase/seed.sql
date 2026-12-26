-- Original eight products from Imbue_Products.xlsx. Run after schema.sql.
-- Existing rows are unchanged. Rerunning restores any deleted original products.
insert into public.products (id,name,category,price,description,created_at)
values
  ('pinwheel-keychain', 'Pinwheel Keychain', 'Keychains', 20, 'All colors available Packing + Delivery Charges Applicable', now() - interval '1 seconds'),
  ('star-keychain', 'Star Keychain', 'Keychains', 30, 'All Colors Available Packing + Delivery Charges Applicable', now() - interval '2 seconds'),
  ('canoe-keychain', 'Canoe Keychain', 'Keychains', 20, 'Custom colors available + Delivery Charges Applicable', now() - interval '3 seconds'),
  ('the-heartkeeper', 'The Heartkeeper', 'Home Decor', 219, 'Custom colors available Packing + Delivery Charges Applicable', now() - interval '4 seconds'),
  ('charming-elephant-pair', 'Charming Elephant Pair', 'Home Decor', 399, 'All Colours Available Packing + Delivery Charges Additional Trunks up for prosperity and good luck! This stunning Elephant Statue brings good vibes and clean aesthetics to any room. These adorable elephant figurines bring a touch of charm to any space. Perfect for shelves, desks, bedside tables, or gifting! Available individually or as a matching pair. Weight: 108g + 57g DM us to order yours! Follow @imbue.in for more cool prints ️', now() - interval '5 seconds'),
  ('twistgo-toothbrush-holder', 'TwistGo Toothbrush Holder', 'Travel accessories', 199, 'All Colours Available Packing + Delivery Charges Applicable Twist, Pack & Go! Meet your perfect travel companion Going on a trip? Keep your toothbrush neatly stored wherever you go. Just twist to open, pack your brush, and you''re ready to roll! Convenient travel storage Easy twist-to-open design Compact and travel-friendly Weight: 60g DM us to order yours! Follow @imbue.in for more cool prints ️', now() - interval '6 seconds'),
  ('meow-hook', 'Meow Hook', 'Household Collections', 39, 'All Colours Available Packing + Delivery Charges Applicable Meet your new favorite feline helper! This sleepy kitty is more than just adorable. Purr-fect little hanger ready to add charm, character, and a touch of cat magic to your space. Made for cat lovers! Would you give this charming kitty a home? Weight: 15g DM us to order yours! Follow @imbue.in for more cool prints ️', now() - interval '7 seconds'),
  ('tripod-tray', 'Tripod Tray', 'Household Collections', 259, 'All Colors Available + Delivery Charges Applicable', now() - interval '8 seconds')
on conflict (id) do nothing;
