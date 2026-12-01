import { useState, useMemo } from 'react';
import {
  Download,
  PlusCircle,
  Search,
  Edit3,
  Eye,
  Copy,
  CheckCircle2,
  Trash2,
  X,
  RotateCcw,
  Youtube,
  AlertCircle,
  Ban,
  Calendar,
  ShieldAlert,
  FileArchive,
  Award,
  Images,
} from 'lucide-react';
import { ImageWithFallback } from '../ImageWithFallback.tsx';
import { PropertyImageManager } from './PropertyImageManager.tsx';
import { parseYouTubeUrl } from '../../utils/youtube.ts';
import type { Property, PropertyCategory, PropertyStatus } from '../../types/index.ts';

interface ManagePropertiesProps {
  properties: Property[];
  userRole: 'SUPER ADMIN' | 'PROPERTY LEAD';
  authToken: string;
  globalSearch: string;
  onAddNew: () => void;
  onEditFull: (property: Property) => void;
  onUpdateProperty: (id: string, patch: Partial<Property>) => Promise<void>;
  onDuplicateProperty: (property: Property) => Promise<void>;
  onDeleteProperty: (id: string) => Promise<void>;
  onExportCsv: () => void;
  onPreviewProperty: (property: Property) => void;
}

const STATUS_LABELS: Record<PropertyStatus, string> = {
  published: 'Available (Live)',
  sold: 'Sold',
  unavailable: 'Unavailable',
  draft: 'Draft',
  under_offer: 'Under Offer',
};

