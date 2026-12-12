import React, { useState, useEffect, useCallback } from 'react';
import SuperAdminLayout from '../../components/SuperAdminLayout';
import {
  PhoneCall,
  Search,
  RefreshCw,
  MessageCircle,
  Phone,
  Trash2,
  Building2,
  CheckCircle2,
  Clock,
  Save,
} from 'lucide-react';
import api from '../../services/api';
import { confirmDialog, toastSuccess, toastError } from '../../utils/alerts';

const STATUS_BADGES = {
  NEW: 'bg-amber-50 text-amber-800 border-amber-200',
  CONTACTED: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  CONVERTED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
};

function formatWaNumber(num) {
  const digits = String(num || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? `91${digits}` : digits;
}

export default function DemoRequests() {
  const [demos, setDemos] = useState([]);
  const [counts, setCounts] = useState({ ALL: 0, NEW: 0, CONTACTED: 0, CONVERTED: 0, CLOSED: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [noteDrafts, setNoteDrafts] = useState({});
  const [savingId, setSavingId] = useState('');

  const fetchDemos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/super-admin/demos', {
        params: { status: statusFilter, search: search.trim() },
      });
      if (res.data?.success) {
        const list = res.data.data || [];
        setDemos(list);
        if (res.data.counts) setCounts(res.data.counts);
        const drafts = {};
        list.forEach((d) => {
          drafts[d._id] = d.superAdminNote || '';
        });
        setNoteDrafts(drafts);
      }
    } catch (err) {
      toastError(err.response?.data?.error || 'Failed to fetch demo requests');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = setTimeout(fetchDemos, search.trim() ? 220 : 0);
    return () => clearTimeout(t);
  }, [fetchDemos, search]);

  const handleUpdate = async (demoId, nextStatus, nextNote) => {
    setSavingId(demoId);
    try {
      const res = await api.put(`/super-admin/demos/${demoId}`, {
        status: nextStatus,
        superAdminNote: nextNote,
      });
      if (res.data?.success) {
        toastSuccess('Demo request updated!');
        fetchDemos();
      }
    } catch (err) {
      toastError(err.response?.data?.error || 'Failed to update demo request');
    } finally {
      setSavingId('');
    }
  };

  const handleDelete = async (demo) => {
    const ok = await confirmDialog({
      title: 'Delete Demo Request?',
      text: `Remove demo request from "${demo.name}" (${demo.phone})?`,
      confirmButtonText: 'Yes, Delete',
      isDangerous: true,
    });
    if (!ok) return;

    try {
      await api.delete(`/super-admin/demos/${demo._id}`);
      toastSuccess('Demo request deleted');
      fetchDemos();
    } catch (err) {
      toastError(err.response?.data?.error || 'Failed to delete');
    }
  };

  return (
    <SuperAdminLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <PhoneCall className="w-7 h-7 text-indigo-600" />
              Book Demo Requests
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Website par &quot;Book Demo&quot; submit karne wale visitors ki list — direct call ya WhatsApp karein.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchDemos}
            disabled={loading}
            className="self-start sm:self-auto px-3.5 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 inline-flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Status Filter Pills + Search */}
        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {['ALL', 'NEW', 'CONTACTED', 'CONVERTED', 'CLOSED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  statusFilter === st
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {st} ({counts[st] || 0})
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search name, phone, business..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-sm">
            <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-slate-500 font-medium">Loading demo requests...</p>
          </div>
        ) : demos.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-sm space-y-2">
            <PhoneCall className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No Demo Requests Found</p>
            <p className="text-xs text-slate-400">Website par jab koi Book Demo submit karega toh yahan dikhega.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {demos.map((demo) => {
              const wa = formatWaNumber(demo.phone);
              const isSaving = savingId === demo._id;
              return (
                <div
                  key={demo._id}
                  className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-sm space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-black text-slate-900">{demo.name}</h3>
                        <span
                          className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                            STATUS_BADGES[demo.status] || STATUS_BADGES.NEW
                          }`}
                        >
                          {demo.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span className="font-mono font-bold text-indigo-700">{demo.phone}</span>
                        {demo.businessName && (
                          <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                            <Building2 className="w-3.5 h-3.5 text-slate-400" />
                            {demo.businessName}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock className="w-3 h-3" />
                          {new Date(demo.createdAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      {demo.note && (
                        <p className="text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                          Note: {demo.note}
                        </p>
                      )}
                    </div>

                    {/* Direct Call / WhatsApp / Delete */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={`tel:${demo.phone}`}
                        className="h-9 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Call</span>
                      </a>
                      {wa && (
                        <a
                          href={`https://wa.me/${wa}?text=${encodeURIComponent(
                            `Hello ${demo.name}, Billing App demo request ke liye connect kar rahe hain.`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="h-9 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(demo)}
                        className="h-9 w-9 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 flex items-center justify-center cursor-pointer"
                        title="Delete Demo Request"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Status + Follow-up Note Row */}
                  <div className="pt-2 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                    <div className="md:col-span-3">
                      <select
                        value={demo.status}
                        disabled={isSaving}
                        onChange={(e) =>
                          handleUpdate(demo._id, e.target.value, noteDrafts[demo._id] ?? demo.superAdminNote)
                        }
                        className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                      >
                        <option value="NEW">NEW</option>
                        <option value="CONTACTED">CONTACTED</option>
                        <option value="CONVERTED">CONVERTED</option>
                        <option value="CLOSED">CLOSED</option>
                      </select>
                    </div>
                    <div className="md:col-span-7">
                      <input
                        type="text"
                        placeholder="Add follow-up note (e.g. Demo scheduled at 5 PM)..."
                        value={noteDrafts[demo._id] ?? ''}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [demo._id]: e.target.value }))
                        }
                        className="w-full h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div className="md:col-span-2 flex justify-end">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() =>
                          handleUpdate(demo._id, demo.status, noteDrafts[demo._id] ?? '')
                        }
                        className="w-full h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {isSaving ? <CheckCircle2 className="w-3.5 h-3.5 animate-pulse" /> : <Save className="w-3.5 h-3.5" />}
                        <span>{isSaving ? 'Saving...' : 'Save Note'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SuperAdminLayout>
  );
}
