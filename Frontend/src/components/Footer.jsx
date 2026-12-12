import React from "react";
import { Link } from "react-router-dom";
import Logo from "@/components/Logo";

const columns = [
  {
    title: "Rides",
    links: [
      { to: "/search", label: "Find a ride" },
      { to: "/dashboard", label: "Offer a ride" },
      { to: "/fare-estimate", label: "Fare estimator" },
      { to: "/dashboard", label: "My bookings" },
    ],
  },
  {
    title: "RideBridge",
    links: [
      { to: "/about", label: "About" },
      { to: "/about#how-we-are-different", label: "How we're different" },
      { to: "/contact", label: "Contact us" },
    ],
  },
  {
    title: "Help",
    links: [
      { to: "/contact#faq", label: "FAQ" },
      { to: "/dashboard?tab=safety", label: "Safety centre" },
      { to: "/contact#emergency", label: "Emergency help" },
      { to: "/contact", label: "Report a problem" },
    ],
  },
];

const Footer = () => {
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="container mx-auto py-10">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" aria-label="RideBridge home" className="inline-flex rounded-md">
              <Logo />
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-soft">
              Shared rides between commuters on the same route. RideBridge is not a taxi service
              and charges no platform fee.
            </p>
          </div>

          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="mb-3 text-sm font-bold text-ink">{column.title}</p>
              <ul className="space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to} className="text-sm text-soft hover:text-ink hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-line pt-5 text-sm text-soft sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} RideBridge</p>
          <a href="mailto:support@ridebridge.com" className="hover:text-ink hover:underline">
            support@ridebridge.com
          </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
