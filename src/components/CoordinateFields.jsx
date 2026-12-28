const CoordinateFields = ({ title, name, point, onChange }) => (
  <fieldset className="point">
    <legend>
      <span className={`dot dot-${name}`} />
      {title}
    </legend>
    <label>
      Latitude
      <input
        inputMode="text"
        autoComplete="off"
        value={point.lat}
        onChange={(e) => onChange({ ...point, lat: e.target.value })}
      />
    </label>
    <label>
      Longitude
      <input
        inputMode="text"
        autoComplete="off"
        value={point.lng}
        onChange={(e) => onChange({ ...point, lng: e.target.value })}
      />
    </label>
  </fieldset>
);

export default CoordinateFields;
