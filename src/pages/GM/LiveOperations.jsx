import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { io } from "socket.io-client";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ArrowLeft, Bike, MapPin, Package, Phone, RefreshCw, Radio, CheckCircle2 } from "lucide-react";
import { BASE_URL, getLiveOperations } from "../../api.js";

// Leaflet popups render HTML: escape donor/rider-written text so it can't run as script.
const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/*
 * GM: live operations. Active donations, rider positions and recent
 * deliveries, updated in real time over Socket.IO (with polling fallback).
 */

const STATUS = {
  not_picked: { label: "Waiting for rider", cls: "bg-amber-100 text-amber-700", dot: "#f59e0b" },
  picked: { label: "Rider en route", cls: "bg-sky-100 text-sky-700", dot: "#0ea5e9" },
  collected: { label: "Collected", cls: "bg-blue-100 text-blue-700", dot: "#3b82f6" },
  delivered: { label: "Delivered", cls: "bg-green-100 text-green-700", dot: "#10b981" },
  cancelled: { label: "Cancelled", cls: "bg-rose-100 text-rose-700", dot: "#f43f5e" },
};
const ITEM_ICON = { food: "🍲", clothes: "👕", other: "🎁" };
const ACTIVE = ["not_picked", "picked", "collected"];

const isCoord = (c) => c && Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng));

function ago(date) {
  if (!date) return "";
  const s = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(date).toLocaleDateString();
}

function pin(emoji, bg, pulse = false) {
  return L.divIcon({
    className: "",
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -18],
    html: `<div style="position:relative;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-size:18px;background:${bg};border:3px solid #fff;box-shadow:0 6px 18px -4px rgba(15,23,42,.45)">${emoji}${
 pulse ? '<i class="lo-pulse"></i>' : ""
 }</div>`,
  });
}

