import React from "react";

const fmt = n => n.toLocaleString("en-US");
const signed = n => (n > 0 ? `+${fmt(n)}` : fmt(n));

// waterfall chart of the latest transactions + the net total
export function NetMovement({ transactions }) {
  const recent = transactions.slice(0, 6).reverse(); // oldest first
  let total = 0;
  const steps = recent.map(t => {
    const value = Number(t.points);
    const from = total;
    total += value;
    return { label: t.id.length > 8 ? `TX-…${t.id.slice(-4)}` : t.id, value, from, to: total,
      kind: value < 0 ? "redeemed" : "issued" };
  });
  steps.push({ label: "Net points", value: total, from: 0, to: total, kind: "net" });

  const max = Math.max(1, ...steps.map(s => Math.max(s.from, s.to)));
  const min = Math.min(0, ...steps.map(s => Math.min(s.from, s.to)));
  const y = v => 22 + ((max - v) / (max - min)) * 160;
  const width = 600 / steps.length;

  return (
    <div className="panel chart-panel">
      <div className="panel-header">
        <div>
          <h3>Net point movement</h3>
          <p>Last {recent.length} transactions</p>
        </div>
        <div className="chart-key">
          <span className="issued">Issued</span>
          <span className="redeemed">Redeemed</span>
          <span className="net">Net</span>
        </div>
      </div>

      <svg className="waterfall" viewBox="0 0 600 210" role="img"
        aria-label={`Net points ${fmt(total)} from the last ${recent.length} transactions`}>
        <line x1="0" x2="600" y1={y(0)} y2={y(0)} className="axis" />
        {steps.map((s, i) => {
          const x = i * width + width * 0.2;
          const top = y(Math.max(s.from, s.to));
          return (
            <g key={i}>
              {i < steps.length - 1 && (
                <line className="axis" x1={x + width * 0.6} x2={x + width} y1={y(s.to)} y2={y(s.to)} />
              )}
              <rect className={`step ${s.kind}`} style={{ "--i": i }} x={x} y={top} rx="4"
                width={width * 0.6} height={Math.max(2, Math.abs(y(s.from) - y(s.to)))}>
                <title>{`${s.label}: ${signed(s.value)} points`}</title>
              </rect>
              <text className={`value ${s.kind}`} x={x + width * 0.3} y={top - 6}>
                {s.kind === "net" ? fmt(s.value) : signed(s.value)}
              </text>
              <text x={x + width * 0.3} y="204">{s.label}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const COLORS = { silver: "#94a3b8", gold: "#e9a93b", platinum: "#6564a8", diamond: "#0284c7" };

// half circle: one slice for each membership tier
export function TierGauge({ tiers, customers, onManage }) {
  const total = customers.length;
  let start = 0;
  const slices = tiers.map(tier => {
    const count = customers.filter(c => c.tier === tier.name).length;
    const share = total ? (count / total) * 100 : 0;
    const slice = { ...tier, count, share, start,
      color: COLORS[tier.name.toLowerCase()] || "#0f766e" };
    start += share;
    return slice;
  });

  return (
    <div className="panel membership-panel">
      <div className="panel-header">
        <h3>Membership tiers</h3>
        <button type="button" className="gauge-manage" onClick={onManage}>Manage →</button>
      </div>

      <svg className="gauge" viewBox="0 0 200 112" role="img"
        aria-label={slices.map(s => `${s.name} ${s.count}`).join(", ")}>
        <path className="track" d="M20 100 A80 80 0 0 1 180 100" />
        {slices.filter(s => s.share > 0).map(s => (
          <path key={s.id} d="M20 100 A80 80 0 0 1 180 100" pathLength="100" stroke={s.color}
            strokeDasharray={`${Math.max(0.5, s.share - 1)} 200`} strokeDashoffset={-s.start}>
            <title>{`${s.name}: ${s.count}`}</title>
          </path>
        ))}
        <text className="gauge-total" x="100" y="88">{total}</text>
        <text x="100" y="104">Active members</text>
      </svg>

      <div className="gauge-legend">
        {slices.map(s => (
          <div key={s.id}>
            <i style={{ background: s.color }} />
            <strong>{s.name}</strong>
            <span>{s.count} · {Math.round(s.share)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
