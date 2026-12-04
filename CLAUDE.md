# OUD & ORIGIN

Online shop for a Lagos perfume house with two shelves in one bag: **our own perfumes** (single-origin oud, numbered by batch, e.g. "Smoked Agarwood | 07") and **designer brands** (Tom Ford, Creed, Kayali, Amouage…). This repo was the old "Opal Scents" shop and is being rebuilt on branch `refactor/oud-and-origin`.

## Sources of truth
- Developer handoff (tokens, type, components, motion, 65-page Figma map, known conflicts): https://claude.ai/artifact/7VSsTV8cemmiPbgJcSRxy8. **Designs win over data.**
- Store plan (agreed URLs, phases, workflows, data model, admin, messages, open decisions): https://claude.ai/artifact/RvviFHC1WGtLyVfmeU5h25. Its URLs win over the handoff's suggested routes (redirects in `next.config.ts`).
- Data files: `catalogue/` (200 designer products, 4 own perfumes + harvests, `shop-settings.json`, `sample-data.json`). Sample data only.
- Full build plan: `C:\Users\DELL\.claude\plans\do-you-see-the-snuggly-blanket-of-1575552e-c1f3-430b-b338-4d9c5f469b79.md`.

## Decisions taken
- Keep Supabase (no Medusa). Phase 1 (launch) in full; Phase 2/3 only as schema.
- Sign-in by **email code only** (`signInWithOtp` / `verifyOtp`), no passwords.
- Emails: Resend + React Email. WhatsApp/SMS go through a log-only provider until one is chosen.
- Payments: Paystack (card, bank transfer, USSD). Webhook is the only thing that marks an order paid.
- Open decisions (return window, fees, cut-off, layering %, loyalty, provider…) are **never hard-coded**: they live in the `settings` table (seeded from `shop-settings.json`) and are read via `getSettings()`.

## Stack
Next 16 (App Router; `proxy.ts` replaces middleware) · React 19 · Tailwind v4 (`@theme` in `app/globals.css`) · Supabase (`@supabase/ssr`) · GSAP + Lenis · zod · react-hook-form · lucide-react. No Redux: Server Components read, server actions write.

## Layout
- `app/` has two root layouts: `app/(shop)/layout.tsx` (header, footer, bag, cookie banner) and `app/admin/layout.tsx` (ink sidebar). Moving between them is a full page load, so links from admin to the shop are plain `<a>`. Unmatched URLs render `app/global-not-found.tsx` (`experimental.globalNotFound`). Fonts live in `lib/fonts.ts`.
- `app/` routes. `proxy.ts` + `lib/supabase/proxy.ts`: public by default, `/account/*` needs sign-in, `/admin/*` needs staff, maintenance mode from settings.
- `lib/supabase/`: `server.ts` (user, RLS), `public.ts` (anon, cacheable), `admin.ts` (service role: only after an explicit check), `client.ts` (browser). All typed with `types/database.ts`.
- `lib/auth/guards.ts`: `requireUser()`, `requireStaff(roles)`. Every server action that uses `supabaseAdmin` authorises itself first.
- `lib/data/` server-only reads (`catalogue.ts`, `settings.ts`, `bag.ts`), cached with `unstable_cache` tags `catalogue`, `settings`, `content`.
- `lib/actions/` server actions (zod-validated). `lib/domain/` pure logic. `lib/format.ts` (`naira()` → `₦185,000`).
- `components/ui` (Button, fields, Price, FamilyChip, Section…), `components/layout` (Header, Footer, CookieBanner…), `components/product`, `components/motion`.

