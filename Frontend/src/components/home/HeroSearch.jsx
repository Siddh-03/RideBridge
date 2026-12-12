import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeftRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import LocationAutocomplete from "@/components/ui/LocationAutocomplete";
import { todayInputValue } from "@/lib/rideUtils";

// The search bar on the home page: from, to, date and one button in a row
const HeroSearch = () => {
  const navigate = useNavigate();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (from.trim()) params.set("from", from.trim());
    if (to.trim()) params.set("to", to.trim());
    if (date) params.set("date", date);
    const query = params.toString();
    navigate(query ? `/search?${query}` : "/search");
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-[#c3cbc6] bg-white p-3 sm:p-4"
      role="search"
      aria-label="Search for a ride"
    >
      <div className="grid grid-cols-1 items-end gap-3 lg:grid-cols-[1fr_auto_1fr_11rem_auto]">
        <div>
          <label htmlFor="hero-from" className="field-label">
            Leaving from
          </label>
          <LocationAutocomplete id="hero-from" value={from} onChange={setFrom} placeholder="City or area" />
        </div>
        <button
          type="button"
          onClick={swap}
          aria-label="Swap leaving from and going to"
          className="hidden h-11 w-9 items-center justify-center rounded-md text-soft hover:bg-surface hover:text-ink lg:flex"
        >
          <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <div>
          <label htmlFor="hero-to" className="field-label">
            Going to
          </label>
          <LocationAutocomplete id="hero-to" value={to} onChange={setTo} placeholder="City or area" />
        </div>
        <div>
          <label htmlFor="hero-date" className="field-label">
            Date
          </label>
          <input
            id="hero-date"
            type="date"
            value={date}
            min={todayInputValue()}
            onChange={(e) => setDate(e.target.value)}
            className="input-field"
          />
        </div>
        <Button type="submit" variant="brand" className="px-6 text-base">
          <Search className="mr-2 h-4 w-4" aria-hidden="true" />
          Search rides
        </Button>
      </div>
    </form>
  );
};

export default HeroSearch;
