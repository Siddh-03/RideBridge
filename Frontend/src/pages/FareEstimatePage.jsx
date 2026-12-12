import React, { useState } from "react";
import { Helmet } from "react-helmet";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import FareCalculator from "@/components/rides/FareCalculator";
import { useAuth } from "@/contexts/AuthContext";

const FareEstimatePage = () => {
  const { user } = useAuth();
  const [route, setRoute] = useState({ from: "", to: "" });

  const searchHref = `/search?${new URLSearchParams({
    ...(route.from.trim() ? { from: route.from.trim() } : {}),
    ...(route.to.trim() ? { to: route.to.trim() } : {}),
  }).toString()}`;

  return (
    <>
      <Helmet>
        <title>Fare estimator - RideBridge</title>
        <meta
          name="description"
          content="Work out a fair cost-sharing price for a shared ride before you post or book it."
        />
      </Helmet>

      <div className="container mx-auto py-8 md:py-12">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.25fr]">
          <div>
            <h1 className="page-title">What is a fair price for this trip?</h1>
            <p className="mt-3 max-w-md leading-relaxed text-soft">
              A RideBridge ride shares the running cost of the journey, nothing more. Enter a route to
              see what each seat should cost when the trip is split fairly.
            </p>
            <h2 className="mt-8 text-sm font-bold text-ink">How the number is worked out</h2>
            <ol className="mt-2 max-w-md list-decimal space-y-1.5 pl-5 text-[15px] leading-relaxed text-soft">
              <li>We estimate the road distance between the two places.</li>
              <li>We multiply it by a typical running cost per km for the vehicle.</li>
              <li>We split the total between the driver and the passengers.</li>
            </ol>
          </div>

          <div className="panel p-5 sm:p-6">
            <FareCalculator idPrefix="fare-page" onRouteChange={setRoute} />

            <div className="mt-5 flex flex-col gap-2 border-t border-line pt-5 sm:flex-row">
              <Button asChild variant="brand" className="flex-1">
                <Link to={searchHref}>Find rides on this route</Link>
              </Button>
              <Button asChild variant="quiet" className="flex-1">
                <Link to={user ? "/dashboard" : "/signup"}>Offer this ride</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default FareEstimatePage;
