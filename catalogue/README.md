# Development data

Sample data for building and testing the shop. **Not launch data.** The handoff spec (tokens, components, page links) is the Claude Doc "OUD & ORIGIN: Developer handoff": https://claude.ai/artifact/7VSsTV8cemmiPbgJcSRxy8

| File | Holds |
|---|---|
| designer-products.json / .csv | 200 designer products, 390 sizes |
| own-perfumes.json | Our 4 house perfumes + 2 ml samples, 4 harvests |
| shop-settings.json | Families, brands, price bands, layering and discovery sets, samples, gifting, gift cards, delivery fees, payments, returns, order statuses, loyalty, atelier, Finder questions, collections |
| sample-data.json | 24 customers, 60 orders, a return, gift cards, codes, reviews, staff roles. Ada (cus_001) and orders OO-10482, OO-10377, OO-10291, OO-10519 match the designs |

Emails use example.com, phones keep the last 4 digits only, addresses are street and district only.

# Designer products

200 designer products, 390 sizes (one CSV row per size). Made 3 Dec 2026 for building and testing the shop. **Not launch data.**

| Brand | Products | Where the names, sizes and prices came from |
|---|---|---|
| Tom Ford | 48 | tomfordbeauty.com (USD) |
| Kayali | 42 | kayali.com, UAE store (AED) |
| Parfums de Marly | 34 | parfums-de-marly.com (EUR) |
| Initio | 20 | us.initioparfums.com (USD) |
| Xerjoff | 19 | xerjoff.com (EUR) |
| Amouage | 17 | amouage.com (USD) |
| Byredo | 10 | estimate: site could not be read |
| Creed | 10 | estimate: site could not be read |

Types: 178 perfumes, 20 body mists, 2 hair mists. Shelf is always `designer` (our own perfumes are not in this file).

## Files
- `designer-products.json`: `{ meta, brands, products }`, one object per product with a `variants` list.
- `designer-products.csv`: the same data flat, one row per size (SKU).

## Product fields
`id` (brand--name[--type], unique), `brand`, `brand_slug`, `shelf`, `name`, `collection`, `type` (perfume, body_mist, hair_mist), `concentration`, `family` (one of the shop's five: Oud & Smoky, Warm & Spicy, Fresh & Woody, Sweet & Gourmand, Floral), `key_notes` (up to 6), `notes_source`, `made_for`, `variants[]` (`sku`, `size_ml`, `price_ngn`, `list_price`, `list_currency`, `stock_status` in_stock / low_stock / sold_out, `stock_qty`), `from_price_ngn`, `image_url`, `official_url`, `data_source`.

## Things to know
- **Prices are placeholders.** Brand list price converted at 1 USD = ₦1,100 (1 AED = 0.2723 USD, 1 EUR = 1.08 USD), rounded to ₦500. No duty, shipping or margin.
- **Stock is made up**, spread the same way every run: about 8% sold out, 12% low stock.
- **Images link to the brands' own CDNs.** Fine for local development; do not ship them without permission.
- **Byredo and Creed** names are real but sizes and prices are estimates (`data_source: manual, check before launch`).
- About 59 products had thin notes on the brand page; their notes are from general knowledge (`notes_source: general knowledge, check before launch`).
- **Products drawn in the designs use the designs' prices** (`price_source: Figma designs`): Creed Aventus 100 ml ₦420,000, Byredo Bal d'Afrique 100 ml ₦310,000, PdM Layton 125 ml ₦295,000, Tom Ford Oud Wood 50 ml ₦330,000, Kayali Vanilla 28 and Burning Cherry 48 body mists ₦38,000 (designs say 250 ml; the brand site lists 125 ml).
