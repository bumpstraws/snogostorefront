type HeroImage = { url: string; altText: string | null };

type HeroCollection = {
  image: HeroImage | null;
  products: { nodes: readonly { featuredImage: HeroImage | null }[] };
};

export type HomeHeroData = {
  image: HeroImage | null;
};

/**
 * Uses live Shopify merchandising for the hero image while keeping the approved
 * brand headline and body copy in the component. A collection image is preferred,
 * with its first product image as the fallback.
 */
export function selectHomeHero(collection: HeroCollection | null): HomeHeroData {
  return {
    image: collection?.image ?? collection?.products.nodes[0]?.featuredImage ?? null,
  };
}
