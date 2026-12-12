import React, { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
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
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        {(needsManual || estimate) && (
          <div className="sm:w-36">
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
              className="input-field tnum"
              placeholder="e.g. 30"
            />
          </div>
        )}
        <Button type="button" variant="soft" onClick={handleEstimate} disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
          {estimate ? "Recalculate" : autoLabel}
        </Button>
      </div>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}

      {estimate && (
        <div className="mt-4 border-t border-line pt-4" aria-live="polite">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-sm text-soft">Suggested price per seat</p>
              <p className="mt-1">
                <span className="tnum inline-block rounded-sm bg-sun px-2 text-3xl font-bold leading-tight text-ink">
                  {formatINR(estimate.suggestedPerSeat)}
                </span>
              </p>
              <p className="tnum mt-1.5 text-sm text-soft">
                Fair range {formatINR(estimate.range.low)} to {formatINR(estimate.range.high)}
              </p>
            </div>
            {onUse && (
              <Button
                type="button"
                variant="brand"
                size="sm"
                className="h-10"
                onClick={() => onUse(estimate.suggestedPerSeat, estimate.distanceKm)}
              >
                Use {formatINR(estimate.suggestedPerSeat)}
              </Button>
            )}
          </div>
          <p className="tnum mt-3 text-sm text-ink">
            About {estimate.distanceKm} km, about {formatDuration(estimate.durationMinutes)}. Whole trip costs
            about {formatINR(estimate.tripCost)}.
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-soft">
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
