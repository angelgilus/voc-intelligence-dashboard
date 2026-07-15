/* eslint-disable */
// =========================================================
// Atoms: icons, tags, KPI cards, simple charts
// =========================================================

const { useState, useEffect, useRef, useMemo } = React;

// --------- Icons (lucide-style strokes, hand-rolled) ---------
const Icon = ({ d, size = 16, stroke = 1.7, className = "" }) => (
  <svg className={`icon ${className}`} width={size} height={size} viewBox="0 0 24 24"
       fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);
const I = {
  Search:   (p) => <Icon {...p} d={<><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></>}/>,
  ChevronDown: (p) => <Icon {...p} d={<path d="m6 9 6 6 6-6"/>}/>,
  X:        (p) => <Icon {...p} d={<><path d="M18 6 6 18"/><path d="m6 6 12 12"/></>}/>,
  Download: (p) => <Icon {...p} d={<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></>}/>,
  Sparkle:  (p) => <Icon {...p} d={<><path d="M12 3v4"/><path d="M12 17v4"/><path d="M3 12h4"/><path d="M17 12h4"/><path d="M5.6 5.6l2.8 2.8"/><path d="M15.6 15.6l2.8 2.8"/><path d="M5.6 18.4l2.8-2.8"/><path d="M15.6 8.4l2.8-2.8"/></>}/>,
  Send:     (p) => <Icon {...p} d={<path d="M22 2 11 13M22 2l-7 20-4-9-9-4Z"/>}/>,
  Filter:   (p) => <Icon {...p} d={<path d="M3 4h18l-7 9v6l-4 2v-8z"/>}/>,
  Bell:     (p) => <Icon {...p} d={<><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></>}/>,
  Sheet:    (p) => <Icon {...p} d={<><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 3v18"/></>}/>,
  TrendUp:  (p) => <Icon {...p} d={<><path d="m23 6-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/></>}/>,
  TrendDn:  (p) => <Icon {...p} d={<><path d="m23 18-9.5-9.5-5 5L1 6"/><path d="M17 18h6v-6"/></>}/>,
  Layout:   (p) => <Icon {...p} d={<><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></>}/>,
  Flame:    (p) => <Icon {...p} d={<path d="M8.5 14.5A2.5 2.5 0 0 0 11 17a7 7 0 0 1-4-13 4 4 0 0 0 2 7 6 6 0 0 0 5.5 9 5 5 0 0 0 5-5 7 7 0 0 0-3-5.7c-1.3-1-1.5-3.3 .5-4.3-1.3 0-3 .5-3.3 3-.2 1.7.3 3 1.3 4.3"/>}/>,
  Heart:    (p) => <Icon {...p} d={<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21l8.84-8.61a5.5 5.5 0 0 0 0-7.78z"/>}/>,
  MessageCircle: (p) => <Icon {...p} d={<path d="M21 12a9 9 0 1 1-3.6-7.2L21 3l-1.2 3.6A9 9 0 0 1 21 12Z"/>}/>,
  Bot:      (p) => <Icon {...p} d={<><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M12 8V4"/><circle cx="8" cy="14" r="1"/><circle cx="16" cy="14" r="1"/><path d="M12 4h.01"/></>}/>,
  ArrowUp:  (p) => <Icon {...p} d={<><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></>}/>,
  ArrowDn:  (p) => <Icon {...p} d={<><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></>}/>,
  Globe:    (p) => <Icon {...p} d={<><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></>}/>,
  User:     (p) => <Icon {...p} d={<><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>}/>,
  Check:    (p) => <Icon {...p} d={<path d="M20 6 9 17l-5-5"/>}/>,
  Copy:     (p) => <Icon {...p} d={<><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></>}/>,
  External: (p) => <Icon {...p} d={<><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/></>}/>,
  Calendar: (p) => <Icon {...p} d={<><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></>}/>,
  Tier:     (p) => <Icon {...p} d={<path d="M2 20h20M5 20V10M9 20V6M13 20V12M17 20V8M21 20v-6"/>}/>,
  Tag:      (p) => <Icon {...p} d={<><path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1"/></>}/>,
};

// --------- Reusable atoms ---------
const SentPill = ({ sentiment }) => {
  const c = sentiment === "negativo" ? "neg" : sentiment === "positivo" ? "pos" : "neu";
  const label = sentiment === "negativo" ? "Negativo" : sentiment === "positivo" ? "Positivo" : "Neutral";
  return <span className={`sent-pill ${c}`}><span className="dot"/>{label}</span>;
};

const Tag = ({ kind = "default", children }) => {
  const cls = {
    l1: "tag tag-l1", l2: "tag tag-l2", l3: "tag tag-l3", vert: "tag tag-vert",
    tier1: "tag tag-tier1", tier2: "tag tag-tier2", tier3: "tag tag-tier3",
    default: "tag",
  }[kind] || "tag";
  return <span className={cls}>{children}</span>;
};

const tierClass = (t) => t === "Tier 1" || t === "Pro" ? "tier1" : t === "Tier 2" ? "tier2" : "tier3";

// --------- KPI ---------
const KPI = ({ label, value, delta, deltaLabel = "vs sem ant", accent = "#0B5FFF", icon = null }) => {
  const cls = delta == null ? "flat" : delta > 0 ? "up" : "dn";
  const ArrowComp = delta > 0 ? I.ArrowUp : I.ArrowDn;
  return (
    <div className="kpi">
      <div className="kpi-accent" style={{ background: accent }}/>
      <div className="kpi-label">{icon}{label}</div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-foot">
        {delta != null && (
          <span className={`kpi-delta ${cls}`}>
            <ArrowComp size={11} stroke={2.5}/>
            {Math.abs(delta)}%
          </span>
        )}
        <span>{deltaLabel}</span>
      </div>
    </div>
  );
};

// --------- Sentiment Bar ---------
const SentBar = ({ neg, neu, pos }) => {
  const total = neg + neu + pos || 1;
  const pct = x => (x / total) * 100;
  return (
    <div>
      <div className="sent-bar">
        <div className="seg-neg" style={{ width: `${pct(neg)}%` }}/>
        <div className="seg-neu" style={{ width: `${pct(neu)}%` }}/>
        <div className="seg-pos" style={{ width: `${pct(pos)}%` }}/>
      </div>
      <div className="sent-legend mt-2">
        <span><span className="dot" style={{ background: "var(--neg)" }}/> {Math.round(pct(neg))}% neg</span>
        <span><span className="dot" style={{ background: "var(--ink-4)" }}/> {Math.round(pct(neu))}% neu</span>
        <span><span className="dot" style={{ background: "var(--pos)" }}/> {Math.round(pct(pos))}% pos</span>
      </div>
    </div>
  );
};

// --------- Bar list (horizontal) ---------
const BarList = ({ items, maxVal, color = "var(--brand-primary)", labelFmt }) => {
  const max = maxVal || Math.max(...items.map(i => i.value));
  return (
    <div>
      {items.map((it, idx) => (
        <div className="bar-row" key={idx}>
          <div className="bar-label" title={it.label}>
            {it.icon}
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.label}</span>
          </div>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(it.value / max) * 100}%`, background: it.color || color }}/>
          </div>
          <div className="bar-num">{labelFmt ? labelFmt(it.value) : it.value}</div>
        </div>
      ))}
    </div>
  );
};

// --------- Trend (sentiment over time, stacked area lite) ---------
const TrendChart = ({ data, height = 180 }) => {
  // data: [{date, neg, neu, pos}]
  const W = 800, H = height, pad = { l: 32, r: 12, t: 12, b: 22 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const max = Math.max(...data.map(d => d.neg + d.neu + d.pos)) || 1;
  const x = (i) => pad.l + (i / (data.length - 1)) * innerW;
  const y = (v) => pad.t + innerH - (v / max) * innerH;
  const line = (key, color) => {
    let path = "";
    data.forEach((d, i) => {
      path += (i === 0 ? "M" : "L") + x(i) + "," + y(d[key]);
    });
    return <path d={path} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>;
  };
  const area = (key, color) => {
    let path = "M" + x(0) + "," + y(0);
    data.forEach((d, i) => path += "L" + x(i) + "," + y(d[key]));
    path += "L" + x(data.length - 1) + "," + y(0) + "Z";
    return <path d={path} fill={color} opacity="0.08"/>;
  };

  return (
    <svg className="trend-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      <g className="trend-grid">
        {[0.25, 0.5, 0.75, 1].map((g, i) =>
          <line key={i} x1={pad.l} x2={W - pad.r} y1={pad.t + innerH * (1 - g)} y2={pad.t + innerH * (1 - g)}/>
        )}
      </g>
      {area("neg", "var(--neg)")}
      {line("neg", "var(--neg)")}
      {line("neu", "var(--ink-4)")}
      {line("pos", "var(--pos)")}
      {data.map((d, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(d.neg)} r="3" fill="var(--neg)"/>
        </g>
      ))}
      <g className="trend-axis">
        {data.map((d, i) => (i % Math.ceil(data.length / 7) === 0 ? (
          <text key={i} x={x(i)} y={H - 6} textAnchor="middle">{d.label}</text>
        ) : null))}
        <text x={pad.l - 6} y={y(max) + 4} textAnchor="end" fill="var(--ink-4)">{max}</text>
        <text x={pad.l - 6} y={y(0)} textAnchor="end" fill="var(--ink-4)">0</text>
      </g>
    </svg>
  );
};

// --------- Donut / Sentiment overall ---------
const SentDonut = ({ neg, neu, pos, size = 140 }) => {
  const total = neg + neu + pos || 1;
  const cx = size / 2, cy = size / 2, R = size / 2 - 12, r = R - 14;
  const C = 2 * Math.PI * R;
  const segs = [
    { v: neg / total, c: "var(--neg)" },
    { v: neu / total, c: "var(--ink-4)" },
    { v: pos / total, c: "var(--pos)" },
  ];
  let acc = 0;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke="var(--ink-7)" strokeWidth="14"/>
        {segs.map((s, i) => {
          const len = s.v * C;
          const off = -acc * C;
          acc += s.v;
          return (
            <circle key={i} cx={cx} cy={cy} r={R} fill="none"
                    stroke={s.c} strokeWidth="14"
                    strokeDasharray={`${len} ${C - len}`}
                    strokeDashoffset={off}
                    transform={`rotate(-90 ${cx} ${cy})`}/>
          );
        })}
        <text x={cx} y={cy - 2} textAnchor="middle" style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 800, fill: "var(--ink-1)" }}>
          {Math.round((neg / total) * 100)}%
        </text>
        <text x={cx} y={cy + 16} textAnchor="middle" style={{ fontSize: 10.5, fill: "var(--ink-3)" }}>negativo</text>
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {[
          { lab: "Negativo", v: neg, c: "var(--neg)" },
          { lab: "Neutral", v: neu, c: "var(--ink-4)" },
          { lab: "Positivo", v: pos, c: "var(--pos)" },
        ].map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: s.c, display: "inline-block" }}/>
            <span style={{ color: "var(--ink-3)" }}>{s.lab}</span>
            <strong style={{ marginLeft: "auto" }}>{s.v}</strong>
            <span style={{ color: "var(--ink-4)" }}>({Math.round((s.v / total) * 100)}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// --------- Heatmap ---------
const Heatmap = ({ rows, cols, getValue, getLabel, max, colorScale = "neg" }) => {
  // getValue(row, col) => number
  // getLabel(row, col) => optional text
  const m = max || Math.max(...rows.flatMap(r => cols.map(c => getValue(r, c))), 1);
  const color = (v) => {
    const t = v / m;
    if (colorScale === "neg") {
      // White -> skyreach red
      const r = Math.round(255 - (255 - 255) * t);
      const g = Math.round(255 - (255 - 26) * t);
      const b = Math.round(255 - (255 - 26) * t);
      return `rgb(${r},${g},${b})`;
    }
  };
  return (
    <div style={{ display: "grid", gridTemplateColumns: `170px repeat(${cols.length}, 1fr)`, gap: 4, fontSize: 11.5 }}>
      <div/>
      {cols.map((c, i) => (
        <div key={i} style={{ textAlign: "center", color: "var(--ink-3)", fontWeight: 600, padding: "4px 2px", display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
          {c.label}
        </div>
      ))}
      {rows.map((row, ri) => (
        <React.Fragment key={ri}>
          <div style={{ color: "var(--ink-2)", fontWeight: 600, padding: "8px 6px", display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}>
            {row.icon}<span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.label}</span>
          </div>
          {cols.map((col, ci) => {
            const v = getValue(row, col);
            const t = v / m;
            const textColor = t > 0.55 ? "#fff" : "var(--ink-1)";
            return (
              <div key={ci} className="heatmap-cell"
                   style={{ background: color(v), color: textColor, border: "1px solid var(--ink-7)" }}>
                {v > 0 ? v : ""}
              </div>
            );
          })}
        </React.Fragment>
      ))}
    </div>
  );
};

// Export to window
Object.assign(window, {
  Icon, I, SentPill, Tag, tierClass, KPI, SentBar, BarList, TrendChart, SentDonut, Heatmap
});
