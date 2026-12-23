import React from "react";
import { Award, Car, Coins, Gem, Layers } from "lucide-react";
import { useApp } from "./context/AppContext";
import { ask, notify } from "./dialog.jsx";

const fmt = n => Number(n).toLocaleString("en-US");
const EMPTY = { customerId: "", vehicleId: "", serviceId: "", notes: "" };

export default function AwardPoints() {
  const { data, awardPoints } = useApp();
  const [form, setForm] = React.useState(EMPTY);
  const set = changes => setForm(f => ({ ...f, ...changes }));

  const customer = data.customers.find(c => c.id === Number(form.customerId));
  const vehicle = data.vehicles.find(v => v.id === Number(form.vehicleId));
  // services made for this vehicle first, then general services
  const services = [
    ...data.packages
      .filter(p => Number(p.vehicleId) === Number(form.vehicleId))
      .map(p => ({ id: p.id, name: `${p.category}: ${p.service}`, points: p.points })),
    ...data.services
  ];
  const service = services.find(s => s.id === Number(form.serviceId));
  const tier = data.tiers.find(t => t.name === customer?.tier);

  const base = Number(service?.points || 0);
  const vx = Number(vehicle?.multiplier || 1);
  const tx = Number(tier?.multiplier || 1);
  const total = Math.round(base * vx * tx);
  const ready = customer && vehicle && service;

  const submit = async e => {
    e.preventDefault();
    if (!ready) return notify("Please select customer, vehicle and service.", "Check this");
    if (!(await ask({ message: `Award ${fmt(total)} points to ${customer.name}?` }))) return;

    const note = form.notes.trim();
    const result = await awardPoints(customer.id, vehicle.id, service.id, note);
    notify(result.message, result.success ? "Done" : "Check this");
    if (result.success) setForm(EMPTY);
  };

  const factors = [
    { label: "Service Base Points", value: fmt(base), icon: Award },
    { label: "Vehicle Multiplier", value: `${vx}x`, icon: Car },
    { label: "Membership Multiplier", value: `${tx}x`, icon: Gem }
  ];

  return (
    <div className="award-page">
      <section className="panel ap-card">
        <CardHead icon={Layers} title="Points Summary" text="Live points calculation" />
        <div className="ap-summary">
          <div className="ap-box">
            <span>Selected Customer</span>
            <strong>{customer?.name || "No customer selected"}</strong>
            <small>{customer ? `${customer.code} · ${customer.tier} · ${fmt(customer.points)} pts` : "Membership tier: —"}</small>
          </div>
          <div className="ap-factors">
            {factors.map(({ label, value, icon: Icon }) => (
              <div key={label}>
                <span><Icon size={13} /> {label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <div className="ap-box ap-total">
            <span>Total Points to Award</span>
            <strong>+{fmt(total)}</strong>
            <small>{customer ? `New balance: ${fmt(Number(customer.points) + total)} pts` : `${fmt(base)} × ${vx} × ${tx}`}</small>
          </div>
        </div>
      </section>

      <form className="panel ap-card" onSubmit={submit}>
        <CardHead icon={Car} title="Service Details" text="Enter customer and completed service information." />
        <div className="ap-fields">
          <div className="form-field">
            <label>Select Customer <span className="req">*</span></label>
            <select required value={form.customerId} onChange={e => set({ customerId: e.target.value })}>
              <option value="">Choose a customer</option>
              {data.customers.map(c => <option key={c.id} value={c.id}>{c.code} - {c.name} - {c.phone}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label>Select Vehicle <span className="req">*</span></label>
            <select required value={form.vehicleId} onChange={e => set({ vehicleId: e.target.value, serviceId: "" })}>
              <option value="">Choose a vehicle</option>
              {data.vehicles.map(v => <option key={v.id} value={v.id}>{v.name} ({v.brand})</option>)}
            </select>
          </div>
          <div className="form-field">
            <label>Completed Service <span className="req">*</span></label>
            <select required value={form.serviceId} onChange={e => set({ serviceId: e.target.value })}>
              <option value="">Choose a service</option>
              {services.map(s => <option key={s.id} value={s.id}>{s.name} - {s.points} base points</option>)}
            </select>
          </div>
        </div>
        <div className="form-field">
          <label>Service Notes / Invoice Reference (Optional)</label>
          <textarea rows="3" placeholder="Enter invoice number or notes" value={form.notes}
            onChange={e => set({ notes: e.target.value })} />
        </div>
        <div className="ap-footer">
          <p>Points update automatically after you select all required fields.</p>
          <button type="button" className="cancel-btn" onClick={() => setForm(EMPTY)}>Reset</button>
          <button type="submit" className="primary-btn" disabled={!ready}>
            <Coins size={15} /> Award {fmt(total)} Points
          </button>
        </div>
      </form>

      <Performance transactions={data.transactions} />
    </div>
  );
}

function CardHead({ icon: Icon, title, text }) {
  return (
    <div className="ap-head">
      <i><Icon size={17} /></i>
      <div><h3>{title}</h3><p>{text}</p></div>
    </div>
  );
}

// real figures from the saved transactions
function Performance({ transactions }) {
  const [days, setDays] = React.useState(30);
  const dates = Array.from({ length: days }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (days - 1 - i));
    return d.toISOString().slice(0, 10);
  });
  const awards = transactions.filter(t => Number(t.points) > 0 && dates.includes(t.date));

  const sumBy = key => awards.reduce((all, t) => {
    all[key(t)] = (all[key(t)] || 0) + Number(t.points);
    return all;
  }, {});
  const daily = sumBy(t => t.date);
  const values = dates.map(d => daily[d] || 0);
  const max = Math.max(1, ...values);
  const line = values.map((v, i) => `${10 + (i / (days - 1)) * 580},${130 - (v / max) * 115}`).join(" ");

  const top = Object.entries(sumBy(t => t.description.split(" - ")[0]))
    .sort((a, b) => b[1] - a[1]).slice(0, 4);
  const visits = awards.reduce((all, t) => ({ ...all, [t.customer]: (all[t.customer] || 0) + 1 }), {});

  const stats = [
    ["Points awarded", values.reduce((a, b) => a + b, 0)],
    ["Completed services", awards.length],
    ["Returning customers", Object.values(visits).filter(n => n > 1).length]
  ];

  return (
    <section>
      <div className="ap-insight-head">
        <div><h3>Loyalty Performance</h3><p>Last {days} days</p></div>
        <div className="ap-tabs">
          {[[7, "Weekly"], [30, "Monthly"]].map(([n, label]) => (
            <button key={n} type="button" className={days === n ? "selected" : ""} onClick={() => setDays(n)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="ap-stats">
        {stats.map(([label, value]) => (
          <div className="panel" key={label}><span>{label}</span><strong>{fmt(value)}</strong></div>
        ))}
      </div>

      <div className="ap-charts">
        <div className="panel ap-card">
          <h3>Points awarding trend</h3>
          <svg className="ap-trend" viewBox="0 0 600 150" role="img" aria-label={`Daily points, highest ${fmt(max)}`}>
            <polygon points={`10,130 ${line} 590,130`} />
            <polyline points={line} />
            <text x="10" y="146">{dates[0]}</text>
            <text x="590" y="146" textAnchor="end">{dates[days - 1]}</text>
          </svg>
        </div>
        <div className="panel ap-card">
          <h3>Top services</h3>
          {top.map(([name, points]) => (
            <div className="ap-top" key={name}>
              <span>{name}</span><strong>{fmt(points)} pts</strong>
              <i style={{ width: `${(points / top[0][1]) * 100}%` }} />
            </div>
          ))}
          {!top.length && <p className="ap-empty">No services in this period.</p>}
        </div>
      </div>
    </section>
  );
}
