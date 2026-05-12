import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import axios from "axios";
import L from "leaflet";

// ================= FIX LEAFLET ICON ISSUE =================
delete (L.Icon.Default.prototype as any)._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  iconUrl:
    "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl:
    "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
});

// ================= TYPES =================
type Alert = {
  src_ip: string;
  dst_ip: string;
  type: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
};

// ================= COMPONENT =================
function GeoMap() {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  // ================= FETCH ALERTS =================
  const fetchData = async () => {
    try {
      const res = await axios.get("http://127.0.0.1:5000/alerts");
      setAlerts(res.data);
    } catch (err) {
      console.log("GeoMap fetch error:", err);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 4000);
    return () => clearInterval(interval);
  }, []);

  // ================= FAKE GEO (REPLACE LATER WITH REAL GEOIP) =================
  const getCoordinates = (ip: string): LatLngExpression => {
    const parts = ip.split(".").map(Number);
    const hash = parts.reduce((a, b) => a + b, 0);

    const lat = (hash % 160) - 80;
    const lng = (hash % 360) - 180;

    return [lat, lng];
  };

  // ================= SEVERITY COLOR =================
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "HIGH":
        return "#ff3b3b";
      case "MEDIUM":
        return "#ffa500";
      default:
        return "#00ff88";
    }
  };

  // ================= MAP CENTER =================
  const center: LatLngExpression = [20, 0];

  return (
    <div style={{ borderRadius: 10, overflow: "hidden" }}>
      <MapContainer
        center={center}
        zoom={2}
        style={{ height: "420px", width: "100%" }}
      >
        {/* BASE MAP */}
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

        {/* ATTACK MARKERS */}
        {alerts.map((a, i) => (
          <Marker key={i} position={getCoordinates(a.src_ip)}>
            <Popup>
              <div style={{ fontFamily: "Arial" }}>
                <strong style={{ color: getSeverityColor(a.severity) }}>
                  {a.type}
                </strong>

                <br />

                <span>{a.src_ip}</span>
                {" → "}
                <span>{a.dst_ip}</span>

                <br />

                Severity:{" "}
                <b style={{ color: getSeverityColor(a.severity) }}>
                  {a.severity}
                </b>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

export default GeoMap;