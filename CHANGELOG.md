# Changelog

## 2027-01-01 — Kurta on the mannequin

- Show kurtas on the whole mannequin in blue, white, cream, navy, black, burgundy, forest green and mustard. Tunics, kaftans and sherwanis use it as the closest picture.

## 2026-12-29 — More mannequin colours

- Add 18 five-pose pictures: sweaters in black, navy, grey, burgundy and forest green; long coats in black, grey and navy; dresses in navy, burgundy and forest green; shorts in black, navy, beige and olive; skirts in black, navy and burgundy.

## 2026-12-22 — Clothing on the five-pose mannequin, no personal photo needed

- Show each personal wardrobe piece on the photographed mannequin in five poses. Tops show the upper half, bottoms the lower half, and dresses and long coats the whole mannequin. Item photos are now optional and tucked away.
- Add five-pose images for a sweater, long coat, dress, shorts and skirt.
- Use the same mannequin in outfit photo import, saved outfits, favourites, wear history and planner outfits without a catalogue board. State that an imported outfit photo is never saved.
- Label a picture as the closest one when the garment type or shade differs, and say so when there is no picture for a type.

## 2026-12-21 — Security hardening and Next.js 16

- Upgrade Next.js 14.2.31 to 16.5.3 and React 18 to 19. `npm audit` now reports no known vulnerabilities (was 1 critical, 1 high).
- Replace the removed `next lint` with ESLint 9 flat config (`npm run lint`).
- Turn on Dependabot for npm, GitHub Actions and Python requirements. Major versions stay manual and nothing auto-merges.
- The retailer refresh job no longer pushes to main. It runs read-only, installs from the lockfile and opens a `bot/retailer-refresh` PR for review.
- CI and Pages builds install with `npm ci`; CI runs with read-only token permissions.

## 2026-12-05 — Account privacy and release acceptance

- Add account data downloads with private photos and confirmed account deletion with retryable Storage cleanup. Apply the account privacy migration to enable the cloud actions.
- Add database isolation and deletion checks to CI and a private beta acceptance matrix.
- Check published routes and assets against the exact release revision. Add catalogue product URL lookup and an estimated cost per wear to Decide.
- Add approved-feed ingestion, account-scoped Sale Radar matching and optional foreground notifications.

## 2026-11-13 — Mannequin previews for every occasion

- Extend the five-pose gallery in Decide to Office, Dinner, Travel, Date and Casual alongside Weekend. Show the board for the recommended outfit when available.

## 2026-11-13 — Weekend mannequin preview

- Show the existing five-view mannequin board for the selected Weekend recommendation in Decide, including Layered Neutral when building around White Tee.

## 2026-11-05 — My outfits

- Add an account outfit library for saved outfits, favourites and dated wear history. Group repeated saves of the same garment set and let users remove saved or favourite entries independently. Retry a wear action with the same event ID if its result is uncertain.

## 2026-11-05

- Refresh the signed-in wardrobe before each planner reply so edited, unavailable and removed pieces affect recommendations in an open session. Private outfit options label mannequin previews as illustrative.

## 2026-11-04 — Existing closet import and photo-cleanup review

- Add selective existing-closet import into the signed-in private wardrobe, with optional approved image copies, per-item progress and duplicate-safe retries that preserve edits.
- Add local pre-upload cleanup review: plain-background removal, erase/restore brush, crop, centring, background and optional lighting adjustment, with approval and original/cancel choices.
- Reuse private account/storage lifecycle and existing database setup; no extra provider or migration. Add client/pixel, PostgreSQL and browser contracts. Complex backgrounds require manual correction; no model-based garment segmentation is claimed.

## 2026-11-04 — Personal wardrobe and private photos

- Add account-scoped clothing create/edit/delete, flexible garment categories, availability and occasion metadata.
- Add private per-item photos, camera/gallery controls, metadata stripping, short-lived signed previews, replacement and explicit deletion recovery.
- Refresh on tab return/visibility, reconnect and visible intervals; prevent stale edits and clear private state on account changes.
- Add owner-enforced database/Storage policies, immutable photo paths, lifecycle RPCs, setup SQL and client/database/browser contract checks.
- Production requires applying `supabase/setup-personal-wardrobe.sql`; no service key or user photo is committed. Live two-account and physical-device acceptance remains required.

