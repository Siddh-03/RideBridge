// Cost-sharing fare suggestions. RideBridge is not a taxi service, so the
// suggestion only splits the running cost of the trip between the people
// in the vehicle.

// Approximate running cost per kilometre (fuel + wear) in rupees
const RUNNING_COST_PER_KM = {
  bike: 2.5,
  auto: 4.5,
  car: 7,
  suv: 9.5,
  van: 9,
  other: 7,
};

// Average door-to-door speed in km/h, used for the travel time estimate
const AVERAGE_SPEED_KMH = {
  bike: 35,
  auto: 28,
  car: 42,
  suv: 42,
  van: 38,
  other: 40,
};

const MAX_DISTANCE_KM = 3000;

const roundToFive = (value) => Math.max(5, Math.round(value / 5) * 5);

const estimateFare = ({ distanceKm, vehicleType = "car", seats = 1 }) => {
  const distance = Number(distanceKm);
  if (!Number.isFinite(distance) || distance <= 0 || distance > MAX_DISTANCE_KM) {
    return null;
  }

  const type = RUNNING_COST_PER_KM[vehicleType] ? vehicleType : "car";
  const passengerSeats = Math.min(Math.max(Math.round(Number(seats)) || 1, 1), 8);
  const perKm = RUNNING_COST_PER_KM[type];
  const tripCost = distance * perKm;

  // The driver travels too, so the cost is shared between everyone on board
  const fairShare = tripCost / (passengerSeats + 1);

  return {
    distanceKm: Math.round(distance * 10) / 10,
    vehicleType: type,
    seats: passengerSeats,
    costPerKm: perKm,
    tripCost: Math.round(tripCost),
    suggestedPerSeat: roundToFive(fairShare),
    range: {
      low: roundToFive(fairShare * 0.8),
      high: roundToFive(fairShare * 1.25),
    },
    durationMinutes: Math.max(5, Math.round((distance / AVERAGE_SPEED_KMH[type]) * 60)),
  };
};

module.exports = { estimateFare, RUNNING_COST_PER_KM, MAX_DISTANCE_KM };