## Database (Supabase project `ueadpcijcoweapbxzevn`, linked; no Docker locally)
- Migrations in `supabase/migrations/`, applied with `npx supabase db push --remote --yes`. Reads: `npx supabase db query --remote --read-only -f file.sql`. Types: `npx supabase gen types typescript --remote > types/database.ts`.
- Money is integer **naira** (`*_ngn`); shelf prices include 7.5% VAT.
- Order numbers `OO-#####` (new from OO-10600), returns `RT-####`. Status machine enforced in SQL by `transition_order()`: awaiting_payment → paid → packed → with_rider / ready_to_collect → delivered → return_requested → returned → refunded, plus cancelled.
- Key RPCs (service role only): `quote_cart`, `place_order`, `mark_order_paid` (returns paid/duplicate/mismatch/late/not_found), `transition_order`, `transition_return`, `expire_unpaid_orders`, `enqueue_notification`. `search_products` is public.
- Notifications go to `notification_outbox`; templates switched on/off in `message_templates`.
- Staff roles owner / manager / fulfilment in `user_roles` → `app_metadata.role` (legacy `admin` = owner).
- RLS on every table; anon cannot read `variants.cost_ngn`, orders, profiles or payments (`npx tsx scripts/check-rls.mts`).
- Old tables kept as `legacy_*`. `supabase/backup/` holds a private snapshot of the old DB: gitignored, never commit.
- Seed: `npx tsx scripts/seed.ts` (`--reference` skips people and orders). Ada = `cus_001`; her orders OO-10482 (₦204,200), OO-10377, OO-10291, OO-10519 must match the designs.

## Checkout and payments
- Bag: `carts` + `cart_lines`; guests get an httpOnly `oo_bag` cookie. All edits in `lib/actions/bag.ts`; prices only from `quote_cart`.
- `placeOrder` (`lib/actions/checkout.ts`): zod-validates (`lib/domain/checkout.ts`), quietly withdraws any earlier unpaid order from the same bag (`supersede_unpaid_orders`), calls `place_order`, inserts a `payments` row, then opens Paystack (card/USSD hosted checkout, or a one-time transfer account via `/charge`).
- Paid only via `mark_order_paid`: from the webhook (`/api/webhooks/paystack`, signature + `webhook_events` dedupe) or server-side verify on the thanks/transfer pages (`lib/payments/confirm.ts`).
- Guest order pages need the HMAC link token (`lib/order-link.ts`); owners and staff see their orders signed in.
- Test webhooks locally: `npx tsx scripts/simulate-paystack-webhook.mts <reference> <amount_ngn> [--id=N] [--bad-signature]` (refuses live keys).
- Expiry: `/api/cron/expire-unpaid` on Vercel Schedules (`vercel.json`, path target + `CRON_SECRET`, every 15 min). Stock holds lapse at `expires_at` regardless.
- Env names are in `.env.example`.

## Sign-in and account
- `/account/sign-in` → `/account/sign-in/code` (`lib/actions/auth.ts`): `signInWithOtp` then `verifyOtp`; tries and code minutes from `settings.sign_in`, counted in `otp_attempts`; email held in the httpOnly `oo_signin` cookie between steps. On success: `link_guest_orders`, then `merge_guest_cart` (guest bag joins the account bag).
- The project issues **6-digit** codes (Supabase Auth OTP length 6; `SIGN_IN_CODE_LENGTH` in `lib/auth/code.ts`). Supabase's built-in mailer refuses `@example.com` and is heavily rate-limited: real code emails come with the Resend auth hook (M6). For sample accounts in dev: `npx tsx scripts/dev-sign-in-code.mts ada@example.com` prints a working code.
- Account pages live in `app/account/(area)` (menu layout) and `app/account/(print)` (receipt). Reads in `lib/data/account.ts` use the RLS client; writes in `lib/actions/account.ts`. Consent changes are logged to `consent_log`. Deleting an account removes the auth user; orders stay, detached.

## Emails and notifications
- Sign-in codes are sent by **Supabase Auth** using the branded templates in `supabase/templates/` (pasted into Dashboard → Auth → Emails). Its built-in mailer allows ~2 emails/hour; move to Resend (auth hook or custom SMTP) once a domain is verified.
- Everything else: SQL/app code queues rows in `notification_outbox` (`enqueue_notification` RPC, `enqueue()` in `lib/notify/send.ts`); `processOutbox()` renders `lib/notify/templates.tsx` (React Email, blocks in `emails/components.tsx`) and sends with Resend (idempotency key = outbox id, 5 tries with backoff). Templates load their order at send time; switched off in `message_templates`.
- Sent straight after payment/transfer/first sign-in via `after()`; the rest by `/api/cron/send-outbox` (every 15 min) and `/api/cron/abandoned-bags` (hourly, marketing consent only). WhatsApp/SMS are log-only (`skipped`).
- `EMAIL_FROM` is `onboarding@resend.dev` until there is a domain; that sender only delivers to the Resend account owner, so `EMAIL_REDIRECT_TO` sends every email there with `[to …]` in the subject (ignored in production). Without it, `@example.com` recipients are skipped.
- Preview any template: `GET /api/dev/email?template=order_confirmed&number=OO-10482` with the `CRON_SECRET` bearer header (off in production).

