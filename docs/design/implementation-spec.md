# SNOGO storefront visual specification

This implementation follows the four concept images in this directory. The concepts are a layout and visual-system reference; Shopify remains the source of product images, product copy, prices, availability, customer identity, cart state, and checkout behavior.

## Design tokens

- Background: true black `#050505`
- Primary surface: `#101010`
- Secondary surface: `#171717`
- Text: `#f7f7f5`
- Muted text: `#b5b5b2`
- Hairline border: `#343434`
- Brand accent: turquoise `#33cccc`
- Secondary accent: muted pink `#d85a8c` (sparingly)
- Body and UI: geometric system sans, uppercase labels with deliberate tracking
- Wordmark: high-contrast serif stack
- Geometry: square or 2px radius, thin borders, no shadows, no gradients
- Page width: 80rem maximum with responsive 1rem/2.5rem gutters

## Allowed first-viewport copy

- `APPROVED PARTNERS: SIGN IN`
- `SNOGO`
- `SHOP`, `STRAWS`, `ACCESSORIES`, `BUNDLES`, `GETTING STARTED`
- `ANYTIME. ANYWHERE.`
- `Precision-engineered design for cacao, made to move.`
- `SHOP STRAWS`
- `PARTNER SIGN IN`

No decorative eyebrow, badge, statistic, promotion, gift, discount, or threshold copy may be added above the fold.

## Page structure

1. Turquoise partner-sign-in announcement.
2. Quiet dark header with wordmark, core navigation, search, account, and cart controls.
3. Editorial hero using live Shopify collection or product imagery with no color wash.
4. Four live product cards headed `SHOP SNOGO`, followed by category links.
5. Open partner-access and help split section.
6. Compact policy/support footer.

## Interaction and responsive rules

- Existing Hydrogen predictive search, cart drawer, product/variant flows, Customer Account OAuth, and analytics consent remain functional. The Partner checkout link is the direct purchase path; direct Shop Pay buttons are held back pending engraving extension verification in Shop Pay.
- Product and collection links use Shopify route data; no product or partner prices are hard-coded.
- On mobile, the existing accessible navigation drawer is retained and the hero becomes a single-column composition.
- Respect `prefers-reduced-motion`; hover motion must never be required to understand a control.

## Intentional concept substitutions

- Concept product renders are replaced by live Storefront API images.
- The hero image is selected from live Shopify data so merchandising can change without a code deployment.
- Dynamic shop and cart state may add required accessibility/status text below the fold.
- The concept age dialog is intentionally omitted because the active partner-store sources do not establish it as a current requirement.
