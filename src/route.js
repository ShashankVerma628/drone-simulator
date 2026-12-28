import * as turf from "@turf/turf";

const STEPS = 100;

const toNumber = (value) => (String(value).trim() === "" ? NaN : Number(value));

// Returns a message to show the user, or "" when the plan can be flown.
export const checkPlan = ({ from, to, seconds }) => {
  for (const [label, point] of [["Start", from], ["Destination", to]]) {
    const lat = toNumber(point.lat);
    const lng = toNumber(point.lng);
    // Web maps stop at 85 degrees north and south
    if (!(Math.abs(lat) <= 85)) return `${label} latitude must be between -85 and 85.`;
    if (!(Math.abs(lng) <= 180)) return `${label} longitude must be between -180 and 180.`;
  }
  if (toNumber(from.lat) === toNumber(to.lat) && toNumber(from.lng) === toNumber(to.lng)) {
    return "Start and destination are the same place.";
  }
  const time = toNumber(seconds);
  if (!(time >= 1 && time <= 600)) return "Flight time must be between 1 and 600 seconds.";
  return "";
};

export const buildRoute = (from, to) => {
  const start = [toNumber(from.lng), toNumber(from.lat)];
  const end = [toNumber(to.lng), toNumber(to.lat)];
  const line = turf.lineString([start, end]);
  return { start, end, line, distance: turf.length(line) };
};

export const positionAt = (route, progress) => {
  if (progress >= 1) return route.end;
  return turf.along(route.line, route.distance * progress).geometry.coordinates;
};

// The part of the route between the start and `progress`, as a smooth curve.
export const pathUntil = (route, progress) => {
  const count = Math.max(1, Math.ceil(STEPS * progress));
  const points = [];
  for (let i = 0; i <= count; i++) points.push(positionAt(route, (progress * i) / count));
  return turf.lineString(points);
};

export const headingAt = (route, progress) => {
  const here = progress >= 1 ? positionAt(route, 0.99) : positionAt(route, progress);
  return (turf.bearing(here, route.end) + 360) % 360;
};

export const boundsOf = (route) => {
  const [west, south, east, north] = turf.bbox(route.line);
  return [[west, south], [east, north]];
};
