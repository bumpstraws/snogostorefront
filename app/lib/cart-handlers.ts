import { createCartServerHandlers } from "@shopify/hydrogen";
import type { createCustomerSession } from "@shopify/hydrogen/customer-account";
import { createContext } from "react-router";

export const cartHandlers = createCartServerHandlers();

/**
 * Creates the production cart handlers that attach a signed-in customer to new
 * carts. The exact session return type retains Hydrogen's private brand, which
 * prevents accidentally pairing the handlers with an unrelated session object.
 */
export function createCustomerCartHandlers(
  customerSession: ReturnType<typeof createCustomerSession>,
) {
  return createCartServerHandlers({ customerSession });
}

export type RequestCartHandlers =
  | typeof cartHandlers
  | ReturnType<typeof createCustomerCartHandlers>;

/**
 * Middleware replaces this default with the request's customer-aware handlers
 * when Customer Accounts and cart buyer identity sync are available.
 */
export const cartHandlersContext = createContext<RequestCartHandlers>(cartHandlers);
