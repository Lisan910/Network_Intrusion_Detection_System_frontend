import { useEffect, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";

// IMPORT YOUR REAL MAP HERE
import GeoMap from "./components/GeoMap";

import {
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from "recharts";

const socket = io("http://127.0.0.1:5000");

/* ================= TYPES ================= */

type Alert = {
  id: number;
  src_ip: string;
  dst_ip: string;
  type: string;
  severity: string;
  time?: string;
};

type Stats = {
  total_attacks: number;
  ddos: number;
  high_severity: number;
};

type Breakdown = {
  name: string;
  value: number;
};

type ThreatIntel = {
  ip: string;
  score: number;
  count: number;
  types: string[];
  last_seen: string;
};

/* ================= APP ================= */

function App() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [stats, setStats] = useState<Stats>({
    total_attacks: 0,
    ddos: 0,
    high_severity: 0
  });

  const [breakdown, setBreakdown] = useState<Breakdown[]>([]);
  const [ipIntel, setIpIntel] = useState<ThreatIntel[]>([]);

  const COLORS = ["#00ffcc", "#ff3b3b", "#ffcc00", "#9d00ff", "#00bfff"];

  const fetchData = async () => {
    try {
      const [a, s, b, i] = await Promise.all([
        axios.get("http://127.0.0.1:5000/alerts"),
        axios.get("http://127.0.0.1:5000/stats"),
        axios.get("http://127.0.0.1:5000/attack-breakdown"),
        axios.get("http://127.0.0.1:5000/ip-intel")
      ]);

      setAlerts(a.data);
      setStats(s.data);
      setIpIntel(i.data);

      const formatted = Object.entries(b.data).map(([name, value]) => ({
        name,
        value: value as number
      }));
      setBreakdown(formatted);
    } catch (err) {
      console.error("Fetch Error:", err);
    }
  };

  useEffect(() => {
    fetchData();
    const handleNewAlert = (alert: Alert) => {
      setAlerts((prev) => [alert, ...prev]);
      setStats((prev) => ({
        ...prev,
        total_attacks: prev.total_attacks + 1,
        high_severity: alert.severity === "HIGH" ? prev.high_severity + 1 : prev.high_severity
      }));
      fetchData();
    };

    socket.on("new_alert", handleNewAlert);
    return () => { socket.off("new_alert", handleNewAlert); };
  }, []);

  const grouped: Record<string, number> = {};
  alerts.forEach((a) => {
    const t = a.time || "unknown";
    grouped[t] = (grouped[t] || 0) + 1;
  });

  const chartData = Object.entries(grouped).map(([time, count]) => ({
    name: time,
    attacks: count
  }));

  return (
    <div style={styles.app}>
      {/* SIDEBAR */}
      <aside style={styles.sidebar}>
        <div style={styles.logo}>🛡 SOC_SYSTEM</div>
        <nav>
          <div style={{ ...styles.navItem, ...styles.navItemActive }}>📊 OVERVIEW</div>
          <div style={styles.navItem}>🚨 LIVE_ALERTS</div>
          <div style={styles.navItem}>🧠 THREAT_INTEL</div>
          <div style={styles.navItem}>🌍 NETWORK_MAP</div>
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main style={styles.main}>
        <header style={styles.header}>
          <h1 style={styles.title}>AI-POWERED THREAT SURVEILLANCE</h1>
          <div style={styles.status}>SYSTEM_STATUS: <span style={{color: '#00ffcc'}}>ACTIVE</span></div>
        </header>

        {/* KPI CARDS */}
        <div style={styles.kpiRow}>
          <div style={styles.kpiCard("#00ffcc")}>
            <p style={styles.kpiLabel}>TOTAL_ATTACKS</p>
            <h2 style={styles.kpiValue}>{stats.total_attacks}</h2>
          </div>
          <div style={styles.kpiCard("#ffcc00")}>
            <p style={styles.kpiLabel}>DDOS_VECTORS</p>
            <h2 style={styles.kpiValue}>{stats.ddos}</h2>
          </div>
          <div style={styles.kpiCard("#ff3b3b")}>
            <p style={styles.kpiLabel}>HIGH_SEVERITY</p>
            <h2 style={{ ...styles.kpiValue, color: '#ff3b3b' }}>{stats.high_severity}</h2>
          </div>
        </div>

        {/* GRAPHS */}
        <div style={styles.grid}>
          <section style={styles.panel}>
            <h3 style={styles.panelTitle}>📈 ATTACK_TREND_ANALYSIS</h3>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorAttacks" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00ffcc" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#00ffcc" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#4a5568" fontSize={10} />
                <YAxis stroke="#4a5568" fontSize={10} />
                <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #00ffcc' }} />
                <Area type="monotone" dataKey="attacks" stroke="#00ffcc" fill="url(#colorAttacks)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </section>

          <section style={styles.panel}>
            <h3 style={styles.panelTitle}>🧬 ATTACK_BREAKDOWN</h3>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={breakdown} innerRadius={60} outerRadius={85} paddingAngle={5} dataKey="value">
                  {breakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </section>
        </div>

        {/* MAP PANEL - YOUR REAL MAP SHOWS HERE */}
        <section style={{ ...styles.panel, marginTop: 20 }}>
          <h3 style={styles.panelTitle}>🌍 LIVE_ATTACK_MAP</h3>
          <div style={{ height: '400px', width: '100%' }}>
             <GeoMap />
          </div>
        </section>

        {/* INTEL TABLE */}
        <section style={{ ...styles.panel, marginTop: 20 }}>
          <h3 style={styles.panelTitle}>🔥 THREAT_INTELLIGENCE_FEED</h3>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>IP_SOURCE</th>
                <th style={styles.th}>THREAT_SCORE</th>
                <th style={styles.th}>HITS</th>
                <th style={styles.th}>VECTORS</th>
                <th style={styles.th}>LAST_SEEN</th>
              </tr>
            </thead>
            <tbody>
              {ipIntel.map((ip, i) => (
                <tr key={i} style={{ borderBottom: "1px solid #1e293b" }}>
                  <td style={{ ...styles.td, color: "#00ffcc", fontFamily: 'monospace' }}>{ip.ip}</td>
                  <td style={styles.td}>
                    <span style={styles.scoreBadge(ip.score)}>{ip.score}%</span>
                  </td>
                  <td style={styles.td}>{ip.count}</td>
                  <td style={styles.td}>{ip.types.join(", ")}</td>
                  <td style={{ ...styles.td, color: "#64748b" }}>{ip.last_seen}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}

/* ================= STYLES ================= */

const styles: any = {
  app: { display: "flex", background: "#05070a", color: "#e2e8f0", minHeight: "100vh", fontFamily: "Inter, sans-serif" },
  sidebar: { width: 240, background: "#0a0f1c", padding: "40px 20px", borderRight: "1px solid #1e293b" },
  logo: { fontSize: "1.2rem", fontWeight: "bold", color: "#00ffcc", marginBottom: "40px", letterSpacing: "2px" },
  navItem: { padding: "12px", marginBottom: "10px", color: "#64748b", cursor: "pointer", fontSize: "0.9rem" },
  navItemActive: { color: "#00ffcc", borderLeft: "3px solid #00ffcc", paddingLeft: "9px" },
  main: { flex: 1, padding: "30px", overflowY: "auto" },
  header: { display: "flex", justifyContent: "space-between", marginBottom: "30px" },
  title: { fontSize: "1.4rem", letterSpacing: "1px" },
  status: { fontSize: "0.8rem", color: "#4a5568" },
  kpiRow: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "20px" },
  kpiCard: (color: string) => ({ background: "#0f172a", padding: "20px", borderRadius: "10px", borderTop: `4px solid ${color}` }),
  kpiLabel: { fontSize: "0.75rem", color: "#64748b", margin: 0 },
  kpiValue: { fontSize: "2rem", margin: "10px 0" },
  grid: { display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "20px", marginTop: "20px" },
  panel: { background: "#0f172a", padding: "20px", borderRadius: "10px", border: "1px solid #1e293b" },
  panelTitle: { fontSize: "0.8rem", color: "#64748b", marginBottom: "20px" },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { textAlign: "left", padding: "12px", color: "#4a5568", fontSize: "0.7rem" },
  td: { padding: "12px", fontSize: "0.85rem" },
  scoreBadge: (score: number) => ({
    padding: "2px 8px", borderRadius: "4px",
    background: score > 70 ? "rgba(255, 59, 59, 0.1)" : "rgba(0, 255, 204, 0.1)",
    color: score > 70 ? "#ff3b3b" : "#00ffcc",
    border: `1px solid ${score > 70 ? "#ff3b3b" : "#00ffcc"}`
  })
};

export default App;