export function ManageProperties({
  properties,
  userRole,
  authToken,
  globalSearch,
  onAddNew,
  onEditFull,
  onUpdateProperty,
  onDuplicateProperty,
  onDeleteProperty,
  onExportCsv,
  onPreviewProperty,
}: ManagePropertiesProps) {
  const isSuperAdmin = userRole === 'SUPER ADMIN';

  const [catTab, setCatTab] = useState<'all' | PropertyCategory>('all');
  const [localSearch, setLocalSearch] = useState('');
  const [talukFilter, setTalukFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | PropertyStatus>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Quick Edit Drawer state
  const [drawerProperty, setDrawerProperty] = useState<Property | null>(null);
  const [drawerTitle, setDrawerTitle] = useState('');
  const [drawerPrice, setDrawerPrice] = useState('');
  const [drawerStatus, setDrawerStatus] = useState<PropertyStatus>('published');
  const [drawerFeatured, setDrawerFeatured] = useState(false);
  const [drawerPropertyLead, setDrawerPropertyLead] = useState('Shwetha');
  const [drawerYoutubeUrl, setDrawerYoutubeUrl] = useState('');
  const [drawerYoutubeError, setDrawerYoutubeError] = useState('');
  const [savingDrawer, setSavingDrawer] = useState(false);

  // Manage Images Modal state
  const [imagesModalProp, setImagesModalProp] = useState<Property | null>(null);
  const [modalImages, setModalImages] = useState<string[]>([]);
  const [modalFeaturedUrl, setModalFeaturedUrl] = useState('');
  const [savingImages, setSavingImages] = useState(false);

  // Mark as Sold Confirmation Modal state
  const [soldTargets, setSoldTargets] = useState<Property[]>([]);
  const [soldDateInput, setSoldDateInput] = useState(() => new Date().toISOString().slice(0, 10));
  const [saleRemarksInput, setSaleRemarksInput] = useState('');
  const [submittingSale, setSubmittingSale] = useState(false);

  // Revert to Available Confirmation Modal state
  const [revertTarget, setRevertTarget] = useState<Property | null>(null);
  const [submittingRevert, setSubmittingRevert] = useState(false);

  const parsedDrawerYoutube = useMemo(
    () => parseYouTubeUrl(drawerYoutubeUrl),
    [drawerYoutubeUrl]
  );

  const openMarkSoldModal = (targets: Property[]) => {
    setSoldTargets(targets);
    setSoldDateInput(
      targets.length === 1 && targets[0].soldDate
        ? targets[0].soldDate
        : new Date().toISOString().slice(0, 10)
    );
    setSaleRemarksInput(targets.length === 1 ? targets[0].saleRemarks ?? '' : '');
  };

  const handleConfirmMarkSold = async () => {
    if (soldTargets.length === 0) return;
    setSubmittingSale(true);
    try {
      for (const prop of soldTargets) {
        await onUpdateProperty(prop.id, {
          status: 'sold',
          soldDate: soldDateInput.trim() || new Date().toISOString().slice(0, 10),
          saleRemarks: saleRemarksInput.trim(),
        });
      }
      setSelectedIds((prev) => prev.filter((id) => !soldTargets.some((t) => t.id === id)));
      setSoldTargets([]);
      setSaleRemarksInput('');
    } finally {
      setSubmittingSale(false);
    }
  };

  const handleConfirmRevert = async () => {
    if (!revertTarget) return;
    setSubmittingRevert(true);
    try {
      await onUpdateProperty(revertTarget.id, { status: 'published' });
      setRevertTarget(null);
    } finally {
      setSubmittingRevert(false);
    }
  };

  const openManageImagesModal = (prop: Property) => {
    setImagesModalProp(prop);
    const initialList = prop.images && prop.images.length > 0 ? prop.images : [prop.imageUrl];
    setModalImages(initialList);
    setModalFeaturedUrl(prop.imageUrl || initialList[0]);
  };

  const handleSaveModalImages = async () => {
    if (!imagesModalProp) return;
    setSavingImages(true);
    try {
      await onUpdateProperty(imagesModalProp.id, {
        images: modalImages,
        imageUrl: modalFeaturedUrl || modalImages[0],
        galleryCount: modalImages.length,
      });
      setImagesModalProp(null);
    } finally {
      setSavingImages(false);
    }
  };

  const openQuickDrawer = (prop: Property) => {
    setDrawerProperty(prop);
    setDrawerTitle(prop.title);
    setDrawerPrice(prop.priceLabel);
    setDrawerStatus(prop.status);
    setDrawerFeatured(prop.featured);
    setDrawerPropertyLead(prop.propertyLead || 'Shwetha');
    setDrawerYoutubeUrl(prop.youtubeUrl ?? '');
    setDrawerYoutubeError('');
  };

  const handleSaveDrawer = async () => {
    if (!drawerProperty) return;
    if (drawerYoutubeUrl.trim() && !parsedDrawerYoutube.isValid) {
      setDrawerYoutubeError(parsedDrawerYoutube.error || 'Enter a valid YouTube or Shorts link.');
      return;
    }

    const leadPatch = isSuperAdmin
      ? { propertyLead: drawerPropertyLead.trim() || 'Shwetha' }
      : {};

    // Require explicit confirmation when transitioning a non-sold property to Sold
    if (drawerStatus === 'sold' && drawerProperty.status !== 'sold') {
      const target = {
        ...drawerProperty,
        title: drawerTitle,
        priceLabel: drawerPrice,
        featured: drawerFeatured,
        ...leadPatch,
        youtubeUrl: parsedDrawerYoutube.isValid ? drawerYoutubeUrl.trim() : '',
      };
      setSavingDrawer(true);
      try {
        await onUpdateProperty(drawerProperty.id, {
          title: drawerTitle,
          priceLabel: drawerPrice,
          featured: drawerFeatured,
          ...leadPatch,
          youtubeUrl: parsedDrawerYoutube.isValid ? drawerYoutubeUrl.trim() : '',
        });
        setDrawerProperty(null);
        openMarkSoldModal([target]);
      } finally {
        setSavingDrawer(false);
      }
      return;
    }

    // Require explicit confirmation & authorization when reverting Sold -> Available
    if (drawerProperty.status === 'sold' && drawerStatus === 'published') {
      if (!isSuperAdmin) return;
      setDrawerProperty(null);
      setRevertTarget(drawerProperty);
      return;
    }

    setSavingDrawer(true);
    try {
      await onUpdateProperty(drawerProperty.id, {
        title: drawerTitle,
        priceLabel: drawerPrice,
        status: drawerStatus,
        featured: drawerFeatured,
        ...leadPatch,
        youtubeUrl: parsedDrawerYoutube.isValid ? drawerYoutubeUrl.trim() : '',
      });
      setDrawerProperty(null);
    } finally {
      setSavingDrawer(false);
    }
  };

  const handleRowStatusChange = async (prop: Property, nextStatus: PropertyStatus) => {
    if (nextStatus === prop.status) return;
    if (nextStatus === 'sold') {
      openMarkSoldModal([prop]);
      return;
    }
    if (prop.status === 'sold' && nextStatus === 'published') {
      if (!isSuperAdmin) return;
      setRevertTarget(prop);
      return;
    }
    await onUpdateProperty(prop.id, { status: nextStatus });
  };

  const combinedQuery = (localSearch || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return properties.filter((p) => {
      if (catTab !== 'all' && p.category !== catTab) return false;
      if (talukFilter && !p.taluk.toLowerCase().includes(talukFilter.toLowerCase())) return false;
      if (statusFilter && p.status !== statusFilter) return false;
      if (combinedQuery) {
        const hay = `${p.code} ${p.title} ${p.taluk} ${p.locationLabel} ${p.surveyNo}`.toLowerCase();
        if (!hay.includes(combinedQuery)) return false;
      }
      return true;
    });
  }, [properties, catTab, talukFilter, statusFilter, combinedQuery]);

  const counts = useMemo(
    () => ({
      all: properties.length,
      agricultural: properties.filter((p) => p.category === 'agricultural').length,
      residential: properties.filter((p) => p.category === 'residential').length,
      industrial: properties.filter((p) => p.category === 'industrial').length,
      sold: properties.filter((p) => p.status === 'sold').length,
      available: properties.filter((p) => p.status === 'published').length,
      totalCrores: properties.reduce((acc, p) => acc + (p.totalPriceCrores || 0), 0).toFixed(1),
    }),
    [properties]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((p) => p.id));
    }
  };

  const handleBatchStatus = async (status: PropertyStatus) => {
    const chosen = properties.filter((p) => selectedIds.includes(p.id));
    if (status === 'sold') {
      openMarkSoldModal(chosen);
      return;
    }
    for (const p of chosen) {
      if (p.status === 'sold' && status === 'published' && !isSuperAdmin) continue;
      await onUpdateProperty(p.id, { status });
    }
    setSelectedIds([]);
  };

  const handleBatchDelete = async () => {
    for (const id of selectedIds) {
      await onDeleteProperty(id);
    }
    setSelectedIds([]);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header & Actions */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold uppercase tracking-widest text-[#AC2A5E]">
            Tumakuru Land Registry · Portfolio Core
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1C1A] tracking-tight">
            Property Management &amp; Inventory
          </h1>
          <p className="text-sm text-[#45474B]">
            Manage {counts.all} assets ({counts.available} available, {counts.sold} sold) across Tumakuru corridors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] hover:bg-[#F5F3F0] text-xs font-semibold text-[#1B1C1A] whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-xs font-semibold whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4 text-[#FC8127]" />
            <span>Add New Property</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#E4E2DF] p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider text-[#76777B] font-semibold">
            Portfolio Valuation
          </div>
          <div className="font-display text-2xl font-bold text-[#1B1C1A] mt-1 tabular-nums">
            ₹{counts.totalCrores} Cr
          </div>
          <div className="text-xs text-[#AC2A5E] mt-0.5 tabular-nums">{counts.all} Total Parcels</div>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E4E2DF] p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider text-[#76777B] font-semibold">
            Plantations &amp; Agri
          </div>
          <div className="font-display text-2xl font-bold text-[#1B1C1A] mt-1 tabular-nums">
            {counts.agricultural} Estates
          </div>
          <div className="text-xs text-[#45474B] mt-0.5">Gubbi · Kunigal · Tiptur</div>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E4E2DF] p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider text-[#76777B] font-semibold">
            TUDA &amp; KIADB Assets
          </div>
          <div className="font-display text-2xl font-bold text-[#1B1C1A] mt-1 tabular-nums">
            {counts.residential + counts.industrial} Projects
          </div>
          <div className="text-xs text-[#45474B] mt-0.5">
            {counts.residential} Resi · {counts.industrial} KIADB
          </div>
        </div>
        <div className="bg-[#FFFFFF] border border-[#E4E2DF] p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider text-[#76777B] font-semibold">
            Closed / Sold Archive
          </div>
          <div className="font-display text-2xl font-bold text-[#AC2A5E] mt-1 tabular-nums">
            {counts.sold} Sold
          </div>
          <div className="text-xs text-[#45474B] mt-0.5">Preserved as read-only reference</div>
        </div>
      </div>

      {/* Filter Console */}
      <div className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-[#F5F3F0]">
            {(
              [
                { id: 'all', label: `All Properties (${counts.all})` },
                { id: 'agricultural', label: `Agricultural (${counts.agricultural})` },
                { id: 'residential', label: `Residential (${counts.residential})` },
                { id: 'industrial', label: `Industrial (${counts.industrial})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setCatTab(t.id)}
                className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  catTab === t.id
                    ? 'bg-[#FFFFFF] text-[#1B1C1A] shadow-xs'
                    : 'text-[#45474B] hover:text-[#1B1C1A]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {!isSuperAdmin && (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#994600] font-medium">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Reverting Sold properties requires Super Admin role</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative flex items-center">
            <Search className="w-4 h-4 text-[#76777B] absolute left-3.5" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search by ID, Title, Taluk, or Survey No..."
              className="w-full h-10 pl-10 pr-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:bg-[#FFFFFF]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={talukFilter}
              onChange={(e) => setTalukFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
            >
              <option value="">Taluk: All Regions</option>
              <option value="Gubbi">Gubbi</option>
              <option value="Kunigal">Kunigal</option>
              <option value="Tiptur">Tiptur</option>
              <option value="Tumakuru">Tumakuru City / Rural</option>
              <option value="Sira">Sira</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as '' | PropertyStatus)}
              className="w-full h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
            >
              <option value="">Status: All Statuses</option>
              <option value="published">Available (Live)</option>
              <option value="sold">Sold ({counts.sold})</option>
              <option value="unavailable">Unavailable</option>
              <option value="draft">Draft (Pending RTC)</option>
              <option value="under_offer">Under Offer</option>
            </select>
          </div>

          <div className="md:col-span-1 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setCatTab('all');
                setLocalSearch('');
                setTalukFilter('');
                setStatusFilter('');
              }}
              title="Reset Filters"
              className="h-10 w-full md:w-10 rounded-lg bg-[#F5F3F0] hover:bg-[#EAE8E5] border border-[#D6D4CE] flex items-center justify-center text-[#45474B]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Batch Action Bar */}
      {selectedIds.length > 0 && (
        <div className="px-4 py-3 rounded-xl bg-[#0F1115] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="font-bold tabular-nums">{selectedIds.length} Selected</span>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => handleBatchStatus('published')}
                className="text-[#25D366] hover:underline font-semibold"
              >
                Mark Available
              </button>
            )}
            <button
              type="button"
              onClick={() => handleBatchStatus('sold')}
              className="text-[#FC8127] hover:underline font-semibold"
            >
              Mark as Sold
            </button>
            <button
              type="button"
              onClick={() => handleBatchStatus('unavailable')}
              className="text-amber-300 hover:underline font-semibold"
            >
              Mark Unavailable
            </button>
            <button
              type="button"
              onClick={() => handleBatchStatus('draft')}
              className="text-white/80 hover:underline font-semibold"
            >
              Move to Draft
            </button>
            <button
              type="button"
              onClick={handleBatchDelete}
              className="text-red-400 hover:underline font-semibold"
            >
              Delete Selected
            </button>
          </div>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="text-xs text-white/70 hover:text-white underline"
          >
            Deselect all
          </button>
        </div>
      )}

      {/* Data Table */}
      <div className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F5F3F0] border-b border-[#E4E2DF] text-[11px] uppercase tracking-wider text-[#45474B] font-semibold">
                <th className="py-3.5 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={toggleSelectAll}
                    className="accent-[#0F1115] w-4 h-4 rounded cursor-pointer"
                  />
                </th>
                <th className="py-3.5 px-3">ID &amp; Survey</th>
                <th className="py-3.5 px-3">Property &amp; Corridor</th>
                <th className="py-3.5 px-3">Category</th>
                <th className="py-3.5 px-3">Extent</th>
                <th className="py-3.5 px-3">Financials</th>
                <th className="py-3.5 px-3">Status Control</th>
                <th className="py-3.5 px-3 text-right">Engagement</th>
                <th className="py-3.5 pr-4 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEEEB] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-sm text-[#45474B]">
                    No properties match your filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((prop) => {
                  const isSold = prop.status === 'sold';
                  return (
                    <tr
                      key={prop.id}
                      className={`transition-colors ${
                        isSold ? 'bg-[#FBF9F6] hover:bg-[#F5F3F0]' : 'hover:bg-[#FBF9F6]'
                      }`}
                    >
                      <td className="py-3.5 pl-4 pr-2 align-middle">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(prop.id)}
                          onChange={() => toggleSelect(prop.id)}
                          className="accent-[#0F1115] w-4 h-4 rounded cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-3 align-middle">
                        <div className="font-mono text-xs font-bold text-[#1B1C1A]">{prop.code}</div>
                        <div className="text-[11px] text-[#76777B]">{prop.surveyNo}</div>
                      </td>
                      <td className="py-3.5 px-3 align-middle min-w-[260px]">
                        <div className="flex items-center gap-3">
                          <div className="relative w-14 h-10 rounded-lg overflow-hidden shrink-0">
                            <ImageWithFallback
                              src={prop.imageUrl}
                              alt={prop.title}
                              className={`w-full h-full object-cover ${isSold ? 'blur-[2px] brightness-90' : ''}`}
                            />
                            {isSold && (
                              <span className="absolute inset-0 bg-black/45 flex items-center justify-center text-[9px] font-bold tracking-wider text-white">
                                SOLD
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openQuickDrawer(prop)}
                              className="font-semibold text-[#1B1C1A] hover:text-[#AC2A5E] text-left line-clamp-1"
                            >
                              {prop.title}
                            </button>
                            <div className="text-xs text-[#45474B] truncate">
                              {prop.locationLabel} · {prop.legalBadge}
                            </div>
                            <div className="text-[11px] text-[#76777B] truncate">
                              Property Lead: <strong className="text-[#1B1C1A]">{prop.propertyLead || 'Shwetha'}</strong>
                              {' · '}
                              <span>{(prop.images?.length || 1)} {(prop.images?.length || 1) === 1 ? 'photo' : 'photos'}</span>
                            </div>
                            {isSold && prop.saleRemarks && (
                              <div className="text-[11px] text-[#994600] truncate mt-0.5">
                                Internal Note: {prop.saleRemarks}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 align-middle text-xs capitalize text-[#45474B]">
                        {prop.category} · {prop.subCategory}
                      </td>
                      <td className="py-3.5 px-3 align-middle text-xs font-semibold text-[#1B1C1A] tabular-nums">
                        {prop.extentLabel}
                      </td>
                      <td className="py-3.5 px-3 align-middle tabular-nums">
                        <div className="text-xs font-bold text-[#1B1C1A]">{prop.priceLabel}</div>
                        <div className="text-[11px] text-[#76777B]">{prop.priceUnit}</div>
                      </td>
                      <td className="py-3.5 px-3 align-middle">
                        <div className="flex flex-col gap-1">
                          <select
                            aria-label={`Status for ${prop.title}`}
                            value={prop.status}
                            onChange={(e) =>
                              handleRowStatusChange(prop, e.target.value as PropertyStatus)
                            }
                            className={`h-8 px-2.5 rounded-md border text-xs font-semibold focus:outline-none ${
                              prop.status === 'published'
                                ? 'bg-emerald-50 border-emerald-200 text-[#128C7E]'
                                : prop.status === 'sold'
                                  ? 'bg-[#AC2A5E]/10 border-[#AC2A5E]/30 text-[#AC2A5E]'
                                  : prop.status === 'unavailable'
                                    ? 'bg-amber-50 border-amber-200 text-[#994600]'
                                    : 'bg-[#F5F3F0] border-[#D6D4CE] text-[#45474B]'
                            }`}
                          >
                            <option
                              value="published"
                              disabled={isSold && !isSuperAdmin}
                            >
                              {isSold
                                ? isSuperAdmin
                                  ? 'Revert to Available'
                                  : 'Available (Super Admin Only)'
                                : 'Available (Live)'}
                            </option>
                            <option value="sold">Sold</option>
                            <option value="unavailable">Unavailable</option>
                            <option value="draft">Draft</option>
                            <option value="under_offer">Under Offer</option>
                          </select>
                          {isSold && prop.soldDate && (
                            <span className="text-[10px] text-[#76777B] tabular-nums">
                              Sold on {prop.soldDate}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 align-middle text-right tabular-nums text-xs">
                        <div className="text-[#1B1C1A] font-medium">{prop.views} views</div>
                        <div className="text-[#AC2A5E] font-semibold">{prop.leadsCount} leads</div>
                      </td>
                      <td className="py-3.5 pr-4 pl-3 align-middle text-right">
                        <div className="inline-flex items-center gap-1">
                          {isSold ? (
                            <button
                              type="button"
                              disabled={!isSuperAdmin}
                              onClick={() => setRevertTarget(prop)}
                              title={
                                isSuperAdmin
                                  ? 'Revert to Available'
                                  : 'Super Admin authorization required to revert Sold properties'
                              }
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                                isSuperAdmin
                                  ? 'bg-[#128C7E] hover:bg-[#0E7468] text-white'
                                  : 'bg-[#EFEEEB] text-[#76777B] cursor-not-allowed'
                              }`}
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Revert to Available</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openMarkSoldModal([prop])}
                              title="Mark Property as Sold"
                              className="px-2.5 py-1.5 rounded-lg bg-[#AC2A5E] hover:bg-[#8C0B46] text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>Mark as Sold</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openManageImagesModal(prop)}
                            title="Manage Property Images"
                            className="px-2.5 py-1.5 rounded-lg bg-[#F5F3F0] hover:bg-[#0F1115] hover:text-white border border-[#D6D4CE] text-[#1B1C1A] text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                          >
                            <Images className="w-3.5 h-3.5 text-[#FC8127]" />
                            <span>Manage Images</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openQuickDrawer(prop)}
                            title="Quick Edit Drawer"
                            className="p-1.5 rounded-lg hover:bg-[#EFEEEB] text-[#45474B] hover:text-[#1B1C1A]"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPreviewProperty(prop)}
                            title="Preview Public Dossier"
                            className="p-1.5 rounded-lg hover:bg-[#EFEEEB] text-[#45474B] hover:text-[#1B1C1A]"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateProperty(prop)}
                            title="Duplicate Asset"
                            className="p-1.5 rounded-lg hover:bg-[#EFEEEB] text-[#45474B] hover:text-[#1B1C1A]"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProperty(prop.id)}
                            title="Delete Property"
                            className="p-1.5 rounded-lg hover:bg-red-50 text-[#76777B] hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mark as Sold Confirmation Modal */}
      {soldTargets.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1115]/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mark-sold-modal-title"
        >
          <div className="w-full max-w-lg bg-[#FFFFFF] rounded-xl shadow-2xl border border-[#E4E2DF] overflow-hidden">
            <div className="px-6 py-4 bg-[#0F1115] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Award className="w-5 h-5 text-[#FC8127]" />
                <h2 id="mark-sold-modal-title" className="font-display text-lg font-bold">
                  Confirm Mark Property as Sold
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSoldTargets([])}
                className="text-white/70 hover:text-white p-1"
                aria-label="Close confirmation dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex flex-col gap-4">
              <div className="p-3.5 rounded-lg bg-[#F5F3F0] border border-[#E4E2DF] text-xs text-[#45474B] leading-relaxed">
                <p className="font-semibold text-[#1B1C1A] mb-1">
                  {soldTargets.length === 1
                    ? `${soldTargets[0].title} (${soldTargets[0].code})`
                    : `${soldTargets.length} selected properties`}
                </p>
                Marking this listing as <strong>SOLD</strong> will keep it archived on the public website with a blurred photo, prominent SOLD banner, and all buyer enquiry actions strictly disabled. Original property details and YouTube tour link remain preserved in your records.
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="sold-date-input"
                  className="text-xs font-semibold text-[#1B1C1A] inline-flex items-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#AC2A5E]" />
                  <span>Date of Sale (Optional)</span>
                </label>
                <input
                  id="sold-date-input"
                  type="date"
                  value={soldDateInput}
                  onChange={(e) => setSoldDateInput(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="sale-remarks-input"
                  className="text-xs font-semibold text-[#1B1C1A]"
                >
                  Sale Remarks (Internal Use Only — Never Shown Publicly)
                </label>
                <textarea
                  id="sale-remarks-input"
                  rows={3}
                  placeholder="Buyer profile, closing notes, registration reference..."
                  value={saleRemarksInput}
                  onChange={(e) => setSaleRemarksInput(e.target.value)}
                  className="p-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EFEEEB]">
                <button
                  type="button"
                  onClick={() => setSoldTargets([])}
                  className="h-10 px-4 rounded-lg bg-[#F5F3F0] hover:bg-[#EAE8E5] text-xs font-semibold text-[#1B1C1A]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submittingSale}
                  onClick={handleConfirmMarkSold}
                  className="h-10 px-5 rounded-lg bg-[#AC2A5E] hover:bg-[#8C0B46] text-white text-xs font-bold uppercase tracking-wider disabled:opacity-60 inline-flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{submittingSale ? 'Updating...' : 'Confirm Mark as Sold'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Revert to Available Confirmation Modal */}
      {revertTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1115]/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="revert-modal-title"
        >
          <div className="w-full max-w-md bg-[#FFFFFF] rounded-xl shadow-2xl border border-[#E4E2DF] overflow-hidden">
            <div className="px-6 py-4 bg-[#0F1115] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <RotateCcw className="w-5 h-5 text-[#25D366]" />
                <h2 id="revert-modal-title" className="font-display text-lg font-bold">
                  Revert Property to Available
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRevertTarget(null)}
                className="text-white/70 hover:text-white p-1"
                aria-label="Close revert confirmation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex flex-col gap-4">
              <p className="text-sm text-[#45474B] leading-relaxed">
                Restore <strong className="text-[#1B1C1A]">{revertTarget.title} ({revertTarget.code})</strong> to{' '}
                <strong>Available (Live)</strong> status? The blur effect and SOLD overlay will be removed automatically, and WhatsApp/site-visit/property tour buttons will be re-enabled.
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EFEEEB]">
                <button
                  type="button"
                  onClick={() => setRevertTarget(null)}
                  className="h-10 px-4 rounded-lg bg-[#F5F3F0] hover:bg-[#EAE8E5] text-xs font-semibold text-[#1B1C1A]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submittingRevert}
                  onClick={handleConfirmRevert}
                  className="h-10 px-5 rounded-lg bg-[#128C7E] hover:bg-[#0E7468] text-white text-xs font-bold uppercase tracking-wider disabled:opacity-60 inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{submittingRevert ? 'Restoring...' : 'Confirm Revert to Available'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Edit Slide-over Drawer */}
      {drawerProperty && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1115]/50 backdrop-blur-xs flex justify-end"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#FFFFFF] h-full shadow-2xl border-l border-[#E4E2DF] p-6 flex flex-col justify-between overflow-y-auto">
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-[#EFEEEB] pb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#AC2A5E]">
                    Quick Edit · {drawerProperty.code}
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#1B1C1A]">
                    Update Listing Controls
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerProperty(null)}
                  className="p-1.5 rounded-lg hover:bg-[#F5F3F0] text-[#45474B]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#45474B]">Listing Headline</label>
                <input
                  type="text"
                  value={drawerTitle}
                  onChange={(e) => setDrawerTitle(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#45474B]">Display Price</label>
                <input
                  type="text"
                  value={drawerPrice}
                  onChange={(e) => setDrawerPrice(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#45474B]">Publication Status</label>
                <select
                  value={drawerStatus}
                  onChange={(e) => setDrawerStatus(e.target.value as PropertyStatus)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                >
                  <option
                    value="published"
                    disabled={drawerProperty.status === 'sold' && !isSuperAdmin}
                  >
                    {drawerProperty.status === 'sold'
                      ? isSuperAdmin
                        ? 'Revert to Available (Live on Website)'
                        : 'Revert to Available (Super Admin Only)'
                      : 'Available (Live on Website)'}
                  </option>
                  <option value="sold">Sold / Concluded</option>
                  <option value="unavailable">Mark as Unavailable</option>
                  <option value="draft">Move to Draft (Pending Legal Check)</option>
                  <option value="under_offer">Under Offer</option>
                </select>
                {drawerProperty.status === 'sold' && !isSuperAdmin && (
                  <span className="text-[11px] text-[#994600] inline-flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>Only Super Administrators can restore Sold listings.</span>
                  </span>
                )}
              </div>

              {/* Quick status action buttons */}
              <div className="grid grid-cols-2 gap-2">
                {drawerProperty.status !== 'sold' ? (
                  <button
                    type="button"
                    onClick={() => {
                      const target = drawerProperty;
                      setDrawerProperty(null);
                      openMarkSoldModal([target]);
                    }}
                    className="h-9 rounded-lg bg-[#AC2A5E] hover:bg-[#8C0B46] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Mark as Sold</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!isSuperAdmin}
                    onClick={() => {
                      const target = drawerProperty;
                      setDrawerProperty(null);
                      setRevertTarget(target);
                    }}
                    className="h-9 rounded-lg bg-[#128C7E] hover:bg-[#0E7468] disabled:bg-[#EAE8E5] disabled:text-[#76777B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Revert to Available</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProperty(drawerProperty.id, { status: 'unavailable' });
                    setDrawerProperty(null);
                  }}
                  className="h-9 rounded-lg bg-[#F5F3F0] hover:bg-[#EAE8E5] border border-[#D6D4CE] text-xs font-semibold text-[#1B1C1A] inline-flex items-center justify-center gap-1.5"
                >
                  <Ban className="w-3.5 h-3.5 text-[#994600]" />
                  <span>Unavailable</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateProperty(drawerProperty.id, { status: 'draft' });
                    setDrawerProperty(null);
                  }}
                  className="col-span-2 h-9 rounded-lg bg-[#F5F3F0] hover:bg-[#EAE8E5] border border-[#D6D4CE] text-xs font-semibold text-[#45474B] inline-flex items-center justify-center gap-1.5"
                >
                  <FileArchive className="w-3.5 h-3.5" />
                  <span>Move to Draft</span>
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#45474B]">
                  Property Lead {isSuperAdmin ? '(Super Admin Can Reassign)' : '(Locked)'}
                </label>
                <input
                  type="text"
                  list="drawer-property-lead-options"
                  value={drawerPropertyLead}
                  readOnly={!isSuperAdmin}
                  onChange={(e) => setDrawerPropertyLead(e.target.value)}
                  className={`h-10 px-3 rounded-lg border text-sm ${
                    isSuperAdmin
                      ? 'bg-[#F5F3F0] border-[#D6D4CE] text-[#1B1C1A]'
                      : 'bg-[#EFEEEB] border-[#E4E2DF] text-[#76777B] cursor-not-allowed'
                  }`}
                />
                <datalist id="drawer-property-lead-options">
                  <option value="Shwetha" />
                  <option value="Srinivas Murthy B H" />
                </datalist>
              </div>

              <label className="p-3.5 rounded-lg bg-[#F5F3F0] border border-[#E4E2DF] flex items-center justify-between cursor-pointer">
                <span className="text-xs font-semibold text-[#1B1C1A]">Feature on Homepage</span>
                <input
                  type="checkbox"
                  checked={drawerFeatured}
                  onChange={(e) => setDrawerFeatured(e.target.checked)}
                  className="accent-[#AC2A5E] w-4 h-4"
                />
              </label>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#45474B] inline-flex items-center gap-1.5">
                    <Youtube className="w-3.5 h-3.5 text-[#AC2A5E]" />
                    <span>YouTube Property Tour URL</span>
                  </label>
                  {drawerYoutubeUrl.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerYoutubeUrl('');
                        setDrawerYoutubeError('');
                      }}
                      className="text-[11px] font-semibold text-red-600 hover:underline"
                    >
                      Remove video
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  placeholder="https://youtube.com/watch?v=... or /shorts/..."
                  value={drawerYoutubeUrl}
                  onChange={(e) => {
                    setDrawerYoutubeUrl(e.target.value);
                    setDrawerYoutubeError('');
                  }}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                />
                {drawerYoutubeUrl.trim() && parsedDrawerYoutube.isValid && parsedDrawerYoutube.thumbnailUrl && (
                  <div className="flex items-center gap-2.5 p-2 rounded-lg bg-[#F5F3F0] border border-[#E4E2DF]">
                    <ImageWithFallback
                      src={parsedDrawerYoutube.thumbnailUrl}
                      fallbackSrc={drawerProperty.imageUrl}
                      alt="YouTube thumbnail"
                      className="w-20 aspect-video rounded object-cover shrink-0"
                    />
                    <div className="text-[11px] text-[#128C7E] font-semibold leading-snug">
                      Valid ID: <span className="font-mono text-[#1B1C1A]">{parsedDrawerYoutube.videoId}</span>
                    </div>
                  </div>
                )}
                {(drawerYoutubeError || (drawerYoutubeUrl.trim() && !parsedDrawerYoutube.isValid)) && (
                  <span className="text-[11px] text-red-600 inline-flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{drawerYoutubeError || parsedDrawerYoutube.error}</span>
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const p = drawerProperty;
                    setDrawerProperty(null);
                    openManageImagesModal(p);
                  }}
                  className="w-full h-9 rounded-lg bg-[#F5F3F0] hover:bg-[#EAE8E5] border border-[#D6D4CE] text-xs font-semibold text-[#1B1C1A] inline-flex items-center justify-center gap-1.5"
                >
                  <Images className="w-3.5 h-3.5 text-[#FC8127]" />
                  <span>Manage Property Images ({drawerProperty.images?.length || 1})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const p = drawerProperty;
                    setDrawerProperty(null);
                    onEditFull(p);
                  }}
                  className="text-xs font-semibold text-[#AC2A5E] hover:underline text-left"
                >
                  Open Full 6-Step Property Editor →
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-[#EFEEEB] flex gap-2.5">
              <button
                type="button"
                onClick={() => setDrawerProperty(null)}
                className="flex-1 h-10 rounded-lg bg-[#F5F3F0] text-xs font-semibold text-[#1B1C1A]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingDrawer}
                onClick={handleSaveDrawer}
                className="flex-1 h-10 rounded-lg bg-[#0F1115] text-white text-xs font-semibold disabled:opacity-60"
              >
                {savingDrawer ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage Property Images Modal */}
      {imagesModalProp && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1115]/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manage-images-modal-title"
        >
          <div className="w-full max-w-4xl bg-[#FFFFFF] rounded-xl shadow-2xl border border-[#E4E2DF] overflow-hidden my-auto">
            <div className="px-6 py-4 bg-[#0F1115] text-white flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <Images className="w-5 h-5 text-[#FC8127] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#FFB68B]">
                    Manage Property Images · {imagesModalProp.code}
                  </div>
                  <h2 id="manage-images-modal-title" className="font-display text-base sm:text-lg font-bold truncate">
                    {imagesModalProp.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setImagesModalProp(null)}
                className="text-white/70 hover:text-white p-1 shrink-0"
                aria-label="Close image manager"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 max-h-[72vh] overflow-y-auto">
              <PropertyImageManager
                images={modalImages}
                featuredUrl={modalFeaturedUrl}
                authToken={authToken}
                propertyId={imagesModalProp.id}
                onChange={(nextImages, nextFeatured) => {
                  setModalImages(nextImages);
                  setModalFeaturedUrl(nextFeatured);
                }}
              />
            </div>

            <div className="px-6 py-4 bg-[#FBF9F6] border-t border-[#E4E2DF] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#45474B]">
                Changes sync permanently with this property ID and reflect immediately on the public portal.
              </span>
              <div className="flex items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={() => setImagesModalProp(null)}
                  className="h-10 px-4 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] hover:bg-[#F5F3F0] text-xs font-semibold text-[#1B1C1A]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingImages}
                  onClick={handleSaveModalImages}
                  className="h-10 px-5 rounded-lg bg-[#0F1115] hover:bg-[#AC2A5E] text-white text-xs font-bold uppercase tracking-wider disabled:opacity-60 inline-flex items-center gap-2 transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#FC8127]" />
                  <span>{savingImages ? 'Saving Gallery...' : 'Save Gallery Changes'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
