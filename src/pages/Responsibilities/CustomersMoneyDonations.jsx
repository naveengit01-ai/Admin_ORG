import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AnimatePresence,
  LayoutGroup,
  animate,
  motion,
  useReducedMotion,
} from "framer-motion";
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
// STYLES (glass surfaces, ambient background)
// ============================================
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

.ga-root { font-family: 'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif; }
.ga-display { font-family: 'Fraunces', Georgia, serif; font-optical-sizing: auto; }

.ga-glass {
  background: linear-gradient(145deg, rgba(255,255,255,.085), rgba(255,255,255,.035));
  border: 1px solid rgba(255,255,255,.12);
  backdrop-filter: blur(18px) saturate(140%);
  -webkit-backdrop-filter: blur(18px) saturate(140%);
  box-shadow: 0 8px 32px -12px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.08);
}
.ga-glass-strong {
  background: linear-gradient(160deg, rgba(22,32,52,.82), rgba(10,16,30,.88));
  border: 1px solid rgba(255,255,255,.14);
  backdrop-filter: blur(28px) saturate(150%);
  -webkit-backdrop-filter: blur(28px) saturate(150%);
  box-shadow: 0 30px 80px -20px rgba(0,0,0,.8), inset 0 1px 0 rgba(255,255,255,.1);
}
.ga-glass-hover { transition: transform .25s ease, border-color .25s ease, box-shadow .25s ease; }
.ga-glass-hover:hover { transform: translateY(-3px); border-color: rgba(94,234,212,.35); box-shadow: 0 18px 40px -16px rgba(20,184,166,.35), inset 0 1px 0 rgba(255,255,255,.1); }

.ga-input {
  background: rgba(255,255,255,.05);
  border: 1px solid rgba(255,255,255,.12);
  color: #fff;
  transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
}
.ga-input::placeholder { color: rgba(148,163,184,.7); }
.ga-input:hover { border-color: rgba(255,255,255,.22); }
.ga-input:focus { outline: none; border-color: rgba(45,212,191,.7); background: rgba(255,255,255,.08); box-shadow: 0 0 0 4px rgba(45,212,191,.14); }

.ga-btn-primary { background: linear-gradient(135deg,#2dd4bf,#10b981); color: #052e26; box-shadow: 0 10px 28px -10px rgba(16,185,129,.7); }
.ga-btn-primary:not(:disabled):hover { filter: brightness(1.08); box-shadow: 0 14px 34px -10px rgba(16,185,129,.85); }
.ga-btn-danger { background: linear-gradient(135deg,#fb7185,#e11d48); color: #fff; box-shadow: 0 10px 28px -10px rgba(225,29,72,.7); }
.ga-btn-danger:not(:disabled):hover { filter: brightness(1.08); }

@keyframes ga-drift-a { 0%,100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(70px,50px,0); } }
@keyframes ga-drift-b { 0%,100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(-60px,-40px,0); } }
@keyframes ga-drift-c { 0%,100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(40px,-60px,0); } }
@keyframes ga-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
.ga-drift-a { animation: ga-drift-a 24s ease-in-out infinite; }
.ga-drift-b { animation: ga-drift-b 28s ease-in-out infinite; }
.ga-drift-c { animation: ga-drift-c 32s ease-in-out infinite; }
.ga-skel { background: linear-gradient(100deg, rgba(255,255,255,.05) 30%, rgba(255,255,255,.14) 50%, rgba(255,255,255,.05) 70%); background-size: 200% 100%; animation: ga-shimmer 1.5s linear infinite; }

.ga-root ::-webkit-scrollbar { width: 10px; height: 10px; }
.ga-root ::-webkit-scrollbar-thumb { background: rgba(255,255,255,.14); border-radius: 9999px; border: 2px solid transparent; background-clip: padding-box; }
.ga-root ::-webkit-scrollbar-track { background: transparent; }

@media (prefers-reduced-motion: reduce) {
  .ga-drift-a, .ga-drift-b, .ga-drift-c, .ga-skel { animation: none !important; }
  .ga-glass-hover:hover { transform: none; }
}
`;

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
  pending_review: "bg-amber-400/15 text-amber-200 ring-amber-300/30",
  approved: "bg-emerald-400/15 text-emerald-200 ring-emerald-300/30",
  rejected: "bg-rose-400/15 text-rose-200 ring-rose-300/30",
  paid: "bg-emerald-400/15 text-emerald-200 ring-emerald-300/30",
  refunded: "bg-sky-400/15 text-sky-200 ring-sky-300/30",
  refund_pending: "bg-amber-400/15 text-amber-200 ring-amber-300/30",
  refund_failed: "bg-rose-400/15 text-rose-200 ring-rose-300/30",
  not_scheduled: "bg-slate-400/15 text-slate-300 ring-slate-300/25",
  scheduled: "bg-indigo-400/15 text-indigo-200 ring-indigo-300/30",
  sent: "bg-emerald-400/15 text-emerald-200 ring-emerald-300/30",
  failed: "bg-rose-400/15 text-rose-200 ring-rose-300/30",
};

const REVIEW_TABS = [
  ["Pending review", "pending_review"],
  ["Approved", "approved"],
  ["Rejected", "rejected"],
  ["All donations", "all"],
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-400/30";

const isActionable = (item) =>
  item.adminStatus === "pending_review" && item.paymentStatus === "paid";

// ---- Drive-safe media URLs -------------------------------------------
// Plain Drive links often fail inside <img>. Try thumbnail endpoints first.
const getDriveId = (item) => {
  if (item?.driveFileId) return item.driveFileId;
  const url = item?.url || "";
  const match = url.match(/[?&]id=([\w-]+)/) || url.match(/\/d\/([\w-]+)/);
  return match ? match[1] : null;
};

const getImageCandidates = (item) => {
  const id = getDriveId(item);
  const list = [item.thumbnailUrl, item.previewUrl];

  if (id) {
    list.push(
      `https://drive.google.com/thumbnail?id=${id}&sz=w1600`,
      `https://lh3.googleusercontent.com/d/${id}=w1600`
    );
  }

  list.push(item.url);

  if (id) list.push(`https://drive.google.com/uc?export=view&id=${id}`);

  return [...new Set(list.filter(Boolean))];
};

