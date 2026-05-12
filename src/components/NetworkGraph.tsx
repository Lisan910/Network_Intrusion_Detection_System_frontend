import { useEffect, useState } from "react";
import CytoscapeComponent from "react-cytoscapejs";
import axios from "axios";

type Alert = {
  src_ip: string;
  dst_ip: string;
  severity: string;
  type: string;
};

function NetworkGraph() {

  const [elements, setElements] = useState<any[]>([]);

  const fetchTopology = async () => {

    try {

      const res = await axios.get("http://127.0.0.1:5000/alerts");

      const alerts: Alert[] = res.data;

      const nodesMap = new Map();
      const edges: any[] = [];

      // ================= BUILD TOPOLOGY =================
      alerts.forEach((alert, index) => {

        const isHigh = alert.severity === "HIGH";

        const nodeColor =
          alert.severity === "HIGH"
            ? "#ff3b3b"
            : alert.severity === "MEDIUM"
            ? "#ffaa00"
            : "#00ff88";

        // ================= ATTACKER NODE =================
        if (!nodesMap.has(alert.src_ip)) {

          nodesMap.set(alert.src_ip, {
            data: {
              id: alert.src_ip,
              label: alert.src_ip,
              type: "attacker"
            },
            classes: isHigh ? "pulse glow" : "",
            style: {
              backgroundColor: nodeColor,
              label: alert.src_ip,
              color: "#ffffff",
              fontSize: "8px",
              textValign: "bottom",
              width: isHigh ? 55 : 40,
              height: isHigh ? 55 : 40,
              borderWidth: 3,
              borderColor: nodeColor
            }
          });

        }

        // ================= TARGET NODE =================
        if (!nodesMap.has(alert.dst_ip)) {

          nodesMap.set(alert.dst_ip, {
            data: {
              id: alert.dst_ip,
              label: alert.dst_ip,
              type: "server"
            },
            style: {
              backgroundColor: "#00bfff",
              label: alert.dst_ip,
              color: "#ffffff",
              fontSize: "8px",
              textValign: "bottom",
              width: 35,
              height: 35,
              borderWidth: 2,
              borderColor: "#00bfff"
            }
          });

        }

        // ================= TRAFFIC EDGE =================
        edges.push({
          data: {
            id: `edge-${index}`,
            source: alert.src_ip,
            target: alert.dst_ip,
            label: alert.type,
            weight:
              alert.severity === "HIGH"
                ? 8
                : alert.severity === "MEDIUM"
                ? 5
                : 2
          },
          style: {
            width:
              alert.severity === "HIGH"
                ? 6
                : alert.severity === "MEDIUM"
                ? 4
                : 2,

            lineColor: nodeColor,
            targetArrowColor: nodeColor,
            targetArrowShape: "triangle",
            curveStyle: "bezier",
            label: alert.type,
            color: "#cccccc",
            fontSize: "7px",

            lineStyle:
              alert.severity === "HIGH"
                ? "dashed"
                : "solid"
          }
        });

      });

      setElements([
        ...Array.from(nodesMap.values()),
        ...edges
      ]);

    } catch (err) {

      console.log("Topology Error:", err);

    }

  };

  useEffect(() => {

    fetchTopology();

    const interval = setInterval(fetchTopology, 2500);

    return () => clearInterval(interval);

  }, []);

  return (
    <div
      style={{
        height: "600px",
        background: "#0b1220",
        borderRadius: "14px",
        overflow: "hidden",
        border: "1px solid #00ffcc33",
        boxShadow: "0 0 20px #00ffcc22"
      }}
    >

      <CytoscapeComponent
        elements={elements}
        style={{
          width: "100%",
          height: "600px"
        }}
        layout={{
          name: "cose",
          animate: true,
          animationDuration: 1200,
          fit: true,
          padding: 50
        }}
        stylesheet={[

          // ================= NODES =================
          {
            selector: "node",
            style: {
              "text-wrap": "wrap",
              "text-max-width": "80px"
            }
          },

          // ================= EDGES =================
          {
            selector: "edge",
            style: {
              opacity: 0.85
            }
          },

          // ================= GLOW EFFECT =================
          {
            selector: ".glow",
            style: {
              "shadow-blur": 25,
              "shadow-color": "#ff0000",
              "shadow-opacity": 1
            }
          },

          // ================= PULSE EFFECT =================
          {
            selector: ".pulse",
            style: {
              "overlay-opacity": 0.15,
              "overlay-color": "#ff0000"
            }
          }
        ]}
      />

    </div>
  );
}

export default NetworkGraph;