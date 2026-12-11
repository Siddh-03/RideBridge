// Small geography helpers for the fare estimator. Place lookups use the same
// free Photon (OpenStreetMap) service as the location suggestions.

const PHOTON_URL = "https://photon.komoot.io/api/";

// Roads are never a straight line; this factor turns the straight-line
// distance into a reasonable driving distance.
const ROAD_FACTOR = 1.3;

export const geocode = async (query) => {
  const text = String(query || "").trim();
  if (text.length < 2) return null;
  const res = await fetch(
    `${PHOTON_URL}?q=${encodeURIComponent(text)}&limit=1&lat=20.5937&lon=78.9629&lang=en`
  );
  if (!res.ok) return null;
  const data = await res.json();
  const coords = data.features?.[0]?.geometry?.coordinates;
  if (!Array.isArray(coords)) return null;
  return { lon: coords[0], lat: coords[1] };
};

const toRadians = (degrees) => (degrees * Math.PI) / 180;

export const straightLineKm = (a, b) => {
  const earthRadiusKm = 6371;
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(h));
};

export const roadDistanceKm = (a, b) =>
  Math.round(straightLineKm(a, b) * ROAD_FACTOR * 10) / 10;

// "1 h 20 min" / "45 min"
export const formatDuration = (minutes) => {
  const total = Math.round(Number(minutes) || 0);
  if (total < 60) return `${total} min`;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
};
