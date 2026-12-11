import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Check, Eye, EyeOff, KeyRound, LogOut, ShieldCheck } from "lucide-react";
import { changeAdminPassword } from "../api.js";
import { clearAdminSession } from "../utils/adminSession.js";

/*
 * Admin password change. Required after signing in with a temporary password
 * (the API blocks every other admin action until this is done), and available
 * any time from the dashboard.
 */

const RULES = [
  { id: "len", label: "At least 8 characters", test: (p) => p.length >= 8 },
  { id: "letter", label: "Contains a letter", test: (p) => /[A-Za-z]/.test(p) },
  { id: "digit", label: "Contains a number", test: (p) => /\d/.test(p) },
  { id: "mix", label: "Upper and lower case (recommended)", test: (p) => /[a-z]/.test(p) && /[A-Z]/.test(p), optional: true },
];

function readAdmin() {
  try {
    return JSON.parse(localStorage.getItem("admin") || "null");
  } catch {
    return null;
  }
}

export default function ChangePassword() {
  const navigate = useNavigate();
  const admin = readAdmin();
  const forced = Boolean(admin?.must_change_password);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const checks = useMemo(() => RULES.map((r) => ({ ...r, ok: r.test(next) })), [next]);
  const strong = checks.filter((c) => !c.optional).every((c) => c.ok);
  const matches = next.length > 0 && next === confirm;
  const canSubmit = current && strong && matches && next !== current && !loading;

  const submit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError("");
    const result = await changeAdminPassword({ current_password: current, new_password: next });
    setLoading(false);
    if (!result.ok) {
      setError(result.message || "Unable to change the password.");
      return;
    }
    setDone(true);
    setTimeout(() => navigate("/admin/dashboard", { replace: true }), 1200);
  };

  const signOut = () => {
    clearAdminSession();
    navigate("/admin/login", { replace: true });
  };

  const field = (label, value, setValue, autoComplete) => (
    <label className="block">
      <span className="text-sm font-semibold text-slate-600">{label}</span>
      <div className="relative mt-2">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete={autoComplete}
          maxLength={128}
          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-12 text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-green-200 focus:bg-white focus:ring-4 focus:ring-green-200"
        />
      </div>
    </label>
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10 text-slate-900">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hidden" />
        <div className="hidden" />
      </div>

      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-2xl backdrop-blur"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100 text-green-700">
          {done ? <ShieldCheck size={28} /> : <KeyRound size={28} />}
        </div>

        <h1 className="mt-6 text-2xl font-black">{done ? "Password updated" : forced ? "Set your own password" : "Change password"}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          {done
            ? "Taking you to your dashboard…"
            : forced
              ? "You signed in with a temporary password. Choose a new one to unlock your workspace."
              : "Other devices signed in to this account will be signed out."}
        </p>

        {!done && (
          <>
            <div className="mt-7 space-y-4">
              {field("Current (temporary) password", current, setCurrent, "current-password")}
              {field("New password", next, setNext, "new-password")}
              {field("Confirm new password", confirm, setConfirm, "new-password")}
            </div>

            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              {show ? <EyeOff size={14} /> : <Eye size={14} />} {show ? "Hide" : "Show"} passwords
            </button>

            <ul className="mt-5 space-y-2 text-sm">
              {checks.map((c) => (
                <li key={c.id} className={`flex items-center gap-2 ${c.ok ? "text-green-400" : "text-slate-500"}`}>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full ${c.ok ? "bg-green-500/20" : "bg-slate-100"}`}>
                    <Check size={12} />
                  </span>
                  {c.label}
                </li>
              ))}
              <li className={`flex items-center gap-2 ${matches ? "text-green-400" : "text-slate-500"}`}>
                <span className={`flex h-5 w-5 items-center justify-center rounded-full ${matches ? "bg-green-500/20" : "bg-slate-100"}`}>
                  <Check size={12} />
                </span>
                Passwords match
              </li>
            </ul>

            {error && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </motion.p>
            )}

            <button
              type="submit"
              disabled={!canSubmit}
              className="mt-6 w-full rounded-xl bg-green-600 px-6 py-3 font-bold text-white shadow-lg shadow-green-600/15 transition hover:bg-green-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? "Saving…" : "Update password"}
            </button>

            <div className="mt-4 flex items-center justify-between text-sm">
              {!forced ? (
                <button type="button" onClick={() => navigate("/admin/dashboard")} className="text-slate-500 hover:text-slate-900">
                  ← Back
                </button>
              ) : (
                <span />
              )}
              <button type="button" onClick={signOut} className="inline-flex items-center gap-2 text-red-700 hover:text-red-700">
                <LogOut size={14} /> Sign out
              </button>
            </div>
          </>
        )}
      </motion.form>
    </div>
  );
}
