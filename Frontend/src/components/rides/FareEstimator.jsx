import React, { useEffect, useRef, useState } from "react";
import { Calculator, Clock, IndianRupee, Loader2, Route } from "lucide-react";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { formatDuration, geocode, roadDistanceKm } from "@/lib/geo";
import { formatINR } from "@/lib/rideUtils";

/**
 * Suggests a fair cost-sharing price for a trip.
 * The distance is looked up from the two places and can be corrected by hand.
 * onUse(price, distanceKm) is offered when the caller can apply the suggestion.
 */
const FareEstimator = ({
  from,
  to,
  fromCoords,
  toCoords,
  vehicleType = "car",
  seats = 1,
  onUse,
  onEstimate,
  autoLabel = "Suggest a fair price",
  idPrefix = "fare",
}) => {
  const [distance, setDistance] = useState("");
  const [estimate, setEstimate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsManual, setNeedsManual] = useState(false);
  const lastRoute = useRef("");

  // A new route makes the old estimate meaningless
  useEffect(() => {
    const route = `${from}|${to}`;
    if (route !== lastRoute.current) {
      lastRoute.current = route;
      setEstimate(null);
      setDistance("");
      setError("");
      setNeedsManual(false);
    }
  }, [from, to]);

  const fetchEstimate = async (distanceKm) => {
    const res = await api.get("/rides/estimate", {
      params: { distanceKm, vehicleType, seats: Number(seats) || 1 },
    });
    setEstimate(res.data);
    if (onEstimate) onEstimate(res.data);
  };

  const lookUpDistance = async () => {
    const start = fromCoords || (await geocode(from));
    const end = toCoords || (await geocode(to));
    if (!start || !end) return null;
    const km = roadDistanceKm(start, end);
    return km > 0 ? km : null;
  };

  const handleEstimate = async () => {
    setError("");
    if (!String(from || "").trim() || !String(to || "").trim()) {
      setError("Enter where the trip starts and ends first.");
      return;
    }

    setLoading(true);
    try {
      let km = Number(distance);
      if (!distance || !Number.isFinite(km) || km <= 0) {
        km = await lookUpDistance().catch(() => null);
        if (!km) {
          setNeedsManual(true);
          setError("We couldn't work out the distance. Enter it in kilometres and try again.");
          return;
        }
        setDistance(String(km));
      }
      await fetchEstimate(km);
    } catch (err) {
      setEstimate(null);
      setError(err.response?.data?.message || "We couldn't estimate the fare right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Refresh the numbers when the vehicle or seat count changes
  useEffect(() => {
    if (!estimate) return;
    fetchEstimate(estimate.distanceKm).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicleType, seats]);

  return (
    <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/[0.05] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        {(needsManual || estimate) && (
          <div className="sm:w-40">
            <label htmlFor={`${idPrefix}-distance`} className="field-label">
              Distance (km)
            </label>
            <input
              id={`${idPrefix}-distance`}
              type="number"
              inputMode="decimal"
              min="1"
              step="0.1"
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
              className="input-field"
              placeholder="e.g. 30"
            />
          </div>
        )}
        <Button type="button" variant="soft" className="h-[46px]" onClick={handleEstimate} disabled={loading}>
          {loading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Calculator className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          {estimate ? "Recalculate" : autoLabel}
        </Button>
      </div>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}

      {estimate && (
        <div className="mt-4" aria-live="polite">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-300">Suggested price per seat</p>
              <p className="font-display text-3xl font-extrabold text-white">
                {formatINR(estimate.suggestedPerSeat)}
              </p>
              <p className="text-xs text-slate-400">
                Fair range {formatINR(estimate.range.low)} – {formatINR(estimate.range.high)}
              </p>
            </div>
            {onUse && (
              <Button
                type="button"
                variant="brand"
                className="h-10"
                onClick={() => onUse(estimate.suggestedPerSeat, estimate.distanceKm)}
              >
                Use {formatINR(estimate.suggestedPerSeat)}
              </Button>
            )}
          </div>
          <ul className="mt-3 flex flex-wrap gap-2">
            <li className="badge">
              <Route className="h-3 w-3" aria-hidden="true" />≈ {estimate.distanceKm} km
            </li>
            <li className="badge">
              <Clock className="h-3 w-3" aria-hidden="true" />≈ {formatDuration(estimate.durationMinutes)}
            </li>
            <li className="badge">
              <IndianRupee className="h-3 w-3" aria-hidden="true" />
              Trip cost ≈ {formatINR(estimate.tripCost)}
            </li>
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Based on about ₹{estimate.costPerKm} per km for a {estimate.vehicleType === "suv" ? "SUV" : estimate.vehicleType},
            shared between you and {estimate.seats} {estimate.seats === 1 ? "passenger" : "passengers"}.
            Distance is an estimate; tolls and parking are not included.
          </p>
        </div>
      )}
    </div>
  );
};

export default FareEstimator;