## Shopper features (M7)
- Wishlist hearts (`components/product/wishlist-button.tsx`, saved ids from the root layout via `SavedProvider`); back-in-stock alerts at `/alerts/set` (SQL trigger sends them); price drops via the `after_variant_price_drop` trigger.
- Returns: `/account/returns{,/new,/[number]}`; rules in `lib/domain/returns.ts` and again in the `request_return` RPC; photos go to the private `return-photos` bucket after in-browser resizing.
- Reviews: form on product pages, saved `pending` (moderated in admin), `verified` when a delivered order holds the product.
- Finder `/finder` → `/finder/results?r=<share_token>`; scoring in `lib/domain/finder.ts` from the questions in `settings.finder`.
- Bundles: `lib/data/bundles.ts`, `addBundleToBag` (layering, discovery, pick-your-own); pages `/layering`, `/layering/[slug]`, `/discovery`, `/gifts`.
- Contact `/contact` → `/contact/sent`; newsletter double opt-in `/newsletter/confirm` and button-press `/newsletter/unsubscribe`.

## Admin (M8)
- Roles and menu in `lib/admin/nav.ts` (owner all; manager no settings/staff/activity; fulfilment orders, fulfilment, returns, inventory). Pages call `getStaff()` / `requirePageRole()` (`lib/admin/session.ts`, 404 for the wrong role); actions call `requireStaff()` and `audit()` (`lib/admin/audit.ts` → `audit_log`).
- Reads in `lib/admin/data/*` use `supabaseAdmin` after the role check; writes in `lib/actions/admin/*`.
- Order moves go through `transition_order` (buttons from `staffMoves()` in `lib/domain/order-status.ts`, which mirrors the SQL). Handing to a rider needs the rider's name and phone. Cancelling a paid order refunds it at once (`issueRefund()` in `lib/admin/refund.ts`: Paystack, store credit code, or recorded manual); if Paystack refuses, the order stays cancelled and can be refunded from its page.
- Returns: `/admin/returns` (tabs To decide / On the way back / To refund / Closed). Approve or decline (reason required), receive with a sealed check and per item back on the shelf (a `returned` stock movement; a set restocks its part lines) or write off, then refund (owner/manager) or close without one. All through `transition_return`, which moves the order and sends the emails.
- Products (owner/manager): list with shelf/status/stock filters; editor at `/admin/products/[id]` (sizes and prices, sale dates, landed cost and margin, details and Finder tags, photos by link, SEO, publish/unpublish/archive). Publishing needs a priced size and a photo. A price change needs a reason: the `variants_price_log` trigger writes `price_changes` and the action adds who and why. Saves call `updateTag("catalogue")`.
- Inventory: `/admin/inventory` (by size and location, low/sold-out filters) and `/admin/inventory/[variantId]` (record received/returned/damaged/tester/decanted/count, transfer between locations, movement history). Stock changes only through `stock_movements`; never write `stock_levels`.
- Reviews `/admin/reviews` (publish, hide, feature, reply; ratings follow by trigger), discounts `/admin/discounts{,/[id]}` (codes; store/discovery credits under Credits; each code keeps its own type, `first_order` is a naira amount in `quote_cart`), customers `/admin/customers{,/[id]}` (staff roles excluded; orders, returns, consent, addresses, staff note). Shoppers hold a `user` row in `user_roles`, so filter staff by role name.
- Owner only: Settings `/admin/settings` (typed fields for the open decisions in `lib/admin/settings-fields.ts`, paths like `methods[same-day].fee_ngn`; only listed fields change, the rest of the row is kept; `updateTag("settings")`; email templates on/off), Staff `/admin/staff` (add by email, change role via `set_staff_role`, never fewer than one owner), Activity log `/admin/activity` (filter by entity or person). Inbox `/admin/inbox` (owner/manager): contact messages new → open → replied → closed; reply from the mail client.
- Admin forms use `ActionForm` (`components/admin/action-form.tsx`) so a failed submit keeps what was typed; entry forms that should clear after success key on `state.at`.
- Pick lists print from `/admin/orders/pick-list?ids=…` and stamp `pick_list_printed_at`. Sign in as staff in dev with `scripts/dev-sign-in-code.mts owner@example.com` (or manager@, packing@).