## 2026-11-03 — Named Sale Radar retailer preferences

- Add Zara, H&M, MANGO, DIESEL, Pull&Bear, Adidas, Puma, Nike and New Balance as individual Sale Radar options alongside existing NEXT, Brand stores, JD Sports and Sports Direct.
- Preserve saved retailer choices, including an empty selection, while filtering unsupported stored names.
- Reuse the existing coverage cards and responsive layout; live feeds and sale alert delivery remain pending.

## 2026-11-03 — Broader clothing and sneaker matches

- Add sixteen wardrobe-matched references across NEXT, MANGO, DIESEL, Pull&Bear and Adidas/Puma/Nike/New Balance sneakers; retain all nineteen prior suggestions including Zara/H&M.
- Cover shirts, T-shirts and trousers for all six requested clothing retailers; distinguish ten specific products from six browse ranges without inventing range prices, colours or product codes.
- Include original retailer image references where available, existing wardrobe pairings, replacement/duplicate notes, dated source checks and source limitations.

## 2026-11-03 — More Zara and H&M clothing matches

- Add twelve Ireland website references: two shirts, two T-shirts and two trousers per retailer, with EUR prices, product codes and pairings to existing wardrobe IDs.
- Preserve existing suggestions and add T-shirt support to the retailer generator; new entries carry dated manual checks and explicit stock/size confirmation wording.
- Add four verified remote Zara product images and retain image-pending fallbacks elsewhere; document sources and freshness limits.

## 2026-11-02 — Compact chatbot web suggestion button

- Match Suggest top 5 outfits from the web to New plan typography, text scale and compact button spacing.
- Preserve confirmation, sources and web mannequin behaviour.

## 2026-11-02 — Rush Hour upload typography

- Match camera/gallery labels, file names and native file-picker button typography to the chatbot’s compact New plan text scale.
- Preserve file selection, camera capture, accepted formats and all other chatbot styling.

## 2026-11-01 — Priority 10 Rush Hour

- Add Rush Hour inside the outfit chatbot with mobile camera/gallery pickers, up to three session photos, editable pieces/crops/style labels and explicit confirmation.
- Build grounded event-specific combinations from confirmed session options, ask for missing essentials, show supplied garment crops and compare alternatives.
- Reuse Priority 8 recognition and optional retry-safe private metadata saving; automatic recognition remains activation-gated.
- Clear transient photos/plans on mode exit, close, clear or account change; preserve existing catalogue assets and ordinary wardrobe planning.
- Add domain/browser contracts for session-only planning, limits, consent, partial-save retry and cancellation.

## 2026-11-01 — Priority 8 full-outfit photo import

- Add My closet photo-import entry and local photo preparation, editable garment categories/crops and explicit review/session confirmation.
- Support one-piece, coordinated and layered garments with flexible user descriptions and possible-duplicate warnings.
- Add atomic, owner-scoped, retry-safe wardrobe metadata import and imported-record reload. Photos remain session-only.
- Supply consent-gated vision Edge Function with bounded JPEG inputs, validated candidate coordinates and server-only daily quotas. Real service activation and model-quality acceptance remain pending.
- Add handler, browser and PostgreSQL isolation/duplicate tests; preserve existing catalogue assets and navigation.

## 2026-11-01 — Blend front-view scene extensions

- Replace stretched four-pixel background strips with mirrored texture at native scale and feather front-only joins to remove vertical boundaries and horizontal floor streaks.
- Preserve mannequin scale, centre pixels, other poses and original image assets in catalogue and chat.

## 2026-10-31 — Front-view background extension

- Extend only front-view scene edges into the portrait frame side margins in catalogue cards and chatbot previews, including thumbnails.
- Preserve mannequin scale, original image pixels/crops, full-board images and every other pose.

## 2026-10-31 — Compact chatbot outfit actions

- Match complete-board, save and wear button typography to New plan and reduce their padding and height while preserving wrapping, colours and behaviour.

## 2026-10-31 — More space for chatbot outfit previews

- Capitalize Demo Wardrobe and hide its explanatory text to free vertical space, retaining signed-in wardrobe switching.
- Enlarge selected mannequin previews with catalogue-style 4:5 portrait frames, dark backgrounds, rounded borders and unchanged aspect-preserving crops.

## 2026-10-31 — Chat suggestion typography

