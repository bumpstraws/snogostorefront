import { Link } from "react-router";

export function AnnouncementBar() {
  return (
    <div
      role="region"
      aria-label="Announcement"
      className="bg-interactive text-interactive-text px-margin py-2 text-center"
    >
      <Link
        to="/account"
        className="focus-visible:outline-on-surface inline-flex min-h-6 items-center text-xs font-bold tracking-[0.12em] uppercase underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        Approved partners: sign in
      </Link>
    </div>
  );
}
