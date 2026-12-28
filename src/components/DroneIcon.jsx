// Quadcopter seen from above. The notch on the body points to the front.
const DroneIcon = () => (
  <svg className="drone" viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
    <path d="M12 12 36 36M36 12 12 36" stroke="#1c2b39" strokeWidth="3.5" />
    <g fill="#fff" fillOpacity=".85" stroke="#1c2b39" strokeWidth="2">
      <circle cx="11" cy="11" r="8" />
      <circle cx="37" cy="11" r="8" />
      <circle cx="11" cy="37" r="8" />
      <circle cx="37" cy="37" r="8" />
    </g>
    <path d="M24 13 30 20V31a3 3 0 0 1-3 3H21a3 3 0 0 1-3-3V20Z" fill="#1c2b39" />
  </svg>
);

export default DroneIcon;
