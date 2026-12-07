import { gql } from "@shopify/hydrogen/customer-account";
import { createContext } from "react-router";

import type { CustomerAccount } from "~/lib/customer-account";

const LOCATION_SESSION_KEY = "partnerCompanyLocation";

// Keep the query bounded. If Shopify reports more records, fail closed rather
// than choosing from an incomplete set of authorized locations.
const PARTNER_LOCATIONS_QUERY = gql(`
  query PartnerLocations {
    customer {
      id
      companyContacts(first: 10) {
        pageInfo { hasNextPage }
        nodes {
          company { name }
          locations(first: 50) {
            pageInfo { hasNextPage }
            nodes { id name }
          }
        }
      }
    }
  }
`);

export type PartnerLocation = { id: string; name: string; companyName: string };
export type PartnerBuyer = { customerAccessToken: string; companyLocationId: string };
export type PartnerBuyerState =
  | { status: "anonymous"; buyer: null; locations: [] }
  | { status: "not-partner"; buyer: null; locations: [] }
  | { status: "choose-location"; buyer: null; customerId: string; locations: PartnerLocation[] }
  | { status: "unavailable"; buyer: null; locations: [] }
  | {
      status: "ready";
      buyer: PartnerBuyer;
      refreshCartIdentity: boolean;
      customerId: string;
      locations: PartnerLocation[];
      selectedLocation: PartnerLocation;
    };

export const partnerBuyerContext = createContext<PartnerBuyerState>({
  status: "anonymous",
  buyer: null,
  locations: [],
});

type SavedLocation = { customerId: string; companyLocationId: string };

function isSavedLocation(value: unknown): value is SavedLocation {
  return (
    typeof value === "object" &&
    value !== null &&
    "customerId" in value &&
    "companyLocationId" in value &&
    typeof value.customerId === "string" &&
    typeof value.companyLocationId === "string"
  );
}

/** A token never leaves server context. Every stored location is checked again
 * against the current customer's accessible locations before use. */
export async function loadPartnerBuyer(
  customerAccount: CustomerAccount | undefined,
  request: Request,
): Promise<PartnerBuyerState> {
  if (!customerAccount) return { status: "anonymous", buyer: null, locations: [] };
  const { client, session, sessionManager, requestContext } = customerAccount;
  const hasSessionCookie = /(?:^|;\s*)__Host-session=/.test(request.headers.get("cookie") ?? "");
  if (!hasSessionCookie) return { status: "anonymous", buyer: null, locations: [] };

  const storedAccessToken = await session.getAccessToken(sessionManager, requestContext);
  const accessToken = storedAccessToken ?? await session.getOrRefreshAccessToken(sessionManager, requestContext);
  if (!accessToken) {
    if (await session.isLoggedIn(sessionManager, requestContext)) {
      return { status: "unavailable", buyer: null, locations: [] };
    }
    sessionManager.removeSessionItem(LOCATION_SESSION_KEY);
    return { status: "anonymous", buyer: null, locations: [] };
  }

  try {
    const { data, errors } = await client.graphql(PARTNER_LOCATIONS_QUERY, { accessToken });
    if (errors || !data?.customer) {
      return { status: "unavailable", buyer: null, locations: [] };
    }
    const { id: customerId, companyContacts } = data.customer;
    if (
      companyContacts.pageInfo.hasNextPage ||
      companyContacts.nodes.some((contact) => contact.locations.pageInfo.hasNextPage)
    ) {
      return { status: "unavailable", buyer: null, locations: [] };
    }
    const locations = Array.from(
      new Map(
        companyContacts.nodes.flatMap((contact) =>
          contact.locations.nodes.map((location) => [
            location.id,
            { id: location.id, name: location.name, companyName: contact.company?.name ?? "Company" },
          ] as const),
        ),
      ).values(),
    );
    const saved = sessionManager.getSessionItem(LOCATION_SESSION_KEY);
    const selectedId = isSavedLocation(saved) && saved.customerId === customerId
      ? saved.companyLocationId
      : null;
    const selectedLocation = locations.find((location) => location.id === selectedId);

    if (locations.length === 0) {
      if (saved) sessionManager.removeSessionItem(LOCATION_SESSION_KEY);
      return { status: "not-partner", buyer: null, locations: [] };
    }
    if (locations.length > 1 && !selectedLocation) {
      if (saved) sessionManager.removeSessionItem(LOCATION_SESSION_KEY);
      return { status: "choose-location", buyer: null, customerId, locations };
    }
    const location = selectedLocation ?? locations[0];
    if (!selectedLocation) {
      sessionManager.setSessionItem(LOCATION_SESSION_KEY, {
        customerId,
        companyLocationId: location.id,
      } satisfies SavedLocation);
    }
    return {
      status: "ready",
      buyer: { customerAccessToken: accessToken, companyLocationId: location.id },
      refreshCartIdentity: !storedAccessToken,
      customerId,
      locations,
      selectedLocation: location,
    };
  } catch {
    return { status: "unavailable", buyer: null, locations: [] };
  }
}

export function savePartnerLocation(
  customerAccount: CustomerAccount,
  customerId: string,
  companyLocationId: string,
) {
  customerAccount.sessionManager.setSessionItem(LOCATION_SESSION_KEY, {
    customerId,
    companyLocationId,
  } satisfies SavedLocation);
}

export function clearPartnerLocation(customerAccount: CustomerAccount) {
  customerAccount.sessionManager.removeSessionItem(LOCATION_SESSION_KEY);
}
