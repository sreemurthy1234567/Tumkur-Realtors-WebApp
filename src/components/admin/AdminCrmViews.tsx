import { useState, useEffect, type FormEvent } from 'react';
import {
  MessageCircle,
  Plus,
  CheckCircle2,
  ShieldCheck,
  Trees,
  Building2,
  Factory,
  Save,
  X,
  Users,
  Search,
  MapPin,
  Sparkles,
  Globe,
  Database,
  RotateCcw,
  Download,
  History,
  FileCheck2,
  Mail,
  Phone,
} from 'lucide-react';
import { IMAGE_ASSETS } from '../../data/seedData.ts';
import { ImageWithFallback } from '../ImageWithFallback.tsx';
import type {
  Property,
  Enquiry,
  EnquiryStatus,
  SellerSubmission,
  SellerSubmissionStatus,
  BuyerMandate,
  SiteContent,
  AdminUser,
  PropertyCategory,
  DeletedPropertyRecord,
  SystemBackupRecord,
  AuditLogRecord,
} from '../../types/index.ts';

/* 1. Customer Enquiries CRM View */
interface EnquiriesViewProps {
  enquiries: Enquiry[];
  onUpdateEnquiry: (id: string, patch: Partial<Enquiry>) => Promise<void>;
}

export function EnquiriesCrmView({ enquiries, onUpdateEnquiry }: EnquiriesViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryStatus>('all');
  const [query, setQuery] = useState('');

  const filtered = enquiries.filter((e) => {
    if (statusFilter !== 'all' && e.status !== statusFilter) return false;
    if (query.trim()) {
      const hay = `${e.id} ${e.name} ${e.phone} ${e.email ?? ''} ${e.propertyTitle} ${e.propertyCategory ?? ''} ${e.buyerType} ${e.preferredLocation ?? ''}`.toLowerCase();
      if (!hay.includes(query.trim().toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#AC2A5E]">
            Live Advisory Desk · Client Pipeline
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1C1A] mt-0.5">
            Customer Enquiries & Site Visits
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#76777B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search lead, phone, property..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-10 pl-9 pr-3 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: `All Leads (${enquiries.length})` },
            { id: 'new', label: 'New' },
            { id: 'callback', label: 'Callback' },
            { id: 'in_progress', label: 'In Progress' },
            { id: 'scheduled', label: 'Visit Scheduled' },
            { id: 'closed', label: 'Closed' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              statusFilter === tab.id
                ? 'bg-[#0F1115] text-white'
                : 'bg-[#FFFFFF] border border-[#E4E2DF] text-[#45474B] hover:text-[#1B1C1A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        {filtered.map((enq) => (
          <div
            key={enq.id}
            className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="flex flex-col gap-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-bold text-[#76777B]">{enq.id}</span>
                <span aria-hidden="true">·</span>
                <span className="font-display text-base font-bold text-[#1B1C1A]">{enq.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#AC2A5E]">{enq.source}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#76777B]">{enq.createdAt}</span>
              </div>
              <div className="text-xs text-[#45474B] tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <strong className="text-[#1B1C1A]">{enq.phone}</strong>
                {enq.email && <span>· {enq.email}</span>}
                <span>· {enq.buyerType}</span>
                {enq.propertyCategory && (
                  <span className="capitalize font-semibold text-[#AC2A5E]">
                    · {enq.propertyCategory}
                  </span>
                )}
                {enq.preferredDate && ` · Requested Visit: ${enq.preferredDate}`}
              </div>
              <div className="text-sm font-medium text-[#1B1C1A] mt-0.5">{enq.propertyTitle}</div>
              {enq.preferredLocation && (
                <div className="inline-flex items-center gap-1.5 self-start mt-1 px-2.5 py-1 rounded-md bg-[#FFF5EE] border border-[#FC8127]/40 text-xs text-[#994600] font-semibold">
                  <MapPin className="w-3.5 h-3.5 text-[#FC8127] shrink-0" />
                  <span>Preferred Location / Region: {enq.preferredLocation}</span>
                </div>
              )}
              {enq.notes && <p className="text-xs text-[#45474B] mt-0.5">{enq.notes}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <select
                value={enq.status}
                onChange={(e) =>
                  onUpdateEnquiry(enq.id, { status: e.target.value as EnquiryStatus })
                }
                aria-label={`Status for ${enq.name}`}
                className="h-9 px-2.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-xs font-semibold text-[#1B1C1A]"
              >
                <option value="new">New Intake</option>
                <option value="callback">Callback Queued</option>
                <option value="in_progress">In Progress</option>
                <option value="scheduled">Visit Scheduled</option>
                <option value="closed">Closed / Resolved</option>
              </select>

              <select
                value={enq.assignedTo}
                onChange={(e) => onUpdateEnquiry(enq.id, { assignedTo: e.target.value })}
                aria-label={`Assignee for ${enq.name}`}
                className="h-9 px-2.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-xs text-[#1B1C1A]"
              >
                <option value="Shwetha">Shwetha</option>
                <option value="Srinivas Murthy B H">Srinivas Murthy B H</option>
                <option value="Adv. Savitha Murthy">Adv. Savitha Murthy</option>
              </select>

              <a
                href={`https://wa.me/${enq.phone.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-3 rounded-lg bg-[#128C7E] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* 2. Buyer Mandates View */
interface MandatesViewProps {
  mandates: BuyerMandate[];
  properties: Property[];
  onAddMandate: (payload: Omit<BuyerMandate, 'id'>) => Promise<void>;
}

export function BuyerMandatesView({ mandates, properties, onAddMandate }: MandatesViewProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [clientName, setClientName] = useState('');
  const [organization, setOrganization] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<PropertyCategory>('agricultural');
  const [talukText, setTalukText] = useState('Gubbi, Tiptur');
  const [budgetRange, setBudgetRange] = useState('₹2.0 Cr – ₹4.5 Cr');
  const [extentRequired, setExtentRequired] = useState('8 to 12 Acres');
  const [requirements, setRequirements] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !phone.trim()) return;
    setSaving(true);
    try {
      await onAddMandate({
        clientName: clientName.trim(),
        organization: organization.trim() || 'Private Investor',
        phone: phone.trim(),
        category,
        preferredTaluks: talukText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        budgetRange,
        extentRequired,
        requirements: requirements.trim() || 'Clear single-owner title required.',
        urgency: 'Immediate',
        status: 'Active',
      });
      setShowAdd(false);
      setClientName('');
      setPhone('');
      setRequirements('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#AC2A5E]">
            Institutional & Family Office Desk
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1C1A] mt-0.5">
            Active Buyer Requirements & Mandates
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F1115] text-white text-xs font-semibold shrink-0"
        >
          <Plus className="w-4 h-4 text-[#FC8127]" />
          <span>Register Buyer Mandate</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {mandates.map((m) => {
          const matchingCount = properties.filter((p) => p.category === m.category).length;
          return (
            <div
              key={m.id}
              className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-[#AC2A5E]">{m.id}</span>
                  <span className="font-semibold text-[#128C7E] uppercase tracking-wider">
                    {m.status} · {m.urgency}
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold text-[#1B1C1A]">{m.clientName}</h2>
                <div className="text-xs text-[#45474B] tabular-nums">
                  {m.organization} · {m.phone}
                </div>
                {(m.customLocation || m.preferredTaluks.length > 0) && (
                  <div className="inline-flex items-center gap-1.5 self-start px-2.5 py-1 rounded-md bg-[#FFF5EE] border border-[#FC8127]/40 text-xs font-semibold text-[#994600]">
                    <MapPin className="w-3.5 h-3.5 text-[#FC8127] shrink-0" />
                    <span>
                      {m.customLocation
                        ? `Preferred Location / Region: ${m.customLocation}`
                        : `Preferred Regions: ${m.preferredTaluks.join(', ')}`}
                    </span>
                  </div>
                )}
                <p className="text-sm text-[#45474B] leading-relaxed mt-1">{m.requirements}</p>
              </div>

              <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-[#F5F3F0] text-xs">
                <div>
                  <span className="block text-[10px] uppercase text-[#76777B]">Budget</span>
                  <span className="font-semibold text-[#1B1C1A] tabular-nums">{m.budgetRange}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-[#76777B]">Extent</span>
                  <span className="font-semibold text-[#1B1C1A] tabular-nums">{m.extentRequired}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-[#76777B]">Catalog Matches</span>
                  <span className="font-semibold text-[#AC2A5E] tabular-nums">
                    {matchingCount} Assets
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {showAdd && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1115]/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg bg-[#FFFFFF] rounded-xl border border-[#E4E2DF] p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#1B1C1A]">
                New Verified Buyer Mandate
              </h3>
              <button type="button" onClick={() => setShowAdd(false)} className="text-[#76777B]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Client Name *"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
              />
              <input
                type="tel"
                required
                placeholder="Phone Number *"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
              />
              <input
                type="text"
                placeholder="Organization / Family Office"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PropertyCategory)}
                className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
              >
                <option value="agricultural">Agricultural Land</option>
                <option value="residential">Residential Plot / Villa</option>
                <option value="industrial">KIADB Industrial</option>
              </select>
              <input
                type="text"
                placeholder="Preferred Taluks"
                value={talukText}
                onChange={(e) => setTalukText(e.target.value)}
                className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
              />
              <input
                type="text"
                placeholder="Budget Range"
                value={budgetRange}
                onChange={(e) => setBudgetRange(e.target.value)}
                className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Extent Required (e.g. 10-15 Acres)"
              value={extentRequired}
              onChange={(e) => setExtentRequired(e.target.value)}
              className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
            />
            <textarea
              rows={3}
              placeholder="Specific criteria (borewells, NH-48 frontage, TUDA Khata)..."
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              className="p-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 rounded-lg bg-[#F5F3F0] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#0F1115] text-white text-xs font-semibold"
              >
                {saving ? 'Saving...' : 'Save Mandate'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* 3. Property Categories View */
export function PropertyCategoriesView({
  properties,
  onOpenManage,
}: {
  properties: Property[];
  onOpenManage: () => void;
}) {
  const categories = [
    {
      id: 'agricultural',
      title: 'Agricultural Lands & Plantations',
      icon: Trees,
      corridors: 'Gubbi · Kunigal · Tiptur · Turuvekere',
      items: properties.filter((p) => p.category === 'agricultural'),
    },
    {
      id: 'residential',
      title: 'TUDA Residential Estates & Villas',
      icon: Building2,
      corridors: 'Kyatsandra · Siddaganga Ext · B.H. Road',
      items: properties.filter((p) => p.category === 'residential'),
    },
    {
      id: 'industrial',
      title: 'KIADB Industrial & Logistics Hubs',
      icon: Factory,
      corridors: 'Vasanthanarasapura · Sira · NH-48 Expressway',
      items: properties.filter((p) => p.category === 'industrial'),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-[#AC2A5E]">
          Asset Taxonomy · Zoning Architecture
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1C1A] mt-0.5">
          Property Categories & Corridor Breakdown
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const totalCrores = cat.items.reduce((acc, p) => acc + (p.totalPriceCrores || 0), 0);
          return (
            <div
              key={cat.id}
              className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="w-11 h-11 rounded-lg bg-[#F5F3F0] border border-[#E4E2DF] flex items-center justify-center text-[#AC2A5E]">
                  <Icon className="w-6 h-6" />
                </div>
                <h2 className="font-display text-lg font-bold text-[#1B1C1A] mt-4">{cat.title}</h2>
                <p className="text-xs text-[#45474B] mt-1">{cat.corridors}</p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#F5F3F0] flex items-center justify-between text-xs tabular-nums">
                <div>
                  <span className="block text-[10px] uppercase text-[#76777B]">Listings</span>
                  <span className="font-bold text-base text-[#1B1C1A]">{cat.items.length}</span>
                </div>
                <div className="text-right">
                  <span className="block text-[10px] uppercase text-[#76777B]">Valuation</span>
                  <span className="font-bold text-base text-[#AC2A5E]">
                    ₹{totalCrores.toFixed(1)} Cr
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenManage}
                className="w-full h-10 rounded-lg bg-[#0F1115] text-white text-xs font-semibold"
              >
                Inspect Portfolio Table
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* 4. Website Content / CMS & SEO & Settings Editor */
interface CmsEditorViewProps {
  mode: 'cms-content' | 'seo' | 'settings';
  siteContent: SiteContent;
  properties?: Property[];
  userRole?: 'SUPER ADMIN' | 'PROPERTY LEAD';
  deletedProperties?: DeletedPropertyRecord[];
  backups?: SystemBackupRecord[];
  auditLogs?: AuditLogRecord[];
  onUpdateProperty?: (id: string, patch: Partial<Property>) => Promise<void>;
  onSaveCms: (patch: Partial<SiteContent>) => Promise<void>;
  onCreateBackup?: () => Promise<void>;
  onRestoreDeletedProperty?: (record: DeletedPropertyRecord) => Promise<void>;
}

function buildSuggestedMetaDescription(prop: Property): string {
  const categoryLabel =
    prop.category === 'agricultural'
      ? 'Agricultural Land'
      : prop.category === 'residential'
        ? 'Residential Property'
        : 'Industrial Property';
  const base = `${prop.title} in ${prop.locationLabel} (${prop.taluk}). ${prop.extentLabel} · ${prop.priceLabel}. ${prop.legalBadge} ${categoryLabel} by Tumkur Realtors.`;
  return base.slice(0, 160);
}

export function CmsEditorView({
  mode,
  siteContent,
  properties = [],
  userRole = 'PROPERTY LEAD',
  deletedProperties = [],
  backups = [],
  auditLogs = [],
  onUpdateProperty,
  onSaveCms,
  onCreateBackup,
  onRestoreDeletedProperty,
}: CmsEditorViewProps) {
  const [form, setForm] = useState<SiteContent>(siteContent);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  // Per-property SEO meta descriptions state
  const [seoSearch, setSeoSearch] = useState('');
  const [seoFilter, setSeoFilter] = useState<'all' | 'configured' | 'missing'>('all');
  const [metaDrafts, setMetaDrafts] = useState<Record<string, string>>({});
  const [savingPropId, setSavingPropId] = useState<string | null>(null);
  const [savedPropId, setSavedPropId] = useState<string | null>(null);

  useEffect(() => {
    setForm(siteContent);
  }, [siteContent]);

  useEffect(() => {
    const initial: Record<string, string> = {};
    for (const prop of properties) {
      initial[prop.id] = prop.metaDescription ?? '';
    }
    setMetaDrafts(initial);
  }, [properties]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveCms(form);
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleSavePropertyMeta = async (prop: Property) => {
    if (!onUpdateProperty) return;
    const nextMeta = (metaDrafts[prop.id] ?? '').trim().slice(0, 320);
    setSavingPropId(prop.id);
    try {
      await onUpdateProperty(prop.id, { metaDescription: nextMeta });
      setSavedPropId(prop.id);
      setTimeout(() => {
        setSavedPropId((curr) => (curr === prop.id ? null : curr));
      }, 2500);
    } finally {
      setSavingPropId(null);
    }
  };

  const filteredSeoProperties = properties.filter((prop) => {
    const hasConfigured = Boolean(prop.metaDescription && prop.metaDescription.trim());
    if (seoFilter === 'configured' && !hasConfigured) return false;
    if (seoFilter === 'missing' && hasConfigured) return false;
    if (seoSearch.trim()) {
      const hay = `${prop.code} ${prop.title} ${prop.taluk} ${prop.locationLabel} ${prop.category}`.toLowerCase();
      if (!hay.includes(seoSearch.trim().toLowerCase())) return false;
    }
    return true;
  });

  const configuredCount = properties.filter((p) => Boolean(p.metaDescription?.trim())).length;

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <form onSubmit={handleSave} className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#AC2A5E]">
              Live Portal Configuration
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1C1A] mt-0.5">
              {mode === 'seo'
                ? 'SEO Metadata & Search Indexing'
                : mode === 'settings'
                  ? 'Advisory Desk & Contact Settings'
                  : 'Website Content / CMS Live Editor'}
            </h1>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F1115] text-white text-xs font-semibold disabled:opacity-60"
          >
            <Save className="w-4 h-4 text-[#FC8127]" />
            <span>{saving ? 'Syncing Portal...' : 'Publish Content Changes'}</span>
          </button>
        </div>

        {savedFlag && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>Changes saved and synchronized immediately with the public portal.</span>
          </div>
        )}

        {mode === 'cms-content' && (
          <div className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">Hero Tagline</label>
                <input
                  type="text"
                  value={form.heroTagline}
                  onChange={(e) => setForm({ ...form, heroTagline: e.target.value })}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">Kannada Trust Motto</label>
                <input
                  type="text"
                  value={form.kannadaMotto}
                  onChange={(e) => setForm({ ...form, kannadaMotto: e.target.value })}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">Headline Line 1</label>
                <input
                  type="text"
                  value={form.heroHeadlineLine1}
                  onChange={(e) => setForm({ ...form, heroHeadlineLine1: e.target.value })}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">Headline Line 2</label>
                <input
                  type="text"
                  value={form.heroHeadlineLine2}
                  onChange={(e) => setForm({ ...form, heroHeadlineLine2: e.target.value })}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#1B1C1A]">Hero Advisory Subtext</label>
              <textarea
                rows={3}
                value={form.heroSubtext}
                onChange={(e) => setForm({ ...form, heroSubtext: e.target.value })}
                className="p-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">Title Clear Metric</label>
                <input
                  type="text"
                  value={form.metrics.titleClear}
                  onChange={(e) =>
                    setForm({ ...form, metrics: { ...form.metrics, titleClear: e.target.value } })
                  }
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm font-bold"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">Acres Brokered Metric</label>
                <input
                  type="text"
                  value={form.metrics.acresBrokered}
                  onChange={(e) =>
                    setForm({ ...form, metrics: { ...form.metrics, acresBrokered: e.target.value } })
                  }
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm font-bold"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">Hidden Markup Metric</label>
                <input
                  type="text"
                  value={form.metrics.hiddenMarkup}
                  onChange={(e) =>
                    setForm({ ...form, metrics: { ...form.metrics, hiddenMarkup: e.target.value } })
                  }
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm font-bold"
                />
              </div>
            </div>
          </div>
        )}

        {mode === 'seo' && (
          <div className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#EFEEEB] pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1B1C1A]">
                  Global Portal SEO Settings
                </h2>
                <p className="text-xs text-[#45474B]">
                  Default HTML title and meta description applied across homepage and category views.
                </p>
              </div>
              <Globe className="w-5 h-5 text-[#AC2A5E]" />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-[#1B1C1A]">HTML Document Title</label>
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#1B1C1A]">Global Meta Description</label>
                <span className="text-[11px] text-[#76777B] tabular-nums">
                  {form.seoDescription.length} / 160 recommended
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={320}
                value={form.seoDescription}
                onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                className="p-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
              />
            </div>
            <div className="p-4 rounded-lg bg-[#F5F3F0] border border-[#E4E2DF]">
              <div className="text-[11px] uppercase tracking-wider text-[#76777B] font-semibold mb-1">
                Search Engine Preview
              </div>
              <div className="text-base font-semibold text-[#1a0dab]">{form.seoTitle}</div>
              <div className="text-xs text-[#006621]">https://tumkurrealtors.com</div>
              <p className="text-xs text-[#45474B] mt-1">{form.seoDescription}</p>
            </div>
          </div>
        )}

        {mode === 'settings' && (
          <div className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">Display Phone</label>
                <input
                  type="text"
                  value={form.phoneDisplay}
                  onChange={(e) => setForm({ ...form, phoneDisplay: e.target.value })}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm tabular-nums"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">
                  WhatsApp Number (Digits with Country Code)
                </label>
                <input
                  type="text"
                  value={form.whatsappNumber}
                  onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm font-mono"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">Advisory Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">Office Address</label>
                <input
                  type="text"
                  value={form.officeAddress}
                  onChange={(e) => setForm({ ...form, officeAddress: e.target.value })}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm"
                />
              </div>
            </div>
          </div>
        )}
      </form>

      {mode === 'settings' && (
        <div className="flex flex-col gap-6">
          {/* Cloud Database Backups */}
          <section className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EFEEEB] pb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#AC2A5E]">
                  Business Continuity & Protection
                </span>
                <h2 className="font-display text-lg font-bold text-[#1B1C1A] mt-0.5 flex items-center gap-2">
                  <Database className="w-5 h-5 text-[#FC8127]" />
                  <span>Cloud Database Backups & Snapshots</span>
                </h2>
                <p className="text-xs text-[#45474B] mt-0.5">
                  Automatic daily snapshots and on-demand point-in-time exports stored permanently in Cloud Firestore.
                </p>
              </div>
              {onCreateBackup && (
                <button
                  type="button"
                  disabled={creatingBackup}
                  onClick={async () => {
                    setCreatingBackup(true);
                    try {
                      await onCreateBackup();
                    } finally {
                      setCreatingBackup(false);
                    }
                  }}
                  className="px-4 py-2.5 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-xs font-semibold inline-flex items-center gap-2 shrink-0 disabled:opacity-60"
                >
                  <Database className="w-3.5 h-3.5 text-[#FC8127]" />
                  <span>{creatingBackup ? 'Creating Snapshot...' : 'Create Backup Snapshot'}</span>
                </button>
              )}
            </div>

            {backups.length === 0 ? (
              <div className="p-4 rounded-lg bg-[#F5F3F0] text-xs text-[#45474B]">
                No manual snapshots captured yet. Automatic daily snapshots run on administrator login.
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {backups.slice(0, 6).map((b) => (
                  <div
                    key={b.id}
                    className="p-3.5 rounded-lg bg-[#FBF9F6] border border-[#E4E2DF] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#1B1C1A]">{b.reason}</div>
                      <div className="text-[11px] text-[#45474B] tabular-nums mt-0.5">
                        {b.propertyCount} properties · {b.enquiryCount} enquiries · {b.mandateCount} mandates · Created by {b.createdByEmail}
                      </div>
                      <div className="text-[10px] text-[#76777B] mt-0.5">
                        {new Date(b.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const blob = new Blob([b.snapshotJson], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `tumkur-realtors-backup-${b.id}.json`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] hover:bg-[#F5F3F0] text-xs font-semibold text-[#1B1C1A] inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5 text-[#128C7E]" />
                      <span>Download JSON</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Accidental Deletion Recovery Vault */}
          <section className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-4">
            <div className="border-b border-[#EFEEEB] pb-3">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#AC2A5E]">
                Accidental Deletion Safeguard
              </span>
              <h2 className="font-display text-lg font-bold text-[#1B1C1A] mt-0.5 flex items-center gap-2">
                <RotateCcw className="w-5 h-5 text-[#128C7E]" />
                <span>Deleted Property Recovery Vault</span>
              </h2>
              <p className="text-xs text-[#45474B] mt-0.5">
                Properties removed from the active portfolio are archived here so Super Administrators can recover them anytime.
              </p>
            </div>

            {deletedProperties.length === 0 ? (
              <div className="p-4 rounded-lg bg-[#F5F3F0] text-xs text-[#45474B]">
                Recovery vault is empty. No properties have been deleted.
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {deletedProperties.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3.5 rounded-lg bg-[#FBF9F6] border border-[#E4E2DF] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-[#AC2A5E]">{rec.propertyCode}</span>
                        <span className="font-semibold text-[#1B1C1A]">{rec.propertyTitle}</span>
                      </div>
                      <div className="text-[11px] text-[#76777B] mt-0.5">
                        Archived by {rec.deletedByEmail} · {new Date(rec.deletedAt).toLocaleString()}
                      </div>
                    </div>
                    {userRole === 'SUPER ADMIN' && onRestoreDeletedProperty && (
                      <button
                        type="button"
                        disabled={restoringId === rec.id}
                        onClick={async () => {
                          setRestoringId(rec.id);
                          try {
                            await onRestoreDeletedProperty(rec);
                          } finally {
                            setRestoringId(null);
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#128C7E] hover:bg-[#0E7468] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{restoringId === rec.id ? 'Restoring...' : 'Restore Listing'}</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Operational Audit Log */}
          <section className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-4">
            <div className="border-b border-[#EFEEEB] pb-3">
              <h2 className="font-display text-lg font-bold text-[#1B1C1A] flex items-center gap-2">
                <History className="w-5 h-5 text-[#AC2A5E]" />
                <span>Administrative Change & Audit Trail</span>
              </h2>
            </div>
            {auditLogs.length === 0 ? (
              <div className="p-4 rounded-lg bg-[#F5F3F0] text-xs text-[#45474B]">
                No audit events recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-[#EFEEEB] max-h-72 overflow-y-auto">
                {auditLogs.slice(0, 20).map((log) => (
                  <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-[#AC2A5E] mr-2">{log.action}</span>
                      <span className="text-[#1B1C1A] font-medium">{log.summary}</span>
                      <div className="text-[11px] text-[#76777B]">
                        {log.actorEmail} ({log.actorRole})
                      </div>
                    </div>
                    <span className="text-[11px] text-[#76777B] tabular-nums shrink-0">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Per-Property Custom Meta Description Admin Setting */}
      {mode === 'seo' && onUpdateProperty && (
        <section className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EFEEEB] pb-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#AC2A5E]">
                Listing-Level Search Discoverability
              </span>
              <h2 className="font-display text-lg font-bold text-[#1B1C1A] mt-0.5">
                Individual Property Listing Meta Descriptions
              </h2>
              <p className="text-xs text-[#45474B] mt-0.5">
                Define bespoke meta descriptions (recommended 120–160 characters) for individual properties. Applied dynamically to document meta tags, Open Graph descriptions, and structured data when opened.
              </p>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-[#F5F3F0] border border-[#E4E2DF] text-xs font-semibold text-[#1B1C1A] tabular-nums shrink-0 self-start">
              {configuredCount} / {properties.length} Customized
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#76777B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={seoSearch}
                onChange={(e) => setSeoSearch(e.target.value)}
                placeholder="Filter properties by code, title, taluk..."
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-[#F5F3F0] border border-[#E4E2DF] rounded-lg self-start">
              {(
                [
                  { id: 'all', label: `All (${properties.length})` },
                  { id: 'configured', label: `Configured (${configuredCount})` },
                  { id: 'missing', label: `Default Fallback (${properties.length - configuredCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSeoFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                    seoFilter === tab.id
                      ? 'bg-[#0F1115] text-white'
                      : 'text-[#45474B] hover:text-[#1B1C1A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {filteredSeoProperties.map((prop) => {
              const draftValue = metaDrafts[prop.id] ?? '';
              const savedValue = prop.metaDescription ?? '';
              const isDirty = draftValue.trim() !== savedValue.trim();
              const isSaving = savingPropId === prop.id;
              const isJustSaved = savedPropId === prop.id;
              const len = draftValue.length;
              const effectiveSnippet = draftValue.trim() || prop.description;

              return (
                <div
                  key={prop.id}
                  className="p-4 rounded-xl bg-[#FBF9F6] border border-[#E4E2DF] flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-[#AC2A5E]">{prop.code}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize font-semibold text-[#45474B]">{prop.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#76777B]">{prop.taluk}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            prop.status === 'sold'
                              ? 'bg-[#AC2A5E] text-white'
                              : prop.status === 'published'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-[#EAE8E5] text-[#45474B]'
                          }`}
                        >
                          {prop.status}
                        </span>
                      </div>
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#1B1C1A] mt-0.5">
                        {prop.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setMetaDrafts((prev) => ({
                            ...prev,
                            [prop.id]: buildSuggestedMetaDescription(prop),
                          }))
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#EAE8E5] border border-[#D6D4CE] text-[11px] font-semibold text-[#1B1C1A] inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#FC8127]" />
                        <span>Auto-Generate</span>
                      </button>
                      {draftValue.trim() && (
                        <button
                          type="button"
                          onClick={() =>
                            setMetaDrafts((prev) => ({
                              ...prev,
                              [prop.id]: '',
                            }))
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-[#FFFFFF] hover:bg-[#EAE8E5] border border-[#D6D4CE] text-[11px] font-semibold text-[#76777B]"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <label htmlFor={`meta-${prop.id}`} className="font-semibold text-[#45474B]">
                        Custom Meta Description
                      </label>
                      <span
                        className={`font-semibold tabular-nums ${
                          len === 0
                            ? 'text-[#76777B]'
                            : len <= 160
                              ? 'text-[#128C7E]'
                              : 'text-[#994600]'
                        }`}
                      >
                        {len} / 160 chars {len > 160 ? '(exceeds standard Google snippet)' : '(SEO optimal)'}
                      </span>
                    </div>
                    <textarea
                      id={`meta-${prop.id}`}
                      rows={2}
                      maxLength={320}
                      value={draftValue}
                      onChange={(e) =>
                        setMetaDrafts((prev) => ({ ...prev, [prop.id]: e.target.value }))
                      }
                      placeholder={`Custom SEO meta description for ${prop.code} (leave blank to fall back to listing description)...`}
                      className="w-full p-2.5 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] text-xs sm:text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                    />
                  </div>

                  <div className="p-3 rounded-lg bg-[#FFFFFF] border border-[#E4E2DF]">
                    <div className="text-[10px] uppercase tracking-wider text-[#76777B] font-semibold mb-0.5">
                      Live Search Result Preview
                    </div>
                    <div className="text-sm font-semibold text-[#1a0dab] truncate">
                      {prop.title} | Tumkur Realtors
                    </div>
                    <div className="text-[11px] text-[#006621]">
                      https://tumkurrealtors.com/properties/{prop.code.toLowerCase()}
                    </div>
                    <p className="text-xs text-[#45474B] mt-0.5 line-clamp-2">{effectiveSnippet}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-[#76777B]">
                      {savedValue
                        ? 'Custom meta description active on public listing'
                        : 'Using automatic listing description fallback'}
                    </span>
                    <div className="flex items-center gap-2">
                      {isJustSaved && (
                        <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Saved</span>
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={isSaving || !isDirty}
                        onClick={() => handleSavePropertyMeta(prop)}
                        className="px-4 py-2 rounded-lg bg-[#0F1115] hover:bg-[#AC2A5E] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <Save className="w-3.5 h-3.5 text-[#FC8127]" />
                        <span>{isSaving ? 'Saving...' : 'Save Meta Description'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredSeoProperties.length === 0 && (
              <div className="p-8 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] text-center text-sm text-[#45474B]">
                No properties match your SEO filter criteria.
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

/* 5. Media Library View */
export function MediaLibraryView({ properties }: { properties: Property[] }) {
  const assets = [
    { title: 'Tumakuru District Aerial Master', url: IMAGE_ASSETS.heroAerial, tag: 'Hero Banner' },
    { title: 'Coconut & Areca Commercial Estate', url: IMAGE_ASSETS.agriCoconut, tag: 'Agricultural' },
    { title: 'Farmhouse & Mango Orchard Retreat', url: IMAGE_ASSETS.agriFarmhouse, tag: 'Agricultural' },
    { title: 'Contemporary Luxury Villa Facade', url: IMAGE_ASSETS.resiVilla, tag: 'Residential' },
    { title: 'TUDA Approved Residential Plots', url: IMAGE_ASSETS.resiPlots, tag: 'Residential' },
    { title: 'KIADB Vasanthanarasapura Logistics Shed', url: IMAGE_ASSETS.indKiadb, tag: 'Industrial' },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-[#AC2A5E]">
          Verified Visual Assets · 16:9 Format
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1C1A] mt-0.5">
          Curated Photography & Media Library
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {assets.map((asset) => {
          const usedCount = properties.filter((p) => p.imageUrl === asset.url).length;
          return (
            <div
              key={asset.url}
              className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-video bg-[#EFEEEB]">
                <ImageWithFallback
                  src={asset.url}
                  alt={asset.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#1B1C1A] truncate">{asset.title}</div>
                  <div className="text-xs text-[#45474B] tabular-nums">
                    {asset.tag} · Used in {usedCount} listings
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* 6. Admin Users & Roles View */
export function AdminUsersView({ adminUsers }: { adminUsers: AdminUser[] }) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-[#AC2A5E]">
          Access Control · Security Governance
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1C1A] mt-0.5">
          Admin Users & Advisory Roles
        </h1>
      </div>

      <div className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F5F3F0] border-b border-[#E4E2DF] text-[11px] uppercase tracking-wider text-[#45474B] font-semibold">
                <th className="py-3.5 px-5">Executive Name</th>
                <th className="py-3.5 px-4">Corporate Email</th>
                <th className="py-3.5 px-4">Role Clearance</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Last Session</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEEEB] text-sm">
              {adminUsers.map((u) => (
                <tr key={u.id}>
                  <td className="py-3.5 px-5 font-semibold text-[#1B1C1A] flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-full bg-[#F5F3F0] border border-[#E4E2DF] flex items-center justify-center text-[#0F1115]">
                      <Users className="w-4 h-4" />
                    </span>
                    <span>{u.name}</span>
                  </td>
                  <td className="py-3.5 px-4 text-[#45474B]">{u.email}</td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#AC2A5E]">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{u.role}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-[#128C7E]">{u.status}</td>
                  <td className="py-3.5 px-5 text-right text-xs text-[#76777B]">{u.lastActive}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* 7. Seller Property Submissions Review Desk */
interface SellerSubmissionsViewProps {
  submissions: SellerSubmission[];
  onUpdateStatus: (id: string, status: SellerSubmissionStatus) => Promise<void>;
  onApproveAsDraft: (submission: SellerSubmission) => Promise<void>;
}

export function SellerSubmissionsView({
  submissions,
  onUpdateStatus,
  onApproveAsDraft,
}: SellerSubmissionsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | SellerSubmissionStatus>('all');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = submissions.filter((s) => {
    if (statusFilter !== 'all' && s.status !== statusFilter) return false;
    if (query.trim()) {
      const hay = `${s.referenceCode} ${s.ownerName} ${s.mobile} ${s.email ?? ''} ${s.taluk} ${s.locationLabel} ${s.category} ${s.expectedPrice}`.toLowerCase();
      if (!hay.includes(query.trim().toLowerCase())) return false;
    }
    return true;
  });

  const pendingCount = submissions.filter((s) => s.status === 'pending_review').length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#AC2A5E]">
            Landowner Intake · Confidential Verification Queue
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1C1A] mt-0.5">
            Seller Property Submissions
          </h1>
          <p className="text-xs text-[#45474B] mt-1">
            All owner submissions remain private until reviewed and approved as a draft listing by an authorized administrator.
          </p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 text-[#76777B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search ref code, owner, taluk..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 pl-9 pr-3 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: `All Submissions (${submissions.length})` },
            { id: 'pending_review', label: `Pending Review (${pendingCount})` },
            { id: 'approved', label: 'Approved & Drafted' },
            { id: 'rejected', label: 'Declined / Archived' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              statusFilter === tab.id
                ? 'bg-[#0F1115] text-white'
                : 'bg-[#FFFFFF] border border-[#E4E2DF] text-[#45474B] hover:text-[#1B1C1A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-8 text-center text-sm text-[#45474B]">
          No seller property submissions match the selected filter.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map((sub) => {
            const isBusy = busyId === sub.id;
            const statusStyle =
              sub.status === 'approved'
                ? 'bg-emerald-100 text-emerald-800'
                : sub.status === 'rejected'
                  ? 'bg-red-100 text-red-700'
                  : 'bg-[#FFF5EE] text-[#994600] border border-[#FC8127]/40';

            return (
              <div
                key={sub.id}
                className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-5 flex flex-col gap-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#AC2A5E]">{sub.referenceCode}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-display text-base font-bold text-[#1B1C1A]">
                        {sub.ownerName}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${statusStyle}`}>
                        {sub.status.replace('_', ' ')}
                      </span>
                      <span className="text-[#76777B]">{sub.createdAt}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#45474B] tabular-nums">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1B1C1A]">
                        <Phone className="w-3.5 h-3.5 text-[#AC2A5E]" />
                        {sub.mobile}
                      </span>
                      {sub.whatsapp && <span>WhatsApp: {sub.whatsapp}</span>}
                      {sub.email && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5 text-[#76777B]" />
                          {sub.email}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs mt-1">
                      <span className="px-2.5 py-1 rounded bg-[#F5F3F0] font-semibold capitalize text-[#1B1C1A]">
                        {sub.category}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#F5F3F0] font-medium text-[#1B1C1A]">
                        <MapPin className="w-3.5 h-3.5 text-[#AC2A5E]" />
                        {sub.locationLabel}
                      </span>
                      <span className="px-2.5 py-1 rounded bg-[#F5F3F0] font-semibold text-[#1B1C1A] tabular-nums">
                        Size: {sub.extent}
                      </span>
                      <span className="px-2.5 py-1 rounded bg-[#F5F3F0] font-semibold text-[#128C7E] tabular-nums">
                        Expected: {sub.expectedPrice} {sub.negotiable ? '(Negotiable)' : '(Fixed)'}
                      </span>
                    </div>

                    {sub.description && (
                      <p className="text-xs sm:text-sm text-[#1B1C1A] mt-1 leading-relaxed">
                        {sub.description}
                      </p>
                    )}

                    {sub.highlights.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {sub.highlights.map((h) => (
                          <span
                            key={h}
                            className="px-2 py-0.5 rounded bg-[#EAE8E5] text-[11px] font-medium text-[#45474B]"
                          >
                            {h}
                          </span>
                        ))}
                      </div>
                    )}

                    {sub.notes && (
                      <p className="text-xs text-[#45474B] bg-[#FBF9F6] border border-[#EFEEEB] rounded-lg px-3 py-2 mt-1">
                        <strong>Additional Notes:</strong> {sub.notes}
                      </p>
                    )}

                    {sub.publishedPropertyId && (
                      <div className="text-[11px] font-semibold text-emerald-700 mt-1">
                        Draft Listing Created: {sub.publishedPropertyId}
                        {sub.reviewedByEmail ? ` · Reviewed by ${sub.reviewedByEmail}` : ''}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {sub.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyId(sub.id);
                          try {
                            await onApproveAsDraft(sub);
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="h-9 px-3.5 rounded-lg bg-[#0F1115] hover:bg-[#AC2A5E] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                      >
                        <FileCheck2 className="w-3.5 h-3.5 text-[#FC8127]" />
                        <span>{isBusy ? 'Processing...' : 'Approve & Create Draft'}</span>
                      </button>
                    )}

                    {sub.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyId(sub.id);
                          try {
                            await onUpdateStatus(sub.id, 'rejected');
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="h-9 px-3 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] hover:bg-red-50 hover:border-red-200 text-xs font-semibold text-[#45474B] hover:text-red-700 disabled:opacity-50"
                      >
                        Decline
                      </button>
                    )}

                    {sub.status !== 'pending_review' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          setBusyId(sub.id);
                          try {
                            await onUpdateStatus(sub.id, 'pending_review');
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="h-9 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-xs font-semibold text-[#1B1C1A] disabled:opacity-50"
                      >
                        Reopen Review
                      </button>
                    )}

                    <a
                      href={`https://wa.me/${sub.mobile.replace(/[^0-9]/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-3 rounded-lg bg-[#128C7E] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>

                {sub.photoUrls && sub.photoUrls.length > 0 && (
                  <div className="pt-2 border-t border-[#EFEEEB] flex flex-col gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#76777B]">
                      Owner Uploaded Photographs ({sub.photoUrls.length})
                    </span>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                      {sub.photoUrls.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="aspect-video rounded-lg overflow-hidden border border-[#E4E2DF] bg-[#F5F3F0]"
                        >
                          <ImageWithFallback
                            src={url}
                            alt={`${sub.referenceCode} photo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

