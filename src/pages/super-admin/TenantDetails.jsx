import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import SuperAdminLayout from '../../components/SuperAdminLayout';
import {
  Store,
  User,
  Layers,
  Calendar,
  CreditCard,
  ChevronLeft,
  Edit,
  RefreshCw,
  Ban,
  CheckCircle2,
  Clock,
  AlertCircle,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  FileText,
  IndianRupee,
  Gift,
  Sparkles,
  Smartphone,
  MessageSquare,
  X,
  Plus,
  Zap,
} from 'lucide-react';
import { formatDurationLabel } from '../../constants';
import api from '../../services/api';
import { confirmDialog, toastSuccess, toastError } from '../../utils/alerts';

export default function TenantDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [historyStatusFilter, setHistoryStatusFilter] = useState('ALL');

  // Free Booster Grant Modal state
  const [boosterModalOpen, setBoosterModalOpen] = useState(false);
  const [boosterType, setBoosterType] = useState('SMS');
  const [boosterCredits, setBoosterCredits] = useState(100);
  const [boosterNote, setBoosterNote] = useState('');
  const [grantingBooster, setGrantingBooster] = useState(false);

  const fetchTenant = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/super-admin/tenants/${id}`);
      if (res.data?.success) {
        setTenant(res.data.data);
      } else {
        setError('Failed to load admin details');
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Error fetching client details');
    } finally {
      setLoading(false);
    }
  };

  const handleReconcilePayments = async () => {
    setReconciling(true);
    try {
      const res = await api.post(`/super-admin/tenants/${id}/reconcile-payments`, {});
      if (res.data?.success) {
        const genInv = res.data?.data?.generatedInvoices || 0;
        toastSuccess(`Razorpay sync complete${genInv > 0 ? ` (${genInv} GST invoice(s) synced)` : ''}.`);
        fetchTenant();
      }
    } catch (err) {
      toastError(err.response?.data?.error || err.message || 'Failed to reconcile with Razorpay');
    } finally {
      setReconciling(false);
    }
  };

  const handleGrantBooster = async (e) => {
    e.preventDefault();
    if (!boosterCredits || Number(boosterCredits) <= 0) {
      toastError('Please enter a valid credit amount');
      return;
    }
    setGrantingBooster(true);
    try {
      const res = await api.post(`/super-admin/tenants/${id}/grant-booster`, {
        type: boosterType,
        credits: Number(boosterCredits),
        note: boosterNote.trim() || 'Complimentary booster gift by Super Admin',
      });
      if (res.data?.success) {
        toastSuccess(res.data.message || `Granted ${boosterCredits} free ${boosterType} credits!`);
        setBoosterModalOpen(false);
        setBoosterNote('');
        fetchTenant();
      }
    } catch (err) {
      toastError(err.response?.data?.error || err.message || 'Failed to grant booster pack');
    } finally {
      setGrantingBooster(false);
    }
  };

  useEffect(() => {
    fetchTenant();
  }, [id]);

  const toggleSuspend = async () => {
    if (!tenant) return;
    const isCurrentlySuspended = tenant.status === 'SUSPENDED';
    const newStatus = isCurrentlySuspended ? 'ACTIVE' : 'SUSPENDED';
    const confirmed = await confirmDialog({
      title: isCurrentlySuspended ? 'Reactivate Client Access?' : 'Suspend Client Access?',
      text: isCurrentlySuspended
        ? `Reactivate account for "${tenant.businessName}". Client admin and staff will regain system access.`
        : `Suspend account for "${tenant.businessName}". Client admin will be blocked from accessing the billing engine.`,
      confirmButtonText: isCurrentlySuspended ? 'Yes, Reactivate' : 'Yes, Suspend Account',
      isDangerous: !isCurrentlySuspended,
    });
    if (!confirmed) return;

    setActionLoading(true);
    try {
      await api.put(`/super-admin/tenants/${tenant.id || tenant._id}`, { status: newStatus });
      toastSuccess(`Status updated to ${newStatus}`);
      fetchTenant();
    } catch (err) {
      toastError(err.response?.data?.error || err.message || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <SuperAdminLayout>
        <div className="max-w-6xl mx-auto py-24 text-center">
          <div className="w-10 h-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-xs text-slate-500 font-semibold tracking-wide">
            Loading business profile & subscription data...
          </p>
        </div>
      </SuperAdminLayout>
    );
  }

  if (error || !tenant) {
    return (
      <SuperAdminLayout>
        <div className="max-w-3xl mx-auto space-y-6">
          <Link
            to="/super-admin/tenants"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Admins List</span>
          </Link>

          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 shadow-sm space-y-4">
            <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900">Admin Account Not Found</h2>
            <p className="text-xs text-slate-500">{error || 'This tenant does not exist or has been removed.'}</p>
            <button
              onClick={() => navigate('/super-admin/tenants')}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold"
            >
              Return to Admins Directory
            </button>
          </div>
        </div>
      </SuperAdminLayout>
    );
  }

  const sub = tenant.currentSubscription;
  const now = new Date();
  const endDate = sub?.endDate ? new Date(sub.endDate) : null;
  const startDate = sub?.startDate ? new Date(sub.startDate) : null;
  const msRemaining = endDate ? endDate.getTime() - now.getTime() : null;
  const daysRemaining = endDate
    ? Math.ceil(msRemaining / (1000 * 60 * 60 * 24))
    : null;
  const minsRemaining = msRemaining !== null && msRemaining > 0
    ? Math.max(1, Math.ceil(msRemaining / 60000))
    : 0;

  const isAutoPayProtected = Boolean(tenant.isAutoPayProtected);
  const isAutoPayPendingRetry = Boolean(
    tenant.isAutoPayEnabled &&
      tenant.autoPayStatus === 'PAYMENT_FAILED' &&
      tenant.razorpaySubscriptionId &&
      sub?.status !== 'HALTED' &&
      sub?.status !== 'EXPIRED'
  );
  const isExpired =
    !isAutoPayProtected &&
    !isAutoPayPendingRetry &&
    (tenant.status === 'EXPIRED' || (msRemaining !== null && msRemaining <= 0));
  const isTrial = tenant.status === 'TRIAL';
  const isSuspended = tenant.status === 'SUSPENDED';
  const graceEndDate = tenant.graceEndDate ? new Date(tenant.graceEndDate) : null;
  const graceDaysTotal = Math.max(0, Number(tenant.graceDaysTotal ?? 0));
  const graceDaysRemaining = graceDaysTotal > 0
    ? (tenant.graceDaysRemaining ?? (graceEndDate ? Math.max(0, Math.ceil((graceEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))) : graceDaysTotal))
    : 0;
  const isInGrace = Boolean(!isSuspended && isExpired && graceDaysTotal > 0 && graceDaysRemaining > 0 && graceEndDate && now <= graceEndDate);

  return (
    <SuperAdminLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Navigation & Header Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <Link
            to="/super-admin/tenants"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Admins Directory</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleReconcilePayments}
              disabled={reconciling}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${reconciling ? 'animate-spin' : ''}`} />
              <span>{reconciling ? 'Syncing Razorpay...' : 'Sync / Reconcile Payment'}</span>
            </button>

            <button
              onClick={() => {
                setBoosterType('SMS');
                setBoosterCredits(100);
                setBoosterModalOpen(true);
              }}
              className="px-3.5 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Gift Free Booster Pack</span>
            </button>

            <Link
              to={`/super-admin/tenants/${tenant.id || tenant._id}/extend`}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Extend / Renew Plan</span>
            </Link>

            <Link
              to={`/super-admin/tenants/${tenant.id || tenant._id}/edit`}
              className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
            >
              <Edit className="w-3.5 h-3.5 text-slate-500" />
              <span>Edit Details & Password</span>
            </Link>

            <button
              onClick={toggleSuspend}
              disabled={actionLoading}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl border flex items-center gap-1.5 transition-all ${
                isSuspended
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
              }`}
            >
              <Ban className="w-3.5 h-3.5" />
              <span>{isSuspended ? 'Reactivate Access' : 'Suspend Access'}</span>
            </button>
          </div>
        </div>

        {/* Hero Card */}
        <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200/80 shadow-sm relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-2xl shadow-lg shadow-indigo-600/20 shrink-0">
                <Store className="w-8 h-8" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                    {tenant.businessName}
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold border ${
                      isSuspended
                        ? 'bg-slate-100 text-slate-700 border-slate-300'
                        : isInGrace
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : isExpired
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : isTrial
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    {isSuspended
                      ? 'Suspended Account'
                      : isInGrace
                      ? `Grace (${graceDaysRemaining}d left)`
                      : isAutoPayProtected && msRemaining <= 0
                      ? 'AutoPay Active'
                      : isAutoPayPendingRetry
                      ? 'AutoPay Retry'
                      : isExpired
                      ? 'Subscription Expired'
                      : isTrial
                      ? 'Free Trial'
                      : 'Active Client'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-mono mt-1">
                  Tenant Slug: <span className="text-slate-800 font-bold">{tenant.slug}</span> • Onboarded: {new Date(tenant.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="flex items-center gap-6 divide-x divide-slate-100 text-right md:text-left">
              <div>
                <span className="block text-[11px] font-bold text-slate-400 uppercase">Active Plan</span>
                <span className="text-base font-black text-slate-900">
                  {sub?.plan?.name || 'No Plan'}
                </span>
              </div>
              <div className="pl-6">
                <span className="block text-[11px] font-bold text-slate-400 uppercase">Validity</span>
                <span className="text-base font-black text-slate-900">
                  {!isExpired && msRemaining > 0 ? (
                    <span className="text-emerald-600">
                      {sub?.plan?.durationType === 'MINUTES' || msRemaining < 24 * 60 * 60 * 1000
                        ? (minsRemaining < 60 ? `${minsRemaining} Min Left` : `${Math.ceil(minsRemaining / 60)} Hr Left`)
                        : `${daysRemaining} Days Left`}
                    </span>
                  ) : isAutoPayProtected ? (
                    <span className="text-emerald-600">AutoPay Active</span>
                  ) : isAutoPayPendingRetry ? (
                    <span className="text-amber-600">AutoPay Retry</span>
                  ) : isInGrace && graceEndDate ? (
                    <span className="text-amber-600">
                      Grace {graceDaysRemaining}/{graceDaysTotal}d (Till {graceEndDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })})
                    </span>
                  ) : (
                    <span className="text-rose-600">Expired</span>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-400 uppercase">Owner / Admin</p>
                <p className="text-xs font-bold text-slate-800 truncate">{tenant.owner?.name || 'N/A'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-400 uppercase">Login Email</p>
                <p className="text-xs font-bold text-slate-800 truncate">{tenant.owner?.email || tenant.email || 'N/A'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-400 uppercase">Contact Phone</p>
                <p className="text-xs font-bold text-slate-800 truncate">{tenant.phone || tenant.owner?.phone || 'N/A'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-400 uppercase">Location</p>
                <p className="text-xs font-bold text-slate-800 truncate">
                  {[tenant.city, tenant.state].filter(Boolean).join(', ') || 'Not specified'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Panels — Row 1: Subscription License + Business & Credentials */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          <div className="lg:col-span-1 flex flex-col">
            {/* Current Subscription Card */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-5 flex-1">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <span>Subscription License</span>
                </div>
                <Link
                  to={`/super-admin/tenants/${tenant.id || tenant._id}/extend`}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
                >
                  Change Plan
                </Link>
              </div>

              {sub ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
                      {sub.plan?.planType || 'PAID'}
                    </span>
                    <h3 className="text-base font-black text-slate-900">{sub.plan?.name || 'Active Plan'}</h3>
                    <div className="flex items-baseline gap-1 text-slate-900 font-extrabold">
                      <span className="text-xl">₹{sub.amountPaid || sub.plan?.price || 0}</span>
                      <span className="text-xs text-slate-500 font-medium">
                        / {formatDurationLabel(sub.plan?.durationType, sub.plan?.durationValue)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Plan Duration:</span>
                      <span className="font-semibold text-slate-800">
                        {formatDurationLabel(sub.plan?.durationType, sub.plan?.durationValue)}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Start Date:</span>
                      <span className="font-semibold text-slate-800">
                        {startDate
                          ? sub?.plan?.durationType === 'MINUTES'
                            ? startDate.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true })
                            : startDate.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })
                          : 'N/A'}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">End Date (Expiry):</span>
                      <span className="font-semibold text-slate-800">
                        {endDate
                          ? sub?.plan?.durationType === 'MINUTES'
                            ? endDate.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true })
                            : endDate.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })
                          : 'N/A'}
                      </span>
                    </div>
                    {(graceDaysTotal > 0 || isInGrace) && (
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Grace Period:</span>
                        <span className={`font-bold ${isInGrace ? 'text-amber-700' : 'text-slate-800'}`}>
                          {graceDaysRemaining} of {graceDaysTotal} Days
                          {graceEndDate
                            ? ` • Ends ${graceEndDate.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' })}`
                            : ''}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Payment Status:</span>
                      <span className="font-bold text-emerald-700 uppercase">{sub.paymentStatus || 'PAID'}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Payment Method:</span>
                      <span className="font-semibold text-slate-800">{sub.paymentMethod || 'MANUAL'}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Amount Collected:</span>
                      <span className="font-bold text-slate-900">₹{sub.amountPaid || 0}</span>
                    </div>
                  </div>

                  {isSuspended ? (
                    <div className="p-3 bg-slate-100 border border-slate-300 rounded-2xl flex items-center gap-2 text-slate-800 text-xs font-semibold">
                      <Ban className="w-4 h-4 text-slate-600 shrink-0" />
                      <span>Suspended — Store Login Blocked</span>
                    </div>
                  ) : isInGrace ? (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-2 text-amber-800 text-xs font-semibold">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Grace Period (Read-Only Access Until {graceEndDate ? graceEndDate.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }) : 'Grace End'})</span>
                    </div>
                  ) : isExpired ? (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2 text-rose-800 text-xs font-semibold">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>Expired — Billing Paused Until Renewal</span>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-emerald-800 text-xs font-semibold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Full Permissions &amp; Unlimited Access</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-slate-400">
                  No active subscription found. Click "Extend / Renew Plan" to assign one.
                </div>
              )}
            </div>
          </div>

          {/* Business & Admin Account Specs */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-6 lg:col-span-2">
            <div>
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 font-bold text-slate-900 text-sm">
                <Store className="w-4 h-4 text-indigo-600" />
                <span>Complete Business & Store Information</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">Store / Company Name</span>
                  <span className="font-bold text-slate-800 text-sm">{tenant.businessName}</span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">Software Slug</span>
                  <span className="font-mono font-bold text-indigo-600 text-sm">{tenant.slug}</span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">GSTIN / Tax ID</span>
                  <span className="font-mono font-bold text-slate-800">{tenant.gstin || 'Not registered / exempt'}</span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">Currency Code</span>
                  <span className="font-bold text-slate-800">{tenant.currency || 'INR (₹)'}</span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl sm:col-span-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">Address / City / State</span>
                  <span className="font-medium text-slate-700">
                    {[tenant.address, tenant.city, tenant.state, tenant.pincode].filter(Boolean).join(', ') || 'No address registered'}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 font-bold text-slate-900 text-sm">
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                <span>Admin Login Credentials & Security</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">Client Admin Name</span>
                  <span className="font-bold text-slate-800 text-sm">{tenant.owner?.name}</span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">Client Login Username</span>
                  <span className="font-bold text-slate-800 text-sm">{tenant.owner?.email}</span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">System Role</span>
                  <span className="font-mono font-bold text-purple-700">{tenant.owner?.role || 'ADMIN'}</span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-[11px] font-bold text-slate-400 uppercase block">Account Security Status</span>
                  <span className="font-bold text-emerald-700">{tenant.owner?.status || 'ACTIVE'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Message & Receipt Quotas + UPI AutoPay Mandate (Side by Side) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Message & Receipt Quotas Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Message & Receipt Quotas</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBoosterType('SMS');
                    setBoosterCredits(100);
                    setBoosterModalOpen(true);
                  }}
                  className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Gift</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 bg-indigo-50/60 rounded-2xl border border-indigo-100 space-y-1">
                  <div className="flex items-center justify-between text-indigo-700">
                    <Smartphone className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase">SMS</span>
                  </div>
                  <div className="text-xl font-black text-slate-900 font-mono">
                    {tenant.smsBalance || 0}
                  </div>
                  <div className="text-[10px] text-slate-500 flex items-center justify-between">
                    <span>Plan: {tenant.smsPlanBalance || 0}</span>
                    <span className="font-bold text-indigo-700">Booster: {tenant.smsBoosterBalance || 0}</span>
                  </div>
                </div>

                <div className="p-3.5 bg-emerald-50/60 rounded-2xl border border-emerald-100 space-y-1">
                  <div className="flex items-center justify-between text-emerald-700">
                    <MessageSquare className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase">WhatsApp</span>
                  </div>
                  <div className="text-xl font-black text-slate-900 font-mono">
                    {tenant.whatsAppBalance || 0}
                  </div>
                  <div className="text-[10px] text-slate-500 flex items-center justify-between">
                    <span>Plan: {tenant.whatsAppPlanBalance || 0}</span>
                    <span className="font-bold text-emerald-700">Booster: {tenant.whatsAppBoosterBalance || 0}</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setBoosterType('SMS');
                setBoosterCredits(250);
                setBoosterModalOpen(true);
              }}
              className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-amber-500/20 cursor-pointer"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Gift Free Credits to this Store</span>
            </button>
          </div>

          {/* UPI AutoPay Mandate Status Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                <Zap className="w-4 h-4 text-indigo-600" />
                <span>UPI AutoPay Mandate</span>
              </div>
              {tenant.isAutoPayEnabled && tenant.autoPayStatus === 'ACTIVE' ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                  AUTOPAY ON
                </span>
              ) : tenant.autoPayStatus === 'CANCELLED' ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                  CANCELLED
                </span>
              ) : tenant.autoPayStatus === 'REVOKED' ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                  REVOKED (UPI)
                </span>
              ) : tenant.autoPayStatus === 'PAUSED' ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                  PAUSED
                </span>
              ) : tenant.autoPayStatus === 'PAYMENT_FAILED' ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  FAILED
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                  OFF
                </span>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Locked Plan:</span>
                <span className="font-bold text-slate-800">{tenant.autoPayPlanName || 'Not set'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Recurring Amount:</span>
                <span className="font-black text-indigo-700">
                  {tenant.autoPayAmount ? `₹${Number(tenant.autoPayAmount).toLocaleString('en-IN')} • ${tenant.autoPayCycle || ''}` : '-'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Method:</span>
                <span className="font-semibold text-slate-800">{tenant.autoPayMethod || '-'}</span>
              </div>
              {tenant.razorpaySubscriptionId && (
                <div className="flex justify-between py-1 border-b border-slate-100 gap-2">
                  <span className="text-slate-500 shrink-0">Razorpay Sub ID:</span>
                  <span className="font-mono text-[11px] text-indigo-700 truncate">{tenant.razorpaySubscriptionId}</span>
                </div>
              )}
              {tenant.autoPayMandateId && (
                <div className="flex justify-between py-1 border-b border-slate-100 gap-2">
                  <span className="text-slate-500 shrink-0">Mandate ID:</span>
                  <span className="font-mono text-[11px] text-slate-700 truncate">{tenant.autoPayMandateId}</span>
                </div>
              )}
              {tenant.autoPayAuthorizedAt && (
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Authorized On:</span>
                  <span className="font-semibold text-slate-700">
                    {new Date(tenant.autoPayAuthorizedAt).toLocaleString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    })}
                  </span>
                </div>
              )}
              {tenant.autoPayNextDebitAt && (
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-500">Razorpay Next Debit:</span>
                  <span className="font-bold text-indigo-700">
                    {new Date(tenant.autoPayNextDebitAt).toLocaleString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    })}
                    {tenant.autoPayRazorpayStatus ? ` (${tenant.autoPayRazorpayStatus})` : ''}
                  </span>
                </div>
              )}
              {sub?.plan?.durationType === 'MINUTES' && tenant.isAutoPayEnabled && isExpired && (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2 mt-1">
                  Note: 5-min test plan expire ho gaya; Razorpay/NPCI Live UPI AutoPay minimum 7-day (Weekly) cycle &amp; 24h Pre-Debit Notification par hi auto-debit karta hai (5 min me auto-cut nahi hota).
                </p>
              )}
              {tenant.autoPayFailureReason && !tenant.isAutoPayEnabled && (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2 mt-1">
                  Note: {tenant.autoPayFailureReason}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Unified Payment & Subscription History Table */}
        {(() => {
          const subsById = new Map((tenant.subscriptions || []).map((s) => [String(s._id), s]));
          const subsByTx = new Map(
            (tenant.subscriptions || [])
              .filter((s) => s.transactionRef)
              .map((s) => [String(s.transactionRef), s])
          );
          const matchedSubIds = new Set();

          const purposeMap = {
            PLAN_PURCHASE: { label: 'Plan Purchase', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
            ADMIN_ASSIGNED: { label: 'Super Admin', cls: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
            AUTOPAY_VERIFICATION: { label: 'AutoPay Mandate Verify (₹1)', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
            AUTOPAY_RENEWAL: { label: 'AutoPay Auto-Renewal', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
            BOOSTER_RECHARGE: { label: 'SMS / WhatsApp Booster', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
          };

          const unifiedRows = [];

          for (const p of tenant.payments || []) {
            const isSuperAdminPr =
              p.type === 'ADMIN_ASSIGNED' ||
              p.verifiedVia === 'SUPER_ADMIN' ||
              p.verifiedVia === 'MANUAL' ||
              (!String(p.razorpayPaymentId || '').startsWith('pay_') && /extended with|super admin/i.test(p.notes || ''));
            const resolvedPrType = isSuperAdminPr ? 'ADMIN_ASSIGNED' : p.type || 'PLAN_PURCHASE';
            const canConsumeSub =
              p.status === 'SUCCESS' && (resolvedPrType === 'PLAN_PURCHASE' || resolvedPrType === 'AUTOPAY_RENEWAL' || resolvedPrType === 'ADMIN_ASSIGNED');
            const linkedSub = canConsumeSub
              ? (p.subscription && subsById.get(String(p.subscription))) ||
                (p.razorpayPaymentId && subsByTx.get(String(p.razorpayPaymentId))) ||
                null
              : null;
            if (linkedSub) matchedSubIds.add(String(linkedSub._id));

            const badge = purposeMap[resolvedPrType] || { label: resolvedPrType || 'Payment', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
            unifiedRows.push({
              key: `pay_${p._id}`,
              createdAt: p.createdAt,
              badge,
              title: linkedSub?.plan?.name || p.planName || 'Payment Transaction',
              durationText: linkedSub?.plan
                ? formatDurationLabel(linkedSub.plan.durationType, linkedSub.plan.durationValue)
                : p.cycleLabel || '',
              startDate: linkedSub?.startDate || null,
              endDate: linkedSub?.endDate || null,
              reason: p.notes || linkedSub?.notes || '',
              amount: Number(p.amount ?? linkedSub?.amountPaid ?? 0),
              mode: p.paymentMethod || linkedSub?.paymentMethod || (resolvedPrType === 'ADMIN_ASSIGNED' ? 'MANUAL' : 'RAZORPAY'),
              verifiedVia: p.verifiedVia || '',
              paymentId: p.razorpayPaymentId || linkedSub?.transactionRef || '',
              subscriptionId: resolvedPrType === 'ADMIN_ASSIGNED' ? '' : (p.razorpaySubscriptionId || ''),
              orderId: p.razorpayOrderId || '',
              invoiceNumber:
                p.status === 'SUCCESS'
                  ? p.invoiceNumber || (linkedSub && resolvedPrType !== 'ADMIN_ASSIGNED' ? linkedSub.gstInvoiceNumber : '') || ''
                  : '',
              status: p.status || linkedSub?.status || 'SUCCESS',
            });
          }

          for (const s of tenant.subscriptions || []) {
            if (matchedSubIds.has(String(s._id))) continue;
            const isFree = s.paymentStatus === 'FREE' || Number(s.amountPaid || 0) === 0;
            const isSuperAdminSub =
              s.paymentMode === 'MANUAL' ||
              s.paymentMethod === 'MANUAL' ||
              /extended with|super admin/i.test(s.notes || '') ||
              (s.paymentMode === 'AUTOPAY' && !s.transactionRef && !/autopay.*renew/i.test(s.notes || ''));
            const badge = isSuperAdminSub
              ? { label: 'Super Admin', cls: 'bg-cyan-50 text-cyan-800 border-cyan-200' }
              : isFree
                ? { label: 'Free Trial / Free Plan', cls: 'bg-sky-50 text-sky-700 border-sky-200' }
                : s.paymentMode === 'AUTOPAY'
                  ? { label: 'AutoPay Auto-Renewal', cls: 'bg-purple-50 text-purple-700 border-purple-200' }
                  : { label: 'Subscription Cycle', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' };

            unifiedRows.push({
              key: `sub_${s._id}`,
              createdAt: s.createdAt || s.startDate,
              badge,
              title: s.plan?.name || 'Subscription Plan',
              durationText: s.plan ? formatDurationLabel(s.plan.durationType, s.plan.durationValue) : '',
              startDate: s.startDate,
              endDate: s.endDate,
              reason: s.notes || (isFree ? 'Free Trial / Complimentary Activation' : 'Subscription Activated'),
              amount: Number(s.amountPaid || 0),
              mode: s.paymentMethod || (isFree ? 'FREE' : 'MANUAL'),
              verifiedVia: '',
              paymentId: s.transactionRef || '',
              subscriptionId: '',
              orderId: '',
              status: s.paymentStatus === 'PAID' ? (s.status || 'PAID') : (s.status || 'FREE'),
            });
          }

          unifiedRows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

          const filteredRows = unifiedRows.filter((row) => {
            if (historyStatusFilter === 'ALL') return true;
            if (historyStatusFilter === 'FAILED') return row.status === 'FAILED' || row.status === 'HALTED';
            if (historyStatusFilter === 'PENDING') return row.status === 'PENDING';
            return ['SUCCESS', 'ACTIVE', 'PAID', 'TRIAL', 'FREE'].includes(String(row.status || '').toUpperCase());
          });

          return (
            <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-indigo-600" />
                    <span>Payment & Subscription History ({filteredRows.length})</span>
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Har payment kyu hua (Plan, AutoPay ₹1 Verify, Renewal, Booster) aur kis mode se hua — sab ek jagah.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                    {['ALL', 'SUCCESS', 'PENDING', 'FAILED'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setHistoryStatusFilter(st)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-all ${
                          historyStatusFilter === st
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st === 'ALL' ? 'All' : st}
                      </button>
                    ))}
                  </div>
                  <Link
                    to="/super-admin/payments"
                    className="text-xs font-bold text-slate-600 hover:text-indigo-700"
                  >
                    All Platform Payments
                  </Link>
                  <Link
                    to={`/super-admin/tenants/${tenant.id || tenant._id}/extend`}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Add New Subscription Cycle</span>
                  </Link>
                </div>
              </div>

              {filteredRows.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No payment or subscription history found for this filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="py-3 px-4">Date & Time</th>
                        <th className="py-3 px-4">Kyu Hua (Purpose & Plan)</th>
                        <th className="py-3 px-4">Validity</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">Payment Mode & Ref</th>
                        <th className="py-3 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRows.map((row) => (
                        <tr key={row.key} className="hover:bg-slate-50/50 transition-colors align-top">
                          <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                            {new Date(row.createdAt).toLocaleString('en-IN', {
                              timeZone: 'Asia/Kolkata',
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                              hour12: true,
                            })}
                          </td>
                          <td className="py-3.5 px-4 max-w-xs">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${row.badge.cls}`}>
                              {row.badge.label}
                            </span>
                            <div className="font-bold text-slate-900 mt-1">
                              {row.title}
                              {row.durationText && (
                                <span className="text-[10px] text-slate-400 font-normal ml-1.5">
                                  ({row.durationText})
                                </span>
                              )}
                            </div>
                            {row.reason && (
                              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{row.reason}</p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap text-[11px]">
                            {row.startDate && row.endDate ? (
                              <>
                                <div>
                                  From: {new Date(row.startDate).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true })}
                                </div>
                                <div>
                                  Till: {new Date(row.endDate).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true })}
                                </div>
                              </>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-black text-slate-900 whitespace-nowrap">
                            {row.amount === 0 ? 'Free (₹0)' : `₹${row.amount.toLocaleString('en-IN')}`}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-800">{row.mode}</div>
                            {row.verifiedVia && (
                              <div className="text-[10px] text-slate-400">via {row.verifiedVia}</div>
                            )}
                            {row.paymentId && (
                              <div className="font-mono text-[10px] text-slate-500">{row.paymentId}</div>
                            )}
                            {row.subscriptionId && (
                              <div className="font-mono text-[10px] text-indigo-600">{row.subscriptionId}</div>
                            )}
                            {row.invoiceNumber && (
                              <div className="font-mono text-[10px] text-emerald-700 font-bold">Receipt: {row.invoiceNumber}</div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                row.status === 'FAILED' || row.status === 'EXPIRED' || row.status === 'HALTED' || row.status === 'CANCELLED'
                                  ? 'bg-rose-100 text-rose-700'
                                  : row.status === 'PENDING' || row.status === 'GRACE' || row.status === 'CANCELLED_AT_CYCLE_END' || row.status === 'PAUSED'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })()}

        {/* FREE BOOSTER GRANT MODAL */}
        {boosterModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-700">
                    <Gift className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">Gift Free Booster Pack</h3>
                    <p className="text-[11px] text-slate-500">Credit free quota directly to {tenant.businessName}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setBoosterModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleGrantBooster} className="space-y-4">
                {/* Type Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Booster Type *</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setBoosterType('SMS')}
                      className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        boosterType === 'SMS'
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Smartphone className="w-4 h-4" />
                      <span>SMS Credits</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBoosterType('WHATSAPP')}
                      className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        boosterType === 'WHATSAPP'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/20'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>WhatsApp Credits</span>
                    </button>
                  </div>
                </div>

                {/* Credits amount */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Number of Credits *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={boosterCredits}
                    onChange={(e) => setBoosterCredits(e.target.value)}
                    placeholder="e.g. 100, 500, 1000"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold font-mono text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                  {/* Preset quick pills */}
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="text-[10px] text-slate-400 font-bold mr-1">Quick:</span>
                    {[50, 100, 250, 500, 1000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setBoosterCredits(amt)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                          Number(boosterCredits) === amt
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        +{amt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Note / Reason */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Reason / Note (Optional)</label>
                  <input
                    type="text"
                    value={boosterNote}
                    onChange={(e) => setBoosterNote(e.target.value)}
                    placeholder="e.g. Free trial complimentary gift / customer support offer"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Submit button */}
                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setBoosterModalOpen(false)}
                    className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={grantingBooster}
                    className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl text-xs font-black shadow-md shadow-amber-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>{grantingBooster ? 'Granting...' : `Grant ${boosterCredits} Free Credits`}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </SuperAdminLayout>
  );
}
