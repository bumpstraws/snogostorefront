import { useState } from "react";
import { Link } from "react-router";

import type { HomeHeroData } from "~/lib/home-hero";

export function HomeHero({ hero }: { hero: HomeHeroData }) {
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const image = hero.image && hero.image.url !== failedImageUrl ? hero.image : null;

  return (
    <section className="snogo-hero border-border border-b" aria-labelledby="hero-heading">
      <div className="max-w-page mx-auto grid min-h-[34rem] w-full md:grid-cols-[0.9fr_1.1fr]">
        <div className="px-margin flex flex-col items-start justify-center py-16 md:py-24">
          <p className="type-overline text-accent mb-5">SNOGO partner storefront</p>
          <h1 id="hero-heading" className="snogo-hero-title max-w-2xl">
            Anytime. Anywhere.
          </h1>
          <p className="text-on-surface-secondary mt-6 max-w-xl text-lg leading-relaxed">
            Precision-engineered design for cacao, made to move.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              to="/collections/straws"
              className="button-primary inline-flex min-h-12 items-center justify-center px-6 text-sm font-bold tracking-[0.08em] uppercase no-underline"
            >
              Shop straws
            </Link>
            <Link
              to="/account"
              className="button-outline inline-flex min-h-12 items-center justify-center px-6 text-sm font-bold tracking-[0.08em] uppercase no-underline"
            >
              Partner sign in
            </Link>
          </div>
        </div>
        <div className="bg-surface-secondary relative min-h-[24rem] overflow-hidden md:min-h-full">
          {image ? (
            <img
              src={image.url}
              alt={image.altText ?? ""}
              className="absolute inset-0 h-full w-full object-cover"
              loading="eager"
              fetchPriority="high"
              ref={(img) => {
                if (img?.complete && img.naturalWidth === 0) setFailedImageUrl(image.url);
              }}
              onError={() => setFailedImageUrl(image.url)}
            />
          ) : (
            <div className="snogo-hero-placeholder absolute inset-0" aria-hidden="true" />
          )}
        </div>
      </div>
    </section>
  );
}
