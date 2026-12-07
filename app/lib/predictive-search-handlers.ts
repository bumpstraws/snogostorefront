import { createPredictiveSearchServerHandlers, createShopifyRouteHandler, gql } from "@shopify/hydrogen";

import type { PartnerBuyerState } from "~/lib/partner-buyer";

// Mirrors the types the full /search page queries in app/lib/search.ts, so
// suggestions never offer what the fallback page cannot show.
export const predictiveSearchHandlers = createPredictiveSearchServerHandlers({
  types: ["PRODUCT"],
});

const PARTNER_PREDICTIVE_SEARCH = gql(`
  query PartnerPredictiveSearch($term: String!, $buyer: BuyerInput)
  @inContext(buyer: $buyer) {
    predictiveSearch(query: $term, limit: 5, types: [PRODUCT], unavailableProducts: HIDE) {
      products {
        __typename
        id
        title
        handle
        trackingParameters
        selectedOrFirstAvailableVariant(selectedOptions: [], ignoreUnknownOptions: true, caseInsensitiveMatch: true) {
          id
          image { url altText width height }
          price { amount currencyCode }
        }
      }
    }
  }
`);

const emptyItems = { products: [], collections: [], pages: [], articles: [], queries: [] };

/** The stock handler has no buyer-context option, so authenticated partner
 * suggestions use a small contextual query with the same response shape. */
export function createRequestPredictiveSearchHandlers(state: PartnerBuyerState) {
  if (state.status === "anonymous" || state.status === "not-partner") return predictiveSearchHandlers;
  return {
    get: createShopifyRouteHandler("/api/predictive-search", "GET", async ({ request, storefrontClient }) => {
      const term = (new URL(request.url).searchParams.get("q") ?? "").trim();
      if (!term || state.status !== "ready") {
        return { type: "json", data: { term, total: 0, items: emptyItems } };
      }
      try {
        const { data, errors } = await storefrontClient.graphql(PARTNER_PREDICTIVE_SEARCH, {
          variables: { term, buyer: state.buyer },
        });
        if (errors?.length || !data?.predictiveSearch) throw new Error("Search failed");
        const products = data.predictiveSearch.products;
        return {
          type: "json",
          data: { term, total: products.length, items: { ...emptyItems, products } },
        };
      } catch {
        return {
          type: "error",
          status: 502,
          error: { code: "partner_search_unavailable", message: "Suggestions are unavailable right now." },
        };
      }
    }),
  };
}
