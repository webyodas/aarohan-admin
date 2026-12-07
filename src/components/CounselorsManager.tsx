import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Globe,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { ADMIN_SERVICES, ADMIN_SESSION_MODES, adminApi, getPublicSiteUrl } from '../services/api';
import type { AvailabilityStatus, Counselor } from '../types';

interface CounselorsManagerProps {
  counselors: Counselor[];
  onRefresh: () => Promise<void>;
  openModalTrigger: number;
}

const AVATAR_SWATCHES = ['#062357', '#1669D9', '#0F766E', '#B45309', '#4338CA', '#0E7490'];

interface CounselorFormState {
  name: string;
  role: string;
  experience: string;
  bio: string;
  specializations: string[];
  session_modes: string[];
  languages: string;
  phone: string;
  availability_status: AvailabilityStatus;
  is_active: boolean;
  avatar_color: string;
  avatar_url: string;
}

const EMPTY_FORM: CounselorFormState = {
  name: '',
  role: 'Counsellor & Guidance Mentor',
  experience: 'Aarohan Counselling Center, Palghar West',
  bio: '',
  specializations: ['Child Counselling', 'Student Counselling'],
  session_modes: ['In-Person (Palghar West)', 'Online Video Session'],
  languages: 'English, Hindi, Marathi',
  phone: '',
  availability_status: 'Available',
  is_active: true,
  avatar_color: '#1669D9',
  avatar_url: '',
};

