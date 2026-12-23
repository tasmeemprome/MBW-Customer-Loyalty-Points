
import { useApp, formatCode } from "./context/AppContext";
import Login from "./Login.jsx";
import PasswordInput from "./PasswordInput.jsx";
import AwardPoints from "./AwardPoints.jsx";
import { NetMovement, TierGauge } from "./DashboardCharts.jsx";
import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  useLocation,
  useNavigate
} from "react-router-dom";


import {
  Upload,
  LayoutDashboard,
  Settings,
  Award,
  Users,
  Car,
  Medal,
  History,
  Receipt,
  Shield,
  Download,
  Plus,
  Store,
  Coins,
  Gift,
  ChevronRight,
  LogOut,
  Zap,
  Pencil,
  Trash2,
  X,
  Search,
  Check,
  Settings2,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  Sun,
  Moon,
  Monitor,
  Gem,
  ReceiptText
} from "lucide-react";


import "./App.css";
import { api, saveShared, signOut } from "./context/AppContext";
import { ask, notify, DialogHost } from "./dialog.jsx";

// SIDEBAR MENU DATA

const operations = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Point Configuration", path: "/point-configuration", icon: Settings },
  { name: "Award Points", path: "/award-points", icon: Award }
];

const directory = [
  { name: "Customers", path: "/customers", icon: Users },
  { name: "Vehicles & Services", path: "/vehicles-services", icon: Car },
  { name: "Membership Tiers", path: "/membership-tiers", icon: Medal }
];

const system = [
  { name: "Redemption & Expiry", path: "/redemption-expiry", icon: History },
  { name: "Transactions", path: "/transactions", icon: Receipt },
  { name: "Users & Settings", path: "/users-settings", icon: Shield }
];

// SIDEBAR COMPONENT

