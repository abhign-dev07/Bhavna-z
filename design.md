# Bhavna'z design

## Approved direction
Use the PRD's traditional Indian boutique aesthetic. Ivory is the primary background, champagne gold is an accent and deep maroon anchors the palette. Use modern sans-serif type throughout. Keep the layout quiet so garment photography takes priority.

## Shared implementation rules
Define colours, typography, spacing and focus styles once in a shared theme. Reference those tokens on every screen. Record exact values for background, text, links, borders, focus, buttons, font family, size, weight and line height as they are chosen. Verify text contrast, keyboard focus and mobile layouts before accepting a change.

## Homepage composition
One configurable promotional banner. Four curated collections in admin-defined order and a moderately sized custom outfit feature. Use the CTA “Create Your Custom Outfit”. Reserve customer reviews for product details.

## Change history
2026-11-06 | Initial PRD baseline, applicable site-wide. Exact palette values and typography scale are awaiting direction. Mirror each subsequent design change in AGENTS.md.

2026-11-06T18:49:42.8113329+05:30 | Local content outline inherits the browser's generic sans-serif family across the page. Branded theme pending.
## 2026-11-06T18:54:58.7917765+05:30 | Local storefront theme proposal
Previous baseline: colour names and generic sans-serif. Owner authorized exact proposals and sample garments. Site-wide source: storefront/app/theme.css.
- Background ivory #FAF7EF, panels cream #F1EADB, headings, buttons, links in brand contexts and focus deep maroon #561D2C, body #302723, secondary text #695D53, champagne rules #C8AC76. Buttons use ivory text. Ordinary links inherit surrounding text colour.
- Segoe UI, Arial, sans-serif. Body 16px/1.55 weight 400, lead 20px, small labels 13px. Headings weight 500, line height 1.03, tracking -0.055em. H1 48–104px (7vw), H2 32–60px (4vw), H3 24px. Wordmark 32px/600, label tracking .14em, keyboard focus 3px with 4px offset.
- Gutters 20–100px (6vw). Desktop uses split editorial panels and three-column product grids. At 720px and below panels stack and the grid uses two columns. Square locally stored images are AI-generated samples. Rectangular buttons, gold dividers and minimal decoration keep garments prominent.
2026-11-06T19:12:44.5487105+05:30 | Database error/retry state uses existing section, H1, body and primary button tokens. Scope: shared route error boundary. Reason: provide a consistent retry action when a page fails.

## 2026-11-06T19:25:55.4718645+05:30 | Milestone 003 public storefront
- Replaced the plain header with a 38px eight-petal outline, existing 32px wordmark, catalogue navigation and a 44px search target. At 720px the navigation occupies its own row. The same footer supplies About, Contact, FAQs and policies on every public page.
- Replaced the original half-page square hero with a gold-framed arch (48% upper radii, 9px inset) and a cream editorial panel. The image anchors at the top to keep the model's face visible. Hero title uses 65–132px (8.7vw) and .91 line height; on phones it uses 60–80px (12vw). The welcome-offer strip uses ivory, maroon and a single champagne rule. These are exceptions to the ordinary page heading scale.
- Customer guide pages use a 68-character reading width. Product headings use 44–78px (5.3vw), story headings 30–48px (3.1vw), mobile card headings 21px and mobile lead text 18px. Section spacing scales from 42–88px (6vw). Existing palette and sans-serif family apply throughout.
- Collection and category directories use thumbnail rows with counts. Product galleries use an accessible native dialog, labelled sample sizes, selected maroon controls, material/care and policy disclosures, plus related garments. Guest purchase actions remain disabled until authentication. Preview imagery, sample prices/options and unfinalized policy wording must stay distinguishable from operational information.
- Social links read the singleton PostgreSQL storefront_settings row. NULL hides the respective link. Store WhatsApp in international digits and Instagram as a handle. Admin milestone must provide authenticated add, update and clear controls. Use the same configuration for every relevant public surface.

## 2026-11-06T19:49:59.6661875+05:30 | Milestone 004 account screens
New account, sign-in, registration, phone verification and recovery screens use the existing ivory, cream, gold and maroon palette, Segoe UI family and focus rules. Auth forms use a maximum 850px shell; My account uses a 1320px shell with two columns that stack at 720px. Account H1 is 42–72px (5vw); profile/address H2 is 32px. Labels use the shared body size at weight 600, a 5px label-to-input gap and 14px form gaps. Fields span the column width; status feedback uses the shared cream notice. The header pairs My account (13px/600) with search. Reason: support approachable, keyboard-operable account forms across phone and desktop without creating a separate visual theme.
2026-11-06T19:53:02.2261137+05:30 | The same Continue with Google form now appears on registration and login. Both share the existing maroon button, disabled appearance, configuration note and gold section divider. It enables when both OAuth credentials are supplied.
2026-11-06T20:32:01.5097371+05:30 | Option 2 header supersedes the two-row mobile layout. One row with Home, Shop All, database-derived Categories dropdown, Collections, Custom Outfits, Search and My Account. Header wordmark increased from 32px to 38–56px (4vw), floral mark from 38px to 38–52px (26px at widths up to 360px). At 960px and below, main links open through Menu while branding, Search and My Account stay on one row. Dropdown surfaces reuse ivory, gold borders, ink text and the shared focus style.

## 2026-11-06T20:49:04.3759615+05:30 | Owner dashboard
The owner area at /admin uses a cream sidebar, ivory form surfaces, shared maroon buttons and champagne dividers. Desktop sidebar width is 180–240px; the content column flexes to fit. At 720px and below the sidebar stacks above the workspace and its links use two columns. Headings use 36–64px (5vw) and section headings 26px. Forms have 12px gaps, a 680px maximum width and 80px square image previews. Expandable editors group each entry with its own save and separate confirmed delete action. Reason: keep all basic operations accessible from one workspace without changing the visual system.
Public pages now render configured banner imagery, ordered sections, directory artwork, garment media and the active eligible promotion. Product image zoom and shared theme remain in use. Stock labels distinguish unavailable variants and exact stock is limited to signed-in customers.
2026-11-07T00:03:30.6875248+05:30 | Website Settings now includes the Custom outfit guide in its existing website-copy editor. It reuses the established textarea, typography and guide layout; a blank field restores the original guide.
2026-11-07T22:28:29.2271583+05:30 | Admin product editor: replaced the publish checkbox and generic save button with Publish to shop and Save as draft. Replaced the single additional-photo input with repeatable + Add Image rows, optional captions, move and remove controls. Kept the primary photo and optional video separate. Category editor now includes Enabled/Disabled. Product cards show Out of stock when all variants are unavailable. Gallery captions reuse muted text and spacing; all controls inherit the existing button and field styles.
