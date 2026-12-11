import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Helmet } from "react-helmet";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeftRight,
  Calendar,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  WifiOff,
} from "lucide-react";
import { Link, useSearchParams, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useChat } from "@/contexts/ChatContext";
import { toast } from "@/components/ui/use-toast";
import LocationAutocomplete from "@/components/ui/LocationAutocomplete";
import EmptyState from "@/components/ui/EmptyState";
import { ListSkeleton } from "@/components/ui/Skeleton";
import RideCard from "@/components/rides/RideCard";
import PublicProfileDialog from "@/components/profile/PublicProfileDialog";
import { getRideDateTime, todayInputValue } from "@/lib/rideUtils";

const vehicleOptions = [
  { value: "", label: "Any vehicle" },
  { value: "car", label: "Car" },
  { value: "bike", label: "Bike" },
  { value: "auto", label: "Auto" },
  { value: "suv", label: "SUV" },
  { value: "van", label: "Van" },
];

const sortOptions = [
  { value: "time", label: "Earliest departure" },
  { value: "price", label: "Lowest price" },
  { value: "seats", label: "Most seats" },
  { value: "rating", label: "Top rated driver" },
];

const SearchPage = () => {
  const { user } = useAuth();
  const { openChat } = useChat();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  // Form state starts from the URL so searches survive a refresh or a shared link
  const [from, setFrom] = useState(searchParams.get("from") || "");
  const [to, setTo] = useState(searchParams.get("to") || "");
  const [date, setDate] = useState(searchParams.get("date") || "");

  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [lastQuery, setLastQuery] = useState({ from: "", to: "", date: "" });

  // Booking state per ride: { [rideId]: "pending" | "confirmed" | "cancelled" }
  const [bookingStatus, setBookingStatus] = useState({});
  const [requestingId, setRequestingId] = useState(null);

  // Filters
  const [showFilters, setShowFilters] = useState(false);
  const [vehicleFilter, setVehicleFilter] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState("time");
  const [profileId, setProfileId] = useState(null);

  const doSearch = useCallback(async (query) => {
    setLoading(true);
    setError(false);
    setLastQuery(query);
    try {
      const params = {};
      if (query.from) params.from = query.from;
      if (query.to) params.to = query.to;
      if (query.date) params.date = query.date;
      const response = await api.get("/rides/search", { params });
      setRides(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setRides([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  // Search whenever the URL changes (first load, form submit, back/forward)
  const urlFrom = searchParams.get("from") || "";
  const urlTo = searchParams.get("to") || "";
  const urlDate = searchParams.get("date") || "";
  useEffect(() => {
    setFrom(urlFrom);
    setTo(urlTo);
    setDate(urlDate);
    doSearch({ from: urlFrom, to: urlTo, date: urlDate });
  }, [urlFrom, urlTo, urlDate, doSearch]);

  // Know which rides the signed-in user has already requested
  useEffect(() => {
    if (!user) {
      setBookingStatus({});
      return;
    }
    let cancelled = false;
    api
      .get("/bookings/rider")
      .then((res) => {
        if (cancelled) return;
        const map = {};
        (res.data || []).forEach((booking) => {
          const rideId = booking.ride?._id || booking.ride;
          if (rideId) map[rideId] = booking.status;
        });
        setBookingStatus(map);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSearch = (e) => {
    e.preventDefault();
    const next = {};
    if (from.trim()) next.from = from.trim();
    if (to.trim()) next.to = to.trim();
    if (date) next.date = date;

    const unchanged =
      (next.from || "") === urlFrom && (next.to || "") === urlTo && (next.date || "") === urlDate;
    if (unchanged) {
      // Same query again: just refresh the results
      doSearch({ from: urlFrom, to: urlTo, date: urlDate });
    } else {
      setSearchParams(next);
    }
  };

  const swapLocations = () => {
    setFrom(to);
    setTo(from);
  };

  const handleRequest = async (rideId) => {
    setRequestingId(rideId);
    try {
      await api.post("/bookings", { rideId });
      setBookingStatus((prev) => ({ ...prev, [rideId]: "pending" }));
      toast({
        title: "Request sent",
        description: "The driver has been notified. Track it under Bookings in your dashboard.",
      });
    } catch (err) {
      const message = err.response?.data?.message || "Something went wrong.";
      if (/already requested/i.test(message)) {
        setBookingStatus((prev) => ({ ...prev, [rideId]: prev[rideId] || "pending" }));
      }
      toast({ title: "Request failed", description: message, variant: "destructive" });
    } finally {
      setRequestingId(null);
    }
  };

  const resetFilters = () => {
    setVehicleFilter("");
    setMaxPrice("");
    setVerifiedOnly(false);
  };

  const activeFilterCount =
    (vehicleFilter ? 1 : 0) + (maxPrice !== "" ? 1 : 0) + (verifiedOnly ? 1 : 0);

  const filteredRides = useMemo(() => {
    const list = rides.filter((ride) => {
      if (vehicleFilter && ride.vehicleType !== vehicleFilter) return false;
      if (maxPrice !== "" && ride.price > Number(maxPrice)) return false;
      if (verifiedOnly && !(ride.driver?.aadharVerified || ride.driver?.licenseVerified)) {
        return false;
      }
      return true;
    });

    const byTime = (a, b) =>
      (getRideDateTime(a)?.getTime() || 0) - (getRideDateTime(b)?.getTime() || 0);

    return list.sort((a, b) => {
      if (sortBy === "price") return a.price - b.price || byTime(a, b);
      if (sortBy === "seats") return b.availableSeats - a.availableSeats || byTime(a, b);
      if (sortBy === "rating") return (b.driver?.rating || 0) - (a.driver?.rating || 0) || byTime(a, b);
      return byTime(a, b);
    });
  }, [rides, vehicleFilter, maxPrice, verifiedOnly, sortBy]);

  const hasQuery = Boolean(lastQuery.from || lastQuery.to || lastQuery.date);
  const loginHref = `/login?next=${encodeURIComponent(location.pathname + location.search)}`;
  const today = todayInputValue();
  const tomorrow = todayInputValue(1);

  const resultsHeading = hasQuery
    ? [lastQuery.from && `from ${lastQuery.from.split(",")[0]}`, lastQuery.to && `to ${lastQuery.to.split(",")[0]}`]
        .filter(Boolean)
        .join(" ") || "on your date"
    : "leaving soon";

  return (
    <>
      <Helmet>
        <title>Find Rides - RideBridge</title>
        <meta name="description" content="Search and find shared rides on your route." />
      </Helmet>

      <div className="container mx-auto max-w-5xl px-4 py-8 md:py-10">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <h1 className="mb-1.5 text-3xl font-bold text-white md:text-4xl">Find a ride</h1>
          <p className="text-slate-400">
            Search your route and request a seat from a fellow commuter.
          </p>
        </motion.div>

        {/* Search form */}
        <motion.form
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          onSubmit={handleSearch}
          className="glass-card mb-6 p-4 sm:p-5"
          role="search"
          aria-label="Search rides"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_1fr]">
            <div>
              <label htmlFor="search-from" className="field-label">
                Leaving from
              </label>
              <LocationAutocomplete
                id="search-from"
                value={from}
                onChange={setFrom}
                placeholder="City or area"
                icon={MapPin}
                iconColor="text-cyan-400"
              />
            </div>
            <div className="flex items-end justify-center">
              <button
                type="button"
                onClick={swapLocations}
                aria-label="Swap leaving from and going to"
                className="flex h-[46px] w-11 items-center justify-center rounded-xl border border-white/15 text-slate-300 transition-colors hover:border-cyan-400/50 hover:text-cyan-300 max-md:h-9 max-md:w-full max-md:rotate-0"
              >
                <ArrowLeftRight className="h-4 w-4 max-md:rotate-90" aria-hidden="true" />
              </button>
            </div>
            <div>
              <label htmlFor="search-to" className="field-label">
                Going to
              </label>
              <LocationAutocomplete
                id="search-to"
                value={to}
                onChange={setTo}
                placeholder="City or area"
                icon={MapPin}
                iconColor="text-teal-400"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-end">
            <div className="md:w-56">
              <label htmlFor="search-date" className="field-label">
                Date
              </label>
              <div className="relative">
                <Calendar
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="search-date"
                  type="date"
                  value={date}
                  min={today}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-field pl-10"
                />
              </div>
            </div>
            <div className="flex flex-1 flex-wrap items-center gap-2" role="group" aria-label="Quick dates">
              <button type="button" className="chip" aria-pressed={date === ""} onClick={() => setDate("")}>
                Any day
              </button>
              <button type="button" className="chip" aria-pressed={date === today} onClick={() => setDate(today)}>
                Today
              </button>
              <button
                type="button"
                className="chip"
                aria-pressed={date === tomorrow}
                onClick={() => setDate(tomorrow)}
              >
                Tomorrow
              </button>
            </div>
            <Button type="submit" variant="brand" className="h-[46px] px-7 text-base" disabled={loading}>
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              Search
            </Button>
          </div>
        </motion.form>

        {/* Results toolbar */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-300" role="status" aria-live="polite">
            {loading ? (
              "Searching rides…"
            ) : error ? (
              "Search unavailable"
            ) : (
              <>
                <span className="font-semibold text-white">{filteredRides.length}</span>{" "}
                {filteredRides.length === 1 ? "ride" : "rides"} {resultsHeading}
                {activeFilterCount > 0 && rides.length !== filteredRides.length && (
                  <span className="text-slate-400"> · {rides.length - filteredRides.length} hidden by filters</span>
                )}
              </>
            )}
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="quiet"
              size="sm"
              className="h-10"
              onClick={() => setShowFilters((open) => !open)}
              aria-expanded={showFilters}
              aria-controls="ride-filters"
            >
              <SlidersHorizontal className="mr-2 h-4 w-4" aria-hidden="true" />
              Filters
              {activeFilterCount > 0 && (
                <span className="ml-2 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-cyan-400 px-1 text-xs font-semibold text-slate-950">
                  {activeFilterCount}
                </span>
              )}
            </Button>
            <label htmlFor="ride-sort" className="sr-only">
              Sort rides
            </label>
            <select
              id="ride-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-field !min-h-[2.5rem] !w-auto !py-2 text-sm"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Filters */}
        <AnimatePresence initial={false}>
          {showFilters && (
            <motion.div
              id="ride-filters"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="glass-card mb-4 p-5">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_auto]">
                  <fieldset>
                    <legend className="field-label">Vehicle</legend>
                    <div className="flex flex-wrap gap-2">
                      {vehicleOptions.map((option) => (
                        <button
                          key={option.value || "any"}
                          type="button"
                          className="chip"
                          aria-pressed={vehicleFilter === option.value}
                          onClick={() => setVehicleFilter(option.value)}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  <div className="md:w-48">
                    <label htmlFor="max-price" className="field-label">
                      Max price per seat (₹)
                    </label>
                    <input
                      id="max-price"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      placeholder="No limit"
                      className="input-field"
                    />
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
                    <input
                      type="checkbox"
                      checked={verifiedOnly}
                      onChange={(e) => setVerifiedOnly(e.target.checked)}
                      className="h-4 w-4 rounded accent-cyan-400"
                    />
                    Verified drivers only
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-slate-300 hover:bg-white/5 hover:text-white"
                    onClick={resetFilters}
                    disabled={activeFilterCount === 0}
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Reset filters
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results */}
        {loading ? (
          <ListSkeleton rows={3} />
        ) : error ? (
          <EmptyState
            tone="error"
            icon={WifiOff}
            title="We couldn't load rides"
            description="Check your connection and try again. If the problem continues, the service may be starting up — give it a few seconds."
            action={
              <Button variant="brand" onClick={() => doSearch(lastQuery)}>
                <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
            }
          />
        ) : filteredRides.length === 0 ? (
          rides.length > 0 ? (
            <EmptyState
              icon={SlidersHorizontal}
              title="No rides match your filters"
              description={`${rides.length} ${rides.length === 1 ? "ride is" : "rides are"} hidden. Loosen the filters to see them.`}
              action={
                <Button variant="brand" onClick={resetFilters}>
                  Reset filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={SearchX}
              title={hasQuery ? "No rides on this route yet" : "No upcoming rides yet"}
              description={
                hasQuery
                  ? "Try a nearby area, another date, or search with just the city name."
                  : "Be the first to share a journey — drivers can post a ride from the dashboard."
              }
              action={
                <>
                  {hasQuery && (
                    <Button variant="brand" onClick={() => setSearchParams({})}>
                      Show all upcoming rides
                    </Button>
                  )}
                  <Button asChild variant="quiet">
                    <Link to={user ? "/dashboard" : "/signup"}>Offer a ride</Link>
                  </Button>
                </>
              }
            />
          )
        ) : (
          <div className="space-y-3">
            {filteredRides.map((ride, index) => (
              <RideCard
                key={ride._id}
                ride={ride}
                index={index}
                isLoggedIn={Boolean(user)}
                isOwnRide={Boolean(user) && ride.driver?._id === user._id}
                bookingStatus={bookingStatus[ride._id]}
                isRequesting={requestingId === ride._id}
                onRequest={handleRequest}
                onChat={(r) => openChat({ ride: r })}
                onViewProfile={setProfileId}
                loginHref={loginHref}
              />
            ))}
          </div>
        )}
      </div>

      <PublicProfileDialog
        userId={profileId}
        open={Boolean(profileId)}
        onOpenChange={(open) => !open && setProfileId(null)}
      />
    </>
  );
};

export default SearchPage;
