import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Helmet } from "react-helmet";
import { ArrowLeftRight, Loader2, Search, SlidersHorizontal, WifiOff } from "lucide-react";
import { Link, useSearchParams, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useChat } from "@/contexts/ChatContext";
import { toast } from "@/components/ui/use-toast";
import LocationAutocomplete from "@/components/ui/LocationAutocomplete";
import EmptyState from "@/components/ui/EmptyState";
import { ListSkeleton } from "@/components/ui/Skeleton";
import RideCard, { RIDE_ROW_COLUMNS } from "@/components/rides/RideCard";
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
        <title>Find a ride - RideBridge</title>
        <meta name="description" content="Search and find shared rides on your route." />
      </Helmet>

      <div className="container mx-auto py-8 md:py-10">
        <h1 className="page-title">Find a ride</h1>

        {/* Search form */}
        <form
          onSubmit={handleSearch}
          className="mt-5 rounded-lg border border-[#c3cbc6] bg-white p-3 sm:p-4"
          role="search"
          aria-label="Search rides"
        >
          <div className="grid grid-cols-1 items-end gap-3 lg:grid-cols-[1fr_auto_1fr_11rem_auto]">
            <div>
              <label htmlFor="search-from" className="field-label">
                Leaving from
              </label>
              <LocationAutocomplete id="search-from" value={from} onChange={setFrom} placeholder="City or area" />
            </div>
            <button
              type="button"
              onClick={swapLocations}
              aria-label="Swap leaving from and going to"
              className="flex h-9 items-center justify-center gap-2 rounded-md text-sm font-medium text-soft hover:bg-surface hover:text-ink lg:h-11 lg:w-9"
            >
              <ArrowLeftRight className="h-4 w-4 max-lg:rotate-90" aria-hidden="true" />
              <span className="lg:hidden">Swap</span>
            </button>
            <div>
              <label htmlFor="search-to" className="field-label">
                Going to
              </label>
              <LocationAutocomplete id="search-to" value={to} onChange={setTo} placeholder="City or area" />
            </div>
            <div>
              <label htmlFor="search-date" className="field-label">
                Date
              </label>
              <input
                id="search-date"
                type="date"
                value={date}
                min={today}
                onChange={(e) => setDate(e.target.value)}
                className="input-field"
              />
            </div>
            <Button type="submit" variant="brand" className="px-6 text-base" disabled={loading}>
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              Search
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Quick dates">
            <button type="button" className="chip" aria-pressed={date === ""} onClick={() => setDate("")}>
              Any day
            </button>
            <button type="button" className="chip" aria-pressed={date === today} onClick={() => setDate(today)}>
              Today
            </button>
            <button type="button" className="chip" aria-pressed={date === tomorrow} onClick={() => setDate(tomorrow)}>
              Tomorrow
            </button>
          </div>
        </form>

        {/* Results toolbar */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <p className="text-[15px] text-soft" role="status" aria-live="polite">
            {loading ? (
              "Searching rides…"
            ) : error ? (
              "Search unavailable"
            ) : (
              <>
                <span className="tnum font-bold text-ink">{filteredRides.length}</span>{" "}
                {filteredRides.length === 1 ? "ride" : "rides"} {resultsHeading}
                {activeFilterCount > 0 && rides.length !== filteredRides.length && (
                  <span>, {rides.length - filteredRides.length} hidden by filters</span>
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
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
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
        {showFilters && (
          <div id="ride-filters" className="mt-3 rounded-lg border border-line bg-surface p-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto]">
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
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2.5 text-[15px] text-ink">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                  className="h-4 w-4 rounded-sm accent-[#0f6b4f]"
                />
                Verified drivers only
              </label>
              <button
                type="button"
                className="text-link text-sm disabled:cursor-not-allowed disabled:text-faint disabled:no-underline"
                onClick={resetFilters}
                disabled={activeFilterCount === 0}
              >
                Reset filters
              </button>
            </div>
          </div>
        )}

        {/* Results */}
        <div className="mt-4">
          {loading ? (
            <div className="border-t border-ink">
              <ListSkeleton rows={3} />
            </div>
          ) : error ? (
            <EmptyState
              tone="error"
              icon={WifiOff}
              title="We couldn't load rides"
              description="Check your connection and try again. If the problem continues, the service may be starting up; give it a few seconds."
              action={
                <Button variant="brand" onClick={() => doSearch(lastQuery)}>
                  Try again
                </Button>
              }
            />
          ) : filteredRides.length === 0 ? (
            rides.length > 0 ? (
              <EmptyState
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
                title={hasQuery ? "No rides on this route yet" : "No upcoming rides yet"}
                description={
                  hasQuery
                    ? "Try a nearby area, another date, or search with just the city name."
                    : "Nobody has posted a ride for the coming days. Drivers can post one from the dashboard."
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
            <>
              <div
                className={`hidden gap-x-5 border-b border-ink pb-2 text-[13px] font-semibold text-soft lg:grid ${RIDE_ROW_COLUMNS}`}
                aria-hidden="true"
              >
                <span>Leaves</span>
                <span>Route</span>
                <span>Driver</span>
                <span>Seats</span>
                <span className="text-right">Per seat</span>
                <span />
              </div>
              <div className="rows border-b border-line max-lg:border-t max-lg:border-t-ink">
                {filteredRides.map((ride) => (
                  <RideCard
                    key={ride._id}
                    ride={ride}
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
            </>
          )}
        </div>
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
