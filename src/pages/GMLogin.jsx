import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Gift,
  Loader2,
  Lock,
  ShieldCheck,
  User,
  Zap,
} from "lucide-react";

import { adminLogin } from "../api.js";
import { clearAdminSession, isSessionExpired } from "../utils/adminSession.js";

// ==========================================
// HELPERS
// ==========================================

function getLoginData(result) {
  const data = result?.data || result;

  const admin = data?.admin || data?.user || result?.admin || null;
  const token =
    data?.token || data?.accessToken || result?.token || result?.accessToken || null;

  return { admin, token };
}

function isValidAdmin(admin, token) {
  const adminId = admin?.id || admin?._id;
  return Boolean(token && admin && adminId && ["gm", "admin"].includes(admin.role));
}

const LOGIN_ERRORS = {
  invalid_credentials: "The username or password is incorrect.",
  account_inactive: "This administrator account is inactive. Contact the GM.",
  missing_fields: "Enter both your username and password.",
  network_error: "Unable to reach the server. Check your connection and try again.",
  error: "A server error occurred. Please try again.",
};

const HIGHLIGHTS = [
  { icon: Gift, title: "Review every donation", text: "Check recipient details and media before a greeting goes out." },
  { icon: Zap, title: "Approve in one click", text: "Approved greetings are scheduled for the exact time the donor chose." },
  { icon: ShieldCheck, title: "Refunds handled safely", text: "Rejected donations start the Razorpay refund automatically." },
];

// ==========================================
// COMPONENT
// ==========================================

function GMLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const usernameRef = useRef(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);

  // Message passed from a forced logout (expired session, signed out, etc.)
  const sessionNotice = location.state?.message || "";

  const fail = (message) => {
    setError(message);
    setShakeKey((key) => key + 1);
  };

  // ========================================
  // CHECK EXISTING SESSION
  // ========================================
  useEffect(() => {
    const token = localStorage.getItem("adminToken");
    const savedAdmin = localStorage.getItem("admin");

    if (!token || !savedAdmin) return;

    try {
      const admin = JSON.parse(savedAdmin);

      if (!isSessionExpired(token) && isValidAdmin(admin, token)) {
        navigate("/admin/dashboard", { replace: true });
        return;
      }
    } catch (err) {
      console.error("Invalid stored admin session:", err);
    }

    // Invalid, outdated or expired session: remove everything.
    clearAdminSession();
  }, [navigate]);

  useEffect(() => {
    usernameRef.current?.focus();
  }, []);

  // ========================================
  // LOGIN
  // ========================================
  const handleLogin = async (event) => {
    event.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      fail("Enter your username and password.");
      return;
    }

    setLoading(true);

    try {
      const result = await adminLogin({ username: username.trim(), password });

      if (!result) {
        fail("The server returned an empty response.");
        return;
      }

      // OTP REQUIRED
      if (result.status === "otp_required") {
        const email = result.email || result.data?.email;
        if (email) localStorage.setItem("adminVerifyEmail", email);
        navigate("/admin/verify-otp");
        return;
      }

      // LOGIN SUCCESS
      if (result.status === "login_success") {
        const { admin: responseAdmin, token } = getLoginData(result);

        if (!responseAdmin || !token) {
          fail("The login response is missing the administrator details or token.");
          return;
        }

        const normalizedAdmin = {
          ...responseAdmin,
          id: String(responseAdmin.id || responseAdmin._id),
          role: responseAdmin.role,
          responsibilities: Array.isArray(responseAdmin.responsibilities)
            ? responseAdmin.responsibilities
            : [],
          must_change_password: Boolean(responseAdmin.must_change_password),
        };

        if (!isValidAdmin(normalizedAdmin, token)) {
          fail("Your account is incomplete or has an invalid role. Contact the system administrator.");
          return;
        }

        clearAdminSession();
        localStorage.setItem("adminToken", token);
        localStorage.setItem("admin", JSON.stringify(normalizedAdmin));

        navigate("/admin/dashboard", { replace: true });
        return;
      }

      // LOGIN ERRORS
      fail(
        result.message ||
          LOGIN_ERRORS[result.status] ||
          "Login failed. Check your credentials and try again."
      );
    } catch (err) {
      console.error("Admin login error:", err);
      fail("Unable to complete login. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const checkCaps = (event) => setCapsLock(event.getModifierState?.("CapsLock") ?? false);

  // ========================================
  // UI
  // ========================================
  return (
    <div className="min-h-screen bg-slate-950 text-white lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* ============ BRAND PANEL ============ */}
      <aside className="relative hidden overflow-hidden border-r border-white/5 lg:flex lg:flex-col lg:justify-between lg:p-14">
        {/* Background: soft glow + slowly rotating rings (the single ambient motion) */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_20%_10%,rgba(20,184,166,0.18),transparent),radial-gradient(50%_40%_at_90%_95%,rgba(59,130,246,0.16),transparent)]" />
        <motion.div
          aria-hidden
          animate={reduceMotion ? undefined : { rotate: 360 }}
          transition={{ duration: 120, repeat: Infinity, ease: "linear" }}
          className="pointer-events-none absolute -bottom-72 -right-72 h-[640px] w-[640px] rounded-full border border-white/[0.07]"
        >
          <div className="absolute inset-12 rounded-full border border-white/[0.06]" />
          <div className="absolute inset-28 rounded-full border border-white/[0.05]" />
          <div className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-400 shadow-[0_0_24px_6px_rgba(45,212,191,0.5)]" />
        </motion.div>

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300 ring-1 ring-teal-300/30">
            <ShieldCheck size={22} />
          </div>
          <span className="text-sm font-semibold tracking-wide text-slate-200">
            DWJD Administration
          </span>
        </div>

        <div className="relative max-w-lg">
          <motion.h2
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl"
          >
            Every donation reviewed with care.
          </motion.h2>
          <p className="mt-5 max-w-md text-base leading-7 text-slate-400">
            One place to verify donors, approve greetings and manage refunds for the whole team.
          </p>

          <ul className="mt-10 space-y-5">
            {HIGHLIGHTS.map(({ icon: Icon, title, text }, index) => (
              <motion.li
                key={title}
                initial={reduceMotion ? false : { opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 + index * 0.12, duration: 0.5, ease: "easeOut" }}
                className="flex gap-4"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/5 text-teal-300 ring-1 ring-white/10">
                  <Icon size={18} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-100">{title}</p>
                  <p className="mt-0.5 text-sm leading-6 text-slate-400">{text}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          © {new Date().getFullYear()} DWJD Administration Portal
        </p>
      </aside>

      {/* ============ FORM PANEL ============ */}
      <main className="relative flex min-h-screen items-center justify-center px-5 py-12 sm:px-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_50%_0%,rgba(20,184,166,0.10),transparent)] lg:hidden" />

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="relative w-full max-w-md"
        >
          {/* Mobile brand */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300 ring-1 ring-teal-300/30">
              <ShieldCheck size={22} />
            </div>
            <span className="text-sm font-semibold text-slate-200">DWJD Administration</span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight">Sign in</h1>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Use your administrator account to open the dashboard.
          </p>

          {/* Notices */}
          <AnimatePresence initial={false}>
            {sessionNotice && !error && (
              <motion.div
                key="notice"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-6 flex items-start gap-3 rounded-xl border border-teal-400/20 bg-teal-400/10 p-4 text-sm leading-6 text-teal-200">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                  <span>{sessionNotice}</span>
                </div>
              </motion.div>
            )}

            {error && (
              <motion.div
                key={`error-${shakeKey}`}
                role="alert"
                initial={{ opacity: 0, x: 0 }}
                animate={
                  reduceMotion
                    ? { opacity: 1 }
                    : { opacity: 1, x: [0, -8, 8, -5, 5, 0] }
                }
                transition={{ duration: 0.4 }}
                className="mt-6 flex items-start gap-3 rounded-xl border border-red-400/25 bg-red-500/10 p-4 text-sm leading-6 text-red-200"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleLogin} className="mt-8 space-y-5" noValidate>
            {/* Username */}
            <div>
              <label htmlFor="username" className="mb-2 block text-sm font-medium text-slate-300">
                Username
              </label>
              <div className="group relative">
                <User
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-teal-400"
                />
                <input
                  ref={usernameRef}
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  disabled={loading}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-3.5 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 hover:border-white/20 focus:border-teal-400 focus:bg-white/[0.05] focus:ring-4 focus:ring-teal-400/15 disabled:opacity-60"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-300">
                Password
              </label>
              <div className="group relative">
                <Lock
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 transition-colors group-focus-within:text-teal-400"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  onKeyUp={checkCaps}
                  onKeyDown={checkCaps}
                  onBlur={() => setCapsLock(false)}
                  disabled={loading}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-3.5 pl-12 pr-12 text-sm text-white outline-none transition placeholder:text-slate-600 hover:border-white/20 focus:border-teal-400 focus:bg-white/[0.05] focus:ring-4 focus:ring-teal-400/15 disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 transition hover:bg-white/5 hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <AnimatePresence>
                {capsLock && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="mt-2 flex items-center gap-2 text-xs text-amber-300"
                  >
                    <AlertCircle size={14} /> Caps Lock is on.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Submit */}
            <motion.button
              type="submit"
              disabled={loading}
              whileTap={reduceMotion || loading ? undefined : { scale: 0.98 }}
              className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-teal-500 to-cyan-600 px-5 py-4 text-sm font-bold text-white shadow-lg shadow-teal-900/30 transition hover:shadow-teal-500/25 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-400/30 disabled:cursor-not-allowed disabled:opacity-70"
            >
              <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Signing in…</span>
                </>
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight
                    size={18}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </>
              )}
            </motion.button>
          </form>

          <div className="mt-8 border-t border-white/10 pt-6">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-2 rounded-lg px-1 py-1 text-sm font-medium text-slate-400 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
            >
              <ArrowLeft size={16} /> Back to home
            </button>
          </div>
        </motion.div>
      </main>
    </div>
  );
}

export default GMLogin;
