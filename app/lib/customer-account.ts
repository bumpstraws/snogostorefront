import type { ShopifyRequestContext } from "@shopify/hydrogen";
import {
  createCustomerAccountClient,
  createCustomerAccountServerHandlers,
  createCustomerSession,
  type CustomerAccountClient,
  type CustomerSession,
  type WritableCustomerSessionManager,
} from "@shopify/hydrogen/customer-account";
import { createContext } from "react-router";

import { cartHandlers, createCustomerCartHandlers } from "~/lib/cart-handlers";
import type { Env } from "~/lib/env";
import { createRequestSessionManager } from "~/lib/session";
import { shouldUseMockShop } from "~/lib/shop";

export type CustomerAccount = {
  client: CustomerAccountClient;
  session: CustomerSession;
  sessionManager: WritableCustomerSessionManager;
  requestContext: ShopifyRequestContext;
};

// `null` when Customer Accounts are unavailable (see `createRequestCustomerAccount`).
export const customerAccountContext = createContext<CustomerAccount | null>(null);

// Hydrogen 2026.10.2 resolves `@shopify/hydrogen` through its development
// condition in `vite dev`, but `@shopify/hydrogen/customer-account` has no
// matching condition. Their private cart-sync Symbols therefore come from two
// module instances in development. Keep auth working there without cart sync;
// production resolves both exports from the same core module and enables it.
export const cartBuyerIdentitySyncEnabled = import.meta.env.PROD;

// Reused across requests so concurrent token refreshes for the same customer
// share one request to Shopify.
let cached:
  | {
      key: string;
      session: ReturnType<typeof createCustomerSession>;
      handlers: ReturnType<typeof createCustomerAccountServerHandlers>;
      cartHandlers:
        | typeof cartHandlers
        | ReturnType<typeof createCustomerCartHandlers>;
    }
  | undefined;

/**
 * Customer Accounts need a real store, `SHOP_ID`, `PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID`,
 * `SESSION_SECRET`, and HTTPS (the OAuth callback must be an HTTPS origin).
 */
export async function createRequestCustomerAccount(
  request: Request,
  env: Env,
  requestContext: ShopifyRequestContext,
) {
  const {
    SHOP_ID: shopId,
    PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID: customerAccountApiClientId,
    SESSION_SECRET: sessionSecret,
  } = env;
  if (shouldUseMockShop(env) || !shopId || !customerAccountApiClientId || !sessionSecret) return;
  if (new URL(request.url).protocol !== "https:") return;

  const key = `${shopId}:${customerAccountApiClientId}`;
  if (cached?.key !== key) {
    const session = createCustomerSession({ shopId, customerAccountApiClientId });
    if (cartBuyerIdentitySyncEnabled) {
      const customerCartHandlers = createCustomerCartHandlers(session);
      const handlers = createCustomerAccountServerHandlers({
        customerSession: session,
        cartServerHandlers: customerCartHandlers,
        defaultPostLoginRedirectPathname: "/account",
      });
      cached = { key, session, handlers, cartHandlers: customerCartHandlers };
    } else {
      const handlers = createCustomerAccountServerHandlers({
        customerSession: session,
        defaultPostLoginRedirectPathname: "/account",
      });
      cached = { key, session, handlers, cartHandlers };
    }
  }

  return {
    handlers: cached.handlers,
    cartHandlers: cached.cartHandlers,
    customerAccount: {
      client: createCustomerAccountClient({ shopId, requestContext }),
      session: cached.session,
      sessionManager: await createRequestSessionManager(request, sessionSecret),
      requestContext,
    } satisfies CustomerAccount,
  };
}
