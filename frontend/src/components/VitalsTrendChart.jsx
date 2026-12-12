import { useMemo, useState } from "react";

const METRIC_CONFIG = {
  glucose: {
    label: "Glucose",
    unit: "mg/dL",
    color: "#2dd4bf",
    accessor: (p) => Number(p.glucose),
  },
  blood_pressure: {
    label: "Blood Pressure",
    unit: "mmHg",
    color: "#38bdf8",
    accessor: (p) => Number(p.blood_pressure),
  },
  bmi: {
    label: "BMI",
    unit: "kg/m²",
    color: "#34d399",
    accessor: (p) => Number(p.bmi),
  },
};

function VitalsTrendChart({ predictions }) {
  const [activeMetric, setActiveMetric] = useState("glucose");
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const ordered = useMemo(
    () => [...predictions].sort((a, b) => a.id - b.id).slice(-8),
    [predictions]
  );

  const cfg = METRIC_CONFIG[activeMetric];

  const points = useMemo(() => {
    if (ordered.length === 0) return [];
    const values = ordered.map(cfg.accessor);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const pad = Math.max(5, (maxVal - minVal) * 0.25);
    const low = Math.max(0, minVal - pad);
    const high = maxVal + pad;
    const span = Math.max(1, high - low);

    const w = 480;
    const h = 150;
    const xPad = 32;
    const yPad = 20;

    return ordered.map((item, idx) => {
      const val = cfg.accessor(item);
      const x =
        ordered.length === 1
          ? w / 2
          : xPad + (idx / (ordered.length - 1)) * (w - xPad * 2);
      const y = h - yPad - ((val - low) / span) * (h - yPad * 2);
      return {
        id: item.id,
        value: val,
        disease: item.predicted_disease,
        x,
        y,
      };
    });
  }, [ordered, cfg]);

  if (ordered.length === 0) return null;

  const linePath = points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} 135 L ${points[0].x.toFixed(
          1
        )} 135 Z`
      : "";

  const activePoint =
    hoveredIdx !== null && points[hoveredIdx]
      ? points[hoveredIdx]
      : points[points.length - 1];

  return (
    <div className="trend-chart-card">
      <div className="trend-chart-top">
        <div>
          <span className="card-label">INTERACTIVE TREND</span>
          <h3>
            {cfg.label}:{" "}
            <span style={{ color: cfg.color }}>
              {activePoint.value} {cfg.unit}
            </span>{" "}
            <small>(Record #{activePoint.id})</small>
          </h3>
        </div>

        <div className="trend-metric-tabs">
          {Object.entries(METRIC_CONFIG).map(([key, item]) => (
            <button
              key={key}
              type="button"
              className={`trend-tab-btn ${activeMetric === key ? "active" : ""}`}
              onClick={() => {
                setActiveMetric(key);
                setHoveredIdx(null);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <svg
        viewBox="0 0 480 150"
        className="trend-svg"
        role="img"
        aria-label={`${cfg.label} trend chart`}
      >
        <defs>
          <linearGradient id="trendAreaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={cfg.color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={cfg.color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        <line x1="20" y1="135" x2="460" y2="135" stroke="rgba(148, 163, 184, 0.28)" strokeWidth="1" />
        <line x1="20" y1="75" x2="460" y2="75" stroke="rgba(148, 163, 184, 0.16)" strokeDasharray="4 4" />

        {areaPath && <path d={areaPath} fill="url(#trendAreaFill)" />}
        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke={cfg.color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((pt, idx) => {
          const isActive = pt.id === activePoint.id;
          return (
            <g
              key={pt.id}
              className="trend-point-group"
              onMouseEnter={() => setHoveredIdx(idx)}
              onClick={() => setHoveredIdx(idx)}
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isActive ? 7 : 5}
                fill="var(--bg-surface-solid)"
                stroke={cfg.color}
                strokeWidth={isActive ? 3.5 : 2.5}
              />
              <text
                x={pt.x}
                y="147"
                textAnchor="middle"
                fontSize="10"
                fill="var(--text-muted)"
              >
                #{pt.id}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default VitalsTrendChart;
