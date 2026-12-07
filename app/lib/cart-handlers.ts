import {
  createCartServerHandlers,
  createShopifyRouteHandler,
  gql,
  type ShopifyRouteHandlerContext,
} from "@shopify/hydrogen";
import type { createCustomerSession } from "@shopify/hydrogen/customer-account";
import { createContext } from "react-router";

import type { PartnerBuyerState } from "~/lib/partner-buyer";

const CART_FRAGMENT = gql(`
  fragment CartFragment on Cart {
    buyerIdentity { purchasingCompany { location { id } } }
  }
`);

const SET_CART_BUYER = gql(`
  mutation SetPartnerCartBuyer($cartId: ID!, $buyerIdentity: CartBuyerIdentityInput!) {
    cartBuyerIdentityUpdate(cartId: $cartId, buyerIdentity: $buyerIdentity) {
      cart { id buyerIdentity { purchasingCompany { location { id } } } }
      userErrors { field message }
    }
  }
`);

export const cartHandlers = createCartServerHandlers({ fragment: CART_FRAGMENT });

/**
 * Creates the production cart handlers that attach a signed-in customer to new
 * carts. The exact session return type retains Hydrogen's private brand, which
 * prevents accidentally pairing the handlers with an unrelated session object.
 */
export function createCustomerCartHandlers(
  customerSession: ReturnType<typeof createCustomerSession>,
) {
  return createCartServerHandlers({ customerSession, fragment: CART_FRAGMENT });
}

export type RequestCartHandlers =
  | typeof cartHandlers
  | ReturnType<typeof createCustomerCartHandlers>
  | ReturnType<typeof createPartnerCartHandlers>;

function cartLocationId(cart: { buyerIdentity?: unknown }) {
  const identity = cart.buyerIdentity;
  if (!identity || typeof identity !== "object" || !("purchasingCompany" in identity)) return null;
  const company = identity.purchasingCompany;
  if (!company || typeof company !== "object" || !("location" in company)) return null;
  const location = company.location;
  return location && typeof location === "object" && "id" in location && typeof location.id === "string"
    ? location.id
    : null;
}

async function setCartBuyer(
  { storefrontClient }: ShopifyRouteHandlerContext,
  cartId: string,
  buyer: NonNullable<Extract<PartnerBuyerState, { status: "ready" }>["buyer"]>,
) {
  const { data, errors } = await storefrontClient.graphql(SET_CART_BUYER, {
    variables: { cartId, buyerIdentity: buyer },
  });
  const mutation = data?.cartBuyerIdentityUpdate;
  if (
    errors?.length ||
    !mutation ||
    mutation.userErrors.length ||
    mutation.cart?.buyerIdentity?.purchasingCompany?.location.id !== buyer.companyLocationId
  ) {
    throw new Error("We couldn't apply your company location to this cart. Please try again.");
  }
}

function withoutCheckout<T extends { checkoutUrl?: string | null }>(cart: T, syncFailed = false): T {
  return { ...cart, checkoutUrl: null, ...(syncFailed ? { partnerCheckoutError: true } : {}) };
}

function requestWithCartId(request: Request, cartId: string) {
  const headers = new Headers(request.headers);
  const otherCookies = (headers.get("cookie") ?? "")
    .split(";")
    .map((cookie) => cookie.trim())
    .filter((cookie) => cookie && !cookie.startsWith("cart="));
  headers.set("cookie", [...otherCookies, `cart=${encodeURIComponent(cartId)}`].join("; "));
  return new Request(request.url, { method: "GET", headers });
}

function createdCartId(headers: HeadersInit | undefined): string | null {
  const cartCookie = new Headers(headers).getSetCookie().find((value) => value.startsWith("cart="));
  const token = cartCookie?.match(/^cart=([^;]+)/)?.[1];
  return token ? `gid://shopify/Cart/${decodeURIComponent(token)}` : null;
}

/** Keep Hydrogen's customer session handlers intact, adding the selected B2B
 * location before cart changes and to newly created carts. */
export function createPartnerCartHandlers(base: typeof cartHandlers | ReturnType<typeof createCustomerCartHandlers>, state: PartnerBuyerState) {
  const get = createShopifyRouteHandler("/api/cart", "GET", async (context) => {
    const result = await base.get(context);
    if (result.type !== "json" || !result.data.cart) return result;
    const cart = result.data.cart;
    if (state.status === "ready" && (state.refreshCartIdentity || cartLocationId(cart) !== state.buyer.companyLocationId)) {
      try {
        await setCartBuyer(context, cart.id, state.buyer);
        return base.get(context);
      } catch {
        return { ...result, data: { ...result.data, cart: withoutCheckout(cart, true) } };
      }
    }
    if (state.status === "choose-location" || state.status === "not-partner" || state.status === "unavailable") {
      return { ...result, data: { ...result.data, cart: withoutCheckout(cart) } };
    }
    return result;
  });

  const post = createShopifyRouteHandler("/api/cart", "POST", async (context) => {
    if (state.status === "ready") {
      const before = await base.get(context);
      const cart = before.type === "json" ? before.data.cart : null;
      if (cart && (state.refreshCartIdentity || cartLocationId(cart) !== state.buyer.companyLocationId)) {
        try {
          await setCartBuyer(context, cart.id, state.buyer);
        } catch {
          return {
            type: "error" as const,
            status: 502,
            error: { code: "partner_cart_context_failed", message: "Your company location could not be applied. Please try again." },
          };
        }
      }
    }

    const result = await base.post(context);
    if (result.type !== "json" && result.type !== "redirect") return result;
    const cart = result.type === "json" ? result.data.cart : null;
    const cartId = cart && typeof cart === "object" && "id" in cart && typeof cart.id === "string"
      ? cart.id
      : createdCartId(result.headers);
    if (!cartId) return result;

    if (state.status !== "ready") {
      if (result.type === "json" && cart && typeof cart === "object") {
        if (state.status === "choose-location" || state.status === "not-partner" || state.status === "unavailable") {
          return { ...result, data: { ...result.data, cart: withoutCheckout(cart) } };
        }
      }
      return result;
    }

    if (cart && typeof cart === "object" && cartLocationId(cart) === state.buyer.companyLocationId) {
      return result;
    }
    try {
      await setCartBuyer(context, cartId, state.buyer);
      if (result.type === "redirect") return result;
      const refreshed = await base.get({ ...context, request: requestWithCartId(context.request, cartId) });
      if (refreshed.type !== "json" || !refreshed.data.cart) throw new Error("Cart refresh failed");
      return { ...result, data: { ...result.data, cart: refreshed.data.cart } };
    } catch {
      return {
        type: "error" as const,
        status: 502,
        error: { code: "partner_cart_context_failed", message: "Your company location could not be applied. Please try again." },
        headers: result.headers,
      };
    }
  });
  return { get, post };
}

/**
 * Middleware replaces this default with the request's customer-aware handlers
 * when Customer Accounts and cart buyer identity sync are available.
 */
export const cartHandlersContext = createContext<RequestCartHandlers>(cartHandlers);
