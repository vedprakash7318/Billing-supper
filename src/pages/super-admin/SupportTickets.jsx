import React, { useState, useEffect, useCallback } from 'react';
import SuperAdminLayout from '../../components/SuperAdminLayout';
import {
  LifeBuoy,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Store,
  User,
  ShieldCheck,
  X,
  Save,
  ChevronLeft,
  ChevronRight,
  MessageSquareText,
  Tags,
  Plus,
  Trash2,
} from 'lucide-react';
import api from '../../services/api';
import { toastSuccess, toastError } from '../../utils/alerts';

const STATUS_BADGE = {
  OPEN: 'bg-amber-50 text-amber-800 border-amber-200',
  IN_PROGRESS: 'bg-sky-50 text-sky-800 border-sky-200',
  RESOLVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
};

const PRIORITY_BADGE = {
  LOW: 'bg-slate-100 text-slate-600',
  MEDIUM: 'bg-indigo-50 text-indigo-700',
  HIGH: 'bg-amber-100 text-amber-800',
  URGENT: 'bg-rose-100 text-rose-700',
};

const CATEGORY_LABELS = {
  BILLING_POS: 'Billing & POS',
  PRINTER_HARDWARE: 'Thermal Printer / Bluetooth',
  SUBSCRIPTION_PAYMENT: 'Subscription & Payment',
  SMS_WHATSAPP: 'SMS & WhatsApp Receipts',
  ACCOUNT_ACCESS: 'Login & Account Access',
  BUG_ISSUE: 'App Bug / Error',
  OTHER: 'Other Issue',
};