const getOriginalLink = (item) => {
  const id = getDriveId(item);
  return id ? `https://drive.google.com/file/d/${id}/view` : item.url;
};

// ============================================
// SMALL UI PIECES
// ============================================
function Badge({ value }) {
  const label = String(value || "unknown").replaceAll("_", " ");

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ring-1 ring-inset ${
        STATUS_STYLES[value] || "bg-slate-400/15 text-slate-300 ring-slate-300/25"
      }`}
    >
      {label}
    </span>
  );
}

function Spinner({ size = 16 }) {
  return <RefreshCw size={size} className="animate-spin" />;
}

function CountUp({ value, format = (v) => Math.round(v).toLocaleString("en-IN") }) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(reduceMotion ? value : 0);
  const previous = useRef(0);

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(value);
      return undefined;
    }

    const from = previous.current;
    previous.current = value;

    const controls = animate(from, value, {
      duration: 0.9,
      ease: "easeOut",
      onUpdate: (latest) => setDisplay(latest),
    });

    return () => controls.stop();
  }, [value, reduceMotion]);

  return <>{format(display)}</>;
}

function MetricCard({ title, value, format, subtitle, icon: Icon, glow, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.08, duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
      className="ga-glass ga-glass-hover rounded-3xl p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-400">{title}</p>
          <p className="ga-display mt-2 truncate text-3xl font-extrabold tracking-tight text-white">
            <CountUp value={value} format={format} />
          </p>
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>
        <div
          className={`rounded-2xl p-3 ring-1 ring-inset ring-white/10 ${glow}`}
        >
          <Icon size={20} />
        </div>
      </div>
    </motion.div>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 border-b border-white/[0.07] py-3 last:border-b-0">
      <div className="rounded-lg bg-white/[0.07] p-2 text-teal-300">
        <Icon size={15} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="mt-0.5 break-words text-sm font-semibold text-slate-100">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function SectionTitle({ children }) {
  return <h3 className="mb-2 text-sm font-bold text-white">{children}</h3>;
}

function Button({ variant = "secondary", className = "", children, ...props }) {
  const styles = {
    primary: "ga-btn-primary",
    danger: "ga-btn-danger",
    soft: "bg-rose-400/10 text-rose-200 ring-1 ring-inset ring-rose-300/20 hover:bg-rose-400/20",
    secondary:
      "bg-white/[0.06] text-slate-200 ring-1 ring-inset ring-white/12 hover:bg-white/[0.12]",
  };

  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${focusRing} ${styles[variant]} ${className}`}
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
      className={`rounded-xl p-2.5 transition duration-200 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 disabled:hover:translate-y-0 ${focusRing} ${className}`}
      {...props}
    />
  );
}

