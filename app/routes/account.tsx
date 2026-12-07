import { gql } from "@shopify/hydrogen/customer-account";
import { Link, redirect, useNavigation } from "react-router";

import { customerAccountContext } from "~/lib/customer-account";
import { formatPrice } from "~/lib/money";
import { partnerBuyerContext, savePartnerLocation } from "~/lib/partner-buyer";

import type { Route } from "./+types/account";

const ORDERS_PAGE_SIZE = 10;

const ACCOUNT_QUERY = gql(`
  query AccountPage($first: Int, $after: String, $last: Int, $before: String) {
    customer {
      firstName
      lastName
      emailAddress {
        emailAddress
      }
      orders(
        first: $first
        after: $after
        last: $last
        before: $before
        sortKey: PROCESSED_AT
        reverse: true
      ) {
        nodes {
          id
          name
          processedAt
          financialStatus
          statusPageUrl
          totalPrice {
            amount
            currencyCode
          }
        }
        pageInfo {
          hasNextPage
          hasPreviousPage
          startCursor
          endCursor
        }
      }
    }
  }
`);

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

const buttonClass =
  "rounded-button focus-visible:outline-accent inline-flex h-11 items-center justify-center px-5 text-sm font-medium no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-[color,background-color,border-color,transform] motion-safe:active:scale-[0.97]";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Partner account · SNOGO" },
    { name: "description", content: "Sign in to your approved SNOGO partner account." },
  ];
}

export async function loader({ context, request }: Route.LoaderArgs) {
  const customerAccount = context.get(customerAccountContext);
  if (!customerAccount) return { status: "unavailable" } as const;

  const { client, session, sessionManager, requestContext } = customerAccount;
  // Reading the token marks the response as personalized, so it is never cached.
  const accessToken = await session.getOrRefreshAccessToken(sessionManager, requestContext);
  const searchParams = new URL(request.url).searchParams;
  if (!accessToken) {
    return { status: "signed-out", loginFailed: searchParams.get("login") === "failed" } as const;
  }

  const before = searchParams.get("before");
  const variables = before
    ? { last: ORDERS_PAGE_SIZE, before }
    : { first: ORDERS_PAGE_SIZE, after: searchParams.get("after") };

  try {
    const { data, errors } = await client.graphql(ACCOUNT_QUERY, { accessToken, variables });
    if (errors || !data.customer) {
      return { status: "error", message: errors?.[0]?.message ?? "Customer not found." } as const;
    }
    const partner = context.get(partnerBuyerContext);
    const location = {
      status: partner.status,
      options: partner.locations,
      selectedId: partner.status === "ready" ? partner.selectedLocation.id : null,
    };
    return { status: "signed-in", customer: data.customer, location } as const;
  } catch {
    return {
      status: "error",
      message: "We couldn't load your account. Try again later.",
    } as const;
  }
}

export async function action({ context, request }: Route.ActionArgs) {
  if (request.method !== "POST") throw new Response("Method Not Allowed", { status: 405 });
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    throw new Response("Forbidden", { status: 403 });
  }
  const customerAccount = context.get(customerAccountContext);
  const partner = context.get(partnerBuyerContext);
  if (!customerAccount || (partner.status !== "ready" && partner.status !== "choose-location")) {
    throw new Response("Company location unavailable", { status: 403 });
  }
  const form = await request.formData();
  const locationId = form.get("companyLocationId");
  if (typeof locationId !== "string" || !partner.locations.some((item) => item.id === locationId)) {
    throw new Response("Invalid company location", { status: 400 });
  }
  savePartnerLocation(customerAccount, partner.customerId, locationId);
  return redirect("/account?location=updated");
}

export default function AccountRoute({ loaderData }: Route.ComponentProps) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="max-w-page px-margin mx-auto w-full flex-1 py-12"
    >
      <p className="type-overline text-accent mb-3">SNOGO partners</p>
      <h1 className="type-display text-on-surface mb-8 font-bold uppercase">Partner account</h1>
      {loaderData.status === "unavailable" ? <Unavailable /> : null}
      {loaderData.status === "signed-out" ? <SignIn loginFailed={loaderData.loginFailed} /> : null}
      {loaderData.status === "error" ? (
        <>
          <p role="alert" className="border-border bg-surface-secondary rounded border p-4">
            {loaderData.message}
          </p>
          <LogoutForm />
        </>
      ) : null}
      {loaderData.status === "signed-in" ? (
        <Customer customer={loaderData.customer} location={loaderData.location} />
      ) : null}
    </main>
  );
}

function Unavailable() {
  return (
    <section className="border-border rounded border p-8" aria-labelledby="unavailable-heading">
      <h2 id="unavailable-heading" className="type-heading-md text-on-surface mb-3">
        Partner sign-in is temporarily unavailable
      </h2>
      <p className="text-on-surface-secondary max-w-xl">
        You can still browse the catalog. If you need help with an existing account, contact the
        SNOGO team.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link to="/collections" className={`button-primary ${buttonClass}`}>
          Browse products
        </Link>
        <a
          href="https://partners.snogostraws.com/pages/contact"
          className={`button-outline ${buttonClass}`}
        >
          Contact support
        </a>
      </div>
    </section>
  );
}

