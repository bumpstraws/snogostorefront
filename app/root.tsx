import { handleShopifyRedirects, handleShopifyRoutes } from "@shopify/hydrogen";
import { ShopifyScripts } from "@shopify/hydrogen/react";
import type { ReactNode } from "react";
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useNavigate,
  useRouteLoaderData,
} from "react-router";

import { CartAnalyticsTracker, PageViewedTracker } from "~/components/AnalyticsTrackers";
import { AnnouncementBar } from "~/components/AnnouncementBar";
import { CartDrawer } from "~/components/CartDrawer";
import { Footer } from "~/components/Footer";
import { Header } from "~/components/Header";
import { SearchDrawer } from "~/components/SearchDrawer";
import { CartProvider } from "~/lib/cart";
import { cartHandlers, cartHandlersContext, createPartnerCartHandlers } from "~/lib/cart-handlers";
import { createRequestCustomerAccount, customerAccountContext } from "~/lib/customer-account";
import { envContext } from "~/lib/env";
import { createRequestPredictiveSearchHandlers } from "~/lib/predictive-search-handlers";
import { loadRootLayout } from "~/lib/root-layout";
import {
  clearPartnerLocation,
  loadPartnerBuyer,
  partnerBuyerContext,
  type PartnerBuyerState,
} from "~/lib/partner-buyer";
import { routeTemplates } from "~/lib/route-templates";
import { createEphemeralSessionManager } from "~/lib/session";
import { analyticsConsent, resolveShopIdentity, storefrontConfig } from "~/lib/shop";
import {
  createRequestStorefrontClient,
  storefrontClientContext,
  storefrontRequestContext,
} from "~/lib/storefront";

import type { Route } from "./+types/root";

import appStylesHref from "./app.css?url";

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: appStylesHref },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
];

export const middleware: Route.MiddlewareFunction[] = [
  async ({ context, request }, next) => {
    const env = context.get(envContext);
    const storefrontClient = createRequestStorefrontClient(
      request,
      env,
      context.cache,
      context.waitUntil,
    );
    const requestContext = storefrontClient.requestContext;
    const customerAccount = await createRequestCustomerAccount(request, env, requestContext);
    const isLogout = request.method === "POST" && new URL(request.url).pathname === "/account/logout";
    if (isLogout && customerAccount) {
      clearPartnerLocation(customerAccount.customerAccount);
    }
    const partnerBuyer: PartnerBuyerState = isLogout
      ? { status: "anonymous", buyer: null, locations: [] }
      : await loadPartnerBuyer(customerAccount?.customerAccount, request);
    const baseCartHandlers = customerAccount?.cartHandlers ?? cartHandlers;
    const requestCartHandlers = createPartnerCartHandlers(baseCartHandlers, partnerBuyer);
    const requestPredictiveSearchHandlers = createRequestPredictiveSearchHandlers(partnerBuyer);
    const sessionManager =
      customerAccount?.customerAccount.sessionManager ?? createEphemeralSessionManager(request);

    const shopifyRoute = handleShopifyRoutes({
      request,
      requestContext,
      sessionManager,
      storefrontClient,
      routeTemplates,
      handlers: customerAccount
        ? [requestCartHandlers, requestPredictiveSearchHandlers, customerAccount.handlers]
        : [requestCartHandlers, requestPredictiveSearchHandlers],
    });

    if (shopifyRoute) {
      const response = await shopifyRoute;
      const sessionHeaders = new Headers((await sessionManager.commit?.()) ?? undefined);
      sessionHeaders.forEach((value, name) => response.headers.append(name, value));
      if (isLogout) {
        response.headers.append("set-cookie", "cart=; Path=/; SameSite=Lax; Max-Age=0");
      }
      requestContext.applyResponseHeaders(response.headers);
      return response;
    }

    context.set(storefrontClientContext, storefrontClient);
    context.set(storefrontRequestContext, requestContext);
    context.set(customerAccountContext, customerAccount?.customerAccount ?? null);
    context.set(partnerBuyerContext, partnerBuyer);
    context.set(cartHandlersContext, requestCartHandlers);

    const response = await next();
    const sessionHeaders = new Headers((await sessionManager.commit?.()) ?? undefined);
    sessionHeaders.forEach((value, name) => response.headers.append(name, value));
    if (response.status === 404) {
      const redirect = await handleShopifyRedirects({
        request,
        storefrontClient,
        routeTemplates,
      });

      if (redirect) return redirect;
    }

    requestContext.applyResponseHeaders(response.headers);
    return response;
  },
];

