import React, { useState } from "react";
import { Helmet } from "react-helmet";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import LocationAutocomplete from "@/components/ui/LocationAutocomplete";
import FareEstimator from "@/components/rides/FareEstimator";
import { useAuth } from "@/contexts/AuthContext";

const vehicleTypes = ["car", "bike", "auto", "van", "suv"];

const FareEstimatePage = () => {
  const { user } = useAuth();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [fromCoords, setFromCoords] = useState(null);
  const [toCoords, setToCoords] = useState(null);
  const [vehicleType, setVehicleType] = useState("car");
  const [seats, setSeats] = useState(3);

  const searchHref = `/search?${new URLSearchParams({
    ...(from.trim() ? { from: from.trim() } : {}),
    ...(to.trim() ? { to: to.trim() } : {}),
  }).toString()}`;

  return (
    <>
      <Helmet>
        <title>Fare Estimator - RideBridge</title>
        <meta
          name="description"
          content="Work out a fair cost-sharing price for a shared ride before you post or book it."
        />
      </Helmet>

      <div className="container mx-auto max-w-3xl px-4 py-10 md:py-14">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-8 text-center">
          <p className="eyebrow mb-3">Fare estimator</p>
          <h1 className="mb-3 text-3xl font-bold text-white md:text-4xl">What's a fair price for this trip?</h1>
          <p className="mx-auto max-w-xl text-slate-300">
            RideBridge rides share the real running cost of a journey. Enter a route to see what
            each seat should cost when the trip is split fairly.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="glass-card space-y-5 p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="fare-from" className="field-label">
                Leaving from
              </label>
              <LocationAutocomplete
                id="fare-from"
                value={from}
                onChange={(value) => {
                  setFrom(value);
                  setFromCoords(null);
                }}
                onSelectPlace={(place) => setFromCoords(place.coords)}
                placeholder="City or area"
                icon={MapPin}
              />
            </div>
            <div>
              <label htmlFor="fare-to" className="field-label">
                Going to
              </label>
              <LocationAutocomplete
                id="fare-to"
                value={to}
                onChange={(value) => {
                  setTo(value);
                  setToCoords(null);
                }}
                onSelectPlace={(place) => setToCoords(place.coords)}
                placeholder="City or area"
                icon={MapPin}
                iconColor="text-teal-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto]">
            <fieldset>
              <legend className="field-label">Vehicle</legend>
              <div className="flex flex-wrap gap-2">
                {vehicleTypes.map((type) => (
                  <button
                    key={type}
                    type="button"
                    className="chip capitalize"
                    aria-pressed={vehicleType === type}
                    onClick={() => setVehicleType(type)}
                  >
                    {type === "suv" ? "SUV" : type}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="md:w-44">
              <label htmlFor="fare-seats" className="field-label">
                Passengers sharing
              </label>
              <select
                id="fare-seats"
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
                className="input-field"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <FareEstimator
            idPrefix="fare-page"
            from={from}
            to={to}
            fromCoords={fromCoords}
            toCoords={toCoords}
            vehicleType={vehicleType}
            seats={seats}
            autoLabel="Estimate fare"
          />

          <div className="flex flex-col gap-2 border-t border-white/10 pt-5 sm:flex-row">
            <Button asChild variant="brand" className="h-11 flex-1">
              <Link to={searchHref}>
                <Search className="mr-2 h-4 w-4" aria-hidden="true" />
                Find rides on this route
              </Link>
            </Button>
            <Button asChild variant="quiet" className="h-11 flex-1">
              <Link to={user ? "/dashboard" : "/signup"}>
                Offer this ride
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </motion.div>
      </div>
    </>
  );
};

export default FareEstimatePage;
