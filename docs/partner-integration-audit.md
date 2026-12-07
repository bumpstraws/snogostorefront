# Partner Hydrogen integration audit

Read-only Shopify Admin and storefront review on 2026-12-06. This document records what the Hydrogen frontend can rely on and what still needs a checkout test. Changes in this repository deploy only to the Hydrogen/Oxygen storefront.

## Storefront scope

- Oxygen Production is connected to `snogostraws-partners.myshopify.com` and the `main` branch. Preview deployments use other branches.
- Oxygen Production URL: `https://snogo-storefront-9ae6c0a6d8e2794ea5f0.o2.myshopify.dev/`.
- At audit time, Production URL privacy was **Private**. Changing it to Public lets anyone with the URL browse the storefront. It does not restrict access to a named reviewer list.
- This work does not change Shopify Markets, catalogs, customer/company permissions, Online Store themes, installed apps, checkout functions, or store domains.

## Catalog and account

- Shopify Plus B2B Markets and the `40% Discount UPDATED`, `No Discount ...`, and `NEW Product 40% Discount Time Purchase` catalogs are active. Catalog assignments vary by company location; their presence alone does not prove an individual buyer's price.
- The frontend has Customer Account API sign-in, order history, and a company-location selector in the B2B development branch. It validates the customer's accessible locations before applying buyer context to catalog queries and cart identity. This path has not yet been tested with an approved B2B login; a signed-in customer is not automatically an approved Brand Ambassador.
- Product, price, availability, cart, and checkout data come from the Partner Storefront API. The product page requests the catalog's custom dosage, MSRP, size, chamber, and gauge metafields. Shopify may return a field as `null` if its definition is not available to the Storefront API.
- The `unauthenticated_read_product_inventory` scope is not enabled. The product page uses `availableForSale` for sold-out state and does not request or advertise exact remaining stock.
- The Storefront API has the usual product and checkout scopes, but `unauthenticated_read_bundles` was not enabled at audit time. The storefront does not query bundle component details.

## Commerce integrations

| Capability | Confirmed | Needs validation before claiming parity |
| --- | --- | --- |
| Bundle parent products | A Party Pack's two variant options changed its price and the selected parent variant was added to the Hydrogen cart. | Component presentation and checkout decomposition after buyer sign-in. |
| Shopify Bundles | App installed in Partner store. | Which of the tested products, if any, use its bundle transform. |
| Simple Bundles & Kits | App installed. | Hydrogen option/configuration UI and component mapping; the Online Store widget is not automatically rendered here. |
| Stack Discounts Pro | App installed. | Exact discounts on an authenticated B2B cart and checkout. Hydrogen does not calculate discounts itself. |
| CartGuard | App installed, with two active Online Store extensions and one active Checkout Function named `BA Requirements`. | Confirm the checkout Function applies to Hydrogen carts and blocks/allows the manual's specific scenarios. Online Store extensions do not automatically render in Hydrogen. |
| Partner engraving | `snogo-checkout-partner` by PixelSplash is installed with active `snogo-engraving` and `snogo-engraving-banner` checkout extensions. The `Custom Engraved` product and its variants render on Hydrogen, but there is no engraving input before checkout. | Test input, cart/checkout persistence, order metadata, and the complete order lifecycle. The separate retail engraving app is not a drop-in Partner integration. |

The technical operations manual defines the Brand Ambassador minimum as **more than $750** subtotal or **10 counted straws**; a GOGO counts as half a straw, and a single NEW item can qualify on its own. A live checkout Function exists, but the rule logic and pass/fail cases cannot be inferred from the install status. Shipping guidance differs between the operations and customer care manuals, so the frontend should not promise a specific threshold without a confirmed current policy.

Hydrogen uses the normal cart and Partner checkout link. Direct Shop Pay buttons are held back because the Partner engraving checkout extension has not been verified in Shop Pay. Shopify's validation Function should also run in accelerated checkout, but a checkout UI extension renders in Shop Pay only when its own **Include app in Shop Pay** setting is enabled.

## Preview evidence

On 2026-12-07, an authenticated staff view of the Oxygen Preview showed live Partner products, custom specifications, complementary recommendations, selected variant prices, and successful cart additions for a SNOGO straw and a Party Pack bundle. An anonymous checkout attempt redirected to Partner customer sign-in. No buyer credentials were entered and no order was placed. These observations do not verify company-specific catalog pricing, discounts, engraving input, or the checkout Function's threshold cases.

The initial preview exposed a product query error caused by requesting `quantityAvailable` without the inventory-read scope. The query now uses `availableForSale`, and direct Storefront API checks for SNOGO and the Party Pack returned zero GraphQL errors. The collection page also exposed theme CSS as text in the Straws description; Hydrogen now shows a compact collection heading without that theme-authored description or its unrelated collection image.

The final preview fixed a mobile overflow caused by a wide dimensions table in the Shopify product description. At a 390 px browser viewport, the product page fits the screen, a SNOGO variant adds to the cart, and the cart drawer shows the item, estimated total, and normal Partner checkout link. The direct Shop Pay button is absent. The preview and production builds and TypeScript check passed.

## Release checks

1. Check a published product, variants, availability, all product media, and the visible custom metafields on Oxygen.
2. Add a standard item and a bundle parent to the Hydrogen cart; inspect line items and totals in Shopify checkout. Stop before placing an order unless a controlled test order is authorized.
3. With a permitted test company account, check the assigned catalog price, company context, discounts, and CartGuard below/above each manual threshold.
4. Check the Partner engraving extension in checkout, including its required input and the resulting order data.
5. Open the Oxygen URL in a signed-out browser after privacy is set to Public. This verifies anonymous storefront access, not company account or checkout eligibility.
