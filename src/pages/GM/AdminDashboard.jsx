import React, { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { BASE_URL } from "../../api.js";

const StatIcon = ({ type }) => {
  const icons = {
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    riders: (
      <>
        <circle cx="5.5" cy="17.5" r="3.5" />
        <circle cx="18.5" cy="17.5" r="3.5" />
        <path d="M15 6h3l3 5h-5l-3 6H9l-3-6h6l3-5Z" />
      </>
    ),
    donations: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
    ),
    requests: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 9h10M7 13h7M7 17h4" />
      </>
    ),
    jobs: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="2" />
        <path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2" />
      </>
    ),
    ads: (
      <>
        <path d="m3 11 18-5v12L3 13v-2Z" />
        <path d="m7 14 2 7h4l-2-6M21 10l2-2M21 16l2 2" />
      </>
    ),
  };

  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[type] || icons.users}
    </svg>
  );
};

const formatNumber = (value) => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? new Intl.NumberFormat("en-IN").format(number)
    : String(value);
};

const getAdminFromStorage = () => {
  try {
    const storedAdmin = localStorage.getItem("admin");
    return storedAdmin ? JSON.parse(storedAdmin) : null;
  } catch {
    return null;
  }
};

const DIRECTORY_ENDPOINT = "/admin/dashboard/directory";

const personName = (person) => {
  const first = person?.first_name || person?.firstName || "";
  const last = person?.last_name || person?.lastName || "";
  return (
    `${first} ${last}`.trim() ||
    person?.name ||
    person?.full_name ||
    person?.fullName ||
    person?.username ||
    "Unnamed"
  );
};

const personEmail = (person) =>
  person?.email || person?.email_address || "—";

const personPhone = (person) =>
  person?.phone ||
  person?.phone_number ||
  person?.phoneNumber ||
  person?.mobile ||
  person?.mobile_number ||
  "—";