export default function SupportTickets() {
  const [tickets, setTickets] = useState([]);
  const [counts, setCounts] = useState({ total: 0, open: 0, inProgress: 0, resolved: 0, closed: 0 });
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  // Tabs: 'tickets' | 'categories'
  const [activeView, setActiveView] = useState('tickets');

  // Dynamic Categories State
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatAdminOnly, setNewCatAdminOnly] = useState(false);
  const [catBusy, setCatBusy] = useState(false);

  // Resolution Modal State
  const [activeTicket, setActiveTicket] = useState(null);
  const [resolveStatus, setResolveStatus] = useState('RESOLVED');
  const [resolutionNote, setResolutionNote] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchCategories = useCallback(async () => {
    setCatLoading(true);
    try {
      const res = await api.get('/super-admin/tickets/categories');
      if (res.data?.success) {
        setCategories(res.data.data || []);
      }
    } catch (err) {
      toastError(err.response?.data?.error || 'Failed to load categories');
    } finally {
      setCatLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeView === 'categories') {
      fetchCategories();
    }
  }, [activeView, fetchCategories]);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatLabel.trim()) return;
    setCatBusy(true);
    try {
      const res = await api.post('/super-admin/tickets/categories', {
        label: newCatLabel.trim(),
        adminOnly: newCatAdminOnly,
      });
      if (res.data?.success) {
        setCategories(res.data.data || []);
        setNewCatLabel('');
        setNewCatAdminOnly(false);
        toastSuccess('Problem category added!');
      }
    } catch (err) {
      toastError(err.response?.data?.error || 'Failed to add category');
    } finally {
      setCatBusy(false);
    }
  };

  const handleToggleCategory = async (cat, field) => {
    try {
      const res = await api.put(`/super-admin/tickets/categories/${cat.id}`, {
        [field]: !cat[field],
      });
      if (res.data?.success) {
        setCategories(res.data.data || []);
        toastSuccess('Category updated');
      }
    } catch (err) {
      toastError(err.response?.data?.error || 'Failed to update category');
    }
  };

  const handleDeleteCategory = async (cat) => {
    try {
      const res = await api.delete(`/super-admin/tickets/categories/${cat.id}`);
      if (res.data?.success) {
        setCategories(res.data.data || []);
        toastSuccess('Category removed');
      }
    } catch (err) {
      toastError(err.response?.data?.error || 'Failed to remove category');
    }
  };

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/super-admin/tickets', {
        params: {
          page: pagination.page,
          limit: pagination.limit,
          search: search.trim(),
          status: statusFilter,
          creatorRole: roleFilter,
          priority: priorityFilter,
        },
      });
      if (res.data?.success) {
        setTickets(res.data.data || []);
        if (res.data.counts) setCounts(res.data.counts);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error('Failed to fetch support tickets:', err);
      toastError(err.response?.data?.error || 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, search, statusFilter, roleFilter, priorityFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTickets();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchTickets]);

  const openResolveModal = (ticket) => {
    setActiveTicket(ticket);
    setResolveStatus(ticket.status === 'OPEN' ? 'RESOLVED' : ticket.status);
    setResolutionNote(ticket.resolutionNote || '');
  };

  const handleSaveResolution = async (e) => {
    e.preventDefault();
    if (!activeTicket) return;

    if ((resolveStatus === 'RESOLVED' || resolveStatus === 'CLOSED') && !resolutionNote.trim()) {
      toastError('Please write a resolution note so the store user knows how it was resolved.');
      return;
    }

    setSaving(true);
    try {
      const ticketId = activeTicket.id || activeTicket._id;
      const res = await api.put(`/super-admin/tickets/${ticketId}`, {
        status: resolveStatus,
        resolutionNote: resolutionNote.trim(),
      });
      if (res.data?.success) {
        toastSuccess(res.data.message || 'Ticket updated successfully');
        setActiveTicket(null);
        fetchTickets();
      }
    } catch (err) {
      toastError(err.response?.data?.error || err.message || 'Failed to update ticket');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <LifeBuoy className="w-7 h-7 text-indigo-600" />
              <span>Help & Support Ticket Desk</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Manage support tokens raised by Store Admins & Employees, configure dynamic problem categories, and publish resolution notes.
            </p>
          </div>

          <div className="inline-flex bg-white p-1 rounded-2xl border border-slate-200 shadow-xs gap-1 self-start">
            <button
              type="button"
              onClick={() => setActiveView('tickets')}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap transition-all ${
                activeView === 'tickets'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <LifeBuoy className="w-4 h-4 shrink-0" />
              <span>Support Tokens</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('categories')}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap transition-all ${
                activeView === 'categories'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Tags className="w-4 h-4 shrink-0" />
              <span>Problem Categories</span>
            </button>
          </div>
        </div>

        {activeView === 'categories' ? (
          <div className="space-y-5">
            {/* Add Dynamic Category Card */}
            <form
              onSubmit={handleAddCategory}
              className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4"
            >
              <div>
                <h2 className="text-sm font-black text-slate-900">Add Dynamic Problem Category</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Categories added here appear dynamically in the Problem Category dropdown for Store Admins and Employees.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <input
                  type="text"
                  required
                  value={newCatLabel}
                  onChange={(e) => setNewCatLabel(e.target.value)}
                  placeholder="e.g. GST / Tax Setup, Barcode Scanner..."
                  className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white"
                />

                <label className="inline-flex items-center gap-2 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={newCatAdminOnly}
                    onChange={(e) => setNewCatAdminOnly(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span>Store Admin Only</span>
                </label>

                <button
                  type="submit"
                  disabled={catBusy}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 shadow-sm whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>{catBusy ? 'Adding...' : 'Add Category'}</span>
                </button>
              </div>
            </form>

            {/* Dynamic Categories List */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 pb-2 border-b border-slate-100">
                Configured Problem Categories ({categories.length})
              </h3>

              {catLoading ? (
                <div className="py-8 text-center text-xs text-slate-500">Loading categories...</div>
              ) : categories.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">No categories configured yet.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-900">{cat.label}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            cat.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          {cat.isActive ? 'Active' : 'Hidden'}
                        </span>
                        {cat.adminOnly && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                            Admin Only
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleCategory(cat, 'adminOnly')}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold whitespace-nowrap"
                        >
                          {cat.adminOnly ? 'Allow Staff Too' : 'Make Admin Only'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleCategory(cat, 'isActive')}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap ${
                            cat.isActive
                              ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                          }`}
                        >
                          {cat.isActive ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600"
                          title="Delete Category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Tokens</span>
            <p className="text-2xl font-black text-slate-900 mt-1">{counts.total}</p>
          </div>
          <div className="bg-amber-50/60 rounded-2xl p-4 border border-amber-200/80 shadow-sm">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Open Tokens</span>
            <p className="text-2xl font-black text-amber-900 mt-1">{counts.open}</p>
          </div>
          <div className="bg-sky-50/60 rounded-2xl p-4 border border-sky-200/80 shadow-sm">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">In Progress</span>
            <p className="text-2xl font-black text-sky-900 mt-1">{counts.inProgress}</p>
          </div>
          <div className="bg-emerald-50/60 rounded-2xl p-4 border border-emerald-200/80 shadow-sm">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Resolved</span>
            <p className="text-2xl font-black text-emerald-900 mt-1">{counts.resolved + counts.closed}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search token (#TKT), store, user..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPagination((p) => ({ ...p, page: 1 }));
            }}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPagination((p) => ({ ...p, page: 1 }));
            }}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Submitters (Admin & Staff)</option>
            <option value="ADMIN">Store Admins Only</option>
            <option value="STAFF">Employees / Staff Only</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPagination((p) => ({ ...p, page: 1 }));
            }}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        {/* Tickets List */}
        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-sm">
            <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-slate-500 font-medium">Loading support tickets...</p>
          </div>
        ) : tickets.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-sm space-y-2">
            <LifeBuoy className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">No support tickets found</h3>
            <p className="text-xs text-slate-500">
              No tokens matched your current filters.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {tickets.map((t) => {
              const tid = t.id || t._id;
              return (
                <div
                  key={tid}
                  className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3 hover:shadow-md transition-shadow"
                >
                  {/* Top Header Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-lg">
                        {t.ticketNumber}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${
                          STATUS_BADGE[t.status] || STATUS_BADGE.OPEN
                        }`}
                      >
                        {t.status.replace('_', ' ')}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          PRIORITY_BADGE[t.priority] || PRIORITY_BADGE.MEDIUM
                        }`}
                      >
                        {t.priority}
                      </span>
                      <span className="text-[11px] text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-md font-semibold">
                        {CATEGORY_LABELS[t.category] || t.category || 'Other'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openResolveModal(t)}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm shadow-indigo-600/20 inline-flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
                    >
                      <MessageSquareText className="w-3.5 h-3.5" />
                      <span>{t.status === 'RESOLVED' || t.status === 'CLOSED' ? 'Edit Resolution' : 'Resolve / Reply'}</span>
                    </button>
                  </div>

                  {/* Store & Submitter Info */}
                  <div className="flex flex-wrap items-center gap-4 text-xs bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <span className="flex items-center gap-1.5 font-bold text-slate-800">
                      <Store className="w-3.5 h-3.5 text-indigo-600" />
                      {t.tenant?.businessName || 'Store'}
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-700 font-semibold">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      {t.creatorName}
                      <span
                        className={`ml-1 text-[10px] font-black px-2 py-0.5 rounded-full border ${
                          t.creatorRole === 'STAFF'
                            ? 'bg-teal-50 text-teal-700 border-teal-200'
                            : 'bg-purple-50 text-purple-700 border-purple-200'
                        }`}
                      >
                        {t.creatorRole === 'STAFF'
                          ? `Employee (${t.creatorDesignation || 'Cashier'})`
                          : 'Store Admin'}
                      </span>
                    </span>
                    {t.creatorEmail && (
                      <span className="text-[11px] text-slate-500">{t.creatorEmail}</span>
                    )}
                    {t.creatorPhone && (
                      <span className="text-[11px] text-slate-500 font-mono">{t.creatorPhone}</span>
                    )}
                    <span className="text-[11px] text-slate-400 ml-auto">
                      {new Date(t.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  {/* Subject & Problem */}
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{t.subject}</h3>
                    <p className="text-xs text-slate-600 mt-1 whitespace-pre-line leading-relaxed">
                      {t.description}
                    </p>
                  </div>

                  {/* Resolution Note Preview */}
                  {t.resolutionNote && t.resolutionNote.trim() && (
                    <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-2xl space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-black uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                          <span>Published Resolution Note (Visible on User/Admin Panel)</span>
                        </span>
                        {t.resolvedAt && (
                          <span className="text-emerald-700 font-medium">
                            {new Date(t.resolvedAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-emerald-950 whitespace-pre-line leading-relaxed">
                        {t.resolutionNote}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between bg-white px-5 py-3 rounded-2xl border border-slate-200 text-xs">
                <span className="text-slate-500">
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} tickets)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={!pagination.hasPrev}
                    onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
                    className="p-2 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled={!pagination.hasNext}
                    onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
                    className="p-2 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
          </>
        )}
      </div>

      {/* Resolution Modal */}
      {activeTicket && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Resolve Token {activeTicket.ticketNumber}</span>
                </h3>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  {activeTicket.tenant?.businessName} • {activeTicket.creatorName} ({activeTicket.creatorRole})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTicket(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveResolution} className="p-6 space-y-4">
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-1">
                <p className="text-xs font-black text-slate-900">{activeTicket.subject}</p>
                <p className="text-xs text-slate-600 whitespace-pre-line">{activeTicket.description}</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Ticket Status</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { value: 'OPEN', label: 'Open' },
                    { value: 'IN_PROGRESS', label: 'In Progress' },
                    { value: 'RESOLVED', label: 'Resolved' },
                    { value: 'CLOSED', label: 'Closed' },
                  ].map((st) => (
                    <button
                      key={st.value}
                      type="button"
                      onClick={() => setResolveStatus(st.value)}
                      className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all ${
                        resolveStatus === st.value
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Resolution Note (Shown on User / Admin Panel) *
                </label>
                <textarea
                  rows={4}
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Write the solution or steps taken. The Store Admin or Employee will see this note on their Help & Support screen..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTicket(null)}
                  className="px-4 py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/20 inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Resolution Note'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
}
