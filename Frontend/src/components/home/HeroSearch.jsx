import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUpDown, Calendar, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import LocationAutocomplete from "@/components/ui/LocationAutocomplete";
import { todayInputValue } from "@/lib/rideUtils";

// Example routes that pre-fill the search so first-time visitors can try it
const sampleRoutes = [
  { from: "Ahmedabad", to: "Gandhinagar" },
  { from: "Mumbai", to: "Pune" },
  { from: "Bengaluru", to: "Mysuru" },
  { from: "Delhi", to: "Gurugram" },
];

const HeroSearch = () => {
  const navigate = useNavigate();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState("");

  const goToSearch = (values) => {
    const params = new URLSearchParams();
    if (values.from) params.set("from", values.from.trim());
    if (values.to) params.set("to", values.to.trim());
    if (values.date) params.set("date", values.date);
    const query = params.toString();
    navigate(query ? `/search?${query}` : "/search");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    goToSearch({ from, to, date });
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  return (
    <div>
      <form
        onSubmit={handleSubmit}
        className="glass-card p-4 shadow-2xl shadow-black/30 sm:p-5"
        aria-label="Search for a ride"
      >
        <div className="relative space-y-2.5">
          <div>
            <label htmlFor="hero-from" className="sr-only">
              Leaving from
            </label>
            <LocationAutocomplete
              id="hero-from"
              value={from}
              onChange={setFrom}
              placeholder="Leaving from"
              icon={MapPin}
              iconColor="text-cyan-400"
            />
          </div>
          <div>
            <label htmlFor="hero-to" className="sr-only">
              Going to
            </label>
            <LocationAutocomplete
              id="hero-to"
              value={to}
              onChange={setTo}
              placeholder="Going to"
              icon={MapPin}
              iconColor="text-teal-400"
            />
          </div>
          <button
            type="button"
            onClick={swap}
            aria-label="Swap leaving from and going to"
            className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#131d30] text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-300"
          >
            <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor="hero-date" className="sr-only">
              Travel date
            </label>
            <Calendar
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="hero-date"
              type="date"
              value={date}
              min={todayInputValue()}
              onChange={(e) => setDate(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <Button type="submit" variant="brand" className="h-[46px] px-7 text-base sm:w-auto">
            <Search className="mr-2 h-4 w-4" aria-hidden="true" />
            Search rides
          </Button>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-400">Try a route:</span>
        {sampleRoutes.map((route) => (
          <button
            key={`${route.from}-${route.to}`}
            type="button"
            onClick={() => goToSearch(route)}
            className="chip min-h-[2rem] px-3 py-1 text-xs"
          >
            {route.from} → {route.to}
          </button>
        ))}
      </div>
    </div>
  );
};

export default HeroSearch;
