import { gql } from "@shopify/hydrogen";
import { Link } from "react-router";

import {
  CollectionCard,
  COLLECTION_CARD_FRAGMENT,
  type CollectionCardData,
} from "~/components/CollectionCard";
import { HomeHero } from "~/components/HomeHero";
import { ProductCard, PRODUCT_CARD_FRAGMENT, type ProductCardData } from "~/components/ProductCard";
import { selectHomeHero } from "~/lib/home-hero";
import { partnerBuyerContext } from "~/lib/partner-buyer";
import { storefrontClientContext } from "~/lib/storefront";
import { formatPageTitle, getShopNameFromRootMatch } from "~/lib/storefront-shop";

import type { Route } from "./+types/home";

const HOME_QUERY = gql(
  `
    query Home($buyer: BuyerInput) @inContext(buyer: $buyer) {
      products(first: 4, sortKey: BEST_SELLING) {
        nodes {
          ...ProductCard
        }
      }
      straws: collection(handle: "straws") {
        ...CollectionCard
      }
      accessories: collection(handle: "accessories") {
        ...CollectionCard
      }
      bundles: collection(handle: "bundles") {
        ...CollectionCard
      }
      heroCollection: collection(handle: "straws") {
        image {
          url
          altText
        }
        products(first: 1) {
          nodes {
            featuredImage {
              url
              altText
            }
          }
        }
      }
    }
  `,
  [PRODUCT_CARD_FRAGMENT, COLLECTION_CARD_FRAGMENT],
);

export function meta({ matches }: Route.MetaArgs) {
  const shopName = getShopNameFromRootMatch(matches[0]);
  return [
    { title: formatPageTitle("Partner storefront", shopName) },
    {
      name: "description",
      content: "Shop live SNOGO products and sign in to an approved partner account.",
    },
  ];
}

export async function loader({ context }: Route.LoaderArgs) {
  const storefrontClient = context.get(storefrontClientContext);
  const buyer = context.get(partnerBuyerContext).buyer;
  const { data } = await storefrontClient.graphql(HOME_QUERY, {
    variables: { buyer },
  });
  const featuredProducts: ProductCardData[] = data?.products.nodes ?? [];
  const featuredCollections = [data?.straws, data?.accessories, data?.bundles].filter(
    (collection): collection is CollectionCardData => Boolean(collection),
  );

  return {
    featuredProducts,
    featuredCollections,
    hero: selectHomeHero(data?.heroCollection ?? null),
  };
}

function ShopSnogo({ products }: { products: readonly ProductCardData[] }) {
  return (
    <section className="bg-surface w-full py-16 md:py-24" aria-labelledby="shop-snogo-heading">
      <div className="max-w-page px-margin mx-auto mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="type-overline text-accent mb-3">Live Shopify catalog</p>
          <h2 id="shop-snogo-heading" className="type-heading-xl font-bold tracking-tight uppercase">
            Shop SNOGO
          </h2>
        </div>
        <Link to="/collections" className="snogo-text-link">
          View all
        </Link>
      </div>

      {products.length > 0 ? (
        <div className="max-w-page px-margin mx-auto contain-paint">
          <ul
            role="list"
            className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-4"
          >
            {products.map((product, index) => (
              <li key={product.handle}>
                <ProductCard product={product} priority={index < 2} />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-on-surface-secondary max-w-page px-margin mx-auto">
          Products are temporarily unavailable. Please check back shortly.
        </p>
      )}
    </section>
  );
}

function ShopByCategory({ collections }: { collections: readonly CollectionCardData[] }) {
  if (collections.length === 0) return null;

  return (
    <section className="border-border border-y py-16 md:py-20" aria-labelledby="category-heading">
      <div className="max-w-page px-margin mx-auto mb-8">
        <p className="type-overline text-accent mb-3">Browse</p>
        <h2 id="category-heading" className="type-heading-xl font-bold tracking-tight uppercase">
          Find your setup
        </h2>
      </div>
      <ul
        role="list"
        className="max-w-page px-margin mx-auto grid grid-cols-1 gap-px md:grid-cols-3"
      >
        {collections.map((collection) => (
          <li key={collection.handle}>
            <CollectionCard collection={collection} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function PartnerAndHelp() {
  return (
    <section className="max-w-page px-margin mx-auto grid w-full py-16 md:grid-cols-2 md:py-24">
      <div className="bg-interactive text-interactive-text flex flex-col items-start justify-between p-8 md:min-h-96 md:p-12">
        <div>
          <p className="type-overline mb-4">For SNOGO partners</p>
          <h2 className="max-w-lg text-4xl font-bold tracking-tight uppercase md:text-5xl">
            Your partner account starts here.
          </h2>
          <p className="mt-5 max-w-lg text-base leading-relaxed">
            Sign in to view your account and order history. Approved company access and checkout
            terms are managed in Shopify.
          </p>
        </div>
        <Link
          to="/account"
          className="mt-10 inline-flex min-h-12 items-center justify-center border-2 border-current px-6 text-sm font-bold tracking-[0.08em] uppercase no-underline hover:bg-black hover:text-white"
        >
          Partner sign in
        </Link>
      </div>

      <div className="bg-surface-secondary flex flex-col p-8 md:min-h-96 md:p-12">
        <p className="type-overline text-accent mb-4">Need a hand?</p>
        <h2 className="text-4xl font-bold tracking-tight uppercase md:text-5xl">Start with the basics.</h2>
        <div className="mt-10 flex flex-col border-t border-border">
          <a className="snogo-help-link" href="https://snogostraws.com/getting-started/">
            Getting started <span aria-hidden="true">↗</span>
          </a>
          <a className="snogo-help-link" href="https://partners.snogostraws.com/pages/faq">
            Partner FAQ <span aria-hidden="true">↗</span>
          </a>
          <a className="snogo-help-link" href="https://partners.snogostraws.com/pages/contact">
            Contact support <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  );
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <main className="flex-1" id="main-content" tabIndex={-1}>
      <HomeHero hero={loaderData.hero} />
      <ShopSnogo products={loaderData.featuredProducts} />
      <ShopByCategory collections={loaderData.featuredCollections} />
      <PartnerAndHelp />
    </main>
  );
}