export async function loader({ context, request }: Route.LoaderArgs) {
  const env = context.get(envContext);
  const storefrontClient = context.get(storefrontClientContext);
  const requestContext = context.get(storefrontRequestContext);
  const requestCartHandlers = context.get(cartHandlersContext);
  const partnerBuyer = context.get(partnerBuyerContext);
  const sessionManager =
    context.get(customerAccountContext)?.sessionManager ?? createEphemeralSessionManager(request);
  const [cartResult, layout] = await Promise.all([
    requestCartHandlers.get({ storefrontClient, request, requestContext, sessionManager }),
    loadRootLayout(storefrontClient, partnerBuyer.buyer),
  ]);
  if (cartResult.type !== "json") throw new Error("Cart unavailable.");

  return {
    cartData: cartResult.data,
    shopInfo: layout.shopInfo,
    shopIdentity: resolveShopIdentity(env, layout.shopId),
    currency: layout.currency,
    partnerBuyerStatus: partnerBuyer.status,
    partnerLocationName: partnerBuyer.status === "ready" ? partnerBuyer.selectedLocation.name : null,
  };
}

export function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  // Absent when the root loader failed (error page only).
  const rootData = useRouteLoaderData<typeof loader>("root");

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {rootData ? (
          <ShopifyScripts
            i18n={{ ...storefrontConfig.i18n, currency: rootData.currency }}
            shop={rootData.shopIdentity.scriptShop}
            analytics={{ channel: rootData.shopIdentity.analyticsShop.channel }}
            shopifyAnalytics={rootData.shopIdentity.shopifyAnalytics}
            consent={analyticsConsent}
            navigate={navigate}
            routes={routeTemplates}
          />
        ) : null}
        <Meta />
        <Links />
      </head>
      <body className="bg-surface text-on-surface font-body flex min-h-svh flex-col antialiased">
        <a
          href="#main-content"
          className="focus-visible:bg-interactive focus-visible:text-interactive-text sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:start-4 focus-visible:top-4 focus-visible:z-50 focus-visible:rounded focus-visible:px-4 focus-visible:py-2"
        >
          Skip to content
        </a>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  return (
    <CartProvider initialData={loaderData.cartData}>
      <PageViewedTracker />
      <CartAnalyticsTracker />
      <AnnouncementBar />
      <Header shopInfo={loaderData.shopInfo} />
      {loaderData.partnerBuyerStatus === "choose-location" ||
      loaderData.partnerBuyerStatus === "not-partner" ||
      loaderData.partnerBuyerStatus === "unavailable" ? (
        <div className="border-border bg-surface-secondary border-b px-4 py-3 text-center text-sm">
          {loaderData.partnerBuyerStatus === "choose-location"
            ? "Choose a company location to see your partner prices and check out."
            : loaderData.partnerBuyerStatus === "not-partner"
              ? "This account has no assigned company location. Contact SNOGO for partner access."
              : "We couldn't verify your company access. Partner prices and checkout are temporarily unavailable."}{" "}
          <a href="/account" className="snogo-text-link">Partner account</a>
        </div>
      ) : null}
      <Outlet />
      <Footer shopInfo={loaderData.shopInfo} />
      <CartDrawer />
      <SearchDrawer />
    </CartProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!";
  let details = "An unexpected error occurred.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error";
    details =
      error.status === 404 ? "The requested page could not be found." : error.statusText || details;
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="max-w-page px-margin mx-auto w-full flex-1 py-12"
    >
      <h1 className="type-display text-on-surface">{message}</h1>
      <p className="text-on-surface-secondary mt-4">{details}</p>
      {stack ? (
        <pre className="border-border mt-6 w-full overflow-x-auto rounded border p-4 text-sm">
          <code>{stack}</code>
        </pre>
      ) : null}
    </main>
  );
}
