import { Link } from "react-router";

import { closeMobileNavDrawer, MOBILE_NAV_DRAWER_ID, openDialogFallback } from "~/lib/cart-drawer";

const MOBILE_LINKS = [
  { label: "Shop", to: "/collections" },
  { label: "Straws", to: "/collections/straws" },
  { label: "Accessories", to: "/collections/accessories" },
  { label: "Bundles", to: "/collections/bundles" },
] as const;

export function MobileNav() {
  return (
    <dialog
      id={MOBILE_NAV_DRAWER_ID}
      className="drawer-left bg-surface text-on-surface"
      aria-labelledby="mobile-nav-title"
      data-testid="mobile-nav"
      closedby="any"
    >
      <div className="flex h-full flex-col">
        <div className="border-border min-h-touch-target relative flex shrink-0 items-center border-b px-5 py-3">
          <span className="snogo-wordmark" id="mobile-nav-title">
            SNOGO
          </span>
          <button
            type="button"
            commandfor={MOBILE_NAV_DRAWER_ID}
            command="close"
            className="button-icon focus-visible:outline-accent ms-auto inline-flex h-11 w-11 cursor-pointer items-center justify-center font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97]"
            aria-label="Close navigation"
            onClick={() => closeMobileNavDrawer()}
          >
            <img src="/icons/icon-x.svg" alt="" className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-1 flex-col overflow-y-auto p-6">
          <nav aria-label="Mobile navigation">
            <ul role="list" className="flex flex-col">
              {MOBILE_LINKS.map((item) => (
                <li key={item.to} className="border-border border-b">
                  <Link
                    to={item.to}
                    className="text-on-surface focus-visible:outline-accent flex min-h-14 items-center py-3 text-lg font-bold tracking-[0.08em] uppercase no-underline hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                    onClick={() => closeMobileNavDrawer()}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li className="border-border border-b">
                <a
                  href="https://snogostraws.com/getting-started/"
                  className="text-on-surface focus-visible:outline-accent flex min-h-14 items-center py-3 text-lg font-bold tracking-[0.08em] uppercase no-underline hover:text-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  rel="noreferrer"
                >
                  Getting started
                </a>
              </li>
            </ul>
          </nav>
          <Link
            to="/account"
            className="button-primary mt-auto flex min-h-12 items-center justify-center px-5 text-sm font-bold tracking-[0.08em] uppercase no-underline"
            onClick={() => closeMobileNavDrawer()}
          >
            Partner sign in
          </Link>
        </div>
      </div>
    </dialog>
  );
}

export function MobileNavTrigger() {
  return (
    <button
      type="button"
      commandfor={MOBILE_NAV_DRAWER_ID}
      command="show-modal"
      className="button-icon focus-visible:outline-accent inline-flex h-11 w-11 cursor-pointer items-center justify-center gap-2 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97]"
      aria-label="Menu"
      aria-controls={MOBILE_NAV_DRAWER_ID}
      aria-haspopup="dialog"
      data-testid="nav-trigger"
      onClick={() => openDialogFallback(MOBILE_NAV_DRAWER_ID)}
    >
      <img src="/icons/icon-menu.svg" alt="" className="size-5" aria-hidden="true" />
    </button>
  );
}