function Sidebar({ user, onLogout }) {
  return (
    <aside className="sidebar">

      <div className="brand">
        <div className="brand-icon">
          <Store size={21} />
        </div>

        <div>
          <h3>Multibrand</h3>
          <span>Workshop Loyalty</span>
        </div>
      </div>

      <div className="authorized">
        <span className="green-dot"></span>
        Authorized BYD 2S · Dhaka
      </div>

      <div className="menu-section">
        <p className="menu-heading">OPERATIONS</p>

        {operations.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              to={item.path}
              key={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                `menu-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={15} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </div>

      <div className="menu-section">
        <p className="menu-heading">DIRECTORY</p>

        {directory.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              to={item.path}
              key={item.path}
              className={({ isActive }) =>
                `menu-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={15} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </div>

      <div className="menu-section">
        <p className="menu-heading">LEDGER & SYSTEM</p>

        {system.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              to={item.path}
              key={item.path}
              className={({ isActive }) =>
                `menu-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={15} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </div>

      <div className="sidebar-user">
        <div className="avatar">{user.name.split(" ").map(w => w[0]).join("").slice(0, 2)}</div>

        <div className="user-info">
          <strong>{user.name}</strong>
          <small>{user.role}</small>
        </div>

        <button type="button" className="logout-btn" title="Log out" aria-label="Log out" onClick={onLogout}>
          <LogOut size={15} />
        </button>
      </div>

    </aside>
  );
}

// PAGE TITLE

const pageTitles = {
  "/": "Loyalty Operations Dashboard",
  "/point-configuration": "Point Configuration",
  "/award-points": "Award Points",
  "/customers": "Customers",
  "/vehicles-services": "Vehicles & Services",
  "/membership-tiers": "Membership Tiers",
  "/redemption-expiry": "Redemption & Expiry",
  "/transactions": "Transactions",
  "/users-settings": "Users & Settings"
};

// STATUS (3 options)

const STATUSES = ["Active", "Inactive", "Pause"];
const normalizeStatus = s => (s === "Paused" ? "Pause" : s);
const nextStatus = s =>
  STATUSES[(STATUSES.indexOf(normalizeStatus(s)) + 1) % STATUSES.length];
const statusClass = s => `status-${normalizeStatus(s).toLowerCase()}`;

const DEFAULT_USERS = [
  { id: 1, name: "Tariqul Islam", username: "@admin", email: "tariqul@mbw.com", role: "Admin", status: "Active" },
  { id: 2, name: "Nadia Rahman", username: "@advisor", email: "nadia@mbw.com", role: "Service Advisor", status: "Active" },
  { id: 3, name: "Kammrul Hasan", username: "@auditor", email: "kammrul@mbw.com", role: "Auditor", status: "Active" }
];

const DEFAULT_REWARDS = [
  { id: 1, name: "Service Discount", points: 1000, status: "Active" },
  { id: 2, name: "Free Car Wash", points: 2000, status: "Active" },
  { id: 3, name: "Oil Change Voucher", points: 3500, status: "Active" }
];

const loadList = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    const list = saved ? JSON.parse(saved) : fallback;
    return list.map(x => ({ ...x, status: normalizeStatus(x.status) }));
  } catch {
    return fallback;
  }
};

// LOGIN USERS (demo only: passwords are stored in this browser)
const loadUsers = () =>
  loadList("mbw-system-users", DEFAULT_USERS).map(u => ({
    ...u,
    password: ""
  }));
const DEFAULT_ROLES = ["Admin", "Service Advisor", "Auditor"];

// EXPORT

function getReport(path, data) {
  switch (path) {
    case "/point-configuration":
      return {
        title: "Point Rules", file: "point-rules",
        head: ["Rule Name", "Applies To", "Base Points", "Multiplier", "Final Points", "Status"],
        rows: data.rules.map(r => [r.name, r.type, r.points, r.multiplier,
          Math.round(r.points * r.multiplier), normalizeStatus(r.status)])
      };
    case "/customers":
      return {
        title: "Customers", file: "customers",
        head: ["Customer ID", "Name", "Phone", "Member Since", "Tier", "Points"],
        rows: data.customers.map(c => [c.code, c.name, c.phone, c.since, c.tier, c.points])
      };
    case "/vehicles-services":
      return {
        title: "Vehicles & Services", file: "vehicles-services",
        head: ["Type", "Name", "Brand", "Model", "Multiplier", "Base Points"],
        rows: [
          ...data.vehicles.map(v => ["Vehicle", v.name, v.brand, v.model, v.multiplier, ""]),
          ...data.services.map(s => ["Service", s.name, "", "", "", s.points])
        ]
      };
    case "/membership-tiers":
      return {
        title: "Membership Tiers", file: "membership-tiers",
        head: ["Tier", "Minimum Points", "Multiplier", "Benefits"],
        rows: data.tiers.map(t => [t.name, t.minPoints, t.multiplier, t.benefits])
      };
    case "/redemption-expiry":
      return {
        title: "Redemption Catalog", file: "rewards",
        head: ["Reward Name", "Points Required", "Status"],
        rows: loadList("mbw-rewards", DEFAULT_REWARDS).map(r => [r.name, r.points, r.status])
      };
    case "/users-settings":
      return {
        title: "Users & Roles", file: "users",
        head: ["Name", "Username", "Email", "Role", "Status"],
        rows: loadList("mbw-system-users", DEFAULT_USERS)
          .map(u => [u.name, u.username, u.email, u.role, u.status])
      };
    default:
      return {
        title: "Transactions Ledger", file: "transactions-ledger",
        head: ["TX ID", "Date", "Customer", "Type", "Description", "Points"],
        rows: data.transactions.map(t => [t.id, t.date, t.customer,
          Number(t.points) < 0 ? "Redeemed" : "Earned", t.description, t.points])
      };
  }
}

function downloadCsv({ file, head, rows }) {
  const cell = value => {
    let text = String(value ?? "");
    // stop Excel from running typed text as a formula
    if (typeof value === "string" && /^[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const csv = [head, ...rows].map(r => r.map(cell).join(",")).join("\r\n");
  // BOM so that Excel shows Bangla text correctly
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${file}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function printReport({ title, head, rows }) {
  const esc = v => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const win = window.open("", "_blank");
  if (!win) {
    notify("Please allow pop-ups to export PDF.", "Check this");
    return;
  }
  win.document.write(`<!doctype html><html><head><meta charset="utf-8">
<title>${esc(title)}</title><style>
body{font-family:Arial,sans-serif;font-size:12px;margin:24px;color:#111}
h1{font-size:16px;margin:0}p{font-size:10px;color:#555}
table{width:100%;border-collapse:collapse}
th,td{border:1px solid #ccc;padding:6px 8px;text-align:left;font-size:10px}
th{background:#f1f5f9}
</style></head><body>
<h1>Multibrand Workshop - ${esc(title)}</h1>
<p>Generated: ${new Date().toLocaleString("en-GB")} | Total records: ${rows.length}</p>
<table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead>
<tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody>
</table></body></html>`);
  win.document.close();
  win.focus();
  win.print();
}

function ExportButton() {
  const { pathname } = useLocation();
  const { data } = useApp();
  const [open, setOpen] = React.useState(false);

  const run = async action => {
    setOpen(false);
    const source = pathname === "/transactions"
      ? { ...data, transactions: (await api("/api/transactions?all=1")).data }
      : data;
    action(getReport(pathname, source));
  };

  return (
    <div
      className="export-menu"
      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button type="button" className="export-btn" onClick={() => setOpen(!open)}>
        <Download size={14} />
        Export
        <ChevronDown size={13} />
      </button>

      {open && (
        <div className="export-list">
          <button type="button" onClick={() => run(downloadCsv)}>
            <FileSpreadsheet size={14} /> Excel (CSV)
          </button>
          <button type="button" onClick={() => run(printReport)}>
            <FileText size={14} /> PDF / Print
          </button>
        </div>
      )}
    </div>
  );
}

// MAIN HEADER
const pageIcons = {
  "/": LayoutDashboard,
  "/point-configuration": Settings,
  "/award-points": Award,
  "/customers": Users,
  "/vehicles-services": Car,
  "/membership-tiers": Gem,
  "/redemption-expiry": History,
  "/transactions": ReceiptText,
  "/users-settings": Shield,
};

const pageSubtitles = {
  "/": "Live overview of points issued, redemptions, and Tejgaon bay activity",
  "/point-configuration": "Manage earning rules, bonus points and vehicle multipliers",
  "/award-points": "Complete a workshop service and award loyalty points",
  "/customers": "Manage customer profiles and loyalty membership",
  "/vehicles-services": "Manage vehicles, services and point values",
  "/membership-tiers": "Configure loyalty levels, qualifying points and incentives",
  "/redemption-expiry": "Manage redemption rewards and points expiry policy",
  "/transactions": "Inspect all loyalty point transactions and audit activity",
  "/users-settings": "Control staff roles and loyalty program settings"
};

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor }
];

function ThemeSwitch({ theme, onChange }) {
  return (
    <div className="theme-switch" role="group" aria-label="Theme">
      {THEMES.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          className={theme === value ? "selected" : ""}
          aria-pressed={theme === value}
          aria-label={`${label} theme`}
          title={`${label} theme`}
          onClick={() => onChange(value)}
        >
          <Icon size={15} />
        </button>
      ))}
    </div>
  );
}

function Header({ theme, onThemeChange }) {
  const location = useLocation();
  const navigate = useNavigate();

  const isTransactions = location.pathname === "/transactions";

  const title = isTransactions
    ? "Transactions & Audit Ledger"
    : pageTitles[location.pathname] || "Dashboard";

  return (
    <header className="topbar">
      <div className="page-heading">
        <i className="heading-icon">
          {React.createElement(pageIcons[location.pathname] || LayoutDashboard, { size: 20 })}
        </i>
        <div>
        <h1>{title}</h1>
        <p>{pageSubtitles[location.pathname]}</p>
      </div>
      </div>

      <div className="header-actions">
        <ThemeSwitch theme={theme} onChange={onThemeChange} />

        <ExportButton />

        <button
          className="primary-btn"
          onClick={() => navigate(isTransactions ? "/award-points" : "/award-points")}
        >
          <Plus size={15} />
          {isTransactions ? "Manual Adjust" : "Award Points"}
        </button>
      </div>
    </header>
  );
}

// DASHBOARD PAGE


function Dashboard() {
  const { data } = useApp();
  const navigate = useNavigate();


  const totalIssued = data.totals?.earned || 0;
  const totalRedeemed = data.totals?.redeemed || 0;

  const activeRules = data.rules.filter(
    rule => rule.status === "Active"
  ).length;

  const activities = data.transactions.slice(0, 5);

  const formatNumber = value =>
    Number(value).toLocaleString("en-US");

  return (
    <>
      {/* STATISTICS */}

      <section className="stats-grid">

        <div className="stat-card">
          <div className="stat-heading">
            TOTAL POINTS ISSUED
            <Coins size={16} className="gold-icon" />
          </div>
          <h2>{formatNumber(totalIssued)}</h2>
          <span className="stat-growth">Lifetime awarded points</span>
        </div>

        <div className="stat-card">
          <div className="stat-heading">
            ACTIVE MEMBERS
            <Users size={16} className="teal-icon" />
          </div>
          <h2>{formatNumber(data.customers.length)}</h2>
          <span>Across {data.tiers.length} loyalty tiers</span>
        </div>

        <div className="stat-card">
          <div className="stat-heading">
            POINTS REDEEMED
            <Gift size={16} className="orange-icon" />
          </div>
          <h2>{formatNumber(totalRedeemed)}</h2>
          <span>Lifetime redeemed points</span>
        </div>

        <div className="stat-card">
          <div className="stat-heading">
            ACTIVE POINT RULES
            <Zap size={16} className="teal-icon" />
          </div>
          <h2>{activeRules} / {data.rules.length}</h2>
          <button
            className="configure-text"
            onClick={() => navigate("/point-configuration")}
          >
            Configure rules →
          </button>
        </div>

      </section>

      {/* CHART AND MEMBERSHIP */}

      <section className="middle-grid">

        <NetMovement transactions={data.transactions} />

        <TierGauge
          tiers={data.tiers}
          customers={data.customers}
          onManage={() => navigate("/membership-tiers")}
        />
      </section>

      {/* RECENT ACTIVITY */}

      <section className="panel activity-panel">

        <div className="panel-header">
          <div>
            <h3>Recent Point Activity</h3>
            <p>Latest awards, redemptions and adjustments</p>
          </div>

          <button
            className="ledger-link"
            onClick={() => navigate("/transactions")}
          >
            View full ledger →
          </button>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>TX ID</th>
                <th>Customer</th>
                <th>Description</th>
                <th>Points</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {activities.length === 0 ? (
                <tr>
                  <td colSpan="5">No transactions available.</td>
                </tr>
              ) : (
                activities.map(activity => (
                  <tr key={activity.id}>
                    <td>{activity.id}</td>
                    <td className="customer-name">
                      {activity.customer}
                    </td>
                    <td>{activity.description}</td>
                    <td className={
                      activity.points >= 0 ? "positive" : "negative"
                    }>
                      {activity.points >= 0 ? "+" : ""}
                      {formatNumber(activity.points)} pts
                    </td>
                    <td>{activity.date}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </section>
    </>
  );
}

function PointConfiguration() {
  const { data, addRule, updateRule, deleteRule } = useApp();

  const [filter, setFilter] = React.useState("All");
  const [search, setSearch] = React.useState("");
  const [showForm, setShowForm] = React.useState(false);
  const [editingId, setEditingId] = React.useState(null);

  const emptyForm = {
    name: "",
    type: "Service",
    points: "",
    multiplier: "1",
    status: "Active"
  };

  const [form, setForm] = React.useState(emptyForm);

  const filteredRules = data.rules.filter(rule => {
    const matchesFilter =
      filter === "All" || rule.type === filter;

    const matchesSearch =
      rule.name.toLowerCase().includes(search.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = rule => {
    setEditingId(rule.id);
    setForm({
      name: rule.name,
      type: rule.type,
      points: String(rule.points),
      multiplier: String(rule.multiplier),
      status: normalizeStatus(rule.status)
    });
    setShowForm(true);
  };

  const handleSubmit = async event => {
    event.preventDefault();

    const points = Number(form.points);
    const multiplier = Number(form.multiplier);

    if (
      !form.name.trim() ||
      !Number.isFinite(points) ||
      points <= 0 ||
      !Number.isFinite(multiplier) ||
      multiplier <= 0
    ) {
      notify("Please enter valid rule information.", "Check this");
      return;
    }

    const ruleData = {
      ...form,
      name: form.name.trim(),
      points,
      multiplier
    };

    if (!(await ask({ message: "Are you sure you want to save this point rule?" }))) return;

    if (editingId !== null) {
      updateRule(editingId, ruleData);
      notify("Point rule updated.");
    } else {
      addRule(ruleData);
      notify("New point rule added.");
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleDelete = async id => {
    const confirmed = await ask({
      message: "Are you sure you want to delete this point rule?",
      ok: "Delete", danger: true
    });

    if (confirmed) {
      deleteRule(id);
    }
  };

  const toggleStatus = async rule => {
    if (!(await ask({ message: `Change status to ${nextStatus(rule.status)}?` }))) return;

    updateRule(rule.id, {
      status: nextStatus(rule.status)
    });
  };

  return (
    <div className="rules-page">

      {/* PAGE HEADER */}

      <div className="rules-toolbar">

        <div>
          <h2>Dynamic Point Configuration</h2>
          <p>
            Manage earning rules, bonus points and vehicle multipliers.
          </p>
        </div>

        <button
          className="primary-btn"
          onClick={openAddForm}
        >
          <Plus size={15} />
          Add Rule
        </button>

      </div>

      {/* FILTERS */}

      <div className="rules-controls">

        <div className="filter-tabs">
          {["All", "Vehicle", "Service", "Bonus"].map(item => (
            <button
              key={item}
              className={filter === item ? "filter-active" : ""}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="rule-search">
          <Search size={15} />
          <input
            type="text"
            placeholder="Search rules..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <span className="rule-count">
          Showing {filteredRules.length} of {data.rules.length} rules
        </span>

      </div>

      {/* RULE TABLE */}

      <div className="panel rules-table-panel">

        <div className="table-wrapper">
          <table className="rules-table">

            <thead>
              <tr>
                <th>Rule Name</th>
                <th>Applies To</th>
                <th>Base Points</th>
                <th>Multiplier</th>
                <th>Final Points</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {filteredRules.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty-table">
                    No point rules found.
                  </td>
                </tr>
              ) : (

                filteredRules.map(rule => (
                  <tr key={rule.id}>

                    <td className="rule-name">
                      {rule.name}
                    </td>

                    <td>{rule.type}</td>

                    <td>{Number(rule.points).toLocaleString()}</td>

                    <td>{Number(rule.multiplier).toFixed(2)}x</td>

                    <td className="final-points">
                      {Math.round(
                        Number(rule.points) *
                        Number(rule.multiplier)
                      ).toLocaleString()} pts
                    </td>

                    <td>
                      <button
                        className={`status-badge ${statusClass(rule.status)}`}
                        title="Click to change status"
                        onClick={() => toggleStatus(rule)}
                      >
                        {normalizeStatus(rule.status)}
                      </button>
                    </td>

                    <td>
                      <div className="rule-actions">

                        <button
                          className="edit-action"
                          title="Edit rule"
                          onClick={() => openEditForm(rule)}
                        >
                          <Pencil size={14} />
                        </button>

                        <button
                          className="delete-action"
                          title="Delete rule"
                          onClick={() => handleDelete(rule.id)}
                        >
                          <Trash2 size={14} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))

              )}

            </tbody>

          </table>
        </div>

      </div>

      {/* ADD / EDIT FORM */}

      {showForm && (

        <div className="modal-overlay">

          <div className="rule-modal">

            <div className="modal-header">

              <div>
                <h3>
                  {editingId !== null
                    ? "Edit Point Rule"
                    : "Add New Point Rule"}
                </h3>

                <p>
                  Enter the details of your loyalty earning rule.
                </p>
              </div>

              <button
                className="close-modal"
                onClick={() => setShowForm(false)}
              >
                <X size={19} />
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              <div className="form-field">
                <label>Rule Name <span className="req">*</span></label>

                <input
                  type="text"
                  placeholder="Enter rule name"
                  value={form.name}
                  onChange={e =>
                    setForm({ ...form, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-row">

                <div className="form-field">
                  <label>Rule Type <span className="req">*</span></label>

                  <select
                    value={form.type}
                    onChange={e =>
                      setForm({ ...form, type: e.target.value })
                    }
                  >
                    <option value="Vehicle">Vehicle</option>
                    <option value="Service">Service</option>
                    <option value="Bonus">Bonus</option>
                  </select>
                </div>

                <div className="form-field">
                  <label>Status</label>

                  <select
                    value={form.status}
                    onChange={e =>
                      setForm({ ...form, status: e.target.value })
                    }
                  >
                    {STATUSES.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

              </div>

              <div className="form-row">

                <div className="form-field">
                  <label>Base Points <span className="req">*</span></label>

                  <input
                    type="number"
                    min="1"
                    step="1"
                    placeholder="e.g. 300"
                    value={form.points}
                    onChange={e =>
                      setForm({ ...form, points: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Multiplier <span className="req">*</span></label>

                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="e.g. 1.5"
                    value={form.multiplier}
                    onChange={e =>
                      setForm({ ...form, multiplier: e.target.value })
                    }
                    required
                  />
                </div>

              </div>

              <div className="calculation-preview">
                <span>Calculated Points</span>

                <strong>
                  {form.points && form.multiplier &&
                  Number(form.points) > 0 &&
                  Number(form.multiplier) > 0
                    ? Math.round(
                        Number(form.points) *
                        Number(form.multiplier)
                      ).toLocaleString() + " pts"
                    : "0 pts"}
                </strong>
              </div>

              <div className="modal-actions">

                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                >
                  <Check size={15} />
                  {editingId !== null ? "Save Changes" : "Create Rule"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

// Silver, Gold, Platinum, Diamond have own colours; other tiers use teal
const tierClass = name => `tier-card-${name.trim().toLowerCase()}`;

const tiltCard = e => {
  const card = e.currentTarget;
  const box = card.getBoundingClientRect();
  const x = (e.clientX - box.left) / box.width;
  const y = (e.clientY - box.top) / box.height;
  card.style.setProperty("--rx", `${(0.5 - y) * 10}deg`);
  card.style.setProperty("--ry", `${(x - 0.5) * 10}deg`);
  card.style.setProperty("--mx", `${x * 100}%`);
  card.style.setProperty("--my", `${y * 100}%`);
};

const resetTilt = e => {
  e.currentTarget.style.setProperty("--rx", "0deg");
  e.currentTarget.style.setProperty("--ry", "0deg");
};

function MembershipTiers() {
  const { data, setData, addTier, updateTier } = useApp();

  const deleteTier = async tier => {
    if (data.tiers.length === 1) return notify("At least one tier is required.", "Check this");
    if (!(await ask({ message: `Delete the tier "${tier.name}"? Its customers move to another tier.` }))) return;
    setData(d => {
      const tiers = d.tiers.filter(t => t.id !== tier.id);
      const sorted = [...tiers].sort((a, b) => b.minPoints - a.minPoints);
      const fit = points => (sorted.find(t => points >= t.minPoints) || sorted[sorted.length - 1]).name;
      return { ...d, tiers, customers: d.customers.map(c => c.tier === tier.name ? { ...c, tier: fit(c.points) } : c) };
    });
  };

  const [showForm, setShowForm] = React.useState(false);
  const [editingId, setEditingId] = React.useState(null);

  const emptyForm = {
    name: "",
    minPoints: "",
    multiplier: "1",
    benefits: ""
  };

  const [form, setForm] = React.useState(emptyForm);

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (tier) => {
    setEditingId(tier.id);
    setForm({
      name: tier.name,
      minPoints: String(tier.minPoints ?? tier.pointsRequired ?? 0),
      multiplier: String(tier.multiplier ?? 1),
      benefits: tier.benefits || ""
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const minPoints = Number(form.minPoints);
    const multiplier = Number(form.multiplier);

    if (
      !form.name.trim() ||
      !Number.isFinite(minPoints) ||
      minPoints < 0 ||
      !Number.isFinite(multiplier) ||
      multiplier <= 0
    ) {
      notify("Please enter valid membership information.", "Check this");
      return;
    }

    const tierData = {
      name: form.name.trim(),
      minPoints,
      multiplier,
      benefits: form.benefits.trim()
    };

    const duplicate = data.tiers.some(
      t => t.id !== editingId &&
        t.name.toLowerCase() === tierData.name.toLowerCase()
    );
    if (duplicate) {
      notify("A tier with this name already exists.", "Check this");
      return;
    }

    if (!(await ask({ message: "Are you sure you want to save this tier?" }))) return;

    if (editingId !== null) {
      const oldName = data.tiers.find(t => t.id === editingId)?.name;
      updateTier(editingId, tierData);
      setData(prev => ({
        ...prev,
        customers: prev.customers.map(c =>
          c.tier === oldName ? { ...c, tier: tierData.name } : c
        )
      }));
    } else {
      addTier(tierData);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  return (
    <div className="membership-page">

      <div className="membership-toolbar">
        <div>
          <h2>Membership Tier Management</h2>
          <p>
            Configure loyalty levels, qualifying points and member incentives.
          </p>
        </div>

        <div className="membership-header-actions">
          <button className="primary-btn" onClick={openAddForm}>
            <Plus size={14} />
            Add Tier
          </button>
        </div>
      </div>

      <div className="membership-tiers-grid">

        {[...data.tiers]
          .sort((a, b) => Number(a.minPoints) - Number(b.minPoints))
          .map((tier, index) => (
          <div
            className="tier-pop"
            key={tier.id}
            style={{ "--i": index }}
          >
          <div
            className={`panel membership-tier-card ${tierClass(tier.name)}`}
            onMouseMove={tiltCard}
            onMouseLeave={resetTilt}
          >

            <div className="membership-tier-heading">
              <h3>{tier.name} Tier</h3>

              <span className="membership-multiplier">
                {Number(tier.multiplier ?? 1).toFixed(1)}x
              </span>
            </div>

            <div className="membership-min-points">
              {Number(
                tier.minPoints ?? tier.pointsRequired ?? 0
              ).toLocaleString()} pts
            </div>

            <p className="membership-benefits">
              {tier.benefits || "Standard membership benefits and exclusive loyalty incentives."}
            </p>

            <div className="membership-card-footer">
              <span>Incentives</span>

              <button
                className="membership-edit-btn"
                onClick={() => openEditForm(tier)}
              >
                Edit Tier
              </button>

              <span className="rule-actions">
                <button type="button" className="delete-action" title="Delete tier"
                  onClick={() => deleteTier(tier)}><Trash2 size={14} /></button>
              </span>
            </div>

          </div>
          </div>
        ))}

      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="rule-modal">

            <div className="modal-header">
              <div>
                <h3>
                  {editingId !== null ? "Edit Membership Tier" : "Add New Tier"}
                </h3>
                <p>Configure tier requirements and member benefits.</p>
              </div>

              <button
                className="close-modal"
                onClick={() => setShowForm(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="form-field">
                <label>Tier Name <span className="req">*</span></label>
                <input
                  type="text"
                  placeholder="e.g. Diamond"
                  value={form.name}
                  onChange={e =>
                    setForm({ ...form, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-row">

                <div className="form-field">
                  <label>Minimum Points <span className="req">*</span></label>
                  <input
                    type="number"
                    min="0"
                    value={form.minPoints}
                    onChange={e =>
                      setForm({ ...form, minPoints: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Points Multiplier <span className="req">*</span></label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={form.multiplier}
                    onChange={e =>
                      setForm({ ...form, multiplier: e.target.value })
                    }
                    required
                  />
                </div>

              </div>

              <div className="form-field">
                <label>Member Benefits</label>
                <textarea
                  rows="3"
                  placeholder="Describe membership benefits..."
                  value={form.benefits}
                  onChange={e =>
                    setForm({ ...form, benefits: e.target.value })
                  }
                />
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-btn">
                  <Check size={14} />
                  {editingId !== null ? "Save Changes" : "Create Tier"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

function ImportCustomers() {
  const upload = async e => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file || !(await ask({ message: `Import customers from ${file.name}?` }))) return;
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/import", {
      method: "POST",
      headers: { Accept: "application/json", Authorization: `Bearer ${sessionStorage.getItem("mbw-token")}` },
      body
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) return notify(out.message || "Import failed.", "Check this");
    await notify(`${out.count} customers imported.`, "Done");
    location.reload();
  };

  return (
    <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginBottom: 14 }}>
      <a className="cancel-btn" href="/customers-template.csv" download
        style={{ display: "inline-flex", alignItems: "center", gap: 6, textDecoration: "none" }}>
        <Download size={14} /> Sample File
      </a>
      <label className="primary-btn" style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
        <Upload size={14} /> Import CSV
        <input type="file" accept=".csv" hidden onChange={upload} />
      </label>
    </div>
  );
}

function Customers() {
  const { data, addCustomer, updateCustomer, deleteCustomer } = useApp();

  const [search, setSearch] = React.useState("");
  const [tierFilter, setTierFilter] = React.useState("All");
  const [showModal, setShowModal] = React.useState(false);
  const [editingId, setEditingId] = React.useState(null);

  const nextCode = () => {
    const used = [...(data.usedCodes || []), ...data.customers.map(c => c.code)];
    const max = Math.max(0, ...used.map(c => Number(String(c).replace(/\D/g, "")) || 0));
    return formatCode(max + 1);
  };

  const emptyForm = {
    code: "",
    since: new Date().toISOString().slice(0, 10),
    name: "",
    phone: "",
    tier: "Silver",
    points: 0
  };

  const [form, setForm] = React.useState(emptyForm);

  const [page, setPage] = React.useState(1);
  const filteredCustomers = data.customers.filter(customer => {
    const matchesSearch =
      customer.name.toLowerCase().includes(search.toLowerCase()) ||
      customer.phone.includes(search) ||
      customer.code.toLowerCase().includes(search.toLowerCase());

    const matchesTier =
      tierFilter === "All" || customer.tier === tierFilter;

    return matchesSearch && matchesTier;
  });

  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...emptyForm, code: nextCode() });
    setShowModal(true);
  };

  const openEditModal = (customer) => {
    setEditingId(customer.id);
    setForm({
      code: customer.code,
      since: customer.since,
      name: customer.name,
      phone: customer.phone,
      tier: customer.tier,
      points: customer.points
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim() || !form.phone.trim()) {
      notify("Please enter customer name and phone.", "Check this");
      return;
    }

    const code = form.code.trim().toUpperCase();
    const current = data.customers.find(c => c.id === editingId)?.code;
    if (code !== current &&
        (data.customers.some(c => c.code === code) || (data.usedCodes || []).includes(code))) {
      notify(`Customer ID ${code} already exists. Use another ID.`, "ID already exists");
      return;
    }
    const digits = v => String(v).replace(/\D/g, "");
    const samePhone = data.customers.find(c => c.id !== editingId && digits(c.phone) === digits(form.phone));
    if (samePhone) {
      notify(`Phone number ${form.phone.trim()} already exists for ${samePhone.name} (${samePhone.code}).`, "Phone already exists");
      return;
    }
    if (!(await ask({ message: "Are you sure you want to save this customer?" }))) return;

    if (editingId) {
      updateCustomer(editingId, {
        ...form,
        code,
        points: Number(form.points)
      });
    } else {
      addCustomer({
        ...form,
        code,
        points: Number(form.points)
      });
    }

    setShowModal(false);
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleDelete = async (id, name) => {
    if (await ask({ message: `Are you sure you want to delete ${name}?`, ok: "Delete", danger: true })) {
      deleteCustomer(id);
    }
  };

  const lastPage = Math.max(1, Math.ceil(filteredCustomers.length / 50));
  const current = Math.min(page, lastPage);

  return (
    <div className="customers-page">

      <ImportCustomers />

      <div className="customers-toolbar">
        <div>
          <h2>Customer Management</h2>
          <p>Manage customer profiles and loyalty membership.</p>
        </div>

        <button className="primary-btn" onClick={openAddModal}>
          <Plus size={14} />
          Add Customer
        </button>
      </div>

      <div className="customers-controls">
        <div className="customer-search">
          <Search size={15} />
          <input
            type="text"
            placeholder="Search ID, name or phone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <select
          value={tierFilter}
          onChange={e => setTierFilter(e.target.value)}
        >
          <option value="All">All Membership Tiers</option>
          {data.tiers.map(tier => (
            <option key={tier.id} value={tier.name}>{tier.name}</option>
          ))}
        </select>
      </div>

      <div className="panel customers-table-panel">
        <div className="customers-table-heading">
          <div>
            <h3>All Customers</h3>
            <p>{filteredCustomers.length} customers found</p>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="customers-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone Number</th>
                <th>Member Since</th>
                <th>Membership Tier</th>
                <th>Points Balance</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredCustomers.slice((current - 1) * 50, current * 50).map(customer => (
                <tr key={customer.id}>
                  <td>
                    <div className="customer-table-name">
                      <div className="customer-avatar">
                        {customer.name.charAt(0).toUpperCase()}
                      </div>
                      <strong>{customer.name}</strong>
                      <small className="customer-code">{customer.code}</small>
                    </div>
                  </td>

                  <td>{customer.phone}</td>
                  <td>{customer.since || "Not set"}</td>

                  <td>
                    <span className={`customer-tier tier-${customer.tier.toLowerCase()}`}>
                      {customer.tier}
                    </span>
                  </td>

                  <td>
                    <strong className="customer-points">
                      {Number(customer.points).toLocaleString()} pts
                    </strong>
                  </td>

                  <td>
                    <div className="customer-actions">
                      <button
                        className="edit-action"
                        title="Edit customer"
                        onClick={() => openEditModal(customer)}
                      >
                        <Pencil size={14} />
                      </button>

                      <button
                        className="delete-action"
                        title="Delete customer"
                        onClick={() => handleDelete(customer.id, customer.name)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredCustomers.length === 0 && (
                <tr>
                  <td colSpan="6" className="empty-table">
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <Pager page={current} last={lastPage} onPage={setPage} />
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="rule-modal customer-modal">

            <div className="modal-header">
              <div>
                <h3>{editingId ? "Edit Customer" : "Add New Customer"}</h3>
                <p>Enter customer information below.</p>
              </div>

              <button
                className="close-modal"
                onClick={() => setShowModal(false)}
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="form-row">
                <div className="form-field">
                  <label>Customer ID <span className="req">*</span></label>
                  <input required value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Member Since <span className="req">*</span></label>
                  <input required type="date" value={form.since} onChange={e => setForm({ ...form, since: e.target.value })} />
                </div>
              </div>

              <div className="form-field">
                <label>Customer Name <span className="req">*</span></label>
                <input
                  type="text"
                  placeholder="Enter full name"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-field">
                <label>Phone Number <span className="req">*</span></label>
                <input
                  type="tel"
                  placeholder="Enter phone number"
                  value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Membership Tier</label>
                  <select
                    value={form.tier}
                    onChange={e => setForm({ ...form, tier: e.target.value })}
                  >
                    {data.tiers.map(tier => (
                      <option key={tier.id} value={tier.name}>
                        {tier.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label>Points Balance</label>
                  <input
                    type="number"
                    min="0"
                    value={form.points}
                    onChange={e => setForm({ ...form, points: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-btn">
                  <Check size={14} />
                  {editingId ? "Save Changes" : "Add Customer"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

function ServicePackages() {
  const { data, setData } = useApp();
  const empty = { vehicleId: "", category: "", service: "", points: "" };
  const [form, setForm] = React.useState(empty);
  const field = key => ({
    required: true,
    value: form[key],
    onChange: e => setForm({ ...form, [key]: e.target.value })
  });
  const save = packages => setData(prev => ({ ...prev, packages }));
  const vehicleName = id => {
    const v = data.vehicles.find(x => x.id === Number(id));
    return v ? `${v.name} (${v.model})` : "Removed vehicle";
  };

  const submit = async e => {
    e.preventDefault();
    const same = data.packages.some(p =>
      p.id !== form.id && Number(p.vehicleId) === Number(form.vehicleId) &&
      p.service.toLowerCase() === form.service.trim().toLowerCase()
    );
    if (same) return notify("This vehicle already has this service.", "Check this");
    if (!(await ask({ message: "Are you sure you want to save this package?" }))) return;

    const item = { ...form, service: form.service.trim(), points: Number(form.points), id: form.id || Date.now() };
    save(form.id
      ? data.packages.map(p => (p.id === form.id ? item : p))
      : [...data.packages, item]);
    setForm(empty);
  };

  const remove = async item => {
    if (await ask({ message: `Delete ${item.service}?`, ok: "Delete", danger: true })) {
      save(data.packages.filter(p => p.id !== item.id));
    }
  };

  return (
    <div className="panel package-panel">
      <h3>Vehicle Service Points</h3>
      <p>Set points for one service on one vehicle model.</p>

      <form className="package-form" onSubmit={submit}>
        <select aria-label="Vehicle and model" {...field("vehicleId")}>
          <option value="">Vehicle (model)</option>
          {data.vehicles.map(v => <option key={v.id} value={v.id}>{vehicleName(v.id)}</option>)}
        </select>
        <input list="categories" placeholder="Service category" aria-label="Service category" {...field("category")} />
        <datalist id="categories">
          {["Maintenance", "Electrical", "AC", "Body & Paint", "Tyre & Wheel"].map(c => <option key={c} value={c} />)}
        </datalist>
        <input placeholder="Service name" aria-label="Service name" {...field("service")} />
        <input type="number" min="1" placeholder="Points" aria-label="Points" {...field("points")} />
        <button type="submit" className="primary-btn">{form.id ? "Save" : "Add"}</button>
      </form>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr><th>Vehicle (model)</th><th>Category</th><th>Service</th><th>Points</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {data.packages.map(p => (
              <tr key={p.id}>
                <td>{vehicleName(p.vehicleId)}</td><td>{p.category}</td><td>{p.service}</td><td>{p.points} pts</td>
                <td>
                  <div className="rule-actions">
                    <button type="button" className="edit-action" title="Edit" onClick={() => setForm(p)}><Pencil size={14} /></button>
                    <button type="button" className="delete-action" title="Delete" onClick={() => remove(p)}><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
            {data.packages.length === 0 && (
              <tr><td colSpan="5" className="empty-table">Add your first vehicle service above.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function VehiclesServices() {
  const {
    data,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    addService,
    updateService,
    deleteService
  } = useApp();

  const [activeType, setActiveType] = React.useState("Vehicle");
  const [showModal, setShowModal] = React.useState(false);
  const [editingId, setEditingId] = React.useState(null);

  const emptyForm = {
    name: "",
    brand: "",
    model: "",
    multiplier: 1,
    points: 300
  };

  const [form, setForm] = React.useState(emptyForm);

  const openAdd = (type) => {
    setActiveType(type);
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditVehicle = (vehicle) => {
    setActiveType("Vehicle");
    setEditingId(vehicle.id);
    setForm({
      name: vehicle.name,
      brand: vehicle.brand || "",
      model: vehicle.model || "",
      multiplier: vehicle.multiplier
    });
    setShowModal(true);
  };

  const openEditService = (service) => {
    setActiveType("Service");
    setEditingId(service.id);
    setForm({
      name: service.name,
      points: service.points
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      notify("Please enter a name.", "Check this");
      return;
    }

    if (activeType === "Vehicle") {
      const vehicle = {
        name: form.name,
        brand: form.brand,
        model: form.model,
        multiplier: Number(form.multiplier)
      };

      if (!Number.isFinite(vehicle.multiplier) || vehicle.multiplier <= 0) {
        notify("Enter a valid vehicle multiplier.", "Check this");
        return;
      }

      if (!(await ask({ message: "Are you sure you want to save this vehicle?" }))) return;

      if (editingId) {
        updateVehicle(editingId, vehicle);
      } else {
        addVehicle(vehicle);
      }
    } else {
      const service = {
        name: form.name,
        points: Number(form.points)
      };

      if (!Number.isFinite(service.points) || service.points < 0) {
        notify("Enter valid service points.", "Check this");
        return;
      }

      if (!(await ask({ message: "Are you sure you want to save this service?" }))) return;

      if (editingId) {
        updateService(editingId, service);
      } else {
        addService(service);
      }
    }

    setShowModal(false);
    setForm(emptyForm);
    setEditingId(null);
  };

  const saveInline = async (e, oldValue, label, save) => {
    const input = e.target;
    const value = Number(input.value);
    if (value === Number(oldValue)) return;

    if (value > 0 && await ask({ message: `Are you sure you want to save ${value} for ${label}?` })) {
      save(value);
    } else {
      input.value = oldValue;
    }
  };

  const handleDelete = async (type, item) => {
    if (await ask({ message: `Are you sure you want to delete ${item.name}?`, ok: "Delete", danger: true })) {
      if (type === "Vehicle") {
        deleteVehicle(item.id);
      } else {
        deleteService(item.id);
      }
    }
  };

  return (
    <div className="catalog-page">

      <div className="catalog-toolbar">
        <div>
          <h2>Vehicles & Services Catalog</h2>
          <p>Manage supported vehicles, services and loyalty point values.</p>
        </div>

        <div className="catalog-header-actions">
          <button
            className="primary-btn"
            onClick={() => openAdd("Vehicle")}
          >
            <Plus size={14} />
            Add Vehicle
          </button>
        </div>
      </div>

      <div className="catalog-grid">

        <div className="panel catalog-panel">
          <div className="catalog-panel-heading">
            <div>
              <h3>Vehicle Catalog</h3>
              <p>Manage vehicle models and point multipliers.</p>
            </div>
            <Car size={19} />
          </div>

          <div className="table-wrapper">
            <table className="catalog-table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Brand</th>
                  <th>Model</th>
                  <th>Multiplier</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.vehicles.map(vehicle => (
                  <tr key={vehicle.id}>
                    <td className="catalog-name">{vehicle.name}</td>
                    <td>{vehicle.brand}</td>
                    <td>{vehicle.model}</td>
                    <td>
                      <strong className="multiplier-value">
                        {vehicle.multiplier}x
                      </strong>
                    </td>
                    <td>
                      <div className="customer-actions">
                        <button
                          className="edit-action"
                          onClick={() => openEditVehicle(vehicle)}
                          title="Edit vehicle"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          className="delete-action"
                          onClick={() => handleDelete("Vehicle", vehicle)}
                          title="Delete vehicle"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {data.vehicles.length === 0 && (
                  <tr>
                    <td colSpan="5" className="empty-table">
                      No vehicles added yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <button
            className="catalog-add-btn"
            onClick={() => openAdd("Vehicle")}
          >
            <Plus size={13} /> Add New Vehicle
          </button>
        </div>

        <div className="panel catalog-panel">
          <div className="catalog-panel-heading">
            <div>
              <h3>Services Catalog</h3>
              <p>Manage workshop services and base points.</p>
            </div>
            <Settings2 size={19} />
          </div>

          <div className="table-wrapper">
            <table className="catalog-table">
              <thead>
                <tr>
                  <th>Service Name</th>
                  <th>Base Points</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.services.map(service => (
                  <tr key={service.id}>
                    <td className="catalog-name">{service.name}</td>
                    <td>
                      <strong className="multiplier-value">
                        {service.points} pts
                      </strong>
                    </td>
                    <td>
                      <div className="customer-actions">
                        <button
                          className="edit-action"
                          onClick={() => openEditService(service)}
                          title="Edit service"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          className="delete-action"
                          onClick={() => handleDelete("Service", service)}
                          title="Delete service"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {data.services.length === 0 && (
                  <tr>
                    <td colSpan="3" className="empty-table">
                      No services added yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <button
            className="catalog-add-btn"
            onClick={() => openAdd("Service")}
          >
            <Plus size={13} /> Add New Service
          </button>
        </div>

      </div>

      <ServicePackages />

      <div className="catalog-management-grid">

        <div className="panel catalog-management-panel">
          <div>
            <h3>Assign Vehicle Multiplier</h3>
            <p>Update the multiplier for an existing vehicle.</p>
          </div>

          {data.vehicles.map(vehicle => (
            <div className="catalog-setting-row" key={vehicle.id}>
              <div>
                <strong>{vehicle.name}</strong>
                <small>{vehicle.brand} {vehicle.model}</small>
              </div>

              <div className="inline-setting">
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  key={vehicle.multiplier}
                  defaultValue={vehicle.multiplier}
                  onKeyDown={e => {
                    if (e.key === "Enter") {
                      e.preventDefault(); // or Enter would also press Cancel
                      e.target.blur();
                    }
                  }}
                  onBlur={e => saveInline(e, vehicle.multiplier, vehicle.name,
                    value => updateVehicle(vehicle.id, { multiplier: value }))}
                />
                <span>x</span>
              </div>
            </div>
          ))}

        </div>

        <div className="panel catalog-management-panel">
          <div>
            <h3>Assign Service Points</h3>
            <p>Update the base points for each workshop service.</p>
          </div>

          {data.services.map(service => (
            <div className="catalog-setting-row" key={service.id}>
              <div>
                <strong>{service.name}</strong>
                <small>Service base points</small>
              </div>

              <div className="inline-setting">
                <input
                  type="number"
                  min="0"
                  key={service.points}
                  defaultValue={service.points}
                  onKeyDown={e => {
                    if (e.key === "Enter") {
                      e.preventDefault(); // or Enter would also press Cancel
                      e.target.blur();
                    }
                  }}
                  onBlur={e => saveInline(e, service.points, service.name,
                    value => updateService(service.id, { points: value }))}
                />
                <span>pts</span>
              </div>
            </div>
          ))}

        </div>

      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="rule-modal">

            <div className="modal-header">
              <div>
                <h3>
                  {editingId ? "Edit" : "Add"} {activeType}
                </h3>
                <p>Enter the {activeType.toLowerCase()} information.</p>
              </div>

              <button
                className="close-modal"
                onClick={() => setShowModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="form-field">
                <label>{activeType} Name <span className="req">*</span></label>
                <input
                  required
                  value={form.name}
                  placeholder={`Enter ${activeType.toLowerCase()} name`}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                />
              </div>

              {activeType === "Vehicle" ? (
                <>
                  <div className="form-row">
                    <div className="form-field">
                      <label>Brand</label>
                      <input
                        value={form.brand}
                        placeholder="e.g. Toyota"
                        onChange={e => setForm({ ...form, brand: e.target.value })}
                      />
                    </div>

                    <div className="form-field">
                      <label>Model</label>
                      <input
                        value={form.model}
                        placeholder="e.g. Corolla"
                        onChange={e => setForm({ ...form, model: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <label>Point Multiplier <span className="req">*</span></label>
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      required
                      value={form.multiplier}
                      onChange={e => setForm({
                        ...form,
                        multiplier: e.target.value
                      })}
                    />
                  </div>
                </>
              ) : (
                <div className="form-field">
                  <label>Base Points <span className="req">*</span></label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.points}
                    onChange={e => setForm({ ...form, points: e.target.value })}
                  />
                </div>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-btn">
                  <Check size={14} />
                  {editingId ? "Save Changes" : `Add ${activeType}`}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
function RedeemPanel({ rewards }) {
  const { data, redeemPoints } = useApp();
  const [query, setQuery] = React.useState("");
  const [customerId, setCustomerId] = React.useState(null);
  const q = query.trim().toLowerCase();
  const matches = q
    ? data.customers.filter(c => `${c.name} ${c.phone} ${c.code}`.toLowerCase().includes(q)).slice(0, 5)
    : [];
  const customer = data.customers.find(c => c.id === customerId);
  const activeRewards = rewards.filter(r => r.status === "Active");

  const redeem = async reward => {
    const short = Number(reward.points) - Number(customer.points);
    if (short > 0) {
      return notify(
        `${customer.name} has ${Number(customer.points).toLocaleString("en-US")} points. "${reward.name}" needs ${Number(reward.points).toLocaleString("en-US")}, so ${short.toLocaleString("en-US")} more points are required.`,
        "Not enough points"
      );
    }
    if (!(await ask({ message: `Redeem "${reward.name}" for ${customer.name}?` }))) return;
    const result = await redeemPoints(customer.id, reward.id);
    notify(result.message, result.success ? "Done" : "Check this");
  };

  return (
    <div className="content-card">
      <div className="card-header">
        <h3>Redeem Points</h3>
        {customer && (
          <button type="button" className="cancel-btn" onClick={() => { setCustomerId(null); setQuery(""); }}>
            Change Customer
          </button>
        )}
      </div>

      {!customer && (
        <div className="customer-search" style={{ marginBottom: 14 }}>
          <Search size={15} />
          <input type="text" placeholder="Search ID, name or phone..." value={query}
            onChange={e => setQuery(e.target.value)} />
        </div>
      )}

      {!customer && q && (
        <div className="table-wrapper">
          <table className="data-table">
            <thead><tr><th>Customer</th><th>Phone</th><th>Points</th><th>Action</th></tr></thead>
            <tbody>
              {matches.map(c => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.phone}</td>
                  <td>{Number(c.points).toLocaleString("en-US")}</td>
                  <td><button type="button" className="primary-btn" onClick={() => setCustomerId(c.id)}>Select</button></td>
                </tr>
              ))}
              {matches.length === 0 && <tr><td colSpan="4" className="empty-table">No customer found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {customer && (
        <>
          <p style={{ marginBottom: 12 }}>
            <b>{customer.name}</b> | {customer.phone} | {Number(customer.points).toLocaleString("en-US")} points available
          </p>
          {activeRewards.length > 0 && activeRewards.every(r => customer.points < Number(r.points)) && (
            <p className="empty-table" style={{ marginBottom: 12 }}>
              Not enough points for any reward yet. The lowest reward needs{" "}
              {Math.min(...activeRewards.map(r => Number(r.points))).toLocaleString("en-US")} points.
            </p>
          )}
          <div className="table-wrapper">
            <table className="data-table">
              <thead><tr><th>Reward</th><th>Points Required</th><th>Action</th></tr></thead>
              <tbody>
                {activeRewards.map(r => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>
                      {Number(r.points).toLocaleString("en-US")}
                      {customer.points < Number(r.points) && (
                        <><br /><small style={{ color: "#dc2626" }}>
                          {(Number(r.points) - Number(customer.points)).toLocaleString("en-US")} more points needed
                        </small></>
                      )}
                    </td>
                    <td>
                      <button type="button" className="primary-btn"
                        style={customer.points < Number(r.points) ? { opacity: 0.55 } : undefined}
                        onClick={() => redeem(r)}>Redeem</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function ExpiringPoints() {
  const [info, setInfo] = React.useState(null);
  React.useEffect(() => {
    api("/api/expiring").then(setInfo).catch(() => setInfo({ notice: 0, rows: [] }));
  }, []);
  if (!info) return null;
  return (
    <div className="content-card">
      <div className="card-header">
        <h3>Points Expiring in {info.notice} Days</h3>
      </div>
      <div className="table-wrapper">
        <table className="data-table">
          <thead><tr><th>Customer</th><th>Points</th><th>Expires On</th></tr></thead>
          <tbody>
            {info.rows.map(r => (
              <tr key={r.id}>
                <td>{r.name}<br /><small>{r.phone}</small></td>
                <td>{Number(r.points).toLocaleString("en-US")}</td>
                <td>{r.expiresOn}</td>
              </tr>
            ))}
            {info.rows.length === 0 && <tr><td colSpan="3" className="empty-table">No points are about to expire.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RedemptionExpiry() {
  const emptyForm = { name: "", points: "", status: "Active" };

  const [rewards, setRewards] = React.useState(() =>
    loadList("mbw-rewards", DEFAULT_REWARDS)
  );
  const [form, setForm] = React.useState(null); // null = popup closed
  const [policy, setPolicy] = React.useState(() => {
    try {
      return JSON.parse(localStorage.getItem("mbw-expiry-policy")) ||
        { period: "12", notice: "30" };
    } catch {
      return { period: "12", notice: "30" };
    }
  });

  const saveRewards = updated => {
    setRewards(updated);
    saveShared("mbw-rewards", JSON.stringify(updated));
  };

  const changeStatus = async reward => {
    const status = nextStatus(reward.status);
    if (!(await ask({ message: `Change status to ${status}?` }))) return;
    saveRewards(rewards.map(r => (r.id === reward.id ? { ...r, status } : r)));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const name = form.name.trim();
    const points = Number(form.points);

    if (!name || !(points > 0)) {
      notify("Please enter a reward name and points.", "Check this");
      return;
    }
    if (!(await ask({ message: "Are you sure you want to save this reward?" }))) return;

    const reward = { ...form, name, points, id: form.id ?? Date.now() };
    saveRewards(
      form.id
        ? rewards.map(r => (r.id === form.id ? reward : r))
        : [...rewards, reward]
    );
    setForm(null);
  };

  const deleteReward = async reward => {
    if (await ask({ message: `Are you sure you want to delete ${reward.name}?`, ok: "Delete", danger: true })) {
      saveRewards(rewards.filter(r => r.id !== reward.id));
    }
  };

  const savePolicy = async () => {
    if (!(await ask({ message: "Are you sure you want to save this policy?" }))) return;
    saveShared("mbw-expiry-policy", JSON.stringify(policy));
    notify("Expiry policy saved.");
  };

  return (
    <div className="page-content">
      <div className="redemption-layout" style={{ marginBottom: 20 }}>
        <RedeemPanel rewards={rewards} />
        <ExpiringPoints />
      </div>

      <div className="redemption-layout">
        <div className="content-card">
          <div className="card-header">
            <h3>Redemption Catalog</h3>
            <button type="button" className="primary-btn" onClick={() => setForm(emptyForm)}>
              <Plus size={15} /> Add Reward
            </button>
          </div>

          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reward Name</th>
                  <th>Points Required</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {rewards.map(reward => (
                  <tr key={reward.id}>
                    <td>{reward.name}</td>
                    <td>{reward.points.toLocaleString("en-US")}</td>
                    <td>
                      <button
                        type="button"
                        className={`status-badge ${statusClass(reward.status)}`}
                        title="Click to change status"
                        onClick={() => changeStatus(reward)}
                      >
                        {reward.status}
                      </button>
                    </td>
                    <td>
                      <div className="rule-actions">
                        <button type="button" className="edit-action" title="Edit reward" onClick={() => setForm(reward)}>
                          <Pencil size={14} />
                        </button>
                        <button type="button" className="delete-action" title="Delete reward" onClick={() => deleteReward(reward)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {rewards.length === 0 && (
                  <tr><td colSpan="4" className="empty-table">No rewards yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="content-card">
          <h3>Points Expiry Policy</h3>

          <div className="form-group">
            <label>Points Expiry Period</label>
            <select value={policy.period} onChange={e => setPolicy({ ...policy, period: e.target.value })}>
              <option value="6">6 Months</option>
              <option value="12">12 Months</option>
              <option value="18">18 Months</option>
              <option value="24">24 Months</option>
            </select>
          </div>

          <div className="form-group">
            <label>Expiry Notification</label>
            <select value={policy.notice} onChange={e => setPolicy({ ...policy, notice: e.target.value })}>
              <option value="7">7 Days Before</option>
              <option value="15">15 Days Before</option>
              <option value="30">30 Days Before</option>
            </select>
          </div>

          <button type="button" className="primary-btn" onClick={savePolicy}>
            Save Policy
          </button>
        </div>
      </div>

      {form && (
        <div className="modal-overlay">
          <div className="rule-modal">
            <div className="modal-header">
              <div>
                <h3>{form.id ? "Edit Reward" : "Add New Reward"}</h3>
                <p>Enter the reward details.</p>
              </div>
              <button type="button" className="close-modal" onClick={() => setForm(null)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-field">
                <label>Reward Name <span className="req">*</span></label>
                <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Points Required <span className="req">*</span></label>
                  <input required type="number" min="1" value={form.points} onChange={e => setForm({ ...form, points: e.target.value })} />
                </div>
                <div className="form-field">
                  <label>Status</label>
                  <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                    {STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setForm(null)}>Cancel</button>
                <button type="submit" className="primary-btn">
                  <Check size={14} /> {form.id ? "Save Changes" : "Add Reward"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
function Pager({ page, last, onPage }) {
  if (last <= 1) return null;
  return (
    <div className="table-pager">
      <button type="button" className="cancel-btn" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span>Page {page} of {last}</span>
      <button type="button" className="cancel-btn" disabled={page >= last} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  );
}

// search, filter and paging happen in the database
function Transactions() {
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState("All");
  const [page, setPage] = React.useState(1);
  const [result, setResult] = React.useState({ data: [], total: 0, last_page: 1 });

  React.useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      api(`/api/transactions?${new URLSearchParams({ search, type: filter, page })}`)
        .then(r => current && setResult(r))
        .catch(e => notify(e.message, "Check this"));
    }, 300);
    return () => { current = false; clearTimeout(timer); };
  }, [search, filter, page]);

  const filteredTransactions = result.data;

  return (
    <div className="transactions-page">

      <div className="transactions-toolbar">

        <div className="transactions-search">
          <Search size={15} />

          <input
            type="text"
            placeholder="Search ID, customer, or note..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <select
          value={filter}
          onChange={e => { setFilter(e.target.value); setPage(1); }}
        >
          <option value="All">All</option>
          <option value="Earned">Earned</option>
          <option value="Redeemed">Redeemed</option>
        </select>

        <span className="transaction-count">
          {result.total} transactions
        </span>

      </div>

      <div className="panel transactions-table-panel">

        <div className="table-wrapper">

          <table className="transactions-table">

            <thead>
              <tr>
                <th>TX ID</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Type</th>
                <th>Description</th>
                <th>Staff</th>
                <th>Points</th>
              </tr>
            </thead>

            <tbody>

              {filteredTransactions.length > 0 ? (

                filteredTransactions.map((item, index) => {
                  const isRedeemed = Number(item.points) < 0;

                  return (
                    <tr key={item.id || index}>

                      <td className="transaction-id">
                        {item.id}
                      </td>

                      <td>{item.date || "—"}</td>

                      <td className="transaction-customer">
                        {item.customer || "Unknown"}
                      </td>

                      <td>
                        <span className={`transaction-type ${
                          isRedeemed ? "type-redeemed" : "type-earned"
                        }`}>
                          {item.type === "Expire" ? "Expired" : isRedeemed ? "Redeemed" : "Earned"}
                        </span>
                      </td>

                      <td className="transaction-description">
                        {item.description || "—"}
                      </td>

                      <td>{item.by || "—"}</td>

                      <td className={
                        isRedeemed
                          ? "transaction-negative"
                          : "transaction-positive"
                      }>
                        {isRedeemed ? "" : "+"}
                        {Number(item.points).toLocaleString("en-US")} pts
                      </td>

                    </tr>
                  );
                })

              ) : (

                <tr>
                  <td colSpan="7" className="empty-table">
                    No transactions found.
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

        <Pager page={page} last={result.last_page} onPage={setPage} />

      </div>

    </div>
  );
}
function OtherPage() {
  const location = useLocation();

  const title = pageTitles[location.pathname] || "Dashboard";

  const descriptions = {
    "/point-configuration": "Configure loyalty point earning rules and multipliers.",
    "/award-points": "Award loyalty points to your workshop customers.",
    "/customers": "Manage customer information and loyalty accounts.",
    "/vehicles-services": "Manage registered vehicles and workshop services.",
    "/membership-tiers": "Manage Silver, Gold and Platinum membership levels.",
    "/redemption-expiry": "Manage customer point redemption and expiry.",
    "/transactions": "View and manage all loyalty point transactions.",
    "/users-settings": "Manage system users and account settings."
  };

  return (
    <section className="page-placeholder">

      <div className="placeholder-icon">
        <Store size={27} />
      </div>

      <h2>{title}</h2>

      <p>
        {descriptions[location.pathname]}
      </p>

      <div className="coming-soon">
        This page is ready for development.
      </div>

    </section>
  );
}
// USERS & SETTINGS PAGE


function UsersSettings() {
    const [users, setUsers] = React.useState(() =>
    loadUsers()
  );
  const [roles, setRoles] = React.useState(() => {
    try {
      return JSON.parse(localStorage.getItem("mbw-roles")) || DEFAULT_ROLES;
    } catch {
      return DEFAULT_ROLES;
    }
  });
  const [newRole, setNewRole] = React.useState("");

  const [editingRole, setEditingRole] = React.useState(null);

  const saveRoles = updated => {
    setRoles(updated);
    saveShared("mbw-roles", JSON.stringify(updated));
  };

  const addRole = async e => {
    e.preventDefault();
    const role = newRole.trim();
    if (!role) return;
    if (roles.some(r => r !== editingRole && r.toLowerCase() === role.toLowerCase())) {
      notify("This role already exists.", "Check this");
      return;
    }
    if (!(await ask({ message: `Are you sure you want to save the role "${role}"?` }))) return;
    if (editingRole) {
      const updated = roles.map(r => r === editingRole ? role : r);
      try {
        await api("/api/roles/rename", { from: editingRole, to: role, roles: updated });
      } catch (err) {
        return notify(err.message, "Check this");
      }
      const renamed = users.map(u => u.role === editingRole ? { ...u, role } : u);
      localStorage.setItem("mbw-roles", JSON.stringify(updated));
      localStorage.setItem("mbw-system-users", JSON.stringify(renamed));
      setRoles(updated);
      setUsers(renamed);
    } else {
      saveRoles([...roles, role]);
    }
    setEditingRole(null);
    setNewRole("");
  };

  const deleteRole = async role => {
    if (users.some(u => u.role === role)) {
      notify("A user has this role. Change that user's role first.", "Check this");
      return;
    }
    if (!(await ask({ message: `Delete the role "${role}"?` }))) return;
    saveRoles(roles.filter(r => r !== role));
    setEditingRole(null);
    setNewRole("");
  };

  const [settings, setSettings] = React.useState(() => {
    try {
      const saved = localStorage.getItem("mbw-system-settings");
      return saved
        ? JSON.parse(saved)
        : {
            programName: "Multibrand Workshop",
            pointsPer100: 10,
            autoApproveLimit: 1500
          };
    } catch {
      return {
        programName: "Multibrand Workshop",
        pointsPer100: 10,
        autoApproveLimit: 1500
      };
    }
  });

  const [showModal, setShowModal] = React.useState(false);
  const [editingId, setEditingId] = React.useState(null);

  const emptyForm = {
    name: "",
    username: "",
    email: "",
    password: "",
    role: roles[1] || roles[0],
    status: "Active"
  };

  const [form, setForm] = React.useState(emptyForm);

  const saveUsers = (updatedUsers) => {
    setUsers(updatedUsers);
    saveShared("mbw-system-users",
      JSON.stringify(updatedUsers)
    );
  };

  const openAddUser = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEditUser = (user) => {
    setEditingId(user.id);
    setForm({
      name: user.name,
      username: user.username,
      email: user.email,
      password: user.password,
      role: user.role,
      status: user.status
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim() || !form.email.trim()) {
      notify("Please enter the user's name and email.", "Check this");
      return;
    }

    const username = `@${form.username.trim().replace(/^@/, "")}`;

    const userData = {
      ...form,
      name: form.name.trim(),
      username
    };

    if (users.some(u => u.id !== editingId && u.username.toLowerCase() === username.toLowerCase())) {
      notify(`Username ${username} already exists.`, "Check this");
      return;
    }
    if (!(await ask({ message: "Are you sure you want to save this user?" }))) return;

    if (editingId !== null) {
      saveUsers(
        users.map(user =>
          user.id === editingId
            ? { ...user, ...userData }
            : user
        )
      );
    } else {
      saveUsers([
        ...users,
        {
          id: Date.now(),
          ...userData
        }
      ]);
    }

    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleDelete = async (user) => {
    if (user.role === "Admin" && users.filter(u => u.role === "Admin").length === 1) {
      notify("At least one Admin user must remain.", "Check this");
      return;
    }

    if (await ask({ message: `Are you sure you want to delete ${user.name}?`, ok: "Delete", danger: true })) {
      saveUsers(users.filter(u => u.id !== user.id));
    }
  };

  const saveSettings = async (e) => {
    e.preventDefault();

    if (
      !settings.programName.trim() ||
      Number(settings.pointsPer100) <= 0 ||
      Number(settings.autoApproveLimit) < 0
    ) {
      notify("Please enter valid system settings.", "Check this");
      return;
    }

    if (!(await ask({ message: "Are you sure you want to save these settings?" }))) return;

    const updatedSettings = {
      ...settings,
      programName: settings.programName.trim(),
      pointsPer100: Number(settings.pointsPer100),
      autoApproveLimit: Number(settings.autoApproveLimit)
    };

    setSettings(updatedSettings);
    saveShared("mbw-system-settings",
      JSON.stringify(updatedSettings)
    );

    notify("System settings saved.");
  };

  return (
    <div className="users-settings-page">

      <div className="users-settings-header">
        <div>
          <h2>Users & System Settings</h2>
          <p>
            Control staff roles and global loyalty program parameters
          </p>
        </div>

        <div className="users-header-actions">
          <button className="primary-btn" onClick={openAddUser}>
            <Plus size={15} />
            Add User
          </button>
        </div>
      </div>

      <div className="users-settings-grid">

        {/* ADMIN USERS TABLE */}

        <div className="panel users-card">
          <div className="users-card-header">
            <div>
              <h3>Admin Users & Roles</h3>
              <p>Manage staff access and permissions.</p>
            </div>
            <Users size={20} />
          </div>

          <div className="table-wrapper">
            <table className="users-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {users.map(user => (
                  <tr key={user.id}>
                    <td>
                      <div className="settings-user-info">
                        <strong>{user.name}</strong>
                        <span>{user.username}</span>
                        <small>{user.email}</small>
                      </div>
                    </td>

                    <td>
                      <span className="user-role">
                        {user.role}
                      </span>
                    </td>

                    <td>
                      <span className={`user-status ${statusClass(user.status)}`}>
                        {user.status}
                      </span>
                    </td>

                    <td>
                      <div className="customer-actions">
                        <button
                          className="edit-action"
                          title="Edit user"
                          onClick={() => openEditUser(user)}
                        >
                          <Pencil size={14} />
                        </button>

                        <button
                          className="delete-action"
                          title="Delete user"
                          onClick={() => handleDelete(user)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {users.length === 0 && (
                  <tr>
                    <td colSpan="4" className="empty-table">
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <form className="panel role-card" onSubmit={addRole}>
          <h3>Roles</h3>
          <div className="role-list">
            {roles.map(r => (
              <span className="user-role" key={r}>
                {r}
                <span className="rule-actions" style={{ display: "inline-flex", marginLeft: 8 }}>
                  <button type="button" className="edit-action" title="Edit role"
                    onClick={() => { setEditingRole(r); setNewRole(r); }}><Pencil size={14} /></button>
                  <button type="button" className="delete-action" title="Delete role"
                    onClick={() => deleteRole(r)}><Trash2 size={14} /></button>
                </span>
              </span>
            ))}
          </div>
          <div className="role-add">
            <input value={newRole} placeholder="New role name" aria-label="New role name"
              onChange={e => setNewRole(e.target.value)} />
            <button type="submit" className="primary-btn"><Plus size={14} /> {editingRole ? "Update Role" : "Add Role"}</button>
          </div>
        </form>

        {/* SYSTEM CONFIGURATION */}

        <div className="panel settings-card">
          <div className="users-card-header">
            <div>
              <h3>System Configuration</h3>
              <p>Configure global loyalty program settings.</p>
            </div>
            <Settings2 size={20} />
          </div>

          <form className="settings-form" onSubmit={saveSettings}>

            <div className="form-field">
              <label>Program Name <span className="req">*</span></label>
              <input
                type="text"
                value={settings.programName}
                onChange={e =>
                  setSettings({
                    ...settings,
                    programName: e.target.value
                  })
                }
                required
              />
            </div>

            <div className="form-field">
              <label>Points per 100 Tk Invoice Spend <span className="req">*</span></label>
              <input
                type="number"
                min="1"
                value={settings.pointsPer100}
                onChange={e =>
                  setSettings({
                    ...settings,
                    pointsPer100: e.target.value
                  })
                }
                required
              />
            </div>

            <div className="form-field">
              <label>Auto-Approve Limit (pts) <span className="req">*</span></label>
              <input
                type="number"
                min="0"
                value={settings.autoApproveLimit}
                onChange={e =>
                  setSettings({
                    ...settings,
                    autoApproveLimit: e.target.value
                  })
                }
                required
              />
            </div>

            <button type="submit" className="primary-btn settings-save-btn">
              <Check size={15} />
              Save Settings
            </button>

          </form>
        </div>
      </div>

      {/* ADD / EDIT USER MODAL */}

      {showModal && (
        <div className="modal-overlay">
          <div className="rule-modal">

            <div className="modal-header">
              <div>
                <h3>
                  {editingId !== null ? "Edit User" : "Add New User"}
                </h3>
                <p>Enter staff account details and access role.</p>
              </div>

              <button
                className="close-modal"
                type="button"
                onClick={() => setShowModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="form-field">
                <label>Full Name <span className="req">*</span></label>
                <input
                  type="text"
                  placeholder="Enter full name"
                  value={form.name}
                  onChange={e =>
                    setForm({ ...form, name: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-field">
                <label>Username <span className="req">*</span></label>
                <input
                  required
                  type="text"
                  placeholder="e.g. advisor"
                  value={form.username}
                  onChange={e =>
                    setForm({ ...form, username: e.target.value })
                  }
                />
              </div>

              <div className="form-field">
                <label>Email Address <span className="req">*</span></label>
                <input
                  type="email"
                  placeholder="Enter email address"
                  value={form.email}
                  onChange={e =>
                    setForm({ ...form, email: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-field">
                <label>Password <span className="req">*</span></label>
                <PasswordInput required={editingId === null} minLength="4" value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })} />
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label>Role</label>
                  <select
                    value={form.role}
                    onChange={e =>
                      setForm({ ...form, role: e.target.value })
                    }
                  >
                    {roles.map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>

                <div className="form-field">
                  <label>Status</label>
                  <select
                    value={form.status}
                    onChange={e =>
                      setForm({ ...form, status: e.target.value })
                    }
                  >
                    {STATUSES.map(s => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-btn">
                  <Check size={14} />
                  {editingId !== null ? "Save Changes" : "Add User"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

// MAIN WEBSITE

function AppLayout() {
  const [appearance, setAppearance] = React.useState(() => {
    try {
      const saved = localStorage.getItem("mbw-appearance");

      return saved
        ? JSON.parse(saved)
        : {
            theme: "light",
            accent: "teal",
            density: "comfortable",
            fontSize: "medium"
          };
    } catch {
      return {
        theme: "light",
        accent: "teal",
        density: "comfortable",
        fontSize: "medium"
      };
    }
  });

  const updateAppearance = (key, value) => {
    setAppearance(previous => {
      const updated = {
        ...previous,
        [key]: value
      };

      localStorage.setItem(
        "mbw-appearance",
        JSON.stringify(updated)
      );

      return updated;
    });
  };

  const [userId, setUserId] = React.useState(
    () => Number(sessionStorage.getItem("mbw-session")) || null
  );
  const user = loadUsers().find(u => u.id === userId && u.status === "Active");

  const login = id => {
    sessionStorage.setItem("mbw-session", id);
    setUserId(id);
  };
  const logout = async () => {
    if (!(await ask({ message: "Are you sure you want to log out?", ok: "Log out" }))) return;
    signOut();
  };
  const findUser = (name, password) => {
    const key = name.trim().replace(/^@/, "").toLowerCase();
    return loadUsers().find(u =>
      u.username.slice(1).toLowerCase() === key && u.password === password
    );
  };

  if (!user) {
    return (
      <div className={`app-background theme-${appearance.theme}`}>
        <Login findUser={findUser} onLogin={login} />
      </div>
    );
  }

  return (
    <div className={`app-background theme-${appearance.theme}`}>

      <div className="website">

        <Sidebar user={user} onLogout={logout} />

        <main className="main-content">

          <Header
            theme={appearance.theme}
            onThemeChange={value => updateAppearance("theme", value)}
          />

          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/point-configuration" element={<PointConfiguration />} />
            <Route path="/award-points" element={<AwardPoints />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/vehicles-services" element={<VehiclesServices />} />
            <Route path="/membership-tiers" element={<MembershipTiers />} />
            <Route path="/redemption-expiry" element={<RedemptionExpiry />} />
            <Route path="/transactions" element={<Transactions />} />

            <Route
              path="/users-settings"
              element={
                <UsersSettings />
              }
            />

            <Route path="*" element={<OtherPage />} />
          </Routes>

        </main>

      </div>

      <DialogHost />

    </div>
  );
}
// ROOT COMPONENT

function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;
