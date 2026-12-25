# Owner handover guide

## Access

1. Open the showroom website and select **Owner dashboard** in the footer, or visit `/admin`.
2. Sign in with the owner password provided by your site administrator.
3. The overview shows current product, publication, category, new-arrival and featured counts.
4. Select **Sign out** when finished on a shared device.

## Add a product

1. Open **Products**, then **Add product**.
2. Enter a name and unique reference code. Choose an existing category and collection.
3. Add the description and any known fabric, colours, sizes, occasion, fit, care or size-guide information. Separate multiple colours and sizes with commas. Enter the original price in INR and the discount percentage. The site calculates the sale price automatically. New products default to 28% off.
4. Choose the current availability. Upload JPEG, PNG or WebP photographs up to 8 MB each.
5. The first image is the primary image. Use **Make primary** or **Move up** to reorder. Edit image descriptions for accessibility. Remove an image and upload its replacement when needed.
6. Use **Preview** to review the unsaved details. Save with **Published** off if you want to review the saved page privately.
7. Select **Save changes**. Use **Preview** beside the saved product to open its owner preview.
8. Select **Publish** in the product list when ready. The public catalogue updates immediately.

## Edit and organize

- Use **Edit** to change any product details, sizes, colours, images or availability.
- Use **Duplicate** to start from an existing product. Give the copy a unique reference code before saving.
- Tick **New arrival** to include a published product in New Arrivals.
- Tick **Featured** to prioritize it in featured sorting.
- Tick **Homepage couture spotlight** to display the product directly below the homepage hero. Selecting a new spotlight replaces the previous one. Publish the product for it to appear publicly.
- Tick **Fictional demo piece** for illustrative products. Demo pieces are excluded from product indexing and the product sitemap.
- Use **Hide** to remove a product from public browsing while keeping it in the dashboard.
- **Remove** permanently deletes the record after confirmation. Hide it instead if you may need it later.

## Categories and collections

1. Select **Categories** or **Collections**.
2. Select the corresponding **Add** button, enter the name and description, and upload a cover photograph.
3. Save the record. Use **Edit** to rename it or replace its cover.
4. Assign products by opening each product and choosing the category and collection.
5. A category or collection can be removed after its products have been reassigned.

## Review the public site

Use **View showroom** to browse the public pages. Check the product page, gallery, search and filters. Hidden products are visible only through the signed-in owner preview. Wishlist favourites are stored on each visitor’s device.

## Launch checklist for the site administrator

- Replace or hide all `VS-DEMO-` products and replace stock photography with approved images.
- Set the real brand, address, hours, phone, WhatsApp, Instagram and Maps details in `business.json`. Empty fields stay hidden.
- Supply the owner password, public site address, HTTPS and persistent storage.
- Set `INDEX_SITE=true` only after reviewing the public content.
- Schedule backups of the complete data directory and verify a restore.
