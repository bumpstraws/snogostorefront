import { Link } from "react-router";

import type { StorefrontShop } from "~/lib/storefront-shop";

import { PaymentMethodIcon } from "./PaymentMethodIcon";

const footerLinkClass =
  "text-on-surface-secondary hover:text-accent focus-visible:outline-accent inline-flex min-h-9 items-center text-sm no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors";

export function Footer({ shopInfo }: { shopInfo: StorefrontShop }) {
  return (
    <footer className="border-border bg-surface border-t">
      <div className="max-w-page px-margin mx-auto grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="max-w-md">
          <p className="snogo-wordmark">SNOGO</p>
          <p className="text-on-surface-secondary mt-4 text-sm leading-relaxed">
            The official storefront for live SNOGO products and approved partner accounts.
          </p>
          <a
            className={`${footerLinkClass} mt-4`}
            href="https://snogostraws.com/"
            rel="noreferrer"
          >
            Visit the retail information site <span aria-hidden="true">↗</span>
          </a>
        </div>

        <nav aria-labelledby="footer-shop-heading">
          <h2 className="type-overline text-on-surface mb-4" id="footer-shop-heading">
            Storefront
          </h2>
          <ul role="list" className="flex flex-col">
            <li><Link to="/collections" className={footerLinkClass}>Shop all</Link></li>
            <li><Link to="/collections/straws" className={footerLinkClass}>Straws</Link></li>
            <li><Link to="/collections/accessories" className={footerLinkClass}>Accessories</Link></li>
            <li><Link to="/collections/bundles" className={footerLinkClass}>Bundles</Link></li>
            <li><Link to="/cart" className={footerLinkClass}>Cart</Link></li>
            <li><Link to="/account" className={footerLinkClass}>Partner account</Link></li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-help-heading">
          <h2 className="type-overline text-on-surface mb-4" id="footer-help-heading">
            Help & policies
          </h2>
          <ul role="list" className="flex flex-col">
            <li><a href="https://partners.snogostraws.com/pages/contact" className={footerLinkClass}>Contact</a></li>
            <li><a href="https://partners.snogostraws.com/pages/faq" className={footerLinkClass}>Partner FAQ</a></li>
            <li><a href="https://partners.snogostraws.com/policies/shipping-policy" className={footerLinkClass}>Shipping</a></li>
            <li><a href="https://partners.snogostraws.com/policies/refund-policy" className={footerLinkClass}>Refunds</a></li>
            <li><a href="https://partners.snogostraws.com/policies/privacy-policy" className={footerLinkClass}>Privacy</a></li>
            <li><a href="https://partners.snogostraws.com/policies/terms-of-service" className={footerLinkClass}>Terms</a></li>
          </ul>
        </nav>
      </div>

      <div className="border-border border-t">
        <div className="max-w-page px-margin text-on-surface-secondary mx-auto flex flex-col gap-4 py-5 text-xs md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {shopInfo.name}. All rights reserved.</p>
          {shopInfo.paymentMethods.length > 0 ? (
            <ul role="list" aria-label="Payment methods" className="flex flex-wrap items-center gap-2">
              {shopInfo.paymentMethods.map((method) => (
                <li key={method} className="max-w-full">
                  <PaymentMethodIcon method={method} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
