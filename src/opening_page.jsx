import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  Check,
  ClipboardCheck,
  CreditCard,
  LockKeyhole,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";

import { clearAdminSession, isSessionExpired } from "./utils/adminSession.js";

// ==========================================
// SESSION
// ==========================================
function getAdminSession() {
  try {
    const token = localStorage.getItem("adminToken");
    const admin = JSON.parse(localStorage.getItem("admin") || "null");

    if (!token || !admin?.id || !admin?.role) return null;
    if (isSessionExpired(token)) return null;

    return { token, admin };
  } catch {
    return null;
  }
}

// ==========================================
// CONTENT
// ==========================================
const STAGES = [
  { icon: CreditCard, title: "Payment received", note: "Razorpay confirms the donation", status: "Paid", tone: "bg-green-50 text-green-700 ring-green-200" },
  { icon: ClipboardCheck, title: "Admin review", note: "Recipient details and media checked", status: "In review", tone: "bg-amber-50 text-amber-700 ring-amber-200" },
  { icon: CalendarClock, title: "Greeting scheduled", note: "Set for the time the donor chose", status: "Scheduled", tone: "bg-green-50 text-green-700 ring-green-200" },
  { icon: Send, title: "Greeting delivered", note: "Sent to the recipient on the day", status: "Sent", tone: "bg-green-50 text-green-700 ring-green-200" },
];

const FEATURES = [
  { icon: LockKeyhole, title: "Secure sign-in", text: "Verified administrator accounts with one-time codes and automatic sign-out when a session ends." },
  { icon: Users, title: "Access by responsibility", text: "Each administrator sees only the tools their role and responsibilities allow." },
  { icon: BarChart3, title: "Clear oversight", text: "Review, approval and refunds are tracked in one place, with every step visible." },
];

const STAGE_MS = 2400;