## Content and SEO (M9)
- Legal pages (`/privacy`, `/terms`, `/cookies`) use `ContentPage` / `ContentSection` / `Facts` (`components/content/content-page.tsx`); the editorial help pages are built to their Figma frames (see Design rules). Figures (fees, cut-off, windows, VAT) come from `getSettings()`, never typed into copy. The legal pages are drafts: get them reviewed before launch.
- The cookie policy lists the cookies the shop really sets; add any new cookie (or analytics) there first. `CookieChoicesButton` reopens the banner (`oo:cookies` event).
- `app/sitemap.ts` (public pages, brands, families, layering sets, published products) and `app/robots.ts` use `NEXT_PUBLIC_SITE_URL`. Private and transactional pages set `robots: { index: false }`; shelf pages canonicalise filtered URLs. Structured data via `JsonLd` (`components/content/json-ld.tsx`): Store + WebSite search on home, FAQPage on help, Product on product pages, BreadcrumbList in `Breadcrumbs`.
- Accessibility check: axe-core from `node_modules/axe-core/axe.min.js`, run with reduced motion on (fade-ins hide headings from axe otherwise). Decorative placeholder text is drawn with CSS `content` so it isn't read or contrast-checked.

## Design rules (handoff)
Colours: canvas `#FFFEFC`, panel `#F9F6F0`, ink `#1B1B19`, peach `#FBE7D2` (hero and #OudAndOrigin band only), caramel `#935C37` (eyebrows, focus ring), berry `#B4002A` (errors, sale). Square corners everywhere. DM Sans; Cormorant Garamond for the logo only. Headings Light caps. Prices SemiBold tabular. Focus: 2 px caramel ring outside. Motion is quiet and fully off under reduced motion. Custom type utilities (`text-h2`, `text-eyebrow`, `text-btn-lg`…) are registered with tailwind-merge in `lib/utils.ts`: add new ones there too.
- Designer images come from the brands' CDNs and are **for development only**: do not ship without permission.
- Figma file `lM7InL20VX4JX7S2XQe63x` (Storefront page 3:5, Components 3:4) is the visual source. Photos taken from it live in `public/images/{home,families,products}` (studio shots warm-graded to match the design; house-perfume photos are design stand-ins, stored as `/images/products/<slug>.jpg` rows in `product_images`). Footer leather is `public/images/leather.jpg`.
- Shelf pages (`ShelfPage`): blush (`bg-blush`) banner with photo, `ShelfTabs`, `FilterBar` (desktop chip row + Filter sheet, phone sticky Filter | Sort bar), scent-quiz panel, promises strip. Family pages use `FAMILY_PHOTOS` (`lib/family-photos.ts`).
- Product page (Figma Product v5): `PdpPhotos` (blush hero, own photos zoomed, swipe + progress bar), `HarvestStamp` (`components/brand/harvest-stamp.tsx`, Poppins/Fraunces/Danfo loaded in `lib/fonts.ts` for the stamp only; once per screen), `BuyBox` (size select, ink price button, sticky bars), `WearWith`, `DetailTabs`, ingredient photos and note gems from `lib/note-photos.ts`. `HashtagBand` is shared by home and product pages.
- Bag (Figma 194:387 / 195:400 / empty 195:578): `BagLineRow` (`size="page"|"drawer"`), `SamplePicker` tiles, `GiftOptions` (saved to `carts.gift`), `OrderSummary` (full-price subtotal, set saving in caramel, code field). `BagDrawer` (195:519) is mounted in the shop layout and opened with `openBag(added)` after Add to bag (BuyBox, QuickAdd); it reads through `readBag()`. "Save for later" is `saveLineForLater` (wishlist upsert, never toggles off; guests go to sign-in).
- Checkout (Figma 197:430 / 198:433): own frame in `app/(shop)/checkout/layout.tsx` (Back to bag · wordmark · Secure); `ShopChrome` hides the shop header and footer under `/checkout`. Steps 01 Contact (+234 phone, WhatsApp updates), 02 Delivery address, 03 Delivery (options follow the address: Lagos → same-day/next-day/pickup, other state → nationwide/pickup, abroad → worldwide), 04 Payment, Pay now under the form. Gift wrap and message live on the bag page (a gift always hides prices). Phone summary folds behind "Show order summary".
- Confirmation (Figma 200:436 / 201:449, states 201:567) and bank transfer (577:5404 / 577:5632): one view, `OrderConfirmation` (`components/order/confirmation.tsx`) with mode `paid` (thanks page), `transfer` (`/checkout/transfer`, `TransferPanel` + payment-window dialog in `components/checkout/payment-window.tsx`; "I've sent it" adds `?sent=1`, which verifies with Paystack) or `confirming` (card/USSD not yet confirmed). `OrderTimeline` takes `expect` notes per step and a `lead` step (caramel) before Paid. `OrderSummaryPanel` lists a set as its parts: from child lines (checkout orders) or by matching sizes to the stored "(set, n% off)" name (seeded orders). The slim checkout frame lives in `app/(shop)/checkout/(form)/layout.tsx`, so the transfer page keeps the shop header.
- Track (Figma 203:464 / 204:477): panel form (order number + email **or phone**, `findOrderByNumberAndContact`, phones matched on the last 10 digits); success redirects to `/track?number=…&t=<order link token>` and the page renders the status, step line (`reached` notes, e.g. "Left Ikoyi at 5:05 pm"), rider panel and `OrderSummaryPanel prices={false}`.
- Sign in (Figma 205:492 / 206:505 / code 206:563): `SignInFrame` (photo half `public/images/home/sign-in-hands.jpg`, 440 px form; photo on top on the phone for step 1 only). Email code only: the design's Phone tab, Google button and password links are left out by decision. Code step: one box per digit over a single real input (paste/autofill), submits itself on the last digit, resend timer from `otp_attempts.code_sent_at`.
- Account (Figma 208:529 / 209:542): frame in `app/(shop)/account/(area)/layout.tsx` (240 px `AccountMenu` with order/wishlist counts on desktop; on the phone the overview shows `AccountChips` under the greeting and other pages `AccountBack` "← My account"). Overview: peach latest-order panel (`StepBars` tracker, photos via `orderProducts()`), three tiles (desktop) / shortcut rows (phone), recent orders table / list, "Saved for later" with `ProductCard compact note=…`, phone Sign out button.
- Orders (Figma 213:557 / 215:583): tabs All / In progress / Delivered / Returns (`?show=`), one card per order (peach while in progress, with Track order; otherwise View order + `BuyAgain asLink`), photos from `orderProducts()` on `OrderSummary.lines`. Copy helpers (`itemsText`, `orderNote`, `LIST_STATUS`) in `components/account/order-text.ts`.
- Order detail (Figma 213:831 / 215:664, cancelled 343:2294): heading with status copy and actions (receipt, Track order / transfer details / Buy these again), "In this order" rows from `orderBreakdown()` (sets as parts, `ItemName` bold lead, per-line `LineBuyAgain`), "Order updates" rail from `order_events` plus refunds (next step hollow, last), panel aside (delivering to, delivery, payment, totals, returns, Message us). Pages deeper than `/account/x` carry their own back link (`AccountBack` only shows one level down).
- Returns (Figma start 216:613 / 217:628, RT-2041 609:5615 / 609:5826, list 609:5979 / 609:6152): Start a return is four numbered steps (items + sealed?, why, how it comes back, refund to) with a sticky "Return summary" panel holding Send; radio cards are 1.5 px ink when picked. Return detail mirrors order detail (status heading, Return policy / Get directions, "Coming back" rows, "Return updates" rail, panel with drop-off, hours, refund to and totals). List cards are peach while open. Card and items copy in `components/returns/return-parts.tsx`; line values come from `ReturnView.lines[].value`.
- Wishlist, addresses, details, alerts (Figma 219:656, 221:684, 221:970, 221:1237 and phone twins): wishlist tabs All / In stock / Sold out (`?show=`, `?sort=`), in-stock items as `ProductCard`, sold-out cards with SOLD OUT tag, × remove and Turn off alert / Notify me, "Add N in stock to bag", Share (share sheet or clipboard, no public wishlist page), discovery set panel. Address cards (default in 1.5 px ink with peach tag, dashed add tile) open the panel form with Home / Work / Other chips. Your details has a "How you sign in" panel (email code only) and the delete row. Marketing and order-update consent lives on Alerts as switches (`ConsentToggles`, saved on flip, reverted on error), above the alert list.
- Help pages (Figma Our story 223:768, Authenticity 225:796, Delivery 228:824, Returns 231:852, FAQ 234:880 and phone twins): split hero (peach or panel, photo half; phone photo first), numbered photo columns, ink step/option cards, `Questions` accordion with `BTN_SOLID` / `BTN_OUTLINE` (`components/content/questions.tsx`). Authenticity looks up a harvest batch from a label code (`?batch=H07-2611` → batch 07). Delivery area lists live in `lib/delivery-areas.ts` (display only; checkout decides options from the address) with the client `DeliveryCheck`. Help searches with `?q=` and filters with `?topic=` server-side; FAQPage JSON-LD always lists every answer. WhatsApp/email buttons in the designs are "Message us" (→ /contact). Photos for these pages are in `public/images/about/` (design stand-ins).
- Shared pieces: line icons in `components/ui/icons.tsx` (Figma paths), family `Gem` diamond (`components/ui/gem.tsx`), `Logo size={[phone, desktop]}` (px, via CSS vars so `text-logo` survives tailwind-merge), `text-link` for underlined caps links. Product card = v6 card (warm backdrop, rank numeral, `QuickAdd` buy bar with the price).

## Working agreements
- Commit after each finished, building stage (milestone or self-contained piece). Never push unless asked.
- Before committing: `npx tsc --noEmit`, `npx eslint app components lib proxy.ts scripts`, `npm run build`.
- Writes to the live Supabase project are authorised for this rebuild; still dry-run risky SQL in a `begin … rollback` first.
- Never send the owner's personal details to outside services.

## Build order
M0 security fixes ✓ · M1 schema, RLS, RPCs, seed ✓ · M2 tokens, shell, home ✓ · M3 catalogue pages ✓ · M4 bag, checkout, Paystack ✓ · M5 email-code auth, account ✓ · M6 Resend emails, outbox, cron ✓ · M7 returns, wishlist, alerts, reviews, Finder, layering, discovery, gifts, newsletter, contact ✓ · M8 admin ✓ · M9 content pages, SEO, accessibility ✓ · Tests ✓.

## Tests
- `npm test`: Vitest unit tests in `tests/unit` (checkout rules, status machine, returns window and refunds, Finder scoring, settings paths, webhook signature, order-link tokens). No network. `server-only` is stubbed in `vitest.config.ts`.
- `npm run test:db`: `tests/db` against the linked project: `canMove()` matches SQL `order_transition_allowed` for all 100 pairs, `quote_cart` prices OO-10482 at ₦204,200 (₦3,500 same-day, ₦14,247 VAT), and anon RLS/RPC refusals (expects `42501`, not a wrong-arguments error). Carts it makes are deleted.
- `npm run test:e2e`: Playwright at 1440 (`desktop`) and 390 (`phone`) on port 3125 against a production build (`npm run build` first; reuses a running server). Guest checkout by bank transfer to pickup, bag price, 404, sign-in guard, Ada's orders, and a return on her latest delivered order inside the window (skipped if none). Test shoppers are `e2e-…@example.com`; `tests/e2e/teardown.ts` deletes their orders, and the return test restores the order. `EMAIL_REDIRECT_TO` is blanked for the server so no test mail reaches a real inbox.
- Selectors: checkout fields by id (`#email`): the labels "Email" and "Phone" also match the newsletter and marketing fields.
