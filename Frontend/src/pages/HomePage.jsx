import React from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { Check } from "lucide-react";
import HeroSearch from "@/components/home/HeroSearch";
import LeavingSoon from "@/components/home/LeavingSoon";
import FareCalculator from "@/components/rides/FareCalculator";
import Faq from "@/components/Faq";
import { faqs } from "@/lib/faqs";
import { useAuth } from "@/contexts/AuthContext";

// Routes that open the search with both ends filled in
const routes = [
  ["Ahmedabad", "Gandhinagar"],
  ["Mumbai", "Pune"],
  ["Bengaluru", "Mysuru"],
  ["Delhi", "Gurugram"],
  ["Hyderabad", "Secunderabad"],
  ["Chennai", "Kanchipuram"],
  ["Pune", "Lonavala"],
  ["Noida", "Delhi"],
];

const steps = [
  {
    title: "Search your route",
    text: "Enter where you are leaving from and where you are going. You see every driver heading the same way, with the time, price and seats left.",
  },
  {
    title: "Request a seat",
    text: "Check the driver's rating and vehicle, then send a request. Nobody is added automatically; the driver confirms each rider.",
  },
  {
    title: "Agree the pickup and go",
    text: "A private chat opens once you are confirmed. Settle the pickup point, travel together and pay the driver your share.",
  },
];

const safetyChecks = [
  {
    title: "ID numbers are checked.",
    text: "Aadhaar numbers must pass a checksum test and driving licences a format test before a profile shows Verified.",
  },
  {
    title: "Drivers approve every rider.",
    text: "A request is only a request until the person driving confirms it.",
  },
  {
    title: "Phone numbers stay private until a seat is confirmed.",
    text: "Before that, you plan in the built-in chat.",
  },
  {
    title: "Every trip page has an SOS button.",
    text: "It calls 112, reaches your trusted contacts and alerts the RideBridge safety team.",
  },
  {
    title: "Riders rate drivers after each trip.",
    text: "Ratings and reviews are public on the driver's profile.",
  },
];

const HomePage = () => {
  const { isAuthenticated } = useAuth();
  const offerHref = isAuthenticated ? "/dashboard" : "/signup";

  return (
    <>
      <Helmet>
        <title>RideBridge - Share a ride with someone going your way</title>
        <meta
          name="description"
          content="RideBridge matches commuters travelling the same route. Drivers post their free seats, riders request one, and the fuel cost is split. No platform fee."
        />
      </Helmet>

      {/* Search */}
      <section className="container mx-auto pb-10 pt-8 md:pt-12">
        <h1 className="max-w-2xl text-[1.75rem] font-bold leading-tight text-ink sm:text-4xl">
          Share a ride with someone going your way.
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-soft md:text-[17px]">
          Drivers post the seats they have free, riders request one, and you split the fuel cost.
          RideBridge is not a taxi service and takes no platform fee.
        </p>

        <div className="mt-6">
          <HeroSearch />
        </div>
      </section>

      {/* Rides board and routes */}
      <section className="container mx-auto pb-14">
        <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[1.5fr_1fr]">
          <LeavingSoon offerHref={offerHref} />

          <nav aria-labelledby="routes-title">
            <h2 id="routes-title" className="section-title border-b border-ink pb-2">
              Browse by route
            </h2>
            <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {routes.map(([from, to]) => (
                <li key={`${from}-${to}`} className="border-b border-line">
                  <Link
                    to={`/search?${new URLSearchParams({ from, to }).toString()}`}
                    className="block py-2.5 text-[15px] text-ink hover:text-brand hover:underline"
                  >
                    {from} to {to}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-line">
        <div className="container mx-auto py-12">
          <h2 className="text-2xl font-bold text-ink">How it works</h2>
          <ol className="mt-6 grid gap-x-10 gap-y-7 md:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title} className="flex gap-3">
                <span className="tnum text-xl font-bold leading-7 text-brand" aria-hidden="true">
                  {i + 1}.
                </span>
                <div>
                  <h3 className="text-[17px] font-bold leading-7 text-ink">{step.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-soft">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Drivers */}
      <section className="bg-brand text-white">
        <div className="container mx-auto grid gap-10 py-12 lg:grid-cols-[1fr_1.15fr] lg:items-start">
          <div>
            <h2 className="text-2xl font-bold">Driving anyway? Fill the empty seats.</h2>
            <p className="mt-3 max-w-md text-base leading-relaxed text-white/85">
              Post the trip you are already making and share the running cost with people on your
              route. You set the price per seat and choose who rides with you.
            </p>
            <p className="mt-3 max-w-md text-base leading-relaxed text-white/85">
              Not sure what to charge? Work it out here from the distance, your vehicle and the number
              of passengers.
            </p>
            <Link
              to={offerHref}
              className="mt-6 inline-flex h-11 items-center rounded-md bg-white px-5 text-sm font-bold text-ink hover:bg-surface"
            >
              Offer a ride
            </Link>
          </div>

          <div className="rounded-lg bg-white p-5 text-ink sm:p-6">
            <h3 className="mb-4 text-[17px] font-bold">Fare estimator</h3>
            <FareCalculator idPrefix="home-fare" />
          </div>
        </div>
      </section>

      {/* Safety */}
      <section className="container mx-auto py-12">
        <div className="grid gap-x-14 gap-y-6 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <h2 className="text-2xl font-bold text-ink">Know who you are travelling with</h2>
            <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-soft">
              Sharing a car only works when people can trust each other. These checks apply to every
              ride.
            </p>
            <p className="mt-4">
              <Link to={isAuthenticated ? "/dashboard?tab=safety" : "/contact#emergency"} className="text-link text-[15px]">
                {isAuthenticated ? "Set up your trusted contacts" : "Emergency help"}
              </Link>
            </p>
          </div>
          <ul className="rows border-y border-line">
            {safetyChecks.map((item) => (
              <li key={item.title} className="flex gap-3 py-3.5">
                <Check className="mt-1 h-4 w-4 flex-shrink-0 text-brand" aria-hidden="true" />
                <p className="text-[15px] leading-relaxed text-soft">
                  <span className="font-semibold text-ink">{item.title}</span> {item.text}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Questions */}
      <section className="container mx-auto pb-4">
        <div className="grid gap-x-14 gap-y-6 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <h2 className="text-2xl font-bold text-ink">Common questions</h2>
            <p className="mt-3 text-[15px] text-soft">
              Something else?{" "}
              <Link to="/contact" className="text-link">
                Ask us in Help
              </Link>
              .
            </p>
          </div>
          <Faq items={faqs.slice(0, 4)} />
        </div>
      </section>
    </>
  );
};

export default HomePage;
