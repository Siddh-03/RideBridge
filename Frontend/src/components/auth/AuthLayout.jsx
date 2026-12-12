import React from "react";
import { Link } from "react-router-dom";

const facts = [
  "Joining is free and there is no platform fee on any ride.",
  "Your phone number stays hidden until a seat is confirmed.",
  "Drivers confirm every rider. Nobody is added to a ride automatically.",
  "Adding your Aadhaar or licence number shows Verified on your profile.",
];

// Shell for the login and sign-up pages: the form, with a short note beside it
const AuthLayout = ({ title, subtitle, children, footer }) => (
  <div className="container mx-auto py-8 md:py-12">
    <div className="grid gap-x-20 gap-y-10 lg:grid-cols-[minmax(0,26rem)_minmax(0,22rem)]">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="mt-2 text-soft">{subtitle}</p>}
        <div className="mt-6">{children}</div>
        {footer && <p className="mt-6 border-t border-line pt-5 text-[15px] text-soft">{footer}</p>}
      </div>

      <aside className="hidden lg:block lg:pt-2" aria-label="Good to know">
        <h2 className="section-title border-b border-ink pb-2">Good to know</h2>
        <ul className="rows">
          {facts.map((fact) => (
            <li key={fact} className="py-3 text-[15px] leading-relaxed text-soft">
              {fact}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[15px]">
          <Link to="/about" className="text-link">
            How RideBridge works
          </Link>
        </p>
      </aside>
    </div>
  </div>
);

export default AuthLayout;