// Glass modal with backdrop, Esc to close and spring enter/exit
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
          className={`fixed inset-0 ${z} flex items-end justify-center bg-slate-950/70 p-0 backdrop-blur-md sm:items-center sm:p-4`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onMouseDown={(event) => event.target === event.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            className={`ga-glass-strong flex max-h-[92vh] w-full ${maxWidth} flex-col overflow-hidden rounded-t-3xl text-white sm:rounded-3xl`}
            initial={reduceMotion ? false : { opacity: 0, y: 32, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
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
    <Modal
      open={Boolean(config)}
      onClose={busy ? () => {} : onClose}
      z="z-[70]"
      maxWidth="max-w-md"
    >
      {config && (
        <div className="p-6">
          <div
            className={`mb-4 inline-flex rounded-2xl p-3 ring-1 ring-inset ${
              danger
                ? "bg-rose-400/15 text-rose-300 ring-rose-300/25"
                : "bg-teal-400/15 text-teal-300 ring-teal-300/25"
            }`}
          >
            <Icon size={22} />
          </div>
          <h2 className="ga-display text-xl font-extrabold text-white">{config.title}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">{config.body}</p>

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
// MEDIA PREVIEW (Drive-safe, with fallbacks)
// ============================================
function AdminMedia({ item, isVideo }) {
  const candidates = useMemo(() => getImageCandidates(item), [item]);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const driveId = getDriveId(item);
  const link = getOriginalLink(item);

  if (isVideo && driveId) {
    return (
      <iframe
        title={item.name || "Video"}
        src={`https://drive.google.com/file/d/${driveId}/preview`}
        allow="autoplay; fullscreen"
        allowFullScreen
        className="h-52 w-full bg-black"
      />
    );
  }

  if (isVideo) {
    return (
      <video src={item.url} controls className="h-52 w-full bg-black object-contain" />
    );
  }

  const src = candidates[index];

  if (!src) {
    return (
      <div className="flex h-52 w-full flex-col items-center justify-center gap-2 bg-white/[0.04] px-4 text-center">
        <ImageIcon size={26} className="text-slate-500" />
        <p className="text-xs text-slate-400">Preview unavailable</p>
        <div className="flex gap-2">
          <Button
            className="!px-3 !py-1.5 !text-xs"
            onClick={() => {
              setIndex(0);
              setLoaded(false);
            }}
          >
            Try again
          </Button>
          {link && (
            <a
              href={link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center rounded-xl bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-teal-300 ring-1 ring-inset ring-white/12 transition hover:bg-white/[0.12]"
            >
              Open in Drive
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <a href={link} target="_blank" rel="noreferrer" className="relative block h-52 w-full overflow-hidden bg-black/30">
      {!loaded && <span className="ga-skel absolute inset-0" />}
      <img
        key={src}
        src={src}
        alt={item.name || "Donation media"}
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(false);
          setIndex((i) => i + 1);
        }}
        className={`h-full w-full object-contain transition duration-500 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </a>
  );
}

// ============================================
// DONATION DETAILS MODAL
// ============================================
function DonationDetails({ donation, onClose, onApprove, onReject, busy }) {
  const donor = donation.donorSnapshot || {};
  const media = Array.isArray(donation.media) ? donation.media : [];
  const canReview = isActionable(donation);

  return (
    <>
      <div className="flex items-start justify-between gap-4 border-b border-white/10 p-5 sm:px-7">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-teal-300">Occasion donation</p>
          <h2 className="ga-display mt-1 truncate text-2xl font-extrabold text-white">
            {donation.occasionTitle || donation.occasionType}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Ref {donation.referenceCode || getId(donation)}
          </p>
        </div>

        <IconButton
          onClick={onClose}
          aria-label="Close details"
          className="bg-white/[0.07] text-slate-300 hover:bg-white/[0.14]"
        >
          <X size={20} />
        </IconButton>
      </div>

      <div className="overflow-y-auto p-5 sm:p-7">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-gradient-to-br from-emerald-400/20 to-teal-400/5 p-4 ring-1 ring-inset ring-emerald-300/20">
            <p className="text-xs font-semibold text-emerald-200">Donation amount</p>
            <p className="ga-display mt-2 text-3xl font-extrabold text-white">
              {formatMoney(donation.amount, donation.currency)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.05] p-4 ring-1 ring-inset ring-white/10">
            <p className="mb-2 text-xs font-semibold text-slate-400">Admin review</p>
            <Badge value={donation.adminStatus} />
          </div>
          <div className="rounded-2xl bg-white/[0.05] p-4 ring-1 ring-inset ring-white/10">
            <p className="mb-2 text-xs font-semibold text-slate-400">Payment</p>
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
            <div className="rounded-2xl bg-white/[0.05] p-4 text-sm leading-7 text-slate-200 ring-1 ring-inset ring-white/10">
              {donation.donorMessage}
            </div>
          </section>
        )}

        {donation.rejectionReason && (
          <section className="mt-7">
            <SectionTitle>Rejection reason</SectionTitle>
            <div className="rounded-2xl bg-rose-400/10 p-4 text-sm text-rose-200 ring-1 ring-inset ring-rose-300/20">
              {donation.rejectionReason}
            </div>
          </section>
        )}

        {donation.refundError && (
          <div className="mt-4 rounded-xl bg-rose-400/10 p-4 text-sm text-rose-200 ring-1 ring-inset ring-rose-300/20">
            Refund error: {donation.refundError}
          </div>
        )}

        <section className="mt-7">
          <SectionTitle>Uploaded media ({media.length})</SectionTitle>

          {media.length === 0 ? (
            <p className="rounded-xl bg-white/[0.04] p-5 text-center text-sm text-slate-400">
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
                    className="overflow-hidden rounded-2xl bg-white/[0.04] ring-1 ring-inset ring-white/10"
                  >
                    <AdminMedia item={item} isVideo={isVideo} />

                    <div className="flex items-center justify-between gap-2 border-t border-white/10 p-3">
                      <span className="flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-200">
                        {isVideo ? <Video size={15} /> : <ImageIcon size={15} />}
                        <span className="truncate">{item.name || "Uploaded media"}</span>
                      </span>
                      <a
                        href={getOriginalLink(item)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="Open media in a new tab"
                        className="text-teal-300 transition hover:text-teal-200"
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

        <section className="mt-7 rounded-2xl bg-white/[0.05] p-4 ring-1 ring-inset ring-white/10">
          <SectionTitle>Greeting delivery</SectionTitle>
          <div className="flex flex-wrap items-center gap-3">
            <Badge value={donation.greetingStatus} />
            <span className="text-xs text-slate-400">
              Attempts: {donation.greetingAttempts || 0}
            </span>
            {donation.greetingSentAt && (
              <span className="text-xs text-slate-400">
                Sent: {formatDate(donation.greetingSentAt)}
              </span>
            )}
          </div>
          {donation.greetingLastError && (
            <p className="mt-3 text-xs text-rose-300">{donation.greetingLastError}</p>
          )}
        </section>
      </div>

      {canReview && (
        <div className="flex flex-col-reverse gap-3 border-t border-white/10 bg-black/20 p-4 sm:flex-row sm:justify-end sm:px-7">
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
  // Errors for the reject modal are shown INSIDE the modal,
  // because the page banner sits behind the overlay.
  const [rejectError, setRejectError] = useState("");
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
    setRejectError("");
  };

  const closeReject = () => {
    if (workingId) return;
    setRejectingDonation(null);
    setRejectError("");
  };

  const rejectDonation = async () => {
    if (!rejectingDonation) return;

    const id = getId(rejectingDonation);

    if (rejectionReason.trim().length < 5) {
      setRejectError("Enter a rejection reason of at least 5 characters.");
      return;
    }

    setWorkingId(id);
    setError("");
    setRejectError("");
    setNotice("");

    try {
      const result = await request(`${API}/admin/${encodeURIComponent(id)}/reject`, {
        method: "PATCH",
        body: JSON.stringify({ reason: rejectionReason.trim(),rejectionReason: rejectionReason.trim() }),
      });

      setNotice(result.message || "Donation rejected. The refund has been started.");
      setRejectingDonation(null);
      setRejectionReason("");

      await loadDonations(true);
    } catch (err) {
      if (err.message !== SESSION_ENDED) {
        // Show the server's exact message inside the modal
        setRejectError(err.message || "Unable to reject donation.");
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

  const rowMotion = (index) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    transition: { delay: Math.min(index, 10) * 0.04, duration: 0.35, ease: "easeOut" },
  });

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="ga-root relative min-h-screen overflow-x-hidden bg-[#070b14] text-white selection:bg-teal-400/30">
      <style>{STYLES}</style>

      {/* Ambient background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="ga-drift-a absolute -left-40 -top-20 h-[30rem] w-[30rem] rounded-full bg-teal-500/20 blur-[130px]" />
        <div className="ga-drift-b absolute -right-40 top-1/3 h-[30rem] w-[30rem] rounded-full bg-indigo-500/20 blur-[130px]" />
        <div className="ga-drift-c absolute bottom-[-10rem] left-1/3 h-[26rem] w-[26rem] rounded-full bg-emerald-500/15 blur-[130px]" />
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage: "radial-gradient(ellipse at 50% 0%, black 15%, transparent 70%)",
            WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 15%, transparent 70%)",
          }}
        />
      </div>

      {/* TOP BAR */}
      <header className="ga-glass sticky top-0 z-40 rounded-none border-x-0 border-t-0">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-300 to-emerald-500 text-[#052e26] shadow-lg shadow-teal-500/30">
              <Gift size={19} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">DWJD Administration</p>
              <p className="truncate text-xs text-slate-400">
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

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.2, 0.7, 0.2, 1] }}
          className="mb-8"
        >
          <h1 className="ga-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Occasion donations
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Verify recipient details, approve greetings and manage refunds. Times are shown in IST.
          </p>
        </motion.div>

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
              <div className="mb-5 flex items-start gap-3 rounded-2xl bg-rose-400/10 p-4 text-sm text-rose-100 ring-1 ring-inset ring-rose-300/25 backdrop-blur">
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-300" />
                <p className="flex-1">{error}</p>
                <button
                  onClick={() => setError("")}
                  aria-label="Dismiss error"
                  className="rounded p-0.5 transition hover:bg-white/10"
                >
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
              <div className="mb-5 flex items-start gap-3 rounded-2xl bg-emerald-400/10 p-4 text-sm text-emerald-100 ring-1 ring-inset ring-emerald-300/25 backdrop-blur">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-300" />
                <p className="flex-1">{notice}</p>
                <button
                  onClick={() => setNotice("")}
                  aria-label="Dismiss message"
                  className="rounded p-0.5 transition hover:bg-white/10"
                >
                  <X size={16} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* METRICS */}
        <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            index={0}
            title="Loaded donations"
            value={metrics.total}
            subtitle="In the current view"
            icon={Gift}
            glow="bg-teal-400/15 text-teal-300"
          />
          <MetricCard
            index={1}
            title="Pending review"
            value={metrics.pending}
            subtitle="Waiting for a decision"
            icon={Clock}
            glow="bg-amber-400/15 text-amber-300"
          />
          <MetricCard
            index={2}
            title="Approved"
            value={metrics.approved}
            subtitle="Greetings approved"
            icon={CheckCircle2}
            glow="bg-emerald-400/15 text-emerald-300"
          />
          <MetricCard
            index={3}
            title="Paid amount"
            value={metrics.paidAmount}
            format={(v) => formatMoney(v)}
            subtitle={`${metrics.rejected} rejected in this view`}
            icon={IndianRupee}
            glow="bg-sky-400/15 text-sky-300"
          />
        </div>

        {/* FILTERS */}
        <div className="ga-glass mb-5 rounded-3xl p-4 sm:p-5">
          <LayoutGroup>
            <div
              role="tablist"
              aria-label="Review status"
              className="mb-4 inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-black/25 p-1 ring-1 ring-inset ring-white/10"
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
                    className={`relative whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${focusRing} ${
                      active ? "text-white" : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="review-tab"
                        className="absolute inset-0 rounded-xl bg-white/[0.12] shadow-lg shadow-black/20 ring-1 ring-inset ring-white/15"
                        transition={
                          reduceMotion
                            ? { duration: 0 }
                            : { type: "spring", damping: 30, stiffness: 400 }
                        }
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
              <Search
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search donor, recipient, reference code or payment ID"
                className="ga-input w-full rounded-xl py-3 pl-11 pr-4 text-sm"
              />
            </div>

            <select
              value={paymentFilter}
              onChange={(event) => setPaymentFilter(event.target.value)}
              aria-label="Filter by payment status"
              className="ga-input w-full rounded-xl px-4 py-3 text-sm"
            >
              <option className="bg-slate-900" value="all">All payment statuses</option>
              <option className="bg-slate-900" value="paid">Paid</option>
              <option className="bg-slate-900" value="refunded">Refunded</option>
              <option className="bg-slate-900" value="refund_pending">Refund pending</option>
              <option className="bg-slate-900" value="refund_failed">Refund failed</option>
            </select>
          </div>
        </div>

        {/* TABLE */}
        <div className="ga-glass overflow-hidden rounded-3xl">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div>
              <h2 className="font-bold text-white">Donation requests</h2>
              <p className="mt-0.5 text-xs text-slate-400">{filteredDonations.length} result(s)</p>
            </div>
            {refreshing && (
              <span className="flex items-center gap-2 text-xs text-slate-400">
                <Spinner size={13} /> Updating
              </span>
            )}
          </div>

          {loading ? (
            <div className="divide-y divide-white/10" aria-busy="true">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-center gap-4 px-5 py-5">
                  <div className="ga-skel h-10 w-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="ga-skel h-3 w-1/3 rounded" />
                    <div className="ga-skel h-3 w-1/2 rounded" />
                  </div>
                  <div className="ga-skel hidden h-6 w-20 rounded-full sm:block" />
                </div>
              ))}
            </div>
          ) : filteredDonations.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center p-8 text-center">
              <div className="rounded-2xl bg-white/[0.06] p-4 text-slate-400 ring-1 ring-inset ring-white/10">
                <Inbox size={28} />
              </div>
              <h3 className="mt-4 font-bold text-white">No donations found</h3>
              <p className="mt-1 max-w-sm text-sm text-slate-400">
                Try another review status, clear the search, or refresh the list.
              </p>
            </div>
          ) : (
            <>
              {/* DESKTOP */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[1050px] text-left">
                  <thead className="bg-black/20 text-xs font-semibold text-slate-400">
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

                  <tbody className="divide-y divide-white/[0.07]">
                    {filteredDonations.map((item, index) => {
                      const id = getId(item);
                      const donor = item.donorSnapshot || {};
                      const busy = workingId === id;

                      return (
                        <motion.tr
                          key={id}
                          {...rowMotion(index)}
                          className="transition-colors hover:bg-white/[0.05]"
                        >
                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-white">{donor.name || "Unknown donor"}</p>
                            <p className="mt-0.5 text-xs text-slate-400">{donor.email}</p>
                            <p className="mt-0.5 text-[11px] font-medium text-teal-300">{item.referenceCode}</p>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-white">{item.occasionType}</p>
                            <p className="mt-0.5 max-w-48 truncate text-xs text-slate-400">{item.occasionTitle}</p>
                            <p className="mt-0.5 text-xs text-slate-500">{formatDate(item.occasionDate)}</p>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-white">{item.recipientName}</p>
                            <p className="mt-0.5 text-xs text-slate-400">{item.recipientEmail}</p>
                          </td>

                          <td className="ga-display px-5 py-4 text-lg font-extrabold text-white">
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
                                className="bg-white/[0.06] text-slate-300 ring-1 ring-inset ring-white/12 hover:bg-teal-400/15 hover:text-teal-200"
                              >
                                <Eye size={16} />
                              </IconButton>

                              {isActionable(item) && (
                                <>
                                  <IconButton
                                    disabled={busy}
                                    onClick={() => approveDonation(item)}
                                    title="Approve donation"
                                    aria-label="Approve donation"
                                    className="ga-btn-primary"
                                  >
                                    {busy ? <Spinner /> : <CheckCircle2 size={16} />}
                                  </IconButton>

                                  <IconButton
                                    disabled={busy}
                                    onClick={() => openReject(item)}
                                    title="Reject and refund"
                                    aria-label="Reject and refund"
                                    className="bg-rose-400/10 text-rose-200 ring-1 ring-inset ring-rose-300/20 hover:bg-rose-400/20"
                                  >
                                    <XCircle size={16} />
                                  </IconButton>
                                </>
                              )}
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE */}
              <div className="divide-y divide-white/[0.07] lg:hidden">
                {filteredDonations.map((item, index) => {
                  const id = getId(item);
                  const busy = workingId === id;

                  return (
                    <motion.article key={id} {...rowMotion(index)} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-bold text-white">{item.occasionTitle || item.occasionType}</p>
                          <p className="mt-0.5 text-xs text-slate-400">{item.donorSnapshot?.name}</p>
                          <p className="mt-0.5 text-[11px] font-medium text-teal-300">{item.referenceCode}</p>
                        </div>
                        <p className="ga-display shrink-0 text-lg font-extrabold text-white">
                          {formatMoney(item.amount, item.currency)}
                        </p>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                        <div>
                          <p className="text-slate-500">Recipient</p>
                          <p className="mt-0.5 font-semibold text-slate-200">{item.recipientName}</p>
                        </div>
                        <div>
                          <p className="text-slate-500">Greeting time</p>
                          <p className="mt-0.5 font-semibold text-slate-200">{formatDate(item.scheduledAt)}</p>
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

                        {isActionable(item) && (
                          <>
                            <Button
                              variant="primary"
                              className="!px-3 !py-2 !text-xs"
                              disabled={busy}
                              onClick={() => approveDonation(item)}
                            >
                              {busy ? <Spinner size={15} /> : <CheckCircle2 size={15} />} Approve
                            </Button>
                            <Button
                              variant="soft"
                              className="!px-3 !py-2 !text-xs"
                              disabled={busy}
                              onClick={() => openReject(item)}
                            >
                              <XCircle size={15} /> Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-2xl bg-teal-400/[0.07] p-4 text-xs leading-6 text-teal-100 ring-1 ring-inset ring-teal-300/20 backdrop-blur">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-teal-300" />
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
      <Modal open={Boolean(rejectingDonation)} onClose={closeReject} z="z-[60]">
        {rejectingDonation && (
          <div className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mb-3 inline-flex rounded-2xl bg-rose-400/15 p-3 text-rose-300 ring-1 ring-inset ring-rose-300/25">
                  <RotateCcw size={22} />
                </div>
                <h2 className="ga-display text-2xl font-extrabold text-white">Reject this donation?</h2>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  A refund of{" "}
                  <strong className="text-white">
                    {formatMoney(rejectingDonation.amount, rejectingDonation.currency)}
                  </strong>{" "}
                  will be started through Razorpay.
                </p>
              </div>

              <IconButton
                onClick={closeReject}
                aria-label="Close"
                className="bg-white/[0.07] text-slate-300 hover:bg-white/[0.14]"
              >
                <X size={19} />
              </IconButton>
            </div>

            <label className="mt-6 block text-sm font-semibold text-slate-200">
              Reason for rejection
              <textarea
                rows={4}
                autoFocus
                value={rejectionReason}
                onChange={(event) => {
                  setRejectionReason(event.target.value);
                  if (rejectError) setRejectError("");
                }}
                placeholder="Explain why this donation is being rejected"
                className="ga-input mt-2 w-full resize-none rounded-xl p-4 text-sm font-normal"
              />
            </label>
            <p className="mt-1.5 text-xs text-slate-500">
              {rejectionReason.trim().length}/5 characters minimum
            </p>

            <AnimatePresence initial={false}>
              {rejectError && (
                <motion.div
                  key="reject-error"
                  role="alert"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 flex items-start gap-2 rounded-xl bg-rose-400/10 p-3 text-sm text-rose-100 ring-1 ring-inset ring-rose-300/25">
                    <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-300" />
                    <span>{rejectError}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button onClick={closeReject} disabled={Boolean(workingId)}>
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