const personStatus = (person) => {
  if (typeof person?.is_active === "boolean") {
    return person.is_active ? "Active" : "Inactive";
  }
  if (typeof person?.is_verified === "boolean") {
    return person.is_verified ? "Verified" : "Unverified";
  }
  return "Registered";
};

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(() => getAdminFromStorage());
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [directoryTab, setDirectoryTab] = useState("users");
  const [responsibilitiesOpen, setResponsibilitiesOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false); // phone menu
  const [directorySearch, setDirectorySearch] = useState("");

  const [directoryData, setDirectoryData] = useState({
    users: [],
    admins: [],
    riders: [],
  });

  const [directoryLoading, setDirectoryLoading] = useState({
    users: false,
    admins: false,
    riders: false,
  });

  const [directoryErrors, setDirectoryErrors] = useState({
    users: "",
    admins: "",
    riders: "",
  });

  const adminToken = localStorage.getItem("adminToken");

  // Change B: Read the role accurately from either role or user_type
  const role = String(
    admin?.role || admin?.user_type || ""
  ).toLowerCase();

  const displayName =
    admin?.name ||
    admin?.full_name ||
    admin?.username ||
    admin?.email ||
    "Administrator";

  const initials = displayName
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  useEffect(() => {
    if (!admin || !adminToken) {
      navigate("/admin/login", { replace: true });
      return;
    }

    if (role !== "gm" && role !== "admin") {
      navigate("/admin/login", { replace: true });
    }
  }, [admin, adminToken, navigate, role]);

  const fetchDashboardStats = useCallback(async () => {
    if (!adminToken) {
      setLoading(false);
      setError("Your session has expired. Please log in again.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${BASE_URL}/admin/dashboard/overview`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          Accept: "application/json",
        },
      });

      const responseText = await response.text();
      let result;

      try {
        result = JSON.parse(responseText);
      } catch {
        if (response.status === 401) {
          throw new Error("Your session has expired. Please log in again.");
        }
        if (response.status === 403) {
          throw new Error("You don't have permission to view these reports.");
        }
        if (response.status === 404) {
          throw new Error(
            "Dashboard overview endpoint not found. Verify GET /admin/dashboard/overview exists."
          );
        }
        throw new Error(
          `The backend returned a non-JSON response (HTTP ${response.status}).`
        );
      }

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Your session has expired. Please log in again.");
        }
        if (response.status === 403) {
          throw new Error("You don't have permission to view these reports.");
        }
        throw new Error(
          result.message ||
            result.error ||
            `Unable to load dashboard data (HTTP ${response.status}).`
        );
      }

      const dashboardData =
        result.data ||
        result.stats ||
        result.overview ||
        result;

      setStats(dashboardData);
    } catch (err) {
      console.error("Admin Dashboard Error:", err);
      setError(err.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  const fetchDirectory = useCallback(async () => {
    setDirectoryLoading({
      users: true,
      admins: true,
      riders: true,
    });

    setDirectoryErrors({
      users: "",
      admins: "",
      riders: "",
    });

    try {
      if (!adminToken) {
        throw new Error("Your session has expired. Please log in again.");
      }

      const response = await fetch(`${BASE_URL}${DIRECTORY_ENDPOINT}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${adminToken}`,
          Accept: "application/json",
        },
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.message || `Unable to load directory (HTTP ${response.status}).`
        );
      }

      const usersList = Array.isArray(result.data?.users)
        ? result.data.users
        : Array.isArray(result.users)
        ? result.users
        : [];

      const adminsList = Array.isArray(result.data?.admins)
        ? result.data.admins
        : Array.isArray(result.admins)
        ? result.admins
        : [];

      const ridersList = Array.isArray(result.data?.riders)
        ? result.data.riders
        : Array.isArray(result.riders)
        ? result.riders
        : [];

      setDirectoryData({
        users: usersList,
        admins: adminsList,
        riders: ridersList,
      });
    } catch (err) {
      console.error("Directory API Error:", err);
      const message = err.message || "Unable to load directory.";
      setDirectoryErrors({
        users: message,
        admins: message,
        riders: message,
      });
    } finally {
      setDirectoryLoading({
        users: false,
        admins: false,
        riders: false,
      });
    }
  }, [adminToken]);

  useEffect(() => {
    if (admin && adminToken && (role === "gm" || role === "admin")) {
      fetchDashboardStats();
      fetchDirectory();
    }
  }, [admin, adminToken, role, fetchDashboardStats, fetchDirectory]);

  useEffect(() => {
    setDirectorySearch("");
  }, [directoryTab]);

  // Derived dashboard statistics
  const statCards = useMemo(() => {
    return [
      {
        title: "Total Users",
        value: stats.totalUsers ?? stats.users_count ?? stats.users ?? stats.total_users ?? 0,
        description: "Registered community members",
        icon: "users",
        color: "blue",
      },
      {
        title: "Active Riders",
        value: stats.totalRiders ?? stats.riders_count ?? stats.riders ?? stats.active_riders ?? 0,
        description: "Verified delivery fleet",
        icon: "riders",
        color: "violet",
      },
      {
        title: "Occasion Donations",
        value: stats.totalDonations ?? stats.donations_count ?? stats.donations ?? stats.total_donations ?? 0,
        description: "Kindness & occasion gifts",
        icon: "donations",
        color: "emerald",
      },
      {
        title: "Pending Requests",
        value: stats.totalRequests ?? stats.requests_count ?? stats.requests ?? stats.pending_requests ?? 0,
        description: "Requiring team attention",
        icon: "requests",
        color: "amber",
      },
      {
        title: "Job Listings",
        value: stats.totalJobs ?? stats.jobs_count ?? stats.jobs ?? 0,
        description: "Opportunities posted",
        icon: "jobs",
        color: "cyan",
      },
      {
        title: "Active Promotions",
        value: stats.totalAds ?? stats.promotions_count ?? stats.ads ?? stats.promotions ?? 0,
        description: "Live campaigns running",
        icon: "ads",
        color: "rose",
      },
    ];
  }, [stats]);

  const actions = [
    {
      title: "Live Operations",
      description: "Watch active pickups and riders on a live map.",
      icon: "◉",
      route: "/admin/live",
      color: "violet",
    },
    {
      title: "Admin Management",
      description: "Manage existing administrator accounts.",
      icon: "♙",
      route: "/admin/admin-management",
      color: "blue",
    },
    {
      title: "Create Admin",
      description: "Create an administrator account.",
      icon: "✚",
      route: "/admin/accounts/create",
      color: "violet",
    },
    {
      title: "View Reports",
      description: "Review available system reports.",
      icon: "▤",
      route: "/admin/reports",
      color: "amber",
    },
    {
      title: "Change Password",
      description: "Update your own sign-in password.",
      icon: "⚿",
      route: "/admin/change-password",
      color: "blue",
    },
  ];

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("admin");
    setAdmin(null);
    navigate("/admin/login", { replace: true });
  };

  const today = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-900 antialiased">
      <style>{`
 .dashboard-scrollbar::-webkit-scrollbar {
 width: 5px;
 }
 .dashboard-scrollbar::-webkit-scrollbar-thumb {
 background: #cbd5e1;
 border-radius: 9999px;
 }
 .dashboard-card {
 transition: all 260ms cubic-bezier(0.16, 1, 0.3, 1);
 }
 .dashboard-card:hover {
 transform: translateY(-4px);
 box-shadow: 0 20px 35px -8px rgba(15, 23, 42, 0.08);
 border-color: #cbd5e1;
 }
 `}</style>

      <div className="flex min-h-screen">
        {/* ================================== */}
        {/* SIDEBAR */}
        {/* ================================== */}
        {/* Phone menu backdrop */}
        {navOpen && (
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setNavOpen(false)}
            className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          />
        )}

        <aside
          className={`dashboard-scrollbar fixed inset-y-0 left-0 z-40 w-[265px] max-w-[85vw] flex-col overflow-y-auto border-r border-slate-200/80 bg-slate-100 shadow-2xl transition-transform duration-200 lg:z-30 lg:flex lg:translate-x-0 lg:bg-slate-100 lg:shadow-none ${
 navOpen ? "flex translate-x-0" : "hidden -translate-x-full"
 }`}
          onClick={(e) => {
            // Close the phone menu after choosing a link.
            if (e.target.closest("button") && !e.target.closest("[aria-expanded]")) setNavOpen(false);
          }}
        >
          {/* Brand header */}
          <div className="flex h-[88px] items-center gap-3.5 border-b border-slate-100 px-7">
            <motion.div
              whileHover={{ rotate: 5, scale: 1.05 }}
              className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-green-600 via-green-600 to-green-600 text-lg font-black text-white shadow-lg shadow-green-600/15"
            >
              D
            </motion.div>

            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-900">
                DWJD
              </h1>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-slate-400">
                Administration
              </p>
            </div>
          </div>

          {/* Navigation links */}
          <div className="flex-1 px-4 py-6">
            <p className="mb-2.5 px-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-400">
              Workspace
            </p>

            <button
              onClick={() => navigate("/admin/dashboard")}
              className="flex w-full items-center gap-3 rounded-xl bg-gradient-to-r from-green-50 to-green-100/50 px-4 py-3 text-left text-sm font-bold text-green-700 shadow-sm shadow-green-100"
            >
              <span className="text-base text-green-600">▦</span>
              <span>Dashboard</span>
              <span className="ml-auto h-2 w-2 rounded-full bg-green-600" />
            </button>

            <p className="mb-2.5 mt-7 px-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-400">
              Management
            </p>

            <div className="space-y-1">
              {actions.map((action) => (
                <button
                  key={action.title}
                  onClick={() => navigate(action.route)}
                  className="group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-600 transition group-hover:bg-green-50 group-hover:text-green-600">
                    {action.icon}
                  </span>
                  <span>{action.title}</span>
                </button>
              ))}
            </div>

            {/* Expandable Responsibilities Menu */}
            <div className="mt-7">
              <p className="mb-2.5 px-3 text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-400">
                Operations
              </p>

              <button
                type="button"
                onClick={() => setResponsibilitiesOpen((open) => !open)}
                aria-expanded={responsibilitiesOpen}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition ${
 responsibilitiesOpen
 ? "bg-green-50/80 text-green-700 shadow-sm"
 : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
 }`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-600">
                  ☷
                </span>
                <span className="flex-1">Responsibilities</span>
                <motion.span
                  animate={{ rotate: responsibilitiesOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-xs text-slate-400"
                >
                  ▾
                </motion.span>
              </button>

              <AnimatePresence>
                {responsibilitiesOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="my-2 ml-4 space-y-1 border-l-2 border-green-200 pl-3">
                      {/* Change A: Responsibilities menu array with GM-only Occasion Donations */}
                      {[
                        {
                          title: "Create Promotion",
                          icon: "✦",
                          route: "/admin/create-promotion",
                        },
                        {
                          title: "Create Rider",
                          icon: "↗",
                          route: "/admin/create-rider",
                        },

                        // GM ONLY
                        ...(role === "gm"
                          ? [
                              {
                                title: "Occasion Donations",
                                icon: "♥",
                                route: "/admin/occasion-donations",
                              },
                            ]
                          : []),
                      ].map((item) => (
                        <button
                          key={item.title}
                          type="button"
                          onClick={() => navigate(item.route)}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-600 transition hover:bg-green-50 hover:text-green-700"
                        >
                          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-[11px] text-slate-600">
                            {item.icon}
                          </span>
                          <span>{item.title}</span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Sidebar Footer */}
          <div className="mt-auto p-4">
            <div className="relative overflow-hidden rounded-2xl bg-green-50 p-4 text-slate-900 ring-1 ring-green-100">
              <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-green-50 blur-xl" />
              <div className="relative z-10">
                <div className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white text-xs">
                  ✦
                </div>
                <p className="text-xs font-bold">DWJD Control Center</p>
                <p className="mt-1 text-[11px] text-slate-600">
                  Manage your platform from one place.
                </p>

                <div className="mt-3 flex items-center gap-2 text-[10px] font-semibold text-green-700">
                  <span className="h-2 w-2 rounded-full bg-green-600 animate-pulse" />
                  Admin workspace
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 hover:border-rose-200 shadow-sm"
            >
              <span>↪</span>
              <span>Sign out</span>
            </button>
          </div>
        </aside>

        {/* ================================== */}
        {/* MAIN WORKSPACE CONTENT */}
        {/* ================================== */}
        <main className="min-w-0 flex-1 lg:ml-[265px]">
          {/* Header Bar */}
          <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-slate-100 px-5 backdrop-blur-xl sm:px-8 lg:px-10">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setNavOpen(true)}
                aria-label="Open menu"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-xl font-black text-green-700 active:scale-95 lg:hidden"
              >
                ☰
              </button>

              <div>
                <p className="text-sm font-bold text-slate-800">
                  DWJD Workspace
                </p>
                <p className="hidden text-xs text-slate-400 sm:block">
                  Administration / Overview Dashboard
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 sm:gap-4">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-bold text-slate-700">
                  {displayName}
                </p>
                <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-green-600">
                  {role === "gm" ? "General Manager" : "Administrator"}
                </p>
              </div>

              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-green-600 to-green-600 text-xs font-black text-white ring-4 ring-green-200 shadow-md">
                {initials || "AD"}
              </div>

              <button
                onClick={handleLogout}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 sm:hidden"
              >
                Exit
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8 sm:py-9 lg:px-10">
            {/* Hero Welcome Banner */}
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-green-700 via-green-600 to-green-800 p-7 text-white shadow-xl shadow-green-600/15 sm:p-9 lg:p-10"
            >
              <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border-[45px] border-white/10" />
              <div className="hidden" />

              <div className="relative z-10 flex flex-col justify-between gap-8 md:flex-row md:items-center">
                <div>
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.2em] text-green-700 backdrop-blur-sm">
                    <span className="h-2 w-2 rounded-full bg-green-600 animate-ping" />
                    Admin Control Panel
                  </div>

                  <h2 className="text-3xl font-black tracking-tight sm:text-4xl lg:text-[40px]">
                    Welcome back, {displayName.split(" ")[0]}!
                  </h2>

                  <p className="mt-3 max-w-xl text-sm leading-6 text-green-100/90 sm:text-base">
                    Manage your platform, monitor activity, and access your
                    administrative tools from one centralized place.
                  </p>

                  <p className="mt-4 text-xs font-medium text-green-700">
                    {today}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <button
                    onClick={fetchDashboardStats}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-900 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 backdrop-blur-sm"
                  >
                    <span>{loading ? "↻" : "↻"}</span>
                    <span>{loading ? "Refreshing..." : "Refresh"}</span>
                  </button>

                  <button
                    onClick={() => navigate("/admin/reports")}
                    className="rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-green-700 shadow-lg shadow-green-950/20 transition hover:-translate-y-0.5 hover:bg-green-50"
                  >
                    View Reports ↗
                  </button>
                </div>
              </div>
            </motion.section>

            {/* Platform Overview Metrics */}
            <section className="mt-10">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-green-600">
                    Platform Overview
                  </p>
                  <h3 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
                    Real-time Metrics
                  </h3>
                </div>

                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <span className="h-2 w-2 rounded-full bg-green-600" />
                  {loading ? "Updating data..." : "Live System Data"}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-bold text-amber-900">
                      Unable to load dashboard statistics
                    </p>
                    <p className="mt-1 break-words text-xs text-amber-800">
                      {error}
                    </p>
                  </div>

                  <button
                    onClick={fetchDashboardStats}
                    className="shrink-0 rounded-xl bg-amber-100 px-4 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-200"
                  >
                    Try again
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                {statCards.map((card, index) => (
                  <motion.div
                    key={card.title}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.35,
                      delay: index * 0.05,
                    }}
                    className="dashboard-card rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          {card.title}
                        </p>

                        <div className="mt-3 text-3xl font-black tracking-tight text-slate-900">
                          {loading && card.value === undefined ? (
                            <div className="h-9 w-24 animate-pulse rounded-lg bg-slate-100" />
                          ) : (
                            formatNumber(card.value)
                          )}
                        </div>

                        <p className="mt-1.5 text-xs text-slate-400">
                          {card.description}
                        </p>
                      </div>

                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-sm ${
 {
 blue: "bg-blue-50 text-blue-600 border border-blue-100",
 violet: "bg-green-50 text-green-600 border border-green-100",
 emerald: "bg-green-50 text-green-600 border border-green-100",
 amber: "bg-amber-50 text-amber-600 border border-amber-100",
 cyan: "bg-green-50 text-green-600 border border-green-100",
 rose: "bg-rose-50 text-rose-600 border border-rose-100",
 }[card.color]
 }`}
                      >
                        <StatIcon type={card.icon} />
                      </div>
                    </div>

                    <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full w-2/3 rounded-full ${
 {
 blue: "bg-blue-500",
 violet: "bg-green-600",
 emerald: "bg-green-600",
 amber: "bg-amber-500",
 cyan: "bg-green-600",
 rose: "bg-rose-500",
 }[card.color]
 }`}
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* People Directory */}
            <section className="mt-12">
              <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-green-600">
                    Accounts Directory
                  </p>
                  <h3 className="mt-1 text-2xl font-black tracking-tight text-slate-900">
                    People & Records
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Search and inspect registered users, administrators, and riders.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={fetchDirectory}
                  disabled={directoryLoading[directoryTab]}
                  className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>↻</span>
                  <span>{directoryLoading[directoryTab] ? "Loading..." : "Refresh directory"}</span>
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                {/* Tabs & Search Bar */}
                <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-wrap gap-2">
                    {[
                      { key: "users", label: "Users", icon: "♙" },
                      { key: "admins", label: "Administrators", icon: "🛡" },
                      { key: "riders", label: "Riders", icon: "🚴" },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setDirectoryTab(tab.key)}
                        className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
 directoryTab === tab.key
 ? "bg-green-600 text-slate-900 shadow-md shadow-green-600/15"
 : "bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
 }`}
                      >
                        <span>{tab.icon}</span>
                        <span>{tab.label}</span>
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
 directoryTab === tab.key
 ? "bg-slate-50 text-slate-900"
 : "bg-slate-200/60 text-slate-600"
 }`}
                        >
                          {directoryData[tab.key].length}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="relative block w-full lg:max-w-sm">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                      🔍
                    </span>
                    <input
                      type="search"
                      value={directorySearch}
                      onChange={(e) => setDirectorySearch(e.target.value)}
                      placeholder="Search name, email, phone..."
                      className="w-full rounded-xl border border-slate-200/80 bg-slate-50 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-green-400 focus:bg-white focus:ring-2 focus:ring-green-100"
                    />
                  </div>
                </div>

                {/* Directory Content */}
                {directoryErrors[directoryTab] ? (
                  <div role="alert" className="m-5 rounded-2xl border border-rose-200 bg-rose-50 p-5">
                    <p className="text-sm font-bold text-rose-800">
                      Unable to load {directoryTab}
                    </p>
                    <p className="mt-1 text-xs text-rose-700">
                      {directoryErrors[directoryTab]}
                    </p>
                    <button
                      type="button"
                      onClick={fetchDirectory}
                      className="mt-3 rounded-lg bg-rose-100 px-3 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-200"
                    >
                      Try again
                    </button>
                  </div>
                ) : directoryLoading[directoryTab] ? (
                  <div className="flex flex-col items-center justify-center py-20">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-green-200 border-t-green-600" />
                    <p className="mt-3 text-xs font-medium text-slate-500">
                      Loading {directoryTab}...
                    </p>
                  </div>
                ) : (
                  (() => {
                    const query = directorySearch.trim().toLowerCase();
                    const records = directoryData[directoryTab].filter((person) =>
                      [
                        personName(person),
                        personEmail(person),
                        personPhone(person),
                        person?.username,
                      ].some((value) =>
                        String(value || "").toLowerCase().includes(query)
                      )
                    );

                    return records.length === 0 ? (
                      <div className="px-5 py-16 text-center">
                        <div className="text-3xl text-slate-400">
                          {directoryTab === "users" ? "♙" : directoryTab === "admins" ? "🛡" : "🚴"}
                        </div>
                        <h4 className="mt-2 text-sm font-bold text-slate-800">
                          {query ? "No matching records found" : `No ${directoryTab} listed`}
                        </h4>
                        <p className="mt-1 text-xs text-slate-500">
                          {query
                            ? "Try refining your search keyword."
                            : "New records will automatically appear here once registered."}
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[760px] text-left">
                            <thead>
                              <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
                                <th className="px-5 py-3.5">Name</th>
                                <th className="px-5 py-3.5">Email</th>
                                <th className="px-5 py-3.5">Phone Number</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5">Account ID</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                              {records.map((person, index) => {
                                const id =
                                  person?._id ||
                                  person?.id ||
                                  person?.userId ||
                                  person?.adminId;

                                const name = personName(person);
                                const status = personStatus(person);

                                const badgeClass =
                                  status === "Active" || status === "Verified"
                                    ? "bg-green-50 text-green-700 border border-green-200/60"
                                    : status === "Inactive" || status === "Unverified"
                                    ? "bg-rose-50 text-rose-700 border border-rose-200/60"
                                    : "bg-slate-100 text-slate-600 border border-slate-200/60";

                                return (
                                  <tr
                                    key={id || `${personEmail(person)}-${index}`}
                                    className="transition hover:bg-slate-50/70"
                                  >
                                    <td className="px-5 py-3.5">
                                      <div className="flex items-center gap-3">
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-green-50 font-black text-green-700">
                                          {name.charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                          <p className="font-bold text-slate-800">
                                            {name}
                                          </p>
                                          {person?.username && (
                                            <p className="text-[11px] text-slate-400">
                                              @{person.username}
                                            </p>
                                          )}
                                        </div>
                                      </div>
                                    </td>

                                    <td className="px-5 py-3.5 text-slate-600">
                                      {personEmail(person)}
                                    </td>

                                    <td className="px-5 py-3.5 text-slate-600">
                                      {personPhone(person)}
                                    </td>

                                    <td className="px-5 py-3.5">
                                      <span
                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${badgeClass}`}
                                      >
                                        {status}
                                      </span>
                                    </td>

                                    <td className="px-5 py-3.5 font-mono text-[11px] text-slate-400">
                                      {id ? String(id).slice(-8) : "—"}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>

                        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
                          Showing {records.length} of {directoryData[directoryTab].length} records
                        </div>
                      </>
                    );
                  })()
                )}
              </div>
            </section>

            {/* Footer */}
            <footer className="mt-14 flex flex-col justify-between gap-2 border-t border-slate-200 py-6 text-xs text-slate-400 sm:flex-row">
              <p>© {new Date().getFullYear()} DWJD. All rights reserved.</p>
              <p>
                Logged in as{" "}
                <span className="font-bold text-slate-600">
                  {role === "gm" ? "General Manager" : "Administrator"}
                </span>
              </p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}