export function CounselorsManager({
  counselors,
  onRefresh,
  openModalTrigger,
}: CounselorsManagerProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCounselor, setEditingCounselor] = useState<Counselor | null>(null);
  const [form, setForm] = useState<CounselorFormState>(EMPTY_FORM);
  const [customSpec, setCustomSpec] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  useEffect(() => {
    if (openModalTrigger > 0) {
      openAddModal();
    }
  }, [openModalTrigger]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    if (modalOpen) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const openAddModal = () => {
    setEditingCounselor(null);
    setForm(EMPTY_FORM);
    setCustomSpec('');
    setErrorMsg('');
    setModalOpen(true);
  };

  const openEditModal = (c: Counselor) => {
    setEditingCounselor(c);
    setForm({
      name: c.name,
      role: c.role,
      experience: c.experience,
      bio: c.bio,
      specializations: c.specializations,
      session_modes: c.session_modes,
      languages: c.languages,
      phone: c.phone,
      availability_status: c.availability_status,
      is_active: c.is_active,
      avatar_color: c.avatar_color || '#062357',
      avatar_url: c.avatar_url || '',
    });
    setCustomSpec('');
    setErrorMsg('');
    setModalOpen(true);
  };

  const toggleItem = (list: string[], value: string) =>
    list.includes(value) ? list.filter((i) => i !== value) : [...list, value];

  const handleAddCustomSpec = () => {
    const trimmed = customSpec.trim();
    if (trimmed && !form.specializations.includes(trimmed)) {
      setForm((prev) => ({
        ...prev,
        specializations: [...prev.specializations, trimmed],
      }));
      setCustomSpec('');
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!form.name.trim() || !form.role.trim()) {
      setErrorMsg('Please enter both the counsellor name and role.');
      return;
    }

    setSaving(true);
    try {
      if (editingCounselor) {
        await adminApi.updateCounselor(editingCounselor.id, form);
      } else {
        await adminApi.createCounselor(form);
      }
      await onRefresh();
      setModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save counsellor');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (c: Counselor) => {
    setErrorMsg('');
    const nextStatus: AvailabilityStatus =
      c.availability_status === 'Available' ? 'On Leave' : 'Available';
    try {
      await adminApi.updateCounselor(c.id, { availability_status: nextStatus });
      await onRefresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update availability');
    }
  };

  const handleSetAvailability = async (c: Counselor, nextStatus: AvailabilityStatus) => {
    setErrorMsg('');
    try {
      await adminApi.updateCounselor(c.id, { availability_status: nextStatus });
      await onRefresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update availability');
    }
  };

  const handleToggleActive = async (c: Counselor) => {
    const activeCount = counselors.filter((item) => item.is_active).length;
    if (c.is_active && activeCount <= 1) {
      setErrorMsg('At least one active counsellor must stay visible on the booking page.');
      return;
    }
    setErrorMsg('');
    try {
      await adminApi.updateCounselor(c.id, { is_active: !c.is_active });
      await onRefresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update visibility');
    }
  };

  const handleDelete = async (id: number) => {
    setErrorMsg('');
    try {
      await adminApi.deleteCounselor(id);
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete counsellor');
    }
  };

  const copyBookingLink = (c: Counselor) => {
    const link = getPublicSiteUrl(c.slug);
    void navigator.clipboard.writeText(link);
    setCopiedId(c.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#062357]/10 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-[#062357]">Counsellors Directory</h2>
          <p className="mt-1 text-sm text-[#2B436E]">
            Active counsellors listed here appear automatically inside the public appointment selector on aarohanme.pages.dev.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="admin-btn inline-flex items-center justify-center gap-2 rounded-xl bg-[#062357] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#0B357E]"
        >
          <UserPlus className="h-4.5 w-4.5 text-[#FF941A]" strokeWidth={2.2} aria-hidden="true" />
          <span>Add Counsellor</span>
        </button>
      </div>

      {errorMsg && !modalOpen && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {counselors.map((c) => (
          <article
            key={c.id}
            className={`flex flex-col justify-between rounded-2xl border p-6 shadow-xs ${
              c.is_active
                ? 'border-[#062357]/12 bg-white'
                : 'border-[#062357]/8 bg-slate-50 opacity-80'
            }`}
          >
            <div>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div
                    className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-base font-bold text-white"
                    style={{ backgroundColor: c.avatar_color || '#062357' }}
                  >
                    {c.name
                      .split(' ')
                      .slice(0, 2)
                      .map((p) => p[0])
                      .join('')}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-bold text-[#062357]">{c.name}</h3>
                    <p className="truncate text-xs font-semibold text-[#1669D9]">{c.role}</p>
                    {c.experience && (
                      <p className="mt-0.5 truncate text-xs text-[#526A92]">{c.experience}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-semibold text-[#526A92]">
                      {c.availability_status}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={c.availability_status === 'Available'}
                      aria-label={`Toggle availability for ${c.name}`}
                      onClick={() => void handleToggleAvailability(c)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 ${
                        c.availability_status === 'Available'
                          ? 'border-emerald-600 bg-emerald-600'
                          : c.availability_status === 'Busy'
                            ? 'border-amber-500 bg-amber-500'
                            : 'border-slate-300 bg-slate-200'
                      }`}
                    >
                      <span
                        className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                          c.availability_status === 'Available'
                            ? 'translate-x-5.5'
                            : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="inline-flex rounded-lg border border-[#062357]/12 bg-[#F6FAFF] p-0.5 text-[11px] font-semibold">
                    {(['Available', 'Busy', 'On Leave'] as AvailabilityStatus[]).map((statusOpt) => {
                      const active = c.availability_status === statusOpt;
                      return (
                        <button
                          key={statusOpt}
                          type="button"
                          onClick={() => void handleSetAvailability(c, statusOpt)}
                          className={`rounded-md px-2 py-0.5 transition-colors duration-150 ${
                            active
                              ? statusOpt === 'Available'
                                ? 'bg-emerald-600 text-white'
                                : statusOpt === 'Busy'
                                  ? 'bg-amber-500 text-white'
                                  : 'bg-[#062357] text-white'
                              : 'text-[#526A92] hover:text-[#062357]'
                          }`}
                        >
                          {statusOpt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {c.bio && <p className="mt-4 text-sm leading-relaxed text-[#2B436E]">{c.bio}</p>}

              {c.specializations.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {c.specializations.map((spec) => (
                    <span
                      key={spec}
                      className="rounded-lg border border-[#1669D9]/15 bg-[#EAF3FF] px-2.5 py-1 text-xs font-medium text-[#062357]"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#526A92]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#FF941A]" strokeWidth={1.8} aria-hidden="true" />
                  <span>{c.session_modes.join(', ')}</span>
                </span>
                {c.languages && (
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-[#1669D9]" strokeWidth={1.8} aria-hidden="true" />
                    <span>{c.languages}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#062357]/10 pt-4">
              <button
                type="button"
                role="switch"
                aria-checked={c.is_active}
                onClick={() => void handleToggleActive(c)}
                className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#062357]"
              >
                <span
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                    c.is_active ? 'bg-[#1669D9]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                      c.is_active ? 'translate-x-4.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                <span>{c.is_active ? 'Visible on Public Site' : 'Hidden from Public'}</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyBookingLink(c)}
                  className="admin-btn inline-flex items-center gap-1.5 rounded-lg border border-[#062357]/14 bg-[#F6FAFF] px-3 py-1.5 text-xs font-semibold text-[#062357] hover:border-[#1669D9]/45"
                >
                  {copiedId === c.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" strokeWidth={2.2} aria-hidden="true" />
                      <span>Copied Link</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                      <span>Direct Link</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openEditModal(c)}
                  className="admin-btn inline-flex items-center gap-1.5 rounded-lg border border-[#062357]/14 bg-[#F6FAFF] px-3 py-1.5 text-xs font-semibold text-[#062357] hover:border-[#FF941A]/60"
                >
                  <Edit3 className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                  <span>Edit</span>
                </button>

                {confirmDeleteId === c.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleDelete(c.id)}
                      className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg border border-[#062357]/15 px-2.5 py-1.5 text-xs text-[#526A92]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(c.id)}
                    aria-label={`Remove ${c.name}`}
                    className="admin-btn inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Add / Edit Counsellor Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#062357]/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="counselor-modal-title"
        >
          <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-3xl border border-[#062357]/12 bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between gap-4 border-b border-[#062357]/10 pb-4">
              <div>
                <h3 id="counselor-modal-title" className="font-display text-xl font-bold text-[#062357]">
                  {editingCounselor ? `Edit ${editingCounselor.name}` : 'Add New Counsellor'}
                </h3>
                <p className="mt-0.5 text-xs text-[#526A92]">
                  Changes sync directly with the public Aarohan appointment selector.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-xl border border-[#062357]/14 p-2 text-[#526A92] hover:text-[#062357]"
              >
                <X className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-name" className="block text-xs font-semibold text-[#062357]">
                    Full Name <span className="text-[#C85A00]">*</span>
                  </label>
                  <input
                    id="c-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Dr. Meera Deshmukh…"
                    className="mt-1.5 w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#062357]"
                  />
                </div>

                <div>
                  <label htmlFor="c-role" className="block text-xs font-semibold text-[#062357]">
                    Title / Role <span className="text-[#C85A00]">*</span>
                  </label>
                  <input
                    id="c-role"
                    type="text"
                    required
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    placeholder="e.g. Child & Career Counsellor…"
                    className="mt-1.5 w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#062357]"
                  />
                </div>

                <div>
                  <label htmlFor="c-exp" className="block text-xs font-semibold text-[#062357]">
                    Credentials / Location
                  </label>
                  <input
                    id="c-exp"
                    type="text"
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                    placeholder="e.g. M.A. Psychology, Palghar West…"
                    className="mt-1.5 w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#062357]"
                  />
                </div>

                <div>
                  <label htmlFor="c-langs" className="block text-xs font-semibold text-[#062357]">
                    Languages Spoken
                  </label>
                  <input
                    id="c-langs"
                    type="text"
                    value={form.languages}
                    onChange={(e) => setForm({ ...form, languages: e.target.value })}
                    placeholder="English, Hindi, Marathi…"
                    className="mt-1.5 w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#062357]"
                  />
                </div>

                <div>
                  <label htmlFor="c-phone" className="block text-xs font-semibold text-[#062357]">
                    Contact / WhatsApp (Optional)
                  </label>
                  <input
                    id="c-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 93254 31992…"
                    className="mt-1.5 w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#062357] tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="c-status" className="block text-xs font-semibold text-[#062357]">
                    Availability Status
                  </label>
                  <select
                    id="c-status"
                    value={form.availability_status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        availability_status: e.target.value as AvailabilityStatus,
                      })
                    }
                    className="mt-1.5 w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#062357]"
                  >
                    <option value="Available">Available</option>
                    <option value="Busy">Busy</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="c-bio" className="block text-xs font-semibold text-[#062357]">
                  Short Introduction / Counselling Approach
                </label>
                <textarea
                  id="c-bio"
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="Describe how this counsellor supports children, students, or parents…"
                  className="mt-1.5 w-full rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-3.5 py-2.5 text-sm text-[#062357]"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#062357]">
                  Counselling Specializations
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {Array.from(new Set([...ADMIN_SERVICES, ...form.specializations])).map((spec) => {
                    const selected = form.specializations.includes(spec);
                    return (
                      <button
                        key={spec}
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            specializations: toggleItem(form.specializations, spec),
                          })
                        }
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                          selected
                            ? 'border-[#1669D9] bg-[#EAF3FF] text-[#062357]'
                            : 'border-[#062357]/14 bg-white text-[#526A92]'
                        }`}
                      >
                        {spec}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={customSpec}
                    onChange={(e) => setCustomSpec(e.target.value)}
                    placeholder="Add custom focus tag…"
                    className="flex-1 rounded-xl border border-[#062357]/15 bg-[#F6FAFF] px-3 py-2 text-xs text-[#062357]"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSpec}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#062357]/15 bg-white px-3 py-2 text-xs font-semibold text-[#062357] hover:bg-[#EAF3FF]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    <span>Add Tag</span>
                  </button>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#062357]">Session Modes</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ADMIN_SESSION_MODES.map((mode) => {
                    const selected = form.session_modes.includes(mode);
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            session_modes: toggleItem(form.session_modes, mode),
                          })
                        }
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
                          selected
                            ? 'border-[#FF941A] bg-[#FFF3E4] text-[#B94E00]'
                            : 'border-[#062357]/14 bg-white text-[#526A92]'
                        }`}
                      >
                        {mode}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#062357]/10 pt-4">
                <div>
                  <span className="block text-xs font-semibold text-[#062357]">Badge Color</span>
                  <div className="mt-2 flex gap-2">
                    {AVATAR_SWATCHES.map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Select color ${color}`}
                        onClick={() => setForm({ ...form, avatar_color: color })}
                        className={`h-7 w-7 rounded-full border-2 ${
                          form.avatar_color === color
                            ? 'scale-110 border-[#062357]'
                            : 'border-transparent'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#062357]">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="h-4 w-4 accent-[#062357]"
                  />
                  <span>Show on public appointment selector</span>
                </label>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-col-reverse gap-2.5 border-t border-[#062357]/10 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#062357]/15 px-4 py-2.5 text-sm font-semibold text-[#2B436E] hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="admin-btn inline-flex items-center justify-center gap-2 rounded-xl bg-[#062357] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0B357E] disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Saving…</span>
                    </>
                  ) : (
                    <span>{editingCounselor ? 'Save Changes' : 'Add Counsellor'}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
