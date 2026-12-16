import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const pinIcon = L.divIcon({
  className: "agri-map-pin",
  html: "📍",
  iconSize: [36, 42],
  iconAnchor: [18, 42],
});

export default function LocationPicker({
  value,
  onChange,
  point,
  onPointChange,
}) {
  const mapContainer = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const selectRef = useRef(null);
  const requestId = useRef(0);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function selectLocation(lat, lng) {
    requestId.current += 1;

    onPointChange({ lat, lng });
    onChange("");
    setLoading(false);

    setMessage(
      "Location selected. Please enter your complete address."
    );
  }

  selectRef.current = selectLocation;

  useEffect(() => {
    const map = L.map(mapContainer.current).setView(
      [22.5, 79.0],
      5
    );

    L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }
    ).addTo(map);

    map.on("click", (event) => {
      selectRef.current(
        event.latlng.lat,
        event.latlng.lng
      );
    });

    mapRef.current = map;

    return () => {
      requestId.current += 1;
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;

    if (!map) return;

    if (!point) {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      return;
    }

    const coordinates = [point.lat, point.lng];

    if (!markerRef.current) {
      const marker = L.marker(coordinates, {
        draggable: true,
        icon: pinIcon,
      }).addTo(map);

      marker.on("dragend", () => {
        const location = marker.getLatLng();

        selectRef.current(
          location.lat,
          location.lng
        );
      });

      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng(coordinates);
    }

    map.setView(
      coordinates,
      Math.max(map.getZoom(), 16)
    );
  }, [point]);

  function getCurrentLocation() {
    if (!navigator.geolocation) {
      setMessage(
        "Your browser does not support location detection."
      );
      return;
    }

    const id = ++requestId.current;

    setLoading(true);
    setMessage("Detecting your current location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (id !== requestId.current) return;

        selectRef.current(
          position.coords.latitude,
          position.coords.longitude
        );
      },

      (error) => {
        if (id !== requestId.current) return;

        setLoading(false);

        if (error.code === 1) {
          setMessage(
            "Location permission denied. Please select your location on the map."
          );
        } else {
          setMessage(
            "Unable to detect location. Please select a location manually."
          );
        }
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  }

  return (
    <div className="location-picker">
      <h3>📍 Select delivery location</h3>

      <button
        type="button"
        className="current-location"
        onClick={getCurrentLocation}
        disabled={loading}
      >
        {loading
          ? "Detecting location..."
          : "◎ Use my current location"}
      </button>

      <div
        ref={mapContainer}
        className="location-map"
        style={{
          height: "300px",
          width: "100%",
          borderRadius: "12px",
          zIndex: 0,
        }}
      />

      <small>
        Click anywhere on the map or drag the marker
        to select your exact location.
      </small>

      {message && <p role="status">{message}</p>}

      {point && (
        <div className="coordinates">
          <p>Latitude: {point.lat.toFixed(6)}</p>
          <p>Longitude: {point.lng.toFixed(6)}</p>

          <a
            href={`https://www.google.com/maps?q=${point.lat},${point.lng}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            View selected location on Google Maps
          </a>
        </div>
      )}

      <label className="field">
        Complete Delivery Address

        <textarea
          rows={3}
          required
          maxLength={500}
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="House number, street, area, city, PIN code and landmark"
        />
      </label>
    </div>
  );
}