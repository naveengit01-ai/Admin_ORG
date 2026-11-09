
import { useCallback, useEffect, useMemo, useState } from "react";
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
  Filter,
} from "lucide-react";

import { BASE_URL, apiRequest } from "../../api.js";

const API = "/api/occasion-donations";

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

const statusColors = {
  pending_review: "bg-amber-50 text-amber-700",
  approved: "bg-emerald-50 text-emerald-700",
  rejected: "bg-rose-50 text-rose-700",
  paid: "bg-emerald-50 text-emerald-700",
  refunded: "bg-blue-50 text-blue-700",
  refund_pending: "bg-amber-50 text-amber-700",
  refund_failed: "bg-rose-50 text-rose-700",
  not_scheduled: "bg-slate-100 text-slate-600",
  scheduled: "bg-indigo-50 text-indigo-700",
  sent: "bg-emerald-50 text-emerald-700",
  failed: "bg-rose-50 text-rose-700",
};

function Badge({ value }) {
  const label = String(value || "unknown").replaceAll("_", " ");

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-[11px] font-bold capitalize ${
        statusColors[value] || "bg-slate-100 text-slate-600"
      }`}
    >
      {label}
    </span>
  );
}

function MetricCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p className="mt-3 text-2xl font-black text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 border-b border-slate-100 py-3">
      <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
        <Icon size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-slate-800">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function DonationDetails({ donation, onClose }) {
  const donor = donation.donorSnapshot || {};
  const media = Array.isArray(donation.media) ? donation.media : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-500">
              Occasion donation
            </p>
            <h2 className="mt-1 text-xl font-black text-slate-900">
              {donation.occasionTitle || donation.occasionType}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {donation.referenceCode || getId(donation)}
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-xl bg-slate-100 p-2 text-slate-500"
          >
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-7">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-emerald-50 p-4">
              <p className="text-xs font-semibold text-emerald-700">
                Donation amount
              </p>
              <p className="mt-2 text-2xl font-black text-emerald-800">
                {formatMoney(donation.amount, donation.currency)}
              </p>
            </div>

            <div className="rounded-2xl bg-amber-50 p-4">
              <p className="mb-2 text-xs font-semibold text-amber-700">
                Admin review
              </p>
              <Badge value={donation.adminStatus} />
            </div>

            <div className="rounded-2xl bg-blue-50 p-4">
              <p className="mb-2 text-xs font-semibold text-blue-700">
                Payment
              </p>
              <Badge value={donation.paymentStatus} />
            </div>
          </div>

          <div className="mt-7 grid gap-8 md:grid-cols-2">
            <section>
              <h3 className="mb-3 text-sm font-black uppercase text-slate-500">
                Donor information
              </h3>
              <DetailRow icon={UserRound} label="Name" value={donor.name} />
              <DetailRow icon={Mail} label="Email" value={donor.email} />
              <DetailRow icon={Phone} label="Phone" value={donor.phone} />
            </section>

            <section>
              <h3 className="mb-3 text-sm font-black uppercase text-slate-500">
                Recipient information
              </h3>
              <DetailRow
                icon={UserRound}
                label="Name"
                value={donation.recipientName}
              />
              <DetailRow
                icon={Mail}
                label="Email"
                value={donation.recipientEmail}
              />
              <DetailRow
                icon={Phone}
                label="Phone"
                value={donation.recipientPhone}
              />
            </section>
          </div>

          <div className="mt-7 grid gap-8 md:grid-cols-2">
            <section>
              <h3 className="mb-3 text-sm font-black uppercase text-slate-500">
                Occasion information
              </h3>
              <DetailRow
                icon={Gift}
                label="Occasion"
                value={donation.occasionType}
              />
              <DetailRow
                icon={FileText}
                label="Title"
                value={donation.occasionTitle}
              />
              <DetailRow
                icon={CalendarDays}
                label="Occasion date"
                value={formatDate(donation.occasionDate)}
              />
              <DetailRow
                icon={Clock}
                label="Greeting scheduled at"
                value={formatDate(donation.scheduledAt)}
              />
              <DetailRow
                icon={Clock}
                label="Selected greeting time"
                value={`${donation.scheduledWishTime || "—"} IST`}
              />
              <DetailRow
                icon={MessageSquare}
                label="Dedication"
                value={donation.dedicationName}
              />
            </section>

            <section>
              <h3 className="mb-3 text-sm font-black uppercase text-slate-500">
                Payment information
              </h3>
              <DetailRow
                icon={CreditCard}
                label="Razorpay order ID"
                value={donation.razorpayOrderId}
              />
              <DetailRow
                icon={CreditCard}
                label="Payment ID"
                value={donation.razorpayPaymentId}
              />
              <DetailRow
                icon={Clock}
                label="Paid at"
                value={formatDate(donation.paidAt)}
              />
              <DetailRow
                icon={Clock}
                label="Created at"
                value={formatDate(donation.createdAt)}
              />
              <DetailRow
                icon={Clock}
                label="Refunded at"
                value={formatDate(donation.refundedAt)}
              />
            </section>
          </div>

          {donation.donorMessage && (
            <section className="mt-7">
              <h3 className="mb-3 text-sm font-black uppercase text-slate-500">
                Donor message
              </h3>
              <div className="rounded-2xl bg-slate-50 p-4 text-sm leading-7 text-slate-700">
                {donation.donorMessage}
              </div>
            </section>
          )}

          {donation.rejectionReason && (
            <section className="mt-7">
              <h3 className="mb-3 text-sm font-black uppercase text-slate-500">
                Rejection reason
              </h3>
              <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">
                {donation.rejectionReason}
              </div>
            </section>
          )}

          {donation.refundError && (
            <section className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
              Refund error: {donation.refundError}
            </section>
          )}

          <section className="mt-7">
            <h3 className="mb-3 text-sm font-black uppercase text-slate-500">
              Uploaded media ({media.length})
            </h3>

            {media.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-400">
                No media uploaded.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {media.map((item, index) => {
                  const isVideo =
                    item.resourceType === "video" ||
                    item.mimeType?.startsWith("video/");

                  return (
                    <div
                      key={item._id || item.driveFileId || index}
                      className="overflow-hidden rounded-xl border border-slate-200"
                    >
                      {isVideo ? (
                        <video
                          src={item.url}
                          controls
                          className="h-48 w-full bg-black object-contain"
                        />
                      ) : (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <img
                            src={item.url}
                            alt={item.name || "Donation media"}
                            className="h-48 w-full bg-slate-100 object-contain"
                          />
                        </a>
                      )}

                      <div className="flex items-center justify-between p-3">
                        <span className="flex min-w-0 items-center gap-2 truncate text-xs font-semibold text-slate-700">
                          {isVideo ? <Video size={15} /> : <ImageIcon size={15} />}
                          {item.name || "Uploaded media"}
                        </span>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600"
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
            <h3 className="mb-3 text-sm font-black uppercase text-slate-500">
              Greeting delivery
            </h3>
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
              <p className="mt-3 text-xs text-rose-600">
                {donation.greetingLastError}
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default function CustomersMoneyDonations() {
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

  const getAdminHeaders = () => {
    const token = localStorage.getItem("adminToken");

    if (!token) {
      throw new Error("Admin session expired. Please log in again.");
    }

    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  };

  const checkResult = (result) => {
    if (!result?.ok) {
      throw new Error(
        result?.message || "Something went wrong."
      );
    }
    return result;
  };

  // ============================================
  // LOAD DONATIONS
  // ============================================
  const loadDonations = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const token = localStorage.getItem("adminToken");

      if (!token) {
        throw new Error("Admin session expired. Please log in again.");
      }

      const result = await apiRequest(
        `${API}/admin?status=${encodeURIComponent(reviewFilter)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      checkResult(result);

      setDonations(
        Array.isArray(result.donations) ? result.donations : []
      );
    } catch (err) {
      setError(err.message || "Unable to load donations.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [reviewFilter]);

  useEffect(() => {
    loadDonations();
  }, [loadDonations]);

  // ============================================
  // FILTER DONATIONS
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

      const matchesSearch = !query || searchable.includes(query);
      const matchesPayment =
        paymentFilter === "all" ||
        item.paymentStatus === paymentFilter;

      return matchesSearch && matchesPayment;
    });
  }, [donations, search, paymentFilter]);

  // ============================================
  // DASHBOARD METRICS
  // ============================================
  const metrics = useMemo(() => {
    const paid = donations.filter(
      (item) => item.paymentStatus === "paid"
    );

    return {
      total: donations.length,
      pending: donations.filter(
        (item) => item.adminStatus === "pending_review"
      ).length,
      approved: donations.filter(
        (item) => item.adminStatus === "approved"
      ).length,
      rejected: donations.filter(
        (item) => item.adminStatus === "rejected"
      ).length,
      paidAmount: paid.reduce(
        (total, item) => total + Number(item.amount || 0),
        0
      ),
    };
  }, [donations]);

  // ============================================
  // APPROVE DONATION
  // ============================================
  const approveDonation = async (donation) => {
    const id = getId(donation);

    if (!id) {
      setError("Donation ID is missing.");
      return;
    }

    if (donation.paymentStatus !== "paid") {
      setError("Only paid donations can be approved.");
      return;
    }

    if (donation.adminStatus !== "pending_review") {
      setError("This donation has already been reviewed.");
      return;
    }

    const confirmed = window.confirm(
      `Approve ${donation.referenceCode || "this donation"} and schedule its greeting?`
    );

    if (!confirmed) return;

    setWorkingId(id);
    setError("");
    setNotice("");

    try {
      const result = await apiRequest(
        `${API}/admin/${encodeURIComponent(id)}/approve`,
        {
          method: "PATCH",
          headers: getAdminHeaders(),
        }
      );

      checkResult(result);

      setNotice(result.message || "Donation approved successfully.");
      setSelectedDonation(null);

      await loadDonations(true);
    } catch (err) {
      setError(err.message || "Unable to approve donation.");
    } finally {
      setWorkingId("");
    }
  };

  // ============================================
  // REJECT DONATION AND REFUND
  // ============================================
  const rejectDonation = async () => {
    if (!rejectingDonation) return;

    const id = getId(rejectingDonation);

    if (rejectionReason.trim().length < 5) {
      setError("Please provide a rejection reason of at least 5 characters.");
      return;
    }

    if (
      !window.confirm(
        "Reject this donation and initiate its Razorpay refund?"
      )
    ) {
      return;
    }

    setWorkingId(id);
    setError("");
    setNotice("");

    try {
      const result = await apiRequest(
        `${API}/admin/${encodeURIComponent(id)}/reject`,
        {
          method: "PATCH",
          headers: getAdminHeaders(),
          body: JSON.stringify({
            rejectionReason: rejectionReason.trim(),
          }),
        }
      );

      checkResult(result);

      setNotice(
        result.message || "Donation rejected. Refund process initiated."
      );

      setRejectingDonation(null);
      setSelectedDonation(null);
      setRejectionReason("");

      await loadDonations(true);
    } catch (err) {
      setError(err.message || "Unable to reject donation.");
      await loadDonations(true);
    } finally {
      setWorkingId("");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* HEADER */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">
              <Gift size={15} />
              DWJD Administration
            </div>

            <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">
              Occasion Donations
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Review donations, verify recipient details, approve greetings,
              and manage refunds.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadDonations(true)}
            disabled={refreshing || loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 shadow-sm hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* ALERTS */}
        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertCircle size={19} />
            <p className="flex-1">{error}</p>
            <button onClick={() => setError("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {notice && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            <CheckCircle2 size={19} />
            <p className="flex-1">{notice}</p>
            <button onClick={() => setNotice("")}>
              <X size={17} />
            </button>
          </div>
        )}

        {/* METRICS */}
        <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="Loaded donations"
            value={metrics.total}
            subtitle="Current review filter"
            icon={Gift}
            color="bg-indigo-50 text-indigo-600"
          />

          <MetricCard
            title="Pending review"
            value={metrics.pending}
            subtitle="Awaiting admin decision"
            icon={Clock}
            color="bg-amber-50 text-amber-600"
          />

          <MetricCard
            title="Approved"
            value={metrics.approved}
            subtitle="Approved donation requests"
            icon={CheckCircle2}
            color="bg-emerald-50 text-emerald-600"
          />

          <MetricCard
            title="Paid amount"
            value={formatMoney(metrics.paidAmount)}
            subtitle={`${metrics.rejected} rejected in current results`}
            icon={IndianRupee}
            color="bg-blue-50 text-blue-600"
          />
        </div>

        {/* FILTERS */}
        <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-700">
            <Filter size={17} className="text-indigo-500" />
            Filters
          </div>

          <div className="grid gap-3 lg:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search donor, recipient, reference code, payment ID..."
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50"
              />
            </div>

            <select
              value={paymentFilter}
              onChange={(event) => setPaymentFilter(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none"
            >
              <option value="all">All payment statuses</option>
              <option value="paid">Paid</option>
              <option value="refunded">Refunded</option>
              <option value="refund_pending">Refund pending</option>
              <option value="refund_failed">Refund failed</option>
            </select>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {[
              ["Pending review", "pending_review"],
              ["Approved", "approved"],
              ["Rejected", "rejected"],
              ["All donations", "all"],
            ].map(([label, value]) => (
              <button
                key={value}
                type="button"
                onClick={() => setReviewFilter(value)}
                className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  reviewFilter === value
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* DONATION TABLE */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-black text-slate-900">
                Donation requests
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {filteredDonations.length} result(s)
              </p>
            </div>
            <span className="text-xs text-slate-400">
              Times shown in IST
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3">
              <RefreshCw size={25} className="animate-spin text-indigo-500" />
              <p className="text-sm text-slate-500">Loading donations...</p>
            </div>
          ) : filteredDonations.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center p-6 text-center">
              <Gift size={32} className="text-slate-300" />
              <h3 className="mt-4 font-bold text-slate-800">
                No donations found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Try changing the review filter or search term.
              </p>
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[1050px] text-left">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-5 py-4">Donor</th>
                      <th className="px-5 py-4">Occasion</th>
                      <th className="px-5 py-4">Recipient</th>
                      <th className="px-5 py-4">Amount</th>
                      <th className="px-5 py-4">Payment</th>
                      <th className="px-5 py-4">Review</th>
                      <th className="px-5 py-4 text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredDonations.map((item) => {
                      const id = getId(item);
                      const donor = item.donorSnapshot || {};
                      const busy = workingId === id;

                      return (
                        <tr key={id} className="hover:bg-slate-50">
                          <td className="px-5 py-4">
                            <p className="text-sm font-bold text-slate-800">
                              {donor.name || "Unknown donor"}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {donor.email}
                            </p>
                            <p className="mt-1 text-[10px] font-semibold text-indigo-500">
                              {item.referenceCode}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm font-bold text-slate-800">
                              {item.occasionType}
                            </p>
                            <p className="mt-1 max-w-48 truncate text-xs text-slate-500">
                              {item.occasionTitle}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              {formatDate(item.occasionDate)}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <p className="text-sm font-semibold text-slate-800">
                              {item.recipientName}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {item.recipientEmail}
                            </p>
                          </td>

                          <td className="px-5 py-4 text-sm font-black text-slate-900">
                            {formatMoney(item.amount, item.currency)}
                          </td>

                          <td className="px-5 py-4">
                            <Badge value={item.paymentStatus} />
                          </td>

                          <td className="px-5 py-4">
                            <Badge value={item.adminStatus} />
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedDonation(item)}
                                className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
                                title="View details"
                              >
                                <Eye size={16} />
                              </button>

                              {item.adminStatus === "pending_review" &&
                                item.paymentStatus === "paid" && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => approveDonation(item)}
                                      className="rounded-lg bg-emerald-600 p-2 text-white hover:bg-emerald-700 disabled:opacity-50"
                                      title="Approve donation"
                                    >
                                      {busy ? (
                                        <RefreshCw size={16} className="animate-spin" />
                                      ) : (
                                        <CheckCircle2 size={16} />
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => {
                                        setRejectingDonation(item);
                                        setRejectionReason("");
                                      }}
                                      className="rounded-lg bg-rose-50 p-2 text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                                      title="Reject and refund"
                                    >
                                      <XCircle size={16} />
                                    </button>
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

              {/* MOBILE CARDS */}
              <div className="divide-y divide-slate-100 lg:hidden">
                {filteredDonations.map((item) => (
                  <article key={getId(item)} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">
                          {item.occasionTitle || item.occasionType}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.donorSnapshot?.name}
                        </p>
                        <p className="mt-1 text-[10px] text-indigo-500">
                          {item.referenceCode}
                        </p>
                      </div>
                      <p className="text-sm font-black text-slate-900">
                        {formatMoney(item.amount, item.currency)}
                      </p>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="text-slate-400">Recipient</p>
                        <p className="mt-1 font-semibold text-slate-700">
                          {item.recipientName}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Greeting time</p>
                        <p className="mt-1 font-semibold text-slate-700">
                          {formatDate(item.scheduledAt)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Badge value={item.paymentStatus} />
                      <Badge value={item.adminStatus} />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDonation(item)}
                        className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold text-slate-600"
                      >
                        <Eye size={15} /> Details
                      </button>

                      {item.adminStatus === "pending_review" &&
                        item.paymentStatus === "paid" && (
                          <>
                            <button
                              type="button"
                              onClick={() => approveDonation(item)}
                              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white"
                            >
                              <CheckCircle2 size={15} /> Approve
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setRejectingDonation(item);
                                setRejectionReason("");
                              }}
                              className="inline-flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600"
                            >
                              <XCircle size={15} /> Reject
                            </button>
                          </>
                        )}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50 p-4 text-xs leading-6 text-indigo-800">
          <ShieldCheck size={18} className="mt-0.5 shrink-0" />
          <p>
            Only verified paid donations should be approved. Approval
            schedules the greeting. Rejection initiates the refund
            workflow handled by your backend.
          </p>
        </div>
      </div>

      {/* DETAILS MODAL */}
      {selectedDonation && (
        <DonationDetails
          donation={selectedDonation}
          onClose={() => setSelectedDonation(null)}
        />
      )}

      {/* REJECTION MODAL */}
      {rejectingDonation && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <div className="mb-3 inline-flex rounded-xl bg-rose-50 p-3 text-rose-600">
                  <RotateCcw size={22} />
                </div>
                <h2 className="text-xl font-black text-slate-900">
                  Reject donation?
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  A refund will be initiated for{" "}
                  <strong className="text-slate-800">
                    {formatMoney(
                      rejectingDonation.amount,
                      rejectingDonation.currency
                    )}
                  </strong>.
                </p>
              </div>

              <button
                onClick={() => setRejectingDonation(null)}
                className="rounded-xl bg-slate-100 p-2 text-slate-500"
              >
                <X size={19} />
              </button>
            </div>

            <label className="mt-6 block text-sm font-bold text-slate-700">
              Rejection reason
              <textarea
                rows={4}
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value)}
                placeholder="Explain the reason for rejection..."
                className="mt-2 w-full resize-none rounded-xl border border-slate-200 p-4 text-sm outline-none focus:border-rose-400 focus:ring-4 focus:ring-rose-50"
              />
            </label>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                onClick={() => setRejectingDonation(null)}
                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600"
              >
                Cancel
              </button>

              <button
                onClick={rejectDonation}
                disabled={
                  Boolean(workingId) ||
                  rejectionReason.trim().length < 5
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {workingId ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <XCircle size={16} />
                )}
                Reject and initiate refund
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