// ==========================================
// DONATION JOURNEY (the one signature animation)
// ==========================================
function DonationJourney({ reduceMotion }) {
  const [active, setActive] = useState(reduceMotion ? STAGES.length - 1 : 0);

  useEffect(() => {
    if (reduceMotion) return undefined;

    const timer = setInterval(() => {
      setActive((current) => (current + 1) % STAGES.length);
    }, STAGE_MS);

    return () => clearInterval(timer);
  }, [reduceMotion]);

  const current = STAGES[active];
  const progress = ((active + 1) / STAGES.length) * 100;

  return (
    <div className="relative">
      {/* glow behind the card */}
      <div className="hidden" />

      <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-200/60 backdrop-blur-xl sm:p-8">
        {/* Header: sample donation */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-400">Sample donation</p>
            <p className="mt-1 truncate text-lg font-bold text-slate-900">Birthday greeting</p>
            <p className="mt-0.5 text-sm text-slate-400">For Ananya · ₹501</p>
          </div>

          <div className="relative h-8 shrink-0">
            <AnimatePresence mode="wait">
              <motion.span
                key={current.status}
                initial={reduceMotion ? false : { opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.95 }}
                transition={{ duration: 0.22 }}
                className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ${current.tone}`}
              >
                {current.status}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>

        {/* Progress */}
        <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-white">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-green-400 to-green-400"
            animate={{ width: `${progress}%` }}
            transition={{ duration: reduceMotion ? 0 : 0.7, ease: "easeInOut" }}
          />
        </div>

        {/* Stages */}
        <ol className="mt-7 space-y-1">
          {STAGES.map((stage, index) => {
            const Icon = stage.icon;
            const done = index < active;
            const isActive = index === active;

            return (
              <li key={stage.title} className="relative flex gap-4">
                {/* connector line */}
                {index < STAGES.length - 1 && (
                  <span className="absolute left-[19px] top-11 h-[calc(100%-2rem)] w-px bg-white">
                    <motion.span
                      className="absolute inset-x-0 top-0 bg-green-600"
                      animate={{ height: done ? "100%" : "0%" }}
                      transition={{ duration: reduceMotion ? 0 : 0.6 }}
                    />
                  </span>
                )}

                <motion.div
                  animate={{
                    scale: isActive && !reduceMotion ? 1.08 : 1,
                  }}
                  transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  className={`relative z-10 mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-colors duration-500 ${
 done
 ? "bg-green-600 text-slate-950 ring-green-200"
 : isActive
 ? "bg-green-50 text-green-700 ring-green-200"
 : "bg-white text-slate-500 ring-slate-200"
 }`}
                >
                  {done ? <Check size={18} strokeWidth={3} /> : <Icon size={18} />}

                  {isActive && !reduceMotion && (
                    <span className="absolute inset-0 animate-ping rounded-xl bg-green-100" />
                  )}
                </motion.div>

                <div className="pb-5 pt-1.5">
                  <p
                    className={`text-sm font-semibold transition-colors duration-500 ${
 isActive || done ? "text-white" : "text-slate-500"
 }`}
                  >
                    {stage.title}
                  </p>
                  <p
                    className={`mt-0.5 text-xs leading-5 transition-colors duration-500 ${
 isActive ? "text-slate-300" : "text-slate-500"
 }`}
                  >
                    {stage.note}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

// ==========================================
// PAGE
// ==========================================
function OpeningPage() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const session = useMemo(getAdminSession, []);

  // Remove any stale or expired credentials left in the browser.
  useEffect(() => {
    if (!session && localStorage.getItem("adminToken")) {
      clearAdminSession();
    }
  }, [session]);

  if (session) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const goLogin = () => navigate("/admin/login");

  const rise = (delay = 0) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 22 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, delay, ease: "easeOut" },
  });

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-50 text-slate-900">
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0 " />
      <div className="pointer-events-none absolute inset-0 bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />

      {/* HEADER */}
      <motion.header
        initial={reduceMotion ? false : { opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-12"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-600 text-lg font-black text-white shadow-lg shadow-green-600/15">
            D
          </div>
          <div className="leading-tight">
            <p className="text-lg font-extrabold tracking-tight">DWJD</p>
            <p className="text-xs text-slate-400">Administration</p>
          </div>
        </div>

        <button
          type="button"
          onClick={goLogin}
          className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:border-green-200 hover:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-200"
        >
          Admin login
        </button>
      </motion.header>

      {/* HERO */}
      <main className="relative z-10 mx-auto grid max-w-7xl items-center gap-14 px-6 pb-16 pt-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20 lg:px-12 lg:pt-14">
        <section>
          <motion.div
            {...rise(0)}
            className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-4 py-1.5 text-sm font-medium text-green-700"
          >
            <ShieldCheck size={16} />
            Restricted to authorised administrators
          </motion.div>

          <motion.h1
            {...rise(0.1)}
            className="mt-7 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl"
          >
            Every donation reviewed, approved and delivered on time.
          </motion.h1>

          <motion.p {...rise(0.2)} className="mt-6 max-w-xl text-lg leading-8 text-slate-400">
            The DWJD Administration Portal is where your team verifies payments, approves occasion
            greetings and manages refunds, each with the access their role allows.
          </motion.p>

          <motion.div {...rise(0.3)} className="mt-9 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={goLogin}
              className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-green-600 to-green-600 px-7 py-4 font-bold text-white shadow-lg shadow-green-600/15 transition hover:shadow-green-600/15 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-200 active:scale-[0.98]"
            >
              <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              <span className="relative">Open the portal</span>
              <ArrowRight size={18} className="relative transition-transform group-hover:translate-x-1" />
            </button>

            <p className="text-sm text-slate-500">Sign-in required</p>
          </motion.div>
        </section>

        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 28, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.25, ease: "easeOut" }}
          aria-label="How a donation moves through the portal"
        >
          <DonationJourney reduceMotion={reduceMotion} />
        </motion.section>
      </main>

      {/* FEATURES */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 pb-20 lg:px-12">
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }, index) => (
            <motion.div
              key={title}
              initial={reduceMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-green-200 hover:bg-slate-50"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-green-700 ring-1 ring-green-200 transition group-hover:bg-green-100">
                <Icon size={20} />
              </div>
              <h2 className="mt-5 text-base font-bold text-slate-900">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">{text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-slate-200 py-6 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} DWJD Administration Portal
      </footer>
    </div>
  );
}

export default OpeningPage;