- Match suggested-reply font size and inherited typography to New plan while preserving existing colours, layout and button touch targets.

## 2026-10-31 — Chat mannequin galleries and web outfit integration

- Match exact catalogue outfit IDs and display all five mannequin poses under the corresponding chat option, with full-board inspection and style-preview disclosure.
- Prefer illustrated catalogue combinations only when the same wardrobe constraints permit them.
- Add explicit top-five web outfit confirmation, source links and per-result mannequin generation/loading/retry UI.
- Supply an authenticated Edge Function with source-vetted outfit tickets, server-only provider keys and durable daily usage limits. Live provider activation remains pending.
- Add handler, browser and real PostgreSQL quota tests; preserve existing images and page layouts.


## 2026-10-31 — Outfit planning chatbot

- Add a lazy-loaded, accessible Plan an outfit dialog on home and Account without replacing existing navigation or visuals.
- Plan through event, dress code and relevant weather follow-ups; support item/colour preferences, alternatives and explicit save/wear actions.
- Ground suggestions in available wardrobe items, report unsuitable/missing inventory and support one-piece/sets alongside separates.
- Distinguish the usable demo planner from private account inventory; verify ownership before private event writes and never substitute demo data on private failures.
- Keep conversation local and transient; document the local rule-based scope and pending production account/RLS acceptance.


## 2026-10-30 — Account authentication lifecycle

- Complete magic-link callbacks using the Supabase SDK with PKCE, session persistence and refresh.
- Verify account identity before displaying signed-in state; synchronize authentication changes across tabs.
- Add browser-scoped logout, resend cooldown and safe recovery messages for failed/expired links.
- Preserve account styling and demo catalogue; distinguish account sign-in from future private wardrobe sync.
- Add intercepted-service account regression checks and production configuration guidance.


## 2026-10-24 — Six direct mobile island links

- Show Style, Decide, Wardrobe, Similar, Radar and Account together in one mobile island.
- Remove the Menu dialog and duplicate top Account shortcut.
- Keep the island on the Account page, with return links to all five homepage sections.
- Preserve active highlighting, bottom safe-area spacing and desktop navigation.
- Check six-link geometry, readable labels, 44px targets and navigation at small phone widths.

## 2026-10-24 — Mobile floating navigation dock

- Replace the crowded mobile header links with a floating Style / Wardrobe / Decide / Menu dock at widths up to 680px.
- Keep a compact ST header and Account shortcut; retain desktop navigation.
- Add an accessible expanded menu with all sections, keyboard dismissal, focus restoration, scroll locking and safe-area spacing.
- Track the current section as the page scrolls and reserve space below content for the dock.
- Offset the mobile home anchor so the ST shortcut keeps the hero clear of the sticky header.

## 2026-10-24 — Saved inspiration complete-image combinations

- Add five-view mannequin photography to all eight saved inspiration looks, with three independently generated palettes per look.
- Reuse complete-image toggles, preloading, clipped native-resolution views and full-resolution links.
- Update target piece descriptions with the selected palette while keeping inspiration separate from wardrobe-owned items.
- Validate all 40 outfit boards and 200 frame windows in CI.

## 2026-10-24 — Complete generated image combinations

- Restore the four approved original outfit boards as the default views.
- Add twelve independently generated colour boards: four complete choices for each recommendation, with five views each.
- Replace garment filters with a complete-look toggle, preserving native resolution, original footwear, fabric detail and lighting.
- Clip each native frame explicitly so adjacent board panels cannot enter letterboxed space.
- Display lossless images through aspect-preserving frame windows; remove runtime recolouring and contrast/saturation filters.
- Preload/decode before switching, keep the previous image on load failure, and guard against stale rapid-toggle results.
- Validate all image hashes, lossless RGB pixels, resolution and 80 view windows in CI.


## 2026-10-24 — Layered trouser coverage repair

- Replaced generic trouser masking for Layered Neutral with source-specific contours for all five poses.
- Included the seated lap/hips, waistband and upper thighs while protecting hands, the chair, leg gaps and footwear.
- Added direct regression probes for the previously missed denim areas and protected regions.
- Refreshed mask cache identity for returning browsers.


## 2026-10-24 — Collar coverage and original footwear restoration

- Recovered 2,055 source-blue collar, cuff and fabric-edge pixels missed by skin protection masks.
- Restore native footwear colours and details by default, including City Minimal brown sandals.
- Clothing presets preserve the separately selected footwear colour.
- Added source-blue coverage regression validation and refreshed mask cache identity.


## 2026-10-24 — Independent mannequin colour controls

- Each garment colour updates only that garment across all five poses, including footwear and the visible Utility Travel cap.
- Replaced rectangular build-time recolours with pose-specific garment masks and source-based shading.
- All suggested palettes and custom mixes now render in the browser; Reset restores the initial palette.
- Corrected original-preview colours, exposed rendering errors, and kept owned item colours separate from preview colours.


All meaningful Static Threads changes are recorded here.

## Unreleased

### Added

- Day 1 kinetic walk-in closet: hanger rail browsing with hover/focus/touch selection, directional depth, pointer-driven parallax, previous/next controls, selected-garment inspector, mobile horizontal browsing and reduced-motion accessibility.

- Initial Next.js and TypeScript application foundation.
- Responsive wardrobe catalogue with search, brand, category and size filters.
- Empty-state workflow for the first approved wardrobe item.
- Structured JSON wardrobe catalogue and shared TypeScript model.
- Product-only image processing script with optional background removal.
- Catalogue metadata and image validator.
- Public-repository privacy controls for original wardrobe photographs.
- Catalogue contribution, naming and review documentation.
- GitHub Actions validation workflow.
- GitHub Pages static export and deployment workflow.
- Sale Radar preference interface with discount, maximum-price and retailer controls.
- Planned multi-retailer coverage for direct brand stores, JD Sports, Sports Direct and NEXT.
- Device-local sale preference storage and browser notification permission flow.
- Sale monitoring architecture and retailer adapter documentation.

### Changed

- Reworked the complete interface into a minimal dark visual system.
- Added restrained mint, violet, amber, coral and blue accents for hierarchy and interaction.
- Added sticky navigation, responsive sale-monitoring sections and improved mobile layouts.
- Updated the homepage positioning around wardrobe understanding and better purchase decisions.


### Closet rail preview

All 26 wardrobe items are accessible on the rail. Hover, keyboard focus, tap and previous/next controls update a persistent product preview with catalogue details and recorded wear history. Rail and catalogue use the configured product image when available, preserving its colours and proportions against a warm neutral backdrop. All 26 records now reference individually generated photorealistic product images, authorised by the user, on a consistent warm neutral studio background. They represent the catalogue descriptions and are identified as generated images, rather than exact photographs of owned garments. Native 1254px images are encoded as high-quality WebP without recolouring or cropping. Generation prompts, dimensions and checksums are in data/catalog-image-sets.json.


### Compact closet image cards

Catalogue product images now fit square, responsive frames. Explicit image dimensions and positioning prevent native-resolution files from expanding the cards or clipping the garments. Browser checks cover all 26 items across six categories at mobile and desktop widths, including search filtering.


### Confirmed wardrobe brands

Olive Cargo and Black Cargo are Pull&Bear; Brown Cap is Zara. These catalogue corrections flow through product cards, rail details, brand filters and owned-item recommendations.


### Mobile header branding

The mobile header now shows Static Threads beside the ST logo, using the same wordmark styling as desktop. This applies to both the home and account pages.


### Consistent desktop navigation

Desktop navigation now uses Style, Decide, Wardrobe, Similar, Radar and Account, with the same six icons as the mobile dock. A shared SVG component keeps both views consistent, and compact spacing keeps the desktop header clear at tablet widths.


### Zara long-sleeve raglan correction

White Navy Raglan is a Zara long-sleeve T-shirt. Its product image now has full-length navy sleeves while retaining the white body, navy neckline and original studio background. A new asset filename updates the rail, preview and catalogue without stale image caching.


### Powerlook textured shirt sleeve correction

White Textured Shirt is a full-sleeve Powerlook shirt. Its product image now has long sleeves in the existing cream textured fabric, and its type reads long-sleeve textured shirt. The versioned image reference updates the rail, preview and closet card.


### Netplay patterned shirt sleeve correction

Navy Pattern Shirt is a half-sleeve Netplay shirt. Its product image now has short sleeves while keeping the existing navy colour and grey motif. The versioned image reference updates its rail, preview and closet card.


