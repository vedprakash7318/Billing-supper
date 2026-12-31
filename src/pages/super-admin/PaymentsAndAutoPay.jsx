import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import SuperAdminLayout from '../../components/SuperAdminLayout';
import {
  CreditCard,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  IndianRupee,
  Zap,
  Store,
  Mail,
  Phone,
  Eye,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
} from 'lucide-react';
import api from '../../services/api';
import { toastSuccess, toastError } from '../../utils/alerts';

const TYPE_LABELS = {
  PLAN_PURCHASE: { label: 'Plan Purchase', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  ADMIN_ASSIGNED: { label: 'Super Admin', cls: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
  AUTOPAY_VERIFICATION: { label: 'AutoPay ₹1 Auth', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  BOOSTER_RECHARGE: { label: 'Booster Pack', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  AUTOPAY_RENEWAL: { label: 'AutoPay Renewal', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
};

export default function PaymentsAndAutoPay() {
  const [activeTab, setActiveTab] = useState('payments'); // 'payments' | 'autopay'

  // Payments tab state
  const [payments, setPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [paySearch, setPaySearch] = useState('');
  const [payType, setPayType] = useState('ALL');
  const [payStatus, setPayStatus] = useState('ALL');
  const [payPagination, setPayPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [paySummary, setPaySummary] = useState({
    totalTransactions: 0,
    totalCollected: 0,
    autoPayActiveCount: 0,
    failedCount: 0,
  });

  // AutoPay Users tab state
  const [autoPayUsers, setAutoPayUsers] = useState([]);
  const [autoPayLoading, setAutoPayLoading] = useState(true);
  const [apSearch, setApSearch] = useState('');
  const [apStatus, setApStatus] = useState('ACTIVE');
  const [apPagination, setApPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [apSummary, setApSummary] = useState({
    activeCount: 0,
    cancelledCount: 0,
    failedCount: 0,
    totalRecurringValue: 0,
  });

  const [apLoadingSyncAll, setApLoadingSyncAll] = useState(false);

  const handleRunAutoPaySyncAll = async () => {
    setApLoadingSyncAll(true);
    try {
      const res = await api.post('/super-admin/tenants/run-autopay-sync-all', {});
      if (res.data?.success) {
        toastSuccess(res.data.message || 'AutoPay sync completed across due stores.');
        fetchPayments();
        fetchAutoPayUsers();
      }
    } catch (err) {
      toastError(err.response?.data?.error || err.message || 'Failed to run AutoPay sync');
    } finally {
      setApLoadingSyncAll(false);
    }
  };

  const fetchPayments = useCallback(async () => {
    setPaymentsLoading(true);
    try {
      const res = await api.get('/super-admin/payments', {
        params: {
          page: payPagination.page,
          limit: payPagination.limit,
          search: paySearch.trim(),
          type: payType,
          status: payStatus,
        },
      });
      if (res.data?.success) {
        setPayments(res.data.data || []);
        if (res.data.pagination) setPayPagination(res.data.pagination);
        if (res.data.summary) setPaySummary(res.data.summary);
      }
    } catch (err) {
      toastError(err.response?.data?.error || 'Failed to load payment records');
    } finally {
      setPaymentsLoading(false);
    }
  }, [payPagination.page, payPagination.limit, paySearch, payType, payStatus]);

  const fetchAutoPayUsers = useCallback(async () => {
    setAutoPayLoading(true);
    try {
      const res = await api.get('/super-admin/payments/autopay-users', {
        params: {
          page: apPagination.page,
          limit: apPagination.limit,
          search: apSearch.trim(),
          autoPayStatus: apStatus,
        },
      });
      if (res.data?.success) {
        setAutoPayUsers(res.data.data || []);
        if (res.data.pagination) setApPagination(res.data.pagination);
        if (res.data.summary) setApSummary(res.data.summary);
      }
    } catch (err) {
      toastError(err.response?.data?.error || 'Failed to load AutoPay users');
    } finally {
      setAutoPayLoading(false);
    }
  }, [apPagination.page, apPagination.limit, apSearch, apStatus]);

  useEffect(() => {
    const t = setTimeout(fetchPayments, 200);
    return () => clearTimeout(t);
  }, [fetchPayments]);

  useEffect(() => {
    const t = setTimeout(fetchAutoPayUsers, 200);
    return () => clearTimeout(t);
  }, [fetchAutoPayUsers]);

  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <CreditCard className="w-7 h-7 text-indigo-600" />
              <span>Payments & AutoPay Users</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Track every Razorpay transaction (Plan purchases, ₹1 AutoPay verifications, Boosters) and see which stores have AutoPay enabled.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRunAutoPaySyncAll}
              disabled={apLoadingSyncAll}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer shrink-0 disabled:opacity-60"
            >
              <Zap className="w-4 h-4 fill-white" />
              <span>{apLoadingSyncAll ? 'Syncing AutoPay...' : 'Run AutoPay Sync Now'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                fetchPayments();
                fetchAutoPayUsers();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl shadow-xs cursor-pointer shrink-0"
            >
              <RefreshCw className="w-4 h-4 text-indigo-600" />
              <span>Refresh Data</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Total Collected
              </span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-black text-slate-900">
              ₹{(paySummary.totalCollected || 0).toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Across {paySummary.totalTransactions || 0} successful transactions
            </p>
          </div>

          <div
            onClick={() => setActiveTab('autopay')}
            className="bg-white rounded-2xl p-5 border border-indigo-200/80 shadow-xs cursor-pointer hover:border-indigo-400 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                AutoPay Active Users
              </span>
              <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                <Zap className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-black text-indigo-700">
              {apSummary.activeCount ?? paySummary.autoPayActiveCount ?? 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Recurring value: ₹{(apSummary.totalRecurringValue || 0).toLocaleString('en-IN')}/cycle
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Cancelled Mandates
              </span>
              <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-black text-slate-900">
              {apSummary.cancelledCount || 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Paused or cancelled by store/UPI app
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Failed Payments
              </span>
              <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-black text-rose-600">
              {paySummary.failedCount || 0}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {paySummary.pendingCount ? `${paySummary.pendingCount} pending • ` : ''}Mandate or auto-debit failures logged
            </p>
          </div>
        </div>

        {/* Switch Tabs */}
        <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200/80 w-fit shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab('payments')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'payments'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>All Payment Records ({paySummary.totalTransactions + (paySummary.failedCount || 0) + (paySummary.pendingCount || 0)})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('autopay')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeTab === 'autopay'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>AutoPay Enabled Users ({apSummary.activeCount || 0})</span>
          </button>
        </div>

        {/* TAB 1: PAYMENT RECORDS */}
        {activeTab === 'payments' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search store, owner, email, Razorpay ID..."
                  value={paySearch}
                  onChange={(e) => {
                    setPaySearch(e.target.value);
                    setPayPagination((p) => ({ ...p, page: 1 }));
                  }}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <select
                value={payType}
                onChange={(e) => {
                  setPayType(e.target.value);
                  setPayPagination((p) => ({ ...p, page: 1 }));
                }}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Payment Types</option>
                <option value="PLAN_PURCHASE">Plan Purchase</option>
                <option value="ADMIN_ASSIGNED">Super Admin Activated</option>
                <option value="AUTOPAY_VERIFICATION">AutoPay ₹1 Auth</option>
                <option value="BOOSTER_RECHARGE">Booster Pack</option>
                <option value="AUTOPAY_RENEWAL">AutoPay Renewal</option>
              </select>

              <select
                value={payStatus}
                onChange={(e) => {
                  setPayStatus(e.target.value);
                  setPayPagination((p) => ({ ...p, page: 1 }));
                }}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="SUCCESS">Success Only</option>
                <option value="PENDING">Pending Only</option>
                <option value="FAILED">Failed Only</option>
              </select>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
              {paymentsLoading ? (
                <div className="py-16 text-center text-xs text-slate-500">
                  <div className="w-7 h-7 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  Loading payment records...
                </div>
              ) : payments.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400">
                  No payment records found matching your filters.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="py-3.5 px-5">Store & User</th>
                        <th className="py-3.5 px-5">Type</th>
                        <th className="py-3.5 px-5">Plan / Item</th>
                        <th className="py-3.5 px-5">Amount</th>
                        <th className="py-3.5 px-5">Method & Refs</th>
                        <th className="py-3.5 px-5">Status</th>
                        <th className="py-3.5 px-5">Date</th>
                        <th className="py-3.5 px-5 text-right">Store</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.map((p) => {
                        const typeBadge = TYPE_LABELS[p.type] || TYPE_LABELS.PLAN_PURCHASE;
                        const tenantRefId = p.tenant?._id || p.tenant;
                        return (
                          <tr key={p.id || p._id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3.5 px-5">
                              <div className="font-bold text-slate-900">{p.businessName || p.tenant?.businessName || 'Store'}</div>
                              <div className="text-[11px] text-slate-500">
                                {p.ownerName || '-'} • {p.email || p.phone || ''}
                              </div>
                            </td>
                            <td className="py-3.5 px-5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${typeBadge.cls}`}>
                                {typeBadge.label}
                              </span>
                            </td>
                            <td className="py-3.5 px-5">
                              <div className="font-semibold text-slate-800">{p.planName || '-'}</div>
                              {p.cycleLabel && <div className="text-[10px] text-slate-400">{p.cycleLabel}</div>}
                              {p.notes && <div className="text-[10px] text-slate-500 max-w-xs truncate" title={p.notes}>{p.notes}</div>}
                            </td>
                            <td className="py-3.5 px-5 font-black text-slate-900 text-sm">
                              ₹{Number(p.amount || 0).toLocaleString('en-IN')}
                            </td>
                            <td className="py-3.5 px-5">
                              <div className="font-semibold text-slate-700">{p.paymentMethod || 'RAZORPAY'}</div>
                              {p.razorpayPaymentId && (
                                <div className="font-mono text-[10px] text-slate-500">pay: {p.razorpayPaymentId}</div>
                              )}
                              {p.razorpaySubscriptionId && (
                                <div className="font-mono text-[10px] text-indigo-600">sub: {p.razorpaySubscriptionId}</div>
                              )}
                              {p.invoiceNumber && (
                                <div className="font-mono text-[10px] text-emerald-700 font-bold">inv: {p.invoiceNumber}</div>
                              )}
                            </td>
                            <td className="py-3.5 px-5">
                              {p.status === 'SUCCESS' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>SUCCESS</span>
                                </span>
                              ) : p.status === 'PENDING' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                  <Clock className="w-3 h-3" />
                                  <span>PENDING</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  <XCircle className="w-3 h-3" />
                                  <span>FAILED</span>
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-5 text-slate-500 whitespace-nowrap">
                              {new Date(p.createdAt).toLocaleString('en-IN', {
                                timeZone: 'Asia/Kolkata',
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                                hour12: true,
                              })}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              {tenantRefId ? (
                                <Link
                                  to={`/super-admin/tenants/${tenantRefId}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 font-bold text-[11px]"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View</span>
                                </Link>
                              ) : (
                                '-'
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Page <strong>{payPagination.page}</strong> of <strong>{payPagination.totalPages || 1}</strong> ({payPagination.total} records)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={payPagination.page <= 1}
                    onClick={() => setPayPagination((p) => ({ ...p, page: p.page - 1 }))}
                    className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled={payPagination.page >= (payPagination.totalPages || 1)}
                    onClick={() => setPayPagination((p) => ({ ...p, page: p.page + 1 }))}
                    className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: AUTOPAY ENABLED USERS */}
        {activeTab === 'autopay' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search store, owner, email, phone, sub_ ID..."
                  value={apSearch}
                  onChange={(e) => {
                    setApSearch(e.target.value);
                    setApPagination((p) => ({ ...p, page: 1 }));
                  }}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <select
                value={apStatus}
                onChange={(e) => {
                  setApStatus(e.target.value);
                  setApPagination((p) => ({ ...p, page: 1 }));
                }}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
              >
                <option value="ACTIVE">AutoPay ON Only</option>
                <option value="ALL">All AutoPay History (On + Cancelled + Revoked + Paused + Failed)</option>
                <option value="CANCELLED">Cancelled Only</option>
                <option value="REVOKED">Revoked Externally</option>
                <option value="PAUSED">Paused via UPI App</option>
                <option value="PAYMENT_FAILED">Payment Failed Only</option>
              </select>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
              {autoPayLoading ? (
                <div className="py-16 text-center text-xs text-slate-500">
                  <div className="w-7 h-7 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  Loading AutoPay stores...
                </div>
              ) : autoPayUsers.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400">
                  No stores found for selected AutoPay filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="py-3.5 px-5">Store & Business</th>
                        <th className="py-3.5 px-5">Admin / User</th>
                        <th className="py-3.5 px-5">AutoPay Status</th>
                        <th className="py-3.5 px-5">Locked Plan & Debit</th>
                        <th className="py-3.5 px-5">Mandate & Method</th>
                        <th className="py-3.5 px-5">Next Auto-Debit</th>
                        <th className="py-3.5 px-5 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {autoPayUsers.map((t) => {
                        const tid = t.id || t._id;
                        const isActiveAp = t.isAutoPayEnabled && t.autoPayStatus === 'ACTIVE';
                        return (
                          <tr key={tid} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-3.5 px-5">
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                                  <Store className="w-4 h-4" />
                                </div>
                                <div>
                                  <div className="font-bold text-slate-900">{t.businessName}</div>
                                  <div className="text-[10px] font-mono text-slate-400">{t.slug}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-5">
                              <div className="font-semibold text-slate-800">{t.owner?.name || '-'}</div>
                              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                                <Mail className="w-3 h-3" />
                                <span>{t.owner?.email || t.email}</span>
                              </div>
                              {(t.phone || t.owner?.phone) && (
                                <div className="flex items-center gap-1 text-[11px] text-slate-500">
                                  <Phone className="w-3 h-3" />
                                  <span>{t.phone || t.owner?.phone}</span>
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-5">
                              {isActiveAp ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                                  <Zap className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                                  <span>AUTOPAY ON</span>
                                </span>
                              ) : t.autoPayStatus === 'PAYMENT_FAILED' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                  PAYMENT FAILED
                                </span>
                              ) : t.autoPayStatus === 'REVOKED' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                  REVOKED (UPI)
                                </span>
                              ) : t.autoPayStatus === 'PAUSED' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-300">
                                  PAUSED
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  CANCELLED
                                </span>
                              )}
                              {t.autoPayFailureReason && !isActiveAp && (
                                <p className="text-[10px] text-slate-500 mt-1 max-w-[180px] truncate" title={t.autoPayFailureReason}>
                                  {t.autoPayFailureReason}
                                </p>
                              )}
                              {t.autoPayPaymentUrl && t.autoPayStatus === 'PAYMENT_FAILED' && (
                                <a
                                  href={t.autoPayPaymentUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-block mt-1 text-[10px] font-bold text-indigo-600 hover:underline"
                                >
                                  Open Razorpay Retry Link ↗
                                </a>
                              )}
                            </td>
                            <td className="py-3.5 px-5">
                              <div className="font-bold text-slate-900">
                                {t.autoPayPlanName || t.currentSubscription?.plan?.name || '-'}
                              </div>
                              <div className="text-[11px] font-black text-indigo-700">
                                ₹{Number(t.autoPayAmount || 0).toLocaleString('en-IN')} • {t.autoPayCycle || 'Recurring'}
                              </div>
                            </td>
                            <td className="py-3.5 px-5">
                              <div className="font-semibold text-slate-700">{t.autoPayMethod || 'UPI'}</div>
                              {t.razorpaySubscriptionId && (
                                <div className="font-mono text-[10px] text-indigo-600">{t.razorpaySubscriptionId}</div>
                              )}
                              {t.autoPayAuthorizedAt && (
                                <div className="text-[10px] text-slate-400">
                                  Auth: {new Date(t.autoPayAuthorizedAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-5 text-slate-700 whitespace-nowrap">
                              {(isActiveAp || t.autoPayStatus === 'PAYMENT_FAILED') && (t.autoPayNextDebitAt || t.currentSubscription?.endDate) ? (
                                <span className="inline-flex items-center gap-1 font-semibold">
                                  <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                                  {new Date(t.autoPayNextDebitAt || t.currentSubscription.endDate).toLocaleString('en-IN', {
                                    timeZone: 'Asia/Kolkata',
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    hour12: true,
                                  })}
                                </span>
                              ) : (
                                '-'
                              )}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <Link
                                to={`/super-admin/tenants/${tid}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11px]"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Manage</span>
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Page <strong>{apPagination.page}</strong> of <strong>{apPagination.totalPages || 1}</strong> ({apPagination.total} stores)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={apPagination.page <= 1}
                    onClick={() => setApPagination((p) => ({ ...p, page: p.page - 1 }))}
                    className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled={apPagination.page >= (apPagination.totalPages || 1)}
                    onClick={() => setApPagination((p) => ({ ...p, page: p.page + 1 }))}
                    className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </SuperAdminLayout>
  );
}
