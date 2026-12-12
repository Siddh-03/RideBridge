import React, { useState } from "react";
import LocationAutocomplete from "@/components/ui/LocationAutocomplete";
import FareEstimator from "@/components/rides/FareEstimator";

const vehicleTypes = [
  { value: "car", label: "Car" },
  { value: "bike", label: "Bike" },
  { value: "auto", label: "Auto" },
  { value: "van", label: "Van" },
  { value: "suv", label: "SUV" },
];

/**
 * Route, vehicle and passenger fields wired to the fare estimator.
 * Used on the fare page and on the home page.
 * onRouteChange({ from, to }) lets the page build links from the route.
 */
const FareCalculator = ({ idPrefix = "fare", onRouteChange }) => {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [fromCoords, setFromCoords] = useState(null);
  const [toCoords, setToCoords] = useState(null);
  const [vehicleType, setVehicleType] = useState("car");
  const [seats, setSeats] = useState(3);

  const updateFrom = (value) => {
    setFrom(value);
    setFromCoords(null);
    if (onRouteChange) onRouteChange({ from: value, to });
  };

  const updateTo = (value) => {
    setTo(value);
    setToCoords(null);
    if (onRouteChange) onRouteChange({ from, to: value });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-from`} className="field-label">
            Leaving from
          </label>
          <LocationAutocomplete
            id={`${idPrefix}-from`}
            value={from}
            onChange={updateFrom}
            onSelectPlace={(place) => setFromCoords(place.coords)}
            placeholder="City or area"
          />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-to`} className="field-label">
            Going to
          </label>
          <LocationAutocomplete
            id={`${idPrefix}-to`}
            value={to}
            onChange={updateTo}
            onSelectPlace={(place) => setToCoords(place.coords)}
            placeholder="City or area"
          />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-vehicle`} className="field-label">
            Vehicle
          </label>
          <select
            id={`${idPrefix}-vehicle`}
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value)}
            className="input-field"
          >
            {vehicleTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${idPrefix}-seats`} className="field-label">
            Passengers sharing
          </label>
          <select
            id={`${idPrefix}-seats`}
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
        idPrefix={`${idPrefix}-est`}
        from={from}
        to={to}
        fromCoords={fromCoords}
        toCoords={toCoords}
        vehicleType={vehicleType}
        seats={seats}
        autoLabel="Estimate fare"
      />
    </div>
  );
};

export default FareCalculator;