function SignIn({ loginFailed }: { loginFailed: boolean }) {
  return (
    <section className="border-border rounded border p-8" aria-labelledby="sign-in-heading">
      <h2 id="sign-in-heading" className="type-heading-md text-on-surface mb-3">
        Sign in to your partner account
      </h2>
      <p className="text-on-surface-secondary mb-6 max-w-xl">
        Shopify will send a one-time code to your account email. Approval and assigned partner
        access are managed by SNOGO.
      </p>
      {loginFailed ? (
        <p role="alert" className="border-border bg-surface-secondary mb-6 rounded border p-4">
          We couldn&apos;t sign you in. Try again.
        </p>
      ) : null}
      {/* A plain <a>: the OAuth redirect needs a full page navigation. */}
      <a href="/account/login" className={`button-primary ${buttonClass}`}>
        Continue to sign in
      </a>
    </section>
  );
}

function LogoutForm() {
  // A plain <form>: the logout redirect needs a full page navigation.
  return (
    <form method="post" action="/account/logout" className="mt-6">
      <button type="submit" className={`button-outline cursor-pointer ${buttonClass}`}>
        Log out
      </button>
    </form>
  );
}

type Customer = Extract<Route.ComponentProps["loaderData"], { status: "signed-in" }>["customer"];
type Location = Extract<Route.ComponentProps["loaderData"], { status: "signed-in" }>["location"];

function Customer({ customer, location }: { customer: Customer; location: Location }) {
  const name = [customer.firstName, customer.lastName].filter(Boolean).join(" ");

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
      <section aria-labelledby="profile-heading">
        <h2 id="profile-heading" className="type-heading-md text-on-surface mb-3">
          {name || "Your account"}
        </h2>
        {customer.emailAddress?.emailAddress ? (
          <p className="text-on-surface-secondary">{customer.emailAddress.emailAddress}</p>
        ) : null}
        <CompanyLocation location={location} />
        <LogoutForm />
      </section>
      <Orders orders={customer.orders} />
    </div>
  );
}

function CompanyLocation({ location }: { location: Location }) {
  if (location.status === "not-partner") {
    return <p className="text-on-surface-secondary mt-5 text-sm">This account has no assigned company location. Contact SNOGO for partner access.</p>;
  }
  if (location.status === "unavailable") {
    return <p role="alert" className="text-critical mt-5 text-sm">We couldn't verify your company locations. Partner pricing and checkout are unavailable until this is resolved.</p>;
  }
  if (location.status !== "ready" && location.status !== "choose-location") return null;
  if (location.options.length === 1) {
    return <p className="text-on-surface-secondary mt-5 text-sm">Company location: {location.options[0].name}</p>;
  }
  return (
    <form method="post" className="mt-6 grid gap-3">
      <label htmlFor="company-location" className="text-on-surface text-sm font-medium">
        Shop for company location
      </label>
      <select
        id="company-location"
        name="companyLocationId"
        defaultValue={location.selectedId ?? ""}
        required
        className="border-border bg-surface min-h-11 rounded border px-3"
      >
        <option value="" disabled>Select a location</option>
        {location.options.map((item) => (
          <option key={item.id} value={item.id}>{item.companyName} · {item.name}</option>
        ))}
      </select>
      <button type="submit" className={`button-primary cursor-pointer ${buttonClass}`}>
        Use this location
      </button>
    </form>
  );
}

function Orders({ orders }: { orders: Customer["orders"] }) {
  const navigation = useNavigation();
  const isPaging = navigation.state === "loading" && navigation.location?.pathname === "/account";
  const { pageInfo } = orders;

  return (
    <section aria-labelledby="orders-heading">
      <h2 id="orders-heading" className="type-heading-md text-on-surface mb-4">
        Orders
      </h2>
      {orders.nodes.length === 0 ? (
        <div>
          <p className="text-on-surface font-medium">You haven&apos;t placed any orders yet.</p>
          <Link to="/collections" className={`button-primary mt-6 ${buttonClass}`}>
            Start shopping
          </Link>
        </div>
      ) : (
        <ul
          role="list"
          aria-busy={isPaging}
          className={`divide-border divide-y ${isPaging ? "opacity-50" : ""}`}
        >
          {orders.nodes.map((order) => (
            <li key={order.id} className="flex flex-wrap items-baseline gap-x-6 gap-y-1 py-4">
              <a
                href={order.statusPageUrl}
                className="text-on-surface font-medium underline-offset-4 hover:underline"
              >
                Order {order.name}
              </a>
              <time dateTime={order.processedAt} className="text-on-surface-secondary text-sm">
                {dateFormat.format(new Date(order.processedAt))}
              </time>
              <span className="text-on-surface-secondary text-sm">
                {formatStatus(order.financialStatus)}
              </span>
              <span className="text-on-surface ms-auto font-medium">
                {formatPrice(order.totalPrice)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {pageInfo.hasPreviousPage || pageInfo.hasNextPage ? (
        <nav aria-label="Orders pagination" className="mt-6 flex justify-between gap-4">
          {pageInfo.hasPreviousPage && pageInfo.startCursor ? (
            <Link
              to={`?before=${encodeURIComponent(pageInfo.startCursor)}`}
              preventScrollReset
              className={`button-outline ${buttonClass}`}
            >
              Newer orders
            </Link>
          ) : (
            <span />
          )}
          {pageInfo.hasNextPage && pageInfo.endCursor ? (
            <Link
              to={`?after=${encodeURIComponent(pageInfo.endCursor)}`}
              preventScrollReset
              className={`button-outline ${buttonClass}`}
            >
              Older orders
            </Link>
          ) : null}
        </nav>
      ) : null}
    </section>
  );
}

function formatStatus(status: string | null | undefined) {
  if (!status) return "";
  const text = status.toLowerCase().replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
