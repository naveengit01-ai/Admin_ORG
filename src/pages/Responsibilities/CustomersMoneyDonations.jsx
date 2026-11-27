import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import {
  Search,
  RefreshCw,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  IndianRupee,
  Gift,
  CalendarDays,
  UserRound,
  Mail,
  Phone,
  Image as ImageIcon,
  Video,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  X,
  FileText,
  CreditCard,
  RotateCcw,
  MessageSquare,
  LogOut,
  Inbox,
} from "lucide-react";

import { apiRequest } from "../../api.js";
import {
  ADMIN_LOGIN_PATH,
  clearAdminSession,
  isAuthError,
  isSessionExpired,
} from "../../utils/adminSession.js";

const API = "/api/occasion-donations";
const SESSION_ENDED = "SESSION_ENDED";

// ============================================
// HELPERS
// ============================================
const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
};

const formatMoney = (amount, currency = "INR") => {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "—";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
};

const getId = (item) => item?._id || item?.id || "";

const STATUS_STYLES = {
  pending_review: "bg-amber-50 text-amber-700 ring-amber-600/20",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  rejected: "bg-rose-50 text-rose-700 ring-rose-600/20",
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  refunded: "bg-sky-50 text-sky-700 ring-sky-600/20",
  refund_pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  refund_failed: "bg-rose-50 text-rose-700 ring-rose-600/20",
  not_scheduled: "bg-slate-100 text-slate-600 ring-slate-500/20",
  scheduled: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  sent: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  failed: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

const REVIEW_TABS = [
  ["Pending review", "pending_review"],
  ["Approved", "approved"],
  ["Rejected", "rejected"],
  ["All donations", "all"],
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-500/25";

// ============================================
// SMALL UI PIECES
// ============================================
function Badge({ value }) {
  const label = String(value || "unknown").replaceAll("_", " ");

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${
        STATUS_STYLES[value] || "bg-slate-100 text-slate-600 ring-slate-500/20"
      }`}
    >
      {label}
    </span>
  );
}

function Spinner({ size = 16 }) {
  return <RefreshCw size={size} className="animate-spin" />;
}

function MetricCard({ title, value, subtitle, icon: Icon, tone }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 truncate text-2xl font-extrabold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className={`rounded-xl p-3 ${tone}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 border-b border-slate-100 py-3 last:border-b-0">
      <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
        <Icon size={15} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="mt-0.5 break-words text-sm font-semibold text-slate-800">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function SectionTitle({ children }) {
  return <h3 className="mb-2 text-sm font-bold text-slate-900">{children}</h3>;
}

function Button({ variant = "secondary", className = "", children, ...props }) {
  const styles = {
    primary: "bg-teal-600 text-white shadow-sm hover:bg-teal-700",
    danger: "bg-rose-600 text-white shadow-sm hover:bg-rose-700",
    soft: "bg-rose-50 text-rose-700 hover:bg-rose-100",
    secondary: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  };

  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${focusRing} ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

function IconButton({ className = "", ...props }) {
  return (
    <button
      type="button"
      className={`rounded-lg p-2 transition active:scale-95 disabled:opacity-50 ${focusRing} ${className}`}
      {...props}
    />
  );
}

// Reusable modal with backdrop, Esc to close and enter/exit animation
function Modal({ open, onClose, children, maxWidth = "max-w-lg", z = "z-50" }) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;

    const onKey = (event) => event.key === "Escape" && onClose();
    const previous = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`fixed inset-0 ${z} flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onMouseDown={(event) => event.target === event.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            className={`flex max-h-[92vh] w-full ${maxWidth} flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl`}
            initial={reduceMotion ? false : { opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }}
            transition={{ type: "spring", damping: 28, stiffness: 340 }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ConfirmDialog({ config, onClose, busy }) {
  const danger = config?.tone === "danger";
  const Icon = config?.icon || ShieldCheck;

  return (
    <Modal open={Boolean(config)} onClose={busy ? () => {} : onClose} z="z-[70]" maxWidth="max-w-md">
      {config && (
        <div className="p-6">
          <div
            className={`mb-4 inline-flex rounded-xl p-3 ${
              danger ? "bg-rose-50 text-rose-600" : "bg-teal-50 text-teal-600"
            }`}
          >
            <Icon size={22} />
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">{config.title}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">{config.body}</p>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button
              variant={danger ? "danger" : "primary"}
              onClick={config.onConfirm}
              disabled={busy}
            >
              {busy && <Spinner />}
              {config.confirmLabel}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ============================================
// DONATION DETAILS MODAL
// ============================================
function DonationDetails({ donation, onClose, onApprove, onReject, busy }) {
  const donor = donation.donorSnapshot || {};
  const media = Array.isArray(donation.media) ? donation.media : [];
  const canReview =
    donation.adminStatus === "pending_review" && donation.paymentStatus === "paid";

  return (
    <>
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 sm:px-7">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-teal-600">Occasion donation</p>
          <h2 className="mt-1 truncate text-xl font-extrabold text-slate-900">
            {donation.occasionTitle || donation.occasionType}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Ref {donation.referenceCode || getId(donation)}
          </p>
        </div>

        <IconButton
          onClick={onClose}
          aria-label="Close details"
          className="bg-slate-100 text-slate-500 hover:bg-slate-200"
        >
          <X size={20} />
        </IconButton>
      </div>

      <div className="overflow-y-auto p-5 sm:p-7">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-emerald-50 p-4">
            <p className="text-xs font-semibold text-emerald-700">Donation amount</p>
            <p className="mt-2 text-2xl font-extrabold text-emerald-800">
              {formatMoney(donation.amount, donation.currency)}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="mb-2 text-xs font-semibold text-slate-500">Admin review</p>
            <Badge value={donation.adminStatus} />
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <p className="mb-2 text-xs font-semibold text-slate-500">Payment</p>
            <Badge value={donation.paymentStatus} />
          </div>
        </div>

        <div className="mt-7 grid gap-8 md:grid-cols-2">
          <section>
            <SectionTitle>Donor</SectionTitle>
            <DetailRow icon={UserRound} label="Name" value={donor.name} />
            <DetailRow icon={Mail} label="Email" value={donor.email} />
            <DetailRow icon={Phone} label="Phone" value={donor.phone} />
          </section>

          <section>
            <SectionTitle>Recipient</SectionTitle>
            <DetailRow icon={UserRound} label="Name" value={donation.recipientName} />
            <DetailRow icon={Mail} label="Email" value={donation.recipientEmail} />
            <DetailRow icon={Phone} label="Phone" value={donation.recipientPhone} />
          </section>
        </div>

        <div className="mt-7 grid gap-8 md:grid-cols-2">
          <section>
            <SectionTitle>Occasion</SectionTitle>
            <DetailRow icon={Gift} label="Occasion" value={donation.occasionType} />
            <DetailRow icon={FileText} label="Title" value={donation.occasionTitle} />
            <DetailRow icon={CalendarDays} label="Occasion date" value={formatDate(donation.occasionDate)} />
            <DetailRow icon={Clock} label="Greeting scheduled at" value={formatDate(donation.scheduledAt)} />
            <DetailRow icon={Clock} label="Selected greeting time" value={`${donation.scheduledWishTime || "—"} IST`} />
            <DetailRow icon={MessageSquare} label="Dedication" value={donation.dedicationName} />
          </section>

          <section>
            <SectionTitle>Payment</SectionTitle>
            <DetailRow icon={CreditCard} label="Razorpay order ID" value={donation.razorpayOrderId} />
            <DetailRow icon={CreditCard} label="Payment ID" value={donation.razorpayPaymentId} />
            <DetailRow icon={Clock} label="Paid at" value={formatDate(donation.paidAt)} />
            <DetailRow icon={Clock} label="Created at" value={formatDate(donation.createdAt)} />
            <DetailRow icon={Clock} label="Refunded at" value={formatDate(donation.refundedAt)} />
          </section>
        </div>

        {donation.donorMessage && (
          <section className="mt-7">
            <SectionTitle>Donor message</SectionTitle>
            <div className="rounded-2xl bg-slate-50 p-4 text-sm leading-7 text-slate-700">
              {donation.donorMessage}
            </div>
          </section>
        )}

        {donation.rejectionReason && (
          <section className="mt-7">
            <SectionTitle>Rejection reason</SectionTitle>
            <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">
              {donation.rejectionReason}
            </div>
          </section>
        )}

        {donation.refundError && (
          <div className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
            Refund error: {donation.refundError}
          </div>
        )}

        <section className="mt-7">
          <SectionTitle>Uploaded media ({media.length})</SectionTitle>

          {media.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
              No media was uploaded.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {media.map((item, index) => {
                const isVideo =
                  item.resourceType === "video" || item.mimeType?.startsWith("video/");

                return (
                  <div
                    key={item._id || item.driveFileId || index}
                    className="overflow-hidden rounded-xl border border-slate-200"
                  >
                    {isVideo ? (
                      <video src={item.url} controls className="h-48 w-full bg-black object-contain" />
                    ) : (
                      <a href={item.url} target="_blank" rel="noreferrer">
                        <img
                          src={item.url}
                          alt={item.name || "Donation media"}
                          className="h-48 w-full bg-slate-100 object-contain"
                        />
                      </a>
                    )}

                    <div className="flex items-center justify-between gap-2 p-3">
                      <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-700">
                        {isVideo ? <Video size={15} /> : <ImageIcon size={15} />}
                        <span className="truncate">{item.name || "Uploaded media"}</span>
                      </span>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Open media in a new tab"
                        className="text-teal-600 hover:text-teal-700"
                      >
                        <ExternalLink size={16} />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="mt-7 rounded-2xl bg-slate-50 p-4">
          <SectionTitle>Greeting delivery</SectionTitle>
          <div className="flex flex-wrap items-center gap-3">
            <Badge value={donation.greetingStatus} />
            <span className="text-xs text-slate-500">
              Attempts: {donation.greetingAttempts || 0}
            </span>
            {donation.greetingSentAt && (
              <span className="text-xs text-slate-500">
                Sent: {formatDate(donation.greetingSentAt)}
              </span>
            )}
          </div>
          {donation.greetingLastError && (
            <p className="mt-3 text-xs text-rose-600">{donation.greetingLastError}</p>
          )}
        </section>
      </div>

      {canReview && (
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-white p-4 sm:flex-row sm:justify-end sm:px-7">
          <Button variant="soft" disabled={busy} onClick={() => onReject(donation)}>
            <XCircle size={16} /> Reject and refund
          </Button>
          <Button variant="primary" disabled={busy} onClick={() => onApprove(donation)}>
            {busy ? <Spinner /> : <CheckCircle2 size={16} />} Approve donation
          </Button>
        </div>
      )}
    </>
  );
}

// ============================================
// MAIN PAGE
// ============================================
export default function CustomersMoneyDonations() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [workingId, setWorkingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [reviewFilter, setReviewFilter] = useState("pending_review");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [selectedDonation, setSelectedDonation] = useState(null);
  const [rejectingDonation, setRejectingDonation] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [confirmConfig, setConfirmConfig] = useState(null);

  // ============================================
  // SESSION: LOGOUT / EXPIRY / 401
  // ============================================
  const endSession = useCallback(
    (message) => {
      clearAdminSession(); // removes adminToken, admin and adminVerifyEmail
      navigate(ADMIN_LOGIN_PATH, { replace: true, state: message ? { message } : undefined });
    },
    [navigate]
  );

  const requestLogout = () =>
    setConfirmConfig({
      title: "Sign out of the admin portal?",
      body: "You will need to sign in again to review donations.",
      confirmLabel: "Sign out",
      tone: "danger",
      icon: LogOut,
      onConfirm: () => endSession("You have been signed out."),
    });

  useEffect(() => {
    const check = () => {
      if (isSessionExpired(localStorage.getItem("adminToken"))) {
        endSession("Your session expired. Please sign in again.");
      }
    };

    // Signing out in another tab signs out this tab too.
    const onStorage = (event) => {
      if (event.key === "adminToken" && !event.newValue) {
        endSession("You have been signed out.");
      }
    };

    check();
    const timer = setInterval(check, 30000);
    window.addEventListener("storage", onStorage);

    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", onStorage);
    };
  }, [endSession]);

  // Authenticated request. Clears the session if the token is missing, expired or rejected.
  const request = useCallback(
    async (path, options = {}) => {
      const token = localStorage.getItem("adminToken");

      if (isSessionExpired(token)) {
        endSession("Your session expired. Please sign in again.");
        throw new Error(SESSION_ENDED);
      }

      const result = await apiRequest(path, {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(options.body ? { "Content-Type": "application/json" } : {}),
        },
      });

      if (isAuthError(result)) {
        endSession("Your session expired. Please sign in again.");
        throw new Error(SESSION_ENDED);
      }

      if (!result?.ok) {
        throw new Error(result?.message || "Something went wrong.");
      }

      return result;
    },
    [endSession]
  );

  // Auto-dismiss success notices
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  // ============================================
  // LOAD DONATIONS
  // ============================================
  const loadDonations = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      try {
        const result = await request(`${API}/admin?status=${encodeURIComponent(reviewFilter)}`, {
          method: "GET",
        });

        setDonations(Array.isArray(result.donations) ? result.donations : []);
      } catch (err) {
        if (err.message !== SESSION_ENDED) {
          setError(err.message || "Unable to load donations.");
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [request, reviewFilter]
  );

  useEffect(() => {
    loadDonations();
  }, [loadDonations]);

  // ============================================
  // FILTER + METRICS
  // ============================================
  const filteredDonations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return donations.filter((item) => {
      const donor = item.donorSnapshot || {};

      const searchable = [
        item.referenceCode,
        item.occasionType,
        item.occasionTitle,
        item.recipientName,
        item.recipientEmail,
        item.recipientPhone,
        donor.name,
        donor.email,
        donor.phone,
        item.razorpayPaymentId,
        item.razorpayOrderId,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        (!query || searchable.includes(query)) &&
        (paymentFilter === "all" || item.paymentStatus === paymentFilter)
      );
    });
  }, [donations, search, paymentFilter]);

  const metrics = useMemo(() => {
    const paid = donations.filter((item) => item.paymentStatus === "paid");

    return {
      total: donations.length,
      pending: donations.filter((item) => item.adminStatus === "pending_review").length,
      approved: donations.filter((item) => item.adminStatus === "approved").length,
      rejected: donations.filter((item) => item.adminStatus === "rejected").length,
      paidAmount: paid.reduce((total, item) => total + Number(item.amount || 0), 0),
    };
  }, [donations]);

  // ============================================
  // APPROVE
  // ============================================
  const approveDonation = (donation) => {
    const id = getId(donation);

    if (!id) return setError("Donation ID is missing.");
    if (donation.paymentStatus !== "paid") return setError("Only paid donations can be approved.");
    if (donation.adminStatus !== "pending_review") return setError("This donation has already been reviewed.");

    setConfirmConfig({
      title: "Approve this donation?",
      body: `${donation.referenceCode || "This donation"} will be approved and its greeting scheduled for ${formatDate(
        donation.scheduledAt
      )}.`,
      confirmLabel: "Approve and schedule",
      tone: "primary",
      icon: CheckCircle2,
      onConfirm: () => runApprove(id),
    });
  };

  const runApprove = async (id) => {
    setWorkingId(id);
    setError("");
    setNotice("");

    try {
      const result = await request(`${API}/admin/${encodeURIComponent(id)}/approve`, {
        method: "PATCH",
      });

      setNotice(result.message || "Donation approved.");
      setConfirmConfig(null);
      setSelectedDonation(null);

      await loadDonations(true);
    } catch (err) {
      setConfirmConfig(null);
      if (err.message !== SESSION_ENDED) setError(err.message || "Unable to approve donation.");
    } finally {
      setWorkingId("");
    }
  };

  // ============================================
  // REJECT + REFUND
  // ============================================
  const openReject = (donation) => {
    setSelectedDonation(null);
    setRejectingDonation(donation);
    setRejectionReason("");
  };

  const rejectDonation = async () => {
    if (!rejectingDonation) return;

    const id = getId(rejectingDonation);

    if (rejectionReason.trim().length < 5) {
      setError("Enter a rejection reason of at least 5 characters.");
      return;
    }

    setWorkingId(id);
    setError("");
    setNotice("");

    try {
      const result = await request(`${API}/admin/${encodeURIComponent(id)}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ rejectionReason: rejectionReason.trim() }),
      });

      setNotice(result.message || "Donation rejected. The refund has been started.");
      setRejectingDonation(null);
      setRejectionReason("");

      await loadDonations(true);
    } catch (err) {
      if (err.message !== SESSION_ENDED) {
        setError(err.message || "Unable to reject donation.");
        await loadDonations(true);
      }
    } finally {
      setWorkingId("");
    }
  };

  const adminName = (() => {
    try {
      return JSON.parse(localStorage.getItem("admin") || "{}")?.name || "";
    } catch {
      return "";
    }
  })();

  const actionable = (item) =>
    item.adminStatus === "pending_review" && item.paymentStatus === "paid";

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="min-h-screen bg-slate-50">
      {/* TOP BAR */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
              <Gift size={19} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">DWJD Administration</p>
              <p className="truncate text-xs text-slate-500">
                {adminName ? `Signed in as ${adminName}` : "Occasion donations"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={() => loadDonations(true)}
              disabled={refreshing || loading}
              aria-label="Refresh donations"
            >
              <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button variant="soft" onClick={requestLogout} aria-label="Sign out">
              <LogOut size={16} />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-7">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Occasion donations
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Verify recipient details, approve greetings and manage refunds. Times are shown in IST.
          </p>
        </div>

        {/* ALERTS */}
        <AnimatePresence initial={false}>
          {error && (
            <motion.div
              key="error"
              role="alert"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p className="flex-1">{error}</p>
                <button onClick={() => setError("")} aria-label="Dismiss error" className="rounded p-0.5 hover:bg-rose-100">
                  <X size={16} />
                </button>
              </div>
            </motion.div>
          )}

          {notice && (
            <motion.div
              key="notice"
              role="status"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                <p className="flex-1">{notice}</p>
                <button onClick={() => setNotice("")} aria-label="Dismiss message" className="rounded p-0.5 hover:bg-emerald-100">
                  <X size={16} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* METRICS */}
        <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard title="Loaded donations" value={metrics.total} subtitle="In the current view" icon={Gift} tone="bg-teal-50 text-teal-600" />
          <MetricCard title="Pending review" value={metrics.pending} subtitle="Waiting for a decision" icon={Clock} tone="bg-amber-50 text-amber-600" />
          <MetricCard title="Approved" value={metrics.approved} subtitle="Greetings approved" icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" />
          <MetricCard
            title="Paid amount"
            value={formatMoney(metrics.paidAmount)}
            subtitle={`${metrics.rejected} rejected in this view`}
            icon={IndianRupee}
            tone="bg-sky-50 text-sky-600"
          />
        </div>

        {/* FILTERS */}
        <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <LayoutGroup>
            <div
              role="tablist"
              aria-label="Review status"
              className="mb-4 inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1"
            >
              {REVIEW_TABS.map(([label, value]) => {
                const active = reviewFilter === value;

                return (
                  <button
                    key={value}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setReviewFilter(value)}
                    className={`relative whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${focusRing} ${
                      active ? "text-slate-900" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="review-tab"
                        className="absolute inset-0 rounded-lg bg-white shadow-sm"
                        transition={reduceMotion ? { duration: 0 } : { type: "spring", damping: 30, stiffness: 400 }}
                      />
                    )}
                    <span className="relative">{label}</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>

          <div className="grid gap-3 lg:grid-cols-[1fr_240px]">
            <div className="relative">
              <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search donor, recipient, reference code or payment ID"
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15"
              />
            </div>

            <select
              value={paymentFilter}
              onChange={(event) => setPaymentFilter(event.target.value)}
              aria-label="Filter by payment status"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition hover:border-slate-300 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/15"
            >
              <option value="all">All payment statuses</option>
              <option value="paid">Paid</option>
              <option value="refunded">Refunded</option>
              <option value="refund_pending">Refund pending</option>
              <option value="refund_failed">Refund failed</option>
            </select>
          </div>
        </div>

        {/* TABLE */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-bold text-slate-900">Donation requests</h2>
              <p className="mt-0.5 text-xs text-slate-500">{filteredDonations.length} result(s)</p>
            </div>
            {refreshing && (
              <span className="flex items-center gap-2 text-xs text-slate-500">
                <Spinner size={13} /> Updating
              </span>
            )}
          </div>

          {loading ? (
            <div className="divide-y divide-slate-100" aria-busy="true">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex animate-pulse items-center gap-4 px-5 py-5">
                  <div className="h-10 w-10 rounded-full bg-slate-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/3 rounded bg-slate-100" />
                    <div className="h-3 w-1/2 rounded bg-slate-100" />
                  </div>
                  <div className="hidden h-6 w-20 rounded-full bg-slate-100 sm:block" />
                </div>
              ))}
            </div>
          ) : filteredDonations.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center p-8 text-center">
              <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
                <Inbox size={28} />
              </div>
              <h3 className="mt-4 font-bold text-slate-800">No donations found</h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Try another review status, clear the search, or refresh the list.
              </p>
            </div>
          ) : (
            <>
              {/* DESKTOP */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[1050px] text-left">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Donor</th>
                      <th className="px-5 py-3.5">Occasion</th>
                      <th className="px-5 py-3.5">Recipient</th>
                      <th className="px-5 py-3.5">Amount</th>
                      <th className="px-5 py-3.5">Payment</th>
                      <th className="px-5 py-3.5">Review</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredDonations.map((item) => {
                      const id = getId(item);
                      const donor = item.donorSnapshot || {};
                      const busy = workingId === id;

                      return (
                        <tr key={id} className="transition-colors hover:bg-slate-50/80">
                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-slate-900">{donor.name || "Unknown donor"}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{donor.email}</p>
                            <p className="mt-0.5 text-[11px] font-medium text-teal-600">{item.referenceCode}</p>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-slate-900">{item.occasionType}</p>
                            <p className="mt-0.5 max-w-48 truncate text-xs text-slate-500">{item.occasionTitle}</p>
                            <p className="mt-0.5 text-xs text-slate-400">{formatDate(item.occasionDate)}</p>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-slate-900">{item.recipientName}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{item.recipientEmail}</p>
                          </td>

                          <td className="px-5 py-4 text-sm font-extrabold text-slate-900">
                            {formatMoney(item.amount, item.currency)}
                          </td>

                          <td className="px-5 py-4"><Badge value={item.paymentStatus} /></td>
                          <td className="px-5 py-4"><Badge value={item.adminStatus} /></td>

                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <IconButton
                                onClick={() => setSelectedDonation(item)}
                                title="View details"
                                aria-label="View details"
                                className="border border-slate-200 text-slate-500 hover:bg-teal-50 hover:text-teal-700"
                              >
                                <Eye size={16} />
                              </IconButton>

                              {actionable(item) && (
                                <>
                                  <IconButton
                                    disabled={busy}
                                    onClick={() => approveDonation(item)}
                                    title="Approve donation"
                                    aria-label="Approve donation"
                                    className="bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
                                  >
                                    {busy ? <Spinner /> : <CheckCircle2 size={16} />}
                                  </IconButton>

                                  <IconButton
                                    disabled={busy}
                                    onClick={() => openReject(item)}
                                    title="Reject and refund"
                                    aria-label="Reject and refund"
                                    className="bg-rose-50 text-rose-600 hover:bg-rose-100"
                                  >
                                    <XCircle size={16} />
                                  </IconButton>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE */}
              <div className="divide-y divide-slate-100 lg:hidden">
                {filteredDonations.map((item) => {
                  const id = getId(item);
                  const busy = workingId === id;

                  return (
                    <article key={id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-900">{item.occasionTitle || item.occasionType}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{item.donorSnapshot?.name}</p>
                          <p className="mt-0.5 text-[11px] font-medium text-teal-600">{item.referenceCode}</p>
                        </div>
                        <p className="shrink-0 text-sm font-extrabold text-slate-900">
                          {formatMoney(item.amount, item.currency)}
                        </p>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <p className="text-slate-400">Recipient</p>
                          <p className="mt-0.5 font-semibold text-slate-700">{item.recipientName}</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Greeting time</p>
                          <p className="mt-0.5 font-semibold text-slate-700">{formatDate(item.scheduledAt)}</p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <Badge value={item.paymentStatus} />
                        <Badge value={item.adminStatus} />
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button className="!px-3 !py-2 !text-xs" onClick={() => setSelectedDonation(item)}>
                          <Eye size={15} /> Details
                        </Button>

                        {actionable(item) && (
                          <>
                            <Button variant="primary" className="!px-3 !py-2 !text-xs" disabled={busy} onClick={() => approveDonation(item)}>
                              {busy ? <Spinner size={15} /> : <CheckCircle2 size={15} />} Approve
                            </Button>
                            <Button variant="soft" className="!px-3 !py-2 !text-xs" disabled={busy} onClick={() => openReject(item)}>
                              <XCircle size={15} /> Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-teal-100 bg-teal-50 p-4 text-xs leading-6 text-teal-900">
          <ShieldCheck size={18} className="mt-0.5 shrink-0" />
          <p>
            Only approve donations with a verified payment. Approving schedules the greeting.
            Rejecting starts the refund through your backend.
          </p>
        </div>
      </main>

      {/* DETAILS */}
      <Modal open={Boolean(selectedDonation)} onClose={() => setSelectedDonation(null)} maxWidth="max-w-4xl">
        {selectedDonation && (
          <DonationDetails
            donation={selectedDonation}
            onClose={() => setSelectedDonation(null)}
            onApprove={approveDonation}
            onReject={openReject}
            busy={workingId === getId(selectedDonation)}
          />
        )}
      </Modal>

      {/* REJECT */}
      <Modal
        open={Boolean(rejectingDonation)}
        onClose={() => !workingId && setRejectingDonation(null)}
        z="z-[60]"
      >
        {rejectingDonation && (
          <div className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mb-3 inline-flex rounded-xl bg-rose-50 p-3 text-rose-600">
                  <RotateCcw size={22} />
                </div>
                <h2 className="text-xl font-extrabold text-slate-900">Reject this donation?</h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  A refund of{" "}
                  <strong className="text-slate-800">
                    {formatMoney(rejectingDonation.amount, rejectingDonation.currency)}
                  </strong>{" "}
                  will be started through Razorpay.
                </p>
              </div>

              <IconButton
                onClick={() => setRejectingDonation(null)}
                aria-label="Close"
                className="bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <X size={19} />
              </IconButton>
            </div>

            <label className="mt-6 block text-sm font-semibold text-slate-700">
              Reason for rejection
              <textarea
                rows={4}
                autoFocus
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value)}
                placeholder="Explain why this donation is being rejected"
                className="mt-2 w-full resize-none rounded-xl border border-slate-200 p-4 text-sm font-normal outline-none transition placeholder:text-slate-400 focus:border-rose-400 focus:ring-4 focus:ring-rose-500/10"
              />
            </label>
            <p className="mt-1.5 text-xs text-slate-500">
              {rejectionReason.trim().length}/5 characters minimum
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button onClick={() => setRejectingDonation(null)} disabled={Boolean(workingId)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={rejectDonation}
                disabled={Boolean(workingId) || rejectionReason.trim().length < 5}
              >
                {workingId ? <Spinner /> : <XCircle size={16} />}
                Reject and start refund
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* CONFIRM (approve / sign out) */}
      <ConfirmDialog
        config={confirmConfig}
        busy={Boolean(workingId)}
        onClose={() => setConfirmConfig(null)}
      />
    </div>
  );
}