function OpsMap({ donations, riders, selected, onSelect }) {
  const el = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const fitted = useRef(false);

  useEffect(() => {
    if (map.current || !el.current) return undefined;
    map.current = L.map(el.current).setView([20.59, 78.96], 5);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    const ro = new ResizeObserver(() => map.current?.invalidateSize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!layer.current) return;
    layer.current.clearLayers();
    const pts = [];

    donations.forEach((d) => {
      const id = String(d._id);
      const st = STATUS[d.donation_status] || STATUS.not_picked;
      if (isCoord(d.pickup_coords) && d.donation_status !== "collected") {
        pts.push([d.pickup_coords.lat, d.pickup_coords.lng]);
        L.marker([d.pickup_coords.lat, d.pickup_coords.lng], { icon: pin(ITEM_ICON[d.item_type] || "📦", st.dot) })
          .bindPopup(`<b>${esc(d.item_name)}</b><br/>${esc(st.label)}<br/><small>${esc(d.pickup_location)}</small>`)
          .on("click", () => onSelect(id))
          .addTo(layer.current);
      }
      if (isCoord(d.rider_location) && ["picked", "collected"].includes(d.donation_status)) {
        pts.push([d.rider_location.lat, d.rider_location.lng]);
        L.marker([d.rider_location.lat, d.rider_location.lng], { icon: pin("🛵", "#16a34a", true), zIndexOffset: 1000 })
          .bindPopup(`<b>${esc(d.rider?.name || "Rider")}</b><br/>${esc(d.item_name)}`)
          .on("click", () => onSelect(id))
          .addTo(layer.current);
        if (isCoord(d.delivery_destination)) {
          L.marker([d.delivery_destination.lat, d.delivery_destination.lng], { icon: pin("🏠", "#dbeafe") })
            .bindPopup(esc(d.delivery_destination.name))
            .addTo(layer.current);
        }
      }
    });

    riders.forEach((r) => {
      if (!isCoord(r.location)) return;
      const busy = donations.some((d) => isCoord(d.rider_location) && Math.abs(d.rider_location.lat - r.location.lat) < 1e-5);
      if (busy) return;
      pts.push([r.location.lat, r.location.lng]);
      L.marker([r.location.lat, r.location.lng], { icon: pin("🚲", "#e2e8f0") })
        .bindPopup(`<b>${esc(r.name || "Rider")}</b><br/>Available · seen ${esc(ago(r.location.updated_at))}`)
        .addTo(layer.current);
    });

    if (!fitted.current && pts.length) {
      fitted.current = true;
      map.current.fitBounds(pts, { padding: [40, 40], maxZoom: 14 });
    }
  }, [donations, riders, onSelect]);

  useEffect(() => {
    if (!selected || !map.current) return;
    const d = donations.find((x) => String(x._id) === selected);
    const c = isCoord(d?.rider_location) ? d.rider_location : isCoord(d?.pickup_coords) ? d.pickup_coords : null;
    if (c) map.current.flyTo([c.lat, c.lng], 15, { duration: 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  return (
    <div className="relative h-[460px] overflow-hidden rounded-2xl border border-slate-200 shadow-sm lg:h-[620px]">
      <style>{`.lo-pulse{position:absolute;inset:-4px;border-radius:50%;border:3px solid #16a34a;animation:loPulse 1.8s ease-out infinite}@keyframes loPulse{to{transform:scale(2);opacity:0}}`}</style>
      <div ref={el} className="absolute inset-0" />
    </div>
  );
}

export default function LiveOperations() {
  const navigate = useNavigate();
  const [active, setActive] = useState([]);
  const [recent, setRecent] = useState([]);
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState("all");
  const [, setTick] = useState(0);

  const load = useCallback(async () => {
    const result = await getLiveOperations();
    if (result.ok) {
      setActive(result.active || []);
      setRecent(result.recent || []);
      setRiders(result.riders || []);
      setError("");
    } else {
      setError(result.message || "Unable to load live operations.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    if (!token) return undefined;
    const socket = io(BASE_URL, { auth: { token }, transports: ["websocket", "polling"] });

    socket.on("connect", () => setLive(true));
    socket.on("disconnect", () => setLive(false));
    socket.on("ops:donation", ({ donation }) => {
      if (!donation) return;
      const id = String(donation._id);
      setActive((list) => {
        const rest = list.filter((d) => String(d._id) !== id);
        return ACTIVE.includes(donation.donation_status) ? [donation, ...rest] : rest;
      });
      if (!ACTIVE.includes(donation.donation_status)) {
        setRecent((list) => [donation, ...list.filter((d) => String(d._id) !== id)].slice(0, 20));
      }
    });
    socket.on("ops:location", ({ donationId, location }) => {
      setActive((list) => list.map((d) => (String(d._id) === String(donationId) ? { ...d, rider_location: location } : d)));
    });

    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    const t = setInterval(() => (live ? setTick((n) => n + 1) : load()), live ? 10000 : 15000);
    return () => clearInterval(t);
  }, [live, load]);

  const shown = useMemo(() => (filter === "all" ? active : active.filter((d) => d.donation_status === filter)), [active, filter]);

  const kpis = [
    { label: "Waiting for rider", value: active.filter((d) => d.donation_status === "not_picked").length, icon: Package, cls: "text-amber-600 bg-amber-50" },
    { label: "Rides in progress", value: active.filter((d) => ["picked", "collected"].includes(d.donation_status)).length, icon: Bike, cls: "text-sky-600 bg-sky-50" },
    { label: "Riders online (15 min)", value: riders.length, icon: Radio, cls: "text-green-600 bg-green-50" },
    { label: "Recently delivered", value: recent.filter((d) => d.donation_status === "delivered").length, icon: CheckCircle2, cls: "text-green-600 bg-green-50" },
  ];

  const waitingLong = active.filter((d) => d.donation_status === "not_picked" && Date.now() - new Date(d.createdAt).getTime() > 30 * 60000);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-[1000] flex h-16 items-center justify-between border-b border-slate-200 bg-slate-100 px-4 backdrop-blur sm:px-8">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/admin/dashboard")} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Back">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="font-black">Live Operations</h1>
            <p className="text-xs text-slate-400">Pickups, riders and deliveries in real time</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${live ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
            <span className={`h-2 w-2 rounded-full ${live ? "animate-pulse bg-green-600" : "bg-amber-500"}`} />
            {live ? "LIVE" : "Polling"}
          </span>
          <button onClick={load} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Refresh">
            <RefreshCw size={18} />
          </button>
        </div>
      </header>

      <main className="p-4 sm:p-8">
        {error && <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {kpis.map((k, i) => {
            const Icon = k.icon;
            return (
              <motion.div key={k.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${k.cls}`}>
                  <Icon size={20} />
                </div>
                <p className="mt-4 text-3xl font-black">{loading ? "…" : k.value}</p>
                <p className="text-xs font-semibold text-slate-500">{k.label}</p>
              </motion.div>
            );
          })}
        </section>

        {waitingLong.length > 0 && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
            ⚠ {waitingLong.length} donation(s) have waited more than 30 minutes for a rider.
          </div>
        )}

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <OpsMap donations={active} riders={riders} selected={selected} onSelect={setSelected} />

          <div className="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white shadow-sm lg:h-[620px]">
            <div className="flex flex-wrap gap-2 border-b border-slate-100 p-4">
              {[["all", "All"], ["not_picked", "Waiting"], ["picked", "En route"], ["collected", "Collected"]].map(([k, l]) => (
                <button key={k} onClick={() => setFilter(k)} className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${filter === k ? "bg-green-600 text-slate-900" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                  {l}
                </button>
              ))}
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {loading ? (
                [0, 1, 2].map((n) => <div key={n} className="h-24 animate-pulse rounded-xl bg-slate-100" />)
              ) : shown.length === 0 ? (
                <div className="py-16 text-center text-sm text-slate-400">
                  <MapPin className="mx-auto mb-3 text-slate-600" size={36} />
                  No active donations right now.
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {shown.map((d) => {
                    const id = String(d._id);
                    const st = STATUS[d.donation_status] || STATUS.not_picked;
                    return (
                      <motion.button
                        key={id}
                        layout
                        initial={{ opacity: 0, x: 12 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -12 }}
                        onClick={() => setSelected(id)}
                        className={`w-full rounded-xl border p-4 text-left transition hover:border-green-300 hover:shadow ${selected === id ? "border-green-400 bg-green-50/50" : "border-slate-200"}`}
                      >
                        <div className="flex items-start gap-3">
                          <span className="text-2xl">{ITEM_ICON[d.item_type] || "📦"}</span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-bold">{d.item_name}</p>
                            <p className="truncate text-xs text-slate-500">{d.pickup_location}</p>
                          </div>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${st.cls}`}>{st.label}</span>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span>👤 {d.donor?.name || d.donor_email || "Donor"}</span>
                          {d.rider && <span>🛵 {d.rider.name}</span>}
                          <span>🕒 {ago(d.createdAt)}</span>
                          {d.rider_location?.updated_at && <span>📍 {ago(d.rider_location.updated_at)}</span>}
                        </div>
                        {(d.rider?.phone || d.donor?.phone) && (
                          <div className="mt-2 flex gap-3 text-xs font-semibold">
                            {d.donor?.phone && <a href={`tel:${d.donor.phone}`} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-green-600 hover:underline"><Phone size={12} /> Donor</a>}
                            {d.rider?.phone && <a href={`tel:${d.rider.phone}`} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-green-600 hover:underline"><Phone size={12} /> Rider</a>}
                          </div>
                        )}
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-black">Recently closed</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs uppercase text-slate-400">
                <tr>
                  <th className="pb-3">Item</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Rider</th>
                  <th className="pb-3">Destination</th>
                  <th className="pb-3">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent.length === 0 ? (
                  <tr><td colSpan={5} className="py-6 text-center text-slate-400">Nothing yet.</td></tr>
                ) : (
                  recent.map((d) => {
                    const st = STATUS[d.donation_status] || STATUS.delivered;
                    return (
                      <tr key={String(d._id)}>
                        <td className="py-3 font-semibold">{ITEM_ICON[d.item_type] || "📦"} {d.item_name}</td>
                        <td className="py-3"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${st.cls}`}>{st.label}</span></td>
                        <td className="py-3 text-slate-600">{d.rider?.name || "—"}</td>
                        <td className="py-3 text-slate-600">{d.delivery_destination?.name || "—"}</td>
                        <td className="py-3 text-slate-500">{ago(d.delivered_at || d.cancelled_at || d.updatedAt)}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
