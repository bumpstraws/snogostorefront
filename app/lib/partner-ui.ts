import { useRouteLoaderData } from "react-router";

/** A location must be selected before an authenticated B2B shopper sees a price or checks out. */
export function usePartnerLocationRequired() {
  const root = useRouteLoaderData<{ partnerBuyerStatus: string }>("root");
  return root?.partnerBuyerStatus === "choose-location" ||
    root?.partnerBuyerStatus === "not-partner" ||
    root?.partnerBuyerStatus === "unavailable";
}
