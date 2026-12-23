
import { notify } from "../dialog";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState
} from "react";

const AppContext = createContext();

export function signOut() {
  const token = sessionStorage.getItem("mbw-token");
  if (token) {
    fetch("/api/logout", { method: "POST", keepalive: true, headers: { Authorization: `Bearer ${token}` } });
  }
  sessionStorage.clear();
  location.reload();
}

// shared settings: browser copy for the UI, database copy for everyone
export function saveShared(key, value) {
  localStorage.setItem(key, value);
  api("/api/settings", { key, value: JSON.parse(value) })
    .catch(e => alert("Save hoyni: " + e.message));
}

const CONFIG = ["vehicles", "services", "rules", "tiers", "packages", "usedCodes"];

export async function api(url, body) {
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${sessionStorage.getItem("mbw-token")}`
    },
    body: body && JSON.stringify(body)
  });
  if (res.status === 401 && url !== "/api/login") signOut();
  if ([502, 503, 504].includes(res.status)) {
    throw new Error("Server is not running. Start MySQL, then run: php artisan serve");
  }
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || res.status);
  return res.json();
}

export const formatCode = n => `MBW-${String(n).padStart(4, "0")}`;

// adds Customer ID, Member Since and packages to old saved data
function upgrade(data) {
  return {
    ...data,
    packages: data.packages || [],
    customers: data.customers.map((c, i) => ({
      ...c,
      code: c.code || formatCode(i + 1),
      since: c.since || ""
    }))
  };
}

const initialData = {
  customers: [
    { id: 1, name: "Jahid Islam", phone: "01711111111", tier: "Platinum", points: 12500 },
    { id: 2, name: "Rahim Uddin", phone: "01722222222", tier: "Gold", points: 4200 },
    { id: 3, name: "Nasreen Akter", phone: "01733333333", tier: "Gold", points: 3200 },
    { id: 4, name: "Roksana Begum", phone: "01744444444", tier: "Silver", points: 1800 }
  ],

  vehicles: [
    { id: 1, name: "BMW X3", brand: "BMW", model: "X3", multiplier: 2 },
    { id: 2, name: "Toyota Corolla", brand: "Toyota", model: "Corolla", multiplier: 1 },
    { id: 3, name: "BYD Atto 3", brand: "BYD", model: "Atto 3", multiplier: 1.5 }
  ],

  services: [
    { id: 1, name: "General Service", points: 300 },
    { id: 2, name: "Wheel Alignment", points: 400 },
    { id: 3, name: "Electrical Diagnostics", points: 560 },
    { id: 4, name: "AC Compressor Service", points: 320 }
  ],

  rules: [
    { id: 1, name: "Authorized BYD 2S EV Service", type: "Vehicle", points: 300, multiplier: 1.5, status: "Active" },
    { id: 2, name: "Full Service & Oil Filter", type: "Service", points: 250, multiplier: 1, status: "Active" },
    { id: 3, name: "Quick Service", type: "Service", points: 150, multiplier: 1, status: "Active" },
    { id: 4, name: "Quarterly Promotion", type: "Bonus", points: 100, multiplier: 1, status: "Pause" }
  ],

  tiers: [
    { id: 1, name: "Silver", minPoints: 0, multiplier: 1 },
    { id: 2, name: "Gold", minPoints: 3000, multiplier: 1.5 },
    { id: 3, name: "Platinum", minPoints: 10000, multiplier: 2 }
  ],

  transactions: [
    { id: "TX-4091", customerId: 1, customer: "Jahid Islam", description: "Electrical Diagnostics", points: 1120, type: "Award", date: "2026-12-05" },
    { id: "TX-4090", customerId: 2, customer: "Rahim Uddin", description: "Service Voucher", points: -600, type: "Redemption", date: "2026-12-05" }
  ]
};

export function AppProvider({ children }) {

  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const saved = useRef(null); // what the database already has
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    api("/api/data")
      .then(server => {
        const config = Object.fromEntries(
          CONFIG.map(k => [k, server.config[k] ?? initialData[k] ?? []])
        );
        Object.entries(server.config)
          .filter(([k]) => k.startsWith("mbw-"))
          .forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)));
        const next = upgrade({ ...config, customers: server.customers, transactions: server.transactions });
        saved.current = { ...server.config, customers: next.customers, transactions: next.transactions };
        setData({ ...next, totals: server.totals });
      })
      .catch(e => setLoadError(e.message));
  }, []);

  // send only what changed
  useEffect(() => {
    if (!data) return;
    const old = saved.current;
    const before = new Map(old.customers.map(c => [c.id, c]));
    const ids = new Set(data.customers.map(c => c.id));
    const seen = new Set(old.transactions.map(t => t.id));
    const body = {
      customers: data.customers.filter(c => JSON.stringify(c) !== JSON.stringify(before.get(c.id))),
      deleted: old.customers.filter(c => !ids.has(c.id)).map(c => c.id),
      transactions: data.transactions.filter(t => !seen.has(t.id)).reverse(),
      config: Object.fromEntries(
        CONFIG.filter(k => JSON.stringify(data[k]) !== JSON.stringify(old[k])).map(k => [k, data[k] || []])
      )
    };
    saved.current = data;
    if (!body.customers.length && !body.deleted.length && !body.transactions.length && !Object.keys(body.config).length) return;
    queue.current = queue.current
      .then(() => api("/api/sync", body))
      .catch(async e => {
        await notify(e.message, "Could not save");
        location.reload();
      });
  }, [data]);

  // ADD CUSTOMER

  const addCustomer = (customer) => {
    setData(prev => ({
      ...prev,
      // IDs stay reserved even after a customer is deleted
      usedCodes: [...(prev.usedCodes || []), customer.code],
      customers: [
        ...prev.customers,
        {
          ...customer,
          id: Date.now(),
          points: Number(customer.points) || 0
        }
      ]
    }));
  };

  // UPDATE CUSTOMER

  const updateCustomer = (id, updates) => {
    setData(prev => ({
      ...prev,
      customers: prev.customers.map(c =>
        c.id === id ? { ...c, ...updates } : c
      )
    }));
  };

  // DELETE CUSTOMER

  const deleteCustomer = (id) => {
    setData(prev => ({
      ...prev,
      usedCodes: [...(prev.usedCodes || []), prev.customers.find(c => c.id === id)?.code],
      customers: prev.customers.filter(c => c.id !== id)
    }));
  };

  // ADD VEHICLE

  const addVehicle = (vehicle) => {
    setData(prev => ({
      ...prev,
      vehicles: [...prev.vehicles, { ...vehicle, id: Date.now() }]
    }));
  };

  // UPDATE VEHICLE

  const updateVehicle = (id, updates) => {
    setData(prev => ({
      ...prev,
      vehicles: prev.vehicles.map(v =>
        v.id === id ? { ...v, ...updates } : v
      )
    }));
  };

  // DELETE VEHICLE

  const deleteVehicle = (id) => {
    setData(prev => ({
      ...prev,
      vehicles: prev.vehicles.filter(v => v.id !== id)
    }));
  };

  // ADD SERVICE

  const addService = (service) => {
    setData(prev => ({
      ...prev,
      services: [...prev.services, { ...service, id: Date.now() }]
    }));
  };

  // UPDATE SERVICE

  const updateService = (id, updates) => {
    setData(prev => ({
      ...prev,
      services: prev.services.map(s =>
        s.id === id ? { ...s, ...updates } : s
      )
    }));
  };

  // DELETE SERVICE

  const deleteService = (id) => {
    setData(prev => ({
      ...prev,
      services: prev.services.filter(s => s.id !== id)
    }));
  };

  // ADD POINT RULE

  const addRule = (rule) => {
    setData(prev => ({
      ...prev,
      rules: [...prev.rules, { ...rule, id: Date.now() }]
    }));
  };

  // UPDATE POINT RULE

  const updateRule = (id, updates) => {
    setData(prev => ({
      ...prev,
      rules: prev.rules.map(r =>
        r.id === id ? { ...r, ...updates } : r
      )
    }));
  };

  // DELETE POINT RULE

  const deleteRule = (id) => {
    setData(prev => ({
      ...prev,
      rules: prev.rules.filter(r => r.id !== id)
    }));
  };

  // ADD MEMBERSHIP TIER

  const addTier = (tier) => {
    setData(prev => ({
      ...prev,
      tiers: [...prev.tiers, { ...tier, id: Date.now() }]
    }));
  };

  // UPDATE MEMBERSHIP TIER

  const updateTier = (id, updates) => {
    setData(prev => ({
      ...prev,
      tiers: prev.tiers.map(t =>
        t.id === id ? { ...t, ...updates } : t
      )
    }));
  };

  // DELETE MEMBERSHIP TIER

  const deleteTier = (id) => {
    setData(prev => ({
      ...prev,
      tiers: prev.tiers.filter(t => t.id !== id)
    }));
  };

  // AUTOMATIC MEMBERSHIP UPDATE

  const getTier = (points, tiers) => {
    return [...tiers]
      .sort((a, b) => b.minPoints - a.minPoints)
      .find(t => points >= Number(t.minPoints))?.name || "Silver";
  };

  // AWARD POINTS (server calculates)
  const awardPoints = async (customerId, vehicleId, serviceId, notes) => {
    try {
      await queue.current;
      const { customer, transaction } = await api("/api/award", { customerId, vehicleId, serviceId, notes });
      const merge = d => ({
        ...d,
        customers: d.customers.map(c => c.id === customer.id ? { ...c, ...customer } : c),
        transactions: [transaction, ...d.transactions],
        totals: d.totals && { ...d.totals, earned: d.totals.earned + transaction.points }
      });
      saved.current = merge(saved.current);
      setData(merge);
      return { success: true, message: `${transaction.points} points awarded successfully.` };
    } catch (e) {
      return { success: false, message: e.message };
    }
  };

  // REDEEM POINTS (server checks the balance)
  const redeemPoints = async (customerId, rewardId) => {
    try {
      await queue.current;
      const { customer, transaction } = await api("/api/redeem", { customerId, rewardId });
      const merge = d => ({
        ...d,
        customers: d.customers.map(c => c.id === customer.id ? { ...c, ...customer } : c),
        transactions: [transaction, ...d.transactions],
        totals: d.totals && { ...d.totals, redeemed: d.totals.redeemed - transaction.points }
      });
      saved.current = merge(saved.current);
      setData(merge);
      return { success: true, message: `${-transaction.points} points redeemed.` };
    } catch (e) {
      return { success: false, message: e.message };
    }
  };

  if (loadError) {
    return <p style={{ padding: 24 }}>Could not connect to the server ({loadError}). Check that MySQL and the server are running, then refresh.</p>;
  }
  if (!data) return <p style={{ padding: 24 }}>Loading...</p>;

  return (
    <AppContext.Provider
      value={{
        data,
        setData,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        addVehicle,
        updateVehicle,
        deleteVehicle,
        addService,
        updateService,
        deleteService,
        addRule,
        updateRule,
        deleteRule,
        addTier,
        updateTier,
        deleteTier,
        awardPoints,
        redeemPoints
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
