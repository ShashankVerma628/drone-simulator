import "mapbox-gl/dist/mapbox-gl.css";
import "./app.css";
import { useEffect, useMemo, useRef, useState } from "react";
import Map, { Layer, Marker, NavigationControl, Source } from "react-map-gl";
import CoordinateFields from "./components/CoordinateFields";
import DroneIcon from "./components/DroneIcon";
import { boundsOf, buildRoute, checkPlan, headingAt, pathUntil, positionAt } from "./route";

const mapLib = import("mapbox-gl");

const DEFAULT_PLAN = {
  from: { lat: "28.6448", lng: "77.216721" },
  to: { lat: "28.381735", lng: "77.296139" },
  seconds: "5",
};

const FIT = { padding: 70, maxZoom: 15 };

const plannedLine = {
  id: "planned",
  type: "line",
  layout: { "line-cap": "round" },
  paint: { "line-color": "#b0206b", "line-width": 3, "line-dasharray": [1, 2] },
};

const flownLine = {
  id: "flown",
  type: "line",
  layout: { "line-cap": "round", "line-join": "round" },
  paint: { "line-color": "#b0206b", "line-width": 5 },
};

const formatKm = (km) => (km < 10 ? km.toFixed(2) : km.toFixed(1));

const App = () => {
  const [plan, setPlan] = useState(DEFAULT_PLAN);
  const [route, setRoute] = useState(() => buildRoute(DEFAULT_PLAN.from, DEFAULT_PLAN.to));
  const [progress, setProgress] = useState(0);
  const [flying, setFlying] = useState(false);
  const [mapState, setMapState] = useState("loading");
  const mapRef = useRef(null);

  const error = checkPlan(plan);
  const seconds = error ? 0 : Number(plan.seconds);
  const [lng, lat] = positionAt(route, progress);
  const heading = headingAt(route, progress);

  const planned = useMemo(() => pathUntil(route, 1), [route]);
  const flown = useMemo(() => pathUntil(route, progress), [route, progress]);

  useEffect(() => {
    if (!flying) return;
    let frame;
    let last = performance.now();
    const tick = (now) => {
      const step = Math.max(0, now - last) / (seconds * 1000);
      last = now;
      setProgress((p) => Math.min(1, p + step));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [flying, seconds]);

  useEffect(() => {
    if (progress >= 1) setFlying(false);
  }, [progress]);

  const showRoute = (target = route) => {
    mapRef.current?.fitBounds(boundsOf(target), { ...FIT, duration: 600 });
  };

  // A changed plan is a new flight, so the drone goes back to the start.
  const updatePlan = (changes) => {
    const next = { ...plan, ...changes };
    setPlan(next);
    setFlying(false);
    setProgress(0);
    if (!checkPlan(next)) setRoute(buildRoute(next.from, next.to));
  };

  const movePin = (name) => (e) => {
    const { lng, lat } = e.lngLat.wrap();
    updatePlan({ [name]: { lat: lat.toFixed(6), lng: lng.toFixed(6) } });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (error) return;
    if (flying) {
      setFlying(false);
      return;
    }
    if (progress === 0 || progress >= 1) {
      setProgress(0);
      showRoute();
    }
    setFlying(true);
  };

  const reset = () => {
    setFlying(false);
    setProgress(0);
  };

  let action = "Start flight";
  if (flying) action = "Pause";
  else if (progress >= 1) action = "Fly again";
  else if (progress > 0) action = "Resume";

  return (
    <div className="app">
      <main className="map" aria-label="Flight map">
        <Map
          ref={mapRef}
          mapLib={mapLib}
          mapboxAccessToken={process.env.REACT_APP_MAPBOX_API_KEY}
          initialViewState={{ bounds: boundsOf(route), fitBoundsOptions: FIT }}
          mapStyle="mapbox://styles/mapbox/outdoors-v12"
          onLoad={() => setMapState("ready")}
          onError={() => setMapState((s) => (s === "ready" ? s : "failed"))}
        >
          <NavigationControl position="top-right" />
          <Source id="planned-route" type="geojson" data={planned}>
            <Layer {...plannedLine} />
          </Source>
          <Source id="flown-route" type="geojson" data={flown}>
            <Layer {...flownLine} />
          </Source>
          <Marker longitude={route.start[0]} latitude={route.start[1]} draggable onDragEnd={movePin("from")}>
            <span className="pin pin-from" title="Drag to move the start" />
          </Marker>
          <Marker longitude={route.end[0]} latitude={route.end[1]} draggable onDragEnd={movePin("to")}>
            <span className="pin pin-to" title="Drag to move the destination" />
          </Marker>
          <Marker
            longitude={lng}
            latitude={lat}
            rotation={heading}
            rotationAlignment="map"
            style={{ pointerEvents: "none" }}
          >
            <DroneIcon />
          </Marker>
        </Map>
        {mapState === "failed" && (
          <p className="map-error">The map didn't load. Check your connection and refresh the page.</p>
        )}
      </main>

      <div className="panel">
        <header>
          <h1>Drone Simulator</h1>
          <p>Set two points and watch the drone fly between them. You can also drag the pins on the map.</p>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <CoordinateFields title="Start" name="from" point={plan.from} onChange={(from) => updatePlan({ from })} />
          <CoordinateFields title="Destination" name="to" point={plan.to} onChange={(to) => updatePlan({ to })} />

          <label className="time">
            Flight time
            <span>
              <input
                inputMode="decimal"
                autoComplete="off"
                value={plan.seconds}
                onChange={(e) => updatePlan({ seconds: e.target.value })}
              />
              seconds
            </span>
          </label>

          <p className="error" role="alert">{error}</p>

          <div className="actions">
            <button type="submit" className="primary" disabled={Boolean(error)}>{action}</button>
            <button type="button" onClick={reset} disabled={progress === 0}>Reset</button>
            <button type="button" onClick={() => showRoute()}>Fit route</button>
          </div>
        </form>

        <section className="flight" aria-label="Flight progress">
          <input
            type="range"
            min="0"
            max="100"
            step="0.1"
            value={progress * 100}
            style={{ "--flown": `${progress * 100}%` }}
            aria-label="Position along the route"
            aria-valuetext={`${Math.round(progress * 100)}% of the route`}
            disabled={Boolean(error)}
            onChange={(e) => {
              setFlying(false);
              setProgress(Number(e.target.value) / 100);
            }}
          />
          <dl>
            <div>
              <dt>Flown</dt>
              <dd>{formatKm(route.distance * progress)} of {formatKm(route.distance)} km</dd>
            </div>
            <div>
              <dt>Time left</dt>
              <dd>{error ? "–" : `${(seconds * (1 - progress)).toFixed(1)} s`}</dd>
            </div>
            <div>
              <dt>Heading</dt>
              <dd>{Math.round(heading) % 360}°</dd>
            </div>
            <div>
              <dt>Position</dt>
              <dd>{lat.toFixed(4)}, {lng.toFixed(4)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
};

export default App;
