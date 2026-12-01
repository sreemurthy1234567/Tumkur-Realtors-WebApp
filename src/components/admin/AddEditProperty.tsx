import { useState, useMemo, useRef, type FormEvent } from 'react';
import {
  ChevronRight,
  ExternalLink,
  Bookmark,
  Rocket,
  Lock,
  CheckCircle2,
  Circle,
  Calculator,
  Youtube,
  Scale,
  LayoutGrid,
  MessageCircle,
  Mail,
  Send,
  Monitor,
  FolderLock,
  FileText,
  Compass,
  Plus,
  Check,
  Trees,
  Building2,
  Factory,
  X,
  Play,
  Trash2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { IMAGE_ASSETS } from '../../data/seedData.ts';
import { ImageWithFallback } from '../ImageWithFallback.tsx';
import { PropertyImageManager } from './PropertyImageManager.tsx';
import { ResponsiveYouTubePlayer } from '../ResponsiveYouTubePlayer.tsx';
import { parseYouTubeUrl } from '../../utils/youtube.ts';
import type { Property, PropertyCategory, PropertyStatus } from '../../types/index.ts';

interface AddEditPropertyProps {
  initialProperty?: Property | null;
  userRole?: string;
  authToken?: string;
  onSaveProperty: (payload: Partial<Property>, publishStatus: PropertyStatus) => Promise<void>;
  onPreviewProperty: (property: Property) => void;
  onBackToManage: () => void;
  onBackToDashboard: () => void;
}

const SUB_ATTRIBUTES: Record<PropertyCategory, string[]> = {
  agricultural: [
    'Coconut Plantation',
    'Areca Nut',
    'Farmhouse',
    'Borewell',
    'Drip Irrigation',
    'Timber / Teak',
    'Solar Powered',
  ],
  residential: [
    'TUDA Approved',
    'A-Khata Title',
    'RERA Registered',
    'Gated Community',
    'North-East Vaastu',
    'Cauvery Water',
    'Corner Plot',
  ],
  industrial: [
    'KIADB 99-Yr Lease',
    'NH-48 Proximity',
    'BESCOM Power',
    'PEB Structure',
    'Container Road',
    'Fire NOC Ready',
    'Weighbridge',
  ],
};

const LEGAL_OPTIONS = [
  {
    id: 'RTC / Pahani 30-Year Audit',
    title: 'RTC / Pahani 30-Year Audit Verified',
    sub: 'Continuous unbroken title lineage verified across revenue records',
  },
  {
    id: 'Single Owner Title Deed',
    title: 'Single Owner Title Deed',
    sub: 'Clear ownership without unresolved ancestral or minor partitions',
  },
  {
    id: 'Mutation & Tippani Clear',
    title: 'Mutation & Tippani Clear',
    sub: 'Revenue map boundaries cross-checked via Taluk Surveyor',
  },
  {
    id: 'No Encumbrance (Form 15)',
    title: 'No Encumbrance (EC up to date)',
    sub: 'Form 15 issued with nil liabilities or active bank liens',
  },
  {
    id: 'Section 79A/B Clear',
    title: 'Section 79A/B / Regulatory Compliance Clear',
    sub: 'Compliant with current Karnataka Land Reforms & zoning mandates',
  },
];

export function AddEditProperty({
  initialProperty,
  userRole = 'SUPER ADMIN',
  authToken = '',
  onSaveProperty,
  onPreviewProperty,
  onBackToManage,
  onBackToDashboard,
}: AddEditPropertyProps) {
  const isEditing = Boolean(initialProperty);
  const isCurrentlySold = initialProperty?.status === 'sold';
  const isSuperAdmin = userRole === 'SUPER ADMIN';
  const canRevertSold = isSuperAdmin;

  const [category, setCategory] = useState<PropertyCategory>(
    initialProperty?.category ?? 'agricultural'
  );
  const [title, setTitle] = useState(
    initialProperty?.title ?? '15-Acre Organic Areca Nut & Sweet Water Coconut Plantation'
  );
  const [surveyNo, setSurveyNo] = useState(initialProperty?.surveyNo ?? 'Sy. 48/1A');
  const [subCategory, setSubCategory] = useState(
    initialProperty?.subCategory ?? 'Coconut & Areca'
  );
  const [selectedHighlights, setSelectedHighlights] = useState<string[]>(
    initialProperty?.highlights ?? ['Coconut Plantation', 'Areca Nut', 'Farmhouse', 'Borewell']
  );
  const [taluk, setTaluk] = useState(initialProperty?.taluk ?? 'Gubbi');
  const [locationLabel, setLocationLabel] = useState(
    initialProperty?.locationLabel ?? 'Near C.S. Pura Hobli, Gubbi Taluk'
  );
  const [description, setDescription] = useState(
    initialProperty?.description ??
      'A private, meticulously maintained commercial agricultural plantation located in the prized Gubbi agrarian belt. Engineered with 4 dedicated high-yield borewells, underground automated drip lines, and independent transformer infrastructure.'
  );
  const [metaDescription, setMetaDescription] = useState(
    initialProperty?.metaDescription ?? ''
  );

  // Specs & Valuation
  const [acres, setAcres] = useState<number>(initialProperty?.acresNumeric ?? 15);
  const [guntas, setGuntas] = useState<number>(isEditing ? 0 : 20);
  const [pricePerUnitLakhs, setPricePerUnitLakhs] = useState<number>(35);
  const [negotiable, setNegotiable] = useState(initialProperty?.negotiable ?? true);
  const [roadFrontage, setRoadFrontage] = useState(
    initialProperty?.roadFrontage ?? '30ft Tar Road Frontage'
  );
  const [soilOrZone, setSoilOrZone] = useState(
    initialProperty?.soilType ?? 'Deep Red Fertile Loam'
  );
  const [waterOrPower, setWaterOrPower] = useState(
    initialProperty?.waterSource ?? '4 Active Borewells + 63 KVA Transformer'
  );
  const [annualRevenue, setAnnualRevenue] = useState(
    initialProperty?.annualRevenue ?? '₹24L - 28L/Yr'
  );
  const [legalBadge, setLegalBadge] = useState(
    initialProperty?.legalBadge ?? '30-Yr RTC Clear'
  );

  // Media & Lead
  const defaultCoverUrl = initialProperty?.imageUrl ?? IMAGE_ASSETS.agriCoconut;
  const [imageUrl, setImageUrl] = useState(defaultCoverUrl);
  const [images, setImages] = useState<string[]>(
    initialProperty?.images && initialProperty.images.length > 0
      ? initialProperty.images
      : [defaultCoverUrl]
  );
  const [propertyLead, setPropertyLead] = useState(
    initialProperty?.propertyLead ?? 'Shwetha'
  );
  const [youtubeUrl, setYoutubeUrl] = useState(initialProperty?.youtubeUrl ?? '');
  const [showVideoPreview, setShowVideoPreview] = useState(false);
  const [youtubeError, setYoutubeError] = useState('');
  const youtubeInputRef = useRef<HTMLInputElement>(null);

  const parsedYoutube = useMemo(() => parseYouTubeUrl(youtubeUrl), [youtubeUrl]);

  // Legal & Syndication
  const [legalChecks, setLegalChecks] = useState<string[]>(
    initialProperty?.legalChecks ?? [
      'RTC / Pahani 30-Year Audit',
      'Single Owner Title Deed',
      'Mutation & Tippani Clear',
      'No Encumbrance (Form 15)',
      'Section 79A/B Clear',
    ]
  );
  const [featured, setFeatured] = useState(initialProperty?.featured ?? true);
  const [whatsappCatalog, setWhatsappCatalog] = useState(true);
  const [allowDirectEnquiries, setAllowDirectEnquiries] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [activeAnchor, setActiveAnchor] = useState('sec-basic');
  const [vaultDocs, setVaultDocs] = useState([
    { name: 'RTC_Form16_Tumakuru_2025.pdf', meta: '3.8 MB · Revenue Signed' },
    { name: 'Tippani_Cadastral_Map.pdf', meta: '8.2 MB · Survey Verified' },
  ]);

  const effectiveAcres = useMemo(() => {
    const val = Math.max(0, Number(acres || 0)) + Math.max(0, Number(guntas || 0)) / 40;
    return Number(val.toFixed(2));
  }, [acres, guntas]);

  const totalOutlayCrores = useMemo(() => {
    if (isEditing && initialProperty && acres === initialProperty.acresNumeric && guntas === 0) {
      return initialProperty.totalPriceCrores;
    }
    if (category === 'agricultural') {
      return Number(((effectiveAcres * pricePerUnitLakhs) / 100).toFixed(2));
    }
    return Number((pricePerUnitLakhs / 100).toFixed(2));
  }, [isEditing, initialProperty, acres, guntas, category, effectiveAcres, pricePerUnitLakhs]);

  const computedExtentLabel = useMemo(() => {
    if (isEditing && initialProperty?.extentLabel && acres === initialProperty.acresNumeric && guntas === 0) {
      return initialProperty.extentLabel;
    }
    if (category === 'agricultural') {
      return guntas > 0 ? `${acres}A ${guntas}G` : `${acres}.0 Acres`;
    }
    return initialProperty?.extentLabel || (category === 'residential' ? '2,400 Sq.Ft' : '2.0 Acres');
  }, [isEditing, initialProperty, acres, guntas, category]);

  const computedPriceLabel = useMemo(() => {
    if (isEditing && initialProperty?.priceLabel && pricePerUnitLakhs === 35) {
      return initialProperty.priceLabel;
    }
    if (category === 'agricultural') {
      return `₹${pricePerUnitLakhs} Lakhs`;
    }
    return totalOutlayCrores >= 1
      ? `₹${totalOutlayCrores.toFixed(2)} Crore`
      : `₹${pricePerUnitLakhs} Lakhs`;
  }, [isEditing, initialProperty, category, pricePerUnitLakhs, totalOutlayCrores]);

  const readinessScore = useMemo(() => {
    let score = 40;
    if (title.trim().length > 10) score += 15;
    if (description.trim().length > 30) score += 10;
    if (imageUrl) score += 12;
    if (legalChecks.length >= 3) score += 15;
    if (roadFrontage && waterOrPower) score += 8;
    return Math.min(100, score);
  }, [title, description, imageUrl, legalChecks, roadFrontage, waterOrPower]);

  const toggleHighlight = (tag: string) => {
    setSelectedHighlights((prev) =>
      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
    );
  };

  const toggleLegalCheck = (id: string) => {
    setLegalChecks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const buildPropertyPayload = (status: PropertyStatus): Partial<Property> => ({
    title: title.trim() || 'Untitled Tumakuru Asset',
    surveyNo: surveyNo.trim() || 'Sy. Verified',
    category,
    subCategory,
    taluk,
    corridor: taluk.toLowerCase().split(' ')[0],
    locationLabel: locationLabel.trim() || `${taluk}, Tumakuru District`,
    extentLabel: computedExtentLabel,
    acresNumeric: category === 'agricultural' ? effectiveAcres : undefined,
    priceLabel: computedPriceLabel,
    priceUnit: category === 'agricultural' ? '/ Acre' : negotiable ? 'Negotiable' : 'All Inclusive',
    totalPriceCrores: totalOutlayCrores,
    negotiable,
    status,
    featured,
    legalBadge: legalBadge.trim() || 'Title Clear',
    legalChecks,
    description: description.trim(),
    metaDescription: metaDescription.trim().slice(0, 320) || undefined,
    imageUrl,
    images,
    youtubeUrl: parsedYoutube.isValid ? youtubeUrl.trim() : '',
    galleryCount: images.length,
    propertyLead: propertyLead.trim() || 'Shwetha',
    specs: [
      { label: 'Extent', value: computedExtentLabel },
      { label: category === 'agricultural' ? 'Water & Power' : 'Infrastructure', value: waterOrPower.slice(0, 20) },
      { label: 'Road Access', value: roadFrontage.slice(0, 20) },
      { label: 'Legal Status', value: legalBadge },
    ],
    highlights: selectedHighlights.length > 0 ? selectedHighlights : ['Verified Title'],
    annualRevenue: category === 'agricultural' ? annualRevenue : undefined,
    waterSource: category === 'agricultural' ? waterOrPower : undefined,
    soilType: category === 'agricultural' ? soilOrZone : undefined,
    roadFrontage,
    powerSupply: category === 'industrial' ? waterOrPower : undefined,
  });

  const handleAction = async (status: PropertyStatus, e?: FormEvent) => {
    if (e) e.preventDefault();
    if (youtubeUrl.trim() && !parsedYoutube.isValid) {
      setYoutubeError(parsedYoutube.error || 'Please enter a valid YouTube or Shorts URL.');
      scrollToSection('sec-media');
      return;
    }
    setYoutubeError('');
    setSubmitting(true);
    try {
      await onSaveProperty(buildPropertyPayload(status), status);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePreview = () => {
    const draft = buildPropertyPayload(initialProperty?.status ?? 'draft');
    const previewObj: Property = {
      id: initialProperty?.id ?? 'preview-temp',
      code:
        initialProperty?.code ??
        `TR-${category === 'agricultural' ? 'AG' : category === 'residential' ? 'RS' : 'IN'}-NEW`,
      surveyNo: draft.surveyNo ?? 'Sy. Verified',
      title: draft.title ?? title,
      category,
      subCategory,
      taluk,
      corridor: draft.corridor ?? 'tumakuru',
      locationLabel: draft.locationLabel ?? taluk,
      extentLabel: draft.extentLabel ?? '1.0 Acre',
      priceLabel: draft.priceLabel ?? '₹35 Lakhs',
      priceUnit: draft.priceUnit ?? '/ Acre',
      totalPriceCrores: totalOutlayCrores,
      negotiable,
      status: draft.status ?? 'draft',
      featured,
      legalBadge,
      legalChecks,
      description,
      metaDescription: metaDescription.trim() || undefined,
      imageUrl,
      images,
      youtubeUrl: parsedYoutube.isValid ? youtubeUrl.trim() : undefined,
      galleryCount: images.length,
      propertyLead: propertyLead.trim() || 'Shwetha',
      specs: draft.specs ?? [],
      highlights: draft.highlights ?? [],
      views: initialProperty?.views ?? 1,
      leadsCount: initialProperty?.leadsCount ?? 0,
      createdAt: initialProperty?.createdAt ?? new Date().toISOString(),
    };
    onPreviewProperty(previewObj);
  };

  const scrollToSection = (id: string) => {
    setActiveAnchor(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="flex flex-col w-full gap-5 pb-10">
      {/* Sticky Context & Action Command Bar */}
      <div className="sticky top-16 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3.5 bg-[#FBF9F6]/95 backdrop-blur-xl border-b border-[#E4E2DF] flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <nav className="flex items-center gap-1.5 text-xs text-[#76777B]">
            <button type="button" onClick={onBackToDashboard} className="hover:text-[#1B1C1A]">
              Dashboard
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <button type="button" onClick={onBackToManage} className="hover:text-[#1B1C1A]">
              Manage Properties
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#1B1C1A] font-semibold">
              {isEditing ? `Edit ${initialProperty?.code}` : 'Add New Property'}
            </span>
          </nav>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1B1C1A] tracking-tight">
              {isEditing ? 'Update Property Dossier' : 'Create & Publish Property Listing'}
            </h1>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#994600]">
              {isEditing ? `Editing ${initialProperty?.status}` : 'Ready for Publishing'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handlePreview}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] hover:bg-[#F5F3F0] text-xs font-semibold text-[#1B1C1A]"
          >
            <ExternalLink className="w-4 h-4 text-[#AC2A5E]" />
            <span>Preview Listing</span>
          </button>
          {isCurrentlySold && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleAction('sold')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#AC2A5E] hover:bg-[#8C0B46] text-white text-xs font-bold disabled:opacity-60"
            >
              <Bookmark className="w-4 h-4" />
              <span>{submitting ? 'Saving...' : 'Save Changes (Keep Sold)'}</span>
            </button>
          )}
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleAction('draft')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#EAE8E5] hover:bg-[#DEDCD8] text-xs font-semibold text-[#1B1C1A] disabled:opacity-60"
          >
            <Bookmark className="w-4 h-4" />
            <span>Save as Draft</span>
          </button>
          {(!isCurrentlySold || canRevertSold) && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleAction('published')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-xs font-bold disabled:opacity-60"
            >
              <Rocket className="w-4 h-4 text-[#FC8127]" />
              <span>
                {submitting
                  ? 'Publishing...'
                  : isCurrentlySold
                    ? 'Restore & Publish Available'
                    : 'Publish to Website Now'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Stage Step Anchor Navigator */}
      <div className="flex items-center justify-between gap-3 overflow-x-auto pb-1 no-scrollbar">
        <div className="flex items-center gap-2 min-w-max">
          {[
            { id: 'sec-basic', num: 1, label: 'Basic Details' },
            {
              id: 'sec-specs',
              num: 2,
              label:
                category === 'agricultural'
                  ? 'Agricultural Specs'
                  : category === 'residential'
                    ? 'Residential Specs'
                    : 'Industrial Specs',
            },
            { id: 'sec-pricing', num: 3, label: 'Pricing & Terms' },
            { id: 'sec-media', num: 4, label: 'Media & Gallery' },
            { id: 'sec-legal', num: 5, label: 'Legal & Title Audit' },
            { id: 'sec-controls', num: 6, label: 'Display Controls' },
          ].map((step) => {
            const active = activeAnchor === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => scrollToSection(step.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F1115] text-white'
                    : 'bg-[#FFFFFF] border border-[#E4E2DF] text-[#45474B] hover:text-[#1B1C1A]'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                    active ? 'bg-white/20 text-white' : 'bg-[#F5F3F0] text-[#1B1C1A]'
                  }`}
                >
                  {step.num}
                </span>
                <span>{step.label}</span>
              </button>
            );
          })}
        </div>

        <div className="hidden xl:flex items-center gap-1.5 text-xs font-semibold text-[#128C7E] shrink-0">
          <CheckCircle2 className="w-4 h-4" />
          <span>KYC & RTC Mandatory</span>
        </div>
      </div>

      {/* Master 12-Column Grid */}
      <form
        onSubmit={(e) =>
          handleAction(isCurrentlySold && !canRevertSold ? 'sold' : isCurrentlySold ? 'sold' : 'published', e)
        }
        className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
      >
        {/* Left Primary Form (8 Cols) */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          {/* Step 1: Basic Information */}
          <section
            id="sec-basic"
            className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-5 scroll-mt-36"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#AC2A5E]">
                  Step 01 / Dossier Foundation
                </span>
                <h2 className="font-display text-lg font-bold text-[#1B1C1A] mt-0.5">
                  Basic Property Information
                </h2>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F5F3F0] border border-[#E4E2DF] text-xs">
                <Lock className="w-3.5 h-3.5 text-[#76777B]" />
                <span className="text-[#45474B]">Listing ID:</span>
                <span className="font-mono font-bold text-[#1B1C1A]">
                  {initialProperty?.code ?? 'AUTO-GEN'}
                </span>
              </div>
            </div>

            {/* Category Radio Selection */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-[#1B1C1A]">Select Asset Category</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(
                  [
                    {
                      id: 'agricultural',
                      title: 'Agricultural & Farmland',
                      desc: 'Plantations, orchards, red soil tracts & estates',
                      icon: Trees,
                      defaultSub: 'Coconut & Areca',
                    },
                    {
                      id: 'residential',
                      title: 'Residential Plot / Villa',
                      desc: 'TUDA layouts, gated enclaves & townhouses',
                      icon: Building2,
                      defaultSub: 'Approved Layout Plots',
                    },
                    {
                      id: 'industrial',
                      title: 'Industrial / KIADB Hubs',
                      desc: 'Vasanthanarasapura, warehouse & logistics',
                      icon: Factory,
                      defaultSub: 'KIADB Industrial Land',
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const selected = category === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setCategory(item.id);
                        setSubCategory(item.defaultSub);
                      }}
                      className={`p-4 rounded-xl text-left border transition-all flex flex-col gap-1.5 ${
                        selected
                          ? 'bg-[#FFF5EE] border-[#FC8127] shadow-xs'
                          : 'bg-[#F5F3F0] border-[#E4E2DF] hover:bg-[#EAE8E5]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="w-9 h-9 rounded-lg bg-[#FFFFFF] border border-[#E4E2DF] flex items-center justify-center text-[#994600]">
                          <Icon className="w-5 h-5" />
                        </span>
                        {selected ? (
                          <CheckCircle2 className="w-5 h-5 text-[#FC8127]" />
                        ) : (
                          <Circle className="w-4 h-4 text-[#C6C6CB]" />
                        )}
                      </div>
                      <span className="font-display text-sm font-bold text-[#1B1C1A]">
                        {item.title}
                      </span>
                      <span className="text-xs text-[#45474B] leading-snug">{item.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Listing Headline + Survey No */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8 flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A] flex justify-between">
                  <span>Listing Headline / Title</span>
                  <span className="text-[11px] text-[#76777B] tabular-nums">
                    {title.length} / 120 chars
                  </span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-11 px-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:bg-[#FFFFFF]"
                />
              </div>
              <div className="md:col-span-4 flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">
                  Survey / Khata Reference
                </label>
                <input
                  type="text"
                  value={surveyNo}
                  onChange={(e) => setSurveyNo(e.target.value)}
                  className="h-11 px-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm font-mono text-[#1B1C1A] focus:outline-none focus:bg-[#FFFFFF]"
                />
              </div>
            </div>

            {/* Specialized Sub-Attributes */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-[#1B1C1A]">
                Specialized Sub-Attributes
              </label>
              <div className="flex flex-wrap gap-2">
                {SUB_ATTRIBUTES[category].map((tag) => {
                  const active = selectedHighlights.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleHighlight(tag)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#FC8127] text-white'
                          : 'bg-[#F5F3F0] border border-[#E4E2DF] text-[#45474B] hover:text-[#1B1C1A]'
                      }`}
                    >
                      {active ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Geography & Subcategory */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">Taluk / Micro-Market</label>
                <select
                  value={taluk}
                  onChange={(e) => setTaluk(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                >
                  <option value="Gubbi">Gubbi Taluk</option>
                  <option value="Kunigal">Kunigal Taluk</option>
                  <option value="Tiptur">Tiptur Taluk</option>
                  <option value="Tumakuru City">Tumakuru City</option>
                  <option value="Tumakuru Rural">Tumakuru Rural</option>
                  <option value="Sira">Sira / Vasanthanarasapura</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">Sub-Classification</label>
                <input
                  type="text"
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">Village / Landmark</label>
                <input
                  type="text"
                  value={locationLabel}
                  onChange={(e) => setLocationLabel(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                />
              </div>
            </div>

            {/* Assigned Property Lead (Default Shwetha; Super Admin can reassign) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF]">
              <div className="flex flex-col">
                <label htmlFor="property-lead-input" className="text-xs font-bold text-[#1B1C1A]">
                  Assigned Property Lead
                </label>
                <span className="text-[11px] text-[#76777B]">
                  {isSuperAdmin
                    ? 'Defaults to Shwetha. As Super Admin, you may assign or change the Property Lead.'
                    : 'Only Super Admin can change the assigned Property Lead.'}
                </span>
              </div>
              <div className="sm:w-64">
                <input
                  id="property-lead-input"
                  type="text"
                  list="tumkur-property-leads"
                  value={propertyLead}
                  readOnly={!isSuperAdmin}
                  onChange={(e) => setPropertyLead(e.target.value)}
                  className={`w-full h-10 px-3 rounded-lg border text-sm font-semibold ${
                    isSuperAdmin
                      ? 'bg-[#FFFFFF] border-[#D6D4CE] text-[#1B1C1A]'
                      : 'bg-[#EFEEEB] border-[#E4E2DF] text-[#45474B] cursor-not-allowed'
                  }`}
                />
                <datalist id="tumkur-property-leads">
                  <option value="Shwetha" />
                  <option value="Srinivas Murthy B H" />
                </datalist>
              </div>
            </div>

            {/* Narrative */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#1B1C1A]">
                  Editorial Architectural Narrative
                </label>
                <span className="text-[11px] text-[#76777B] tabular-nums">
                  {description.trim().split(/\s+/).filter(Boolean).length} words
                </span>
              </div>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="p-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] leading-relaxed focus:outline-none focus:bg-[#FFFFFF]"
              />
            </div>

            {/* Custom SEO Meta Description */}
            <div className="flex flex-col gap-1.5 pt-2 border-t border-[#EFEEEB]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="property-meta-description"
                  className="text-xs font-semibold text-[#1B1C1A]"
                >
                  Custom SEO Meta Description (Optional)
                </label>
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    metaDescription.length === 0
                      ? 'text-[#76777B]'
                      : metaDescription.length <= 160
                        ? 'text-[#128C7E]'
                        : 'text-[#994600]'
                  }`}
                >
                  {metaDescription.length} / 160 chars recommended
                </span>
              </div>
              <textarea
                id="property-meta-description"
                rows={2}
                maxLength={320}
                placeholder="Write a search-friendly summary (120-160 characters) with location, extent, legal status & pricing highlights..."
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                className="p-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] leading-relaxed focus:outline-none focus:bg-[#FFFFFF]"
              />
            </div>
          </section>

          {/* Step 2: Category Specifications */}
          <section
            id="sec-specs"
            className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-5 scroll-mt-36"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#AC2A5E]">
                  Step 02 / Technical Specifications
                </span>
                <h2 className="font-display text-lg font-bold text-[#1B1C1A] mt-0.5">
                  {category === 'agricultural'
                    ? 'Agricultural Farmland Specifications'
                    : category === 'residential'
                      ? 'Residential Layout & Villa Matrix'
                      : 'KIADB Industrial & Logistics Matrix'}
                </h2>
              </div>
              <span className="text-xs font-semibold text-[#45474B] bg-[#F5F3F0] px-3 py-1 rounded-lg">
                Technical Matrix
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {category === 'agricultural' ? (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-[#1B1C1A]">Total Land Extent</label>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <input
                        type="number"
                        min={0}
                        value={acres}
                        onChange={(e) => setAcres(Number(e.target.value))}
                        className="w-full h-10 pl-3 pr-14 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] tabular-nums"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[#76777B]">
                        Acres
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type="number"
                        min={0}
                        max={39}
                        value={guntas}
                        onChange={(e) => setGuntas(Number(e.target.value))}
                        className="w-full h-10 pl-3 pr-16 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] tabular-nums"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[#76777B]">
                        Guntas
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-[#1B1C1A]">
                    Plot / Built-Up Dimensions
                  </label>
                  <input
                    type="text"
                    value={computedExtentLabel}
                    readOnly
                    className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">
                  Road Frontage & Access Width
                </label>
                <input
                  type="text"
                  value={roadFrontage}
                  onChange={(e) => setRoadFrontage(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">
                  {category === 'agricultural'
                    ? 'Soil Composition & Profile'
                    : 'Zoning / Approval Authority'}
                </label>
                <input
                  type="text"
                  value={soilOrZone}
                  onChange={(e) => setSoilOrZone(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">
                  {category === 'industrial'
                    ? 'BESCOM Power & Utilities'
                    : 'Water Resources & Power Supply'}
                </label>
                <input
                  type="text"
                  value={waterOrPower}
                  onChange={(e) => setWaterOrPower(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">
                  Legal Status Badge (Card Highlight)
                </label>
                <input
                  type="text"
                  value={legalBadge}
                  onChange={(e) => setLegalBadge(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                />
              </div>

              {category === 'agricultural' && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-[#1B1C1A]">
                    Estimated Annual Agro Yield
                  </label>
                  <input
                    type="text"
                    value={annualRevenue}
                    onChange={(e) => setAnnualRevenue(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                  />
                </div>
              )}
            </div>
          </section>

          {/* Step 3: Pricing & Commercials */}
          <section
            id="sec-pricing"
            className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-5 scroll-mt-36"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#AC2A5E]">
                  Step 03 / Commercial Valuation
                </span>
                <h2 className="font-display text-lg font-bold text-[#1B1C1A] mt-0.5">
                  Pricing & Transaction Terms
                </h2>
              </div>
              <span className="text-xs font-bold text-[#FC8127] uppercase tracking-wider">
                Live Calculator Synced
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">
                  {category === 'agricultural' ? 'Rate per Acre (₹ Lakhs)' : 'Guide Valuation (₹ Lakhs)'}
                </label>
                <input
                  type="number"
                  min={1}
                  value={pricePerUnitLakhs}
                  onChange={(e) => setPricePerUnitLakhs(Number(e.target.value))}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm font-semibold text-[#1B1C1A] tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">
                  Total Calculated Asset Value
                </label>
                <input
                  type="text"
                  readOnly
                  value={`₹${totalOutlayCrores.toFixed(2)} Crore`}
                  className="h-10 px-3 rounded-lg bg-[#EFEEEB] border border-[#E4E2DF] text-sm font-bold text-[#AC2A5E] tabular-nums cursor-not-allowed"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[#1B1C1A]">
                  Commercial Negotiation Terms
                </label>
                <select
                  value={negotiable ? 'negotiable' : 'fixed'}
                  onChange={(e) => setNegotiable(e.target.value === 'negotiable')}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                >
                  <option value="negotiable">Slightly Negotiable</option>
                  <option value="fixed">Fixed Price - Non Negotiable</option>
                </select>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-lg bg-[#0F1115] text-white flex items-center justify-center">
                  <Calculator className="w-5 h-5" />
                </span>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-[#76777B] font-semibold">
                    Acquisition Formula
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-[#1B1C1A] tabular-nums">
                    {category === 'agricultural'
                      ? `${effectiveAcres} Effective Acres × ₹${pricePerUnitLakhs}L = ₹${totalOutlayCrores.toFixed(2)} Cr`
                      : `Guide Outlay: ₹${totalOutlayCrores.toFixed(2)} Cr (${negotiable ? 'Negotiable' : 'Fixed'})`}
                  </div>
                </div>
              </div>
              <div className="text-xs text-[#45474B] tabular-nums">
                Est. Stamp Duty (~6.6%):{' '}
                <strong className="text-[#1B1C1A]">
                  ₹{(totalOutlayCrores * 6.6).toFixed(1)} Lakhs
                </strong>
              </div>
            </div>
          </section>

          {/* Step 4: Media & Gallery */}
          <section
            id="sec-media"
            className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-5 scroll-mt-36"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#AC2A5E]">
                  Step 04 / Visual Curation
                </span>
                <h2 className="font-display text-lg font-bold text-[#1B1C1A] mt-0.5">
                  High-Definition Media & Drone Walkthrough
                </h2>
              </div>
              <span className="text-xs text-[#76777B]">Recommended 16:9 Ratio</span>
            </div>

            <PropertyImageManager
              images={images}
              featuredUrl={imageUrl}
              authToken={authToken}
              propertyId={initialProperty?.id}
              showPresets
              onChange={(nextImages, nextFeatured) => {
                setImages(nextImages);
                setImageUrl(nextFeatured);
              }}
            />

            <div className="p-4 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="youtube-tour-url-input"
                  className="text-xs font-bold text-[#1B1C1A] inline-flex items-center gap-1.5"
                >
                  <Youtube className="w-4 h-4 text-[#AC2A5E]" />
                  <span>YouTube Property Tour Video URL</span>
                </label>
                <span className="text-[11px] text-[#76777B]">
                  Supports standard YouTube links &amp; YouTube Shorts
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="youtube-tour-url-input"
                  ref={youtubeInputRef}
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=... or https://youtube.com/shorts/..."
                  value={youtubeUrl}
                  onChange={(e) => {
                    setYoutubeUrl(e.target.value);
                    setYoutubeError('');
                    if (!e.target.value.trim()) {
                      setShowVideoPreview(false);
                    }
                  }}
                  className="flex-1 h-10 px-3 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                />
                {youtubeUrl.trim() && (
                  <div className="flex items-center gap-2 shrink-0">
                    {parsedYoutube.isValid && (
                      <button
                        type="button"
                        onClick={() => setShowVideoPreview((v) => !v)}
                        className={`px-3.5 h-10 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                          showVideoPreview
                            ? 'bg-[#AC2A5E] text-white'
                            : 'bg-[#0F1115] hover:bg-[#23262F] text-white'
                        }`}
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{showVideoPreview ? 'Hide Preview' : 'Preview Video'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setShowVideoPreview(false);
                        youtubeInputRef.current?.focus();
                        youtubeInputRef.current?.select();
                      }}
                      className="px-3 h-10 rounded-lg bg-[#FFFFFF] hover:bg-[#EAE8E5] border border-[#D6D4CE] text-xs font-semibold text-[#1B1C1A] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Replace</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setYoutubeUrl('');
                        setShowVideoPreview(false);
                        setYoutubeError('');
                      }}
                      className="px-3 h-10 rounded-lg bg-[#FFFFFF] hover:bg-red-50 border border-[#D6D4CE] hover:border-red-200 text-xs font-semibold text-red-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Validation & Video ID extraction status */}
              {youtubeUrl.trim() && parsedYoutube.isValid && parsedYoutube.videoId && (
                <div className="flex flex-col gap-3 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-[#128C7E] font-semibold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        {parsedYoutube.isShort ? 'YouTube Short ID Extracted:' : 'YouTube Video ID Extracted:'}{' '}
                        <code className="font-mono font-bold text-[#1B1C1A]">
                          {parsedYoutube.videoId}
                        </code>
                      </span>
                    </span>
                    {parsedYoutube.watchUrl && (
                      <a
                        href={parsedYoutube.watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[#AC2A5E] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Open Source Video</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  {/* Auto-displayed YouTube Video Thumbnail + Embedded Player */}
                  {showVideoPreview && parsedYoutube.embedUrl ? (
                    <div className="w-full rounded-xl overflow-hidden border border-[#D6D4CE] bg-[#0F1115]">
                      <ResponsiveYouTubePlayer
                        embedUrl={parsedYoutube.embedUrl}
                        title="Property Video Tour Admin Preview"
                        videoKey={`admin-preview-${parsedYoutube.videoId}`}
                        autoplay
                      />
                    </div>
                  ) : (
                    parsedYoutube.thumbnailUrl && (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 p-3 rounded-xl bg-[#FFFFFF] border border-[#E4E2DF]">
                        <button
                          type="button"
                          onClick={() => setShowVideoPreview(true)}
                          className="relative w-full sm:w-44 aspect-video rounded-lg overflow-hidden bg-[#0F1115] shrink-0 group text-left"
                        >
                          <ImageWithFallback
                            src={parsedYoutube.thumbnailUrl}
                            fallbackSrc={imageUrl}
                            alt={`YouTube tour thumbnail for ${title}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                            <span className="w-10 h-10 rounded-full bg-[#AC2A5E] text-white flex items-center justify-center shadow-lg group-hover:bg-[#FC8127] transition-colors">
                              <Play className="w-4 h-4 fill-current ml-0.5" />
                            </span>
                          </div>
                        </button>
                        <div className="flex flex-col justify-center gap-1 min-w-0">
                          <span className="text-xs font-bold text-[#1B1C1A]">
                            Video Tour Ready for Public Page
                          </span>
                          <p className="text-xs text-[#45474B] leading-relaxed">
                            The <strong>TAKE A PROPERTY TOUR</strong> button will automatically appear on this listing card, property dossier, and the homepage Property Video Tours showcase.
                          </p>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}

              {(youtubeError || (youtubeUrl.trim() && !parsedYoutube.isValid)) && (
                <div className="flex items-center gap-1.5 text-xs font-medium text-red-700 pt-0.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {youtubeError ||
                      parsedYoutube.error ||
                      'Invalid YouTube URL. Paste a valid youtube.com/watch, youtu.be, or youtube.com/shorts link.'}
                  </span>
                </div>
              )}

              {!youtubeUrl.trim() && (
                <p className="text-xs text-[#76777B]">
                  Leave blank if no walkthrough video is uploaded yet — the &ldquo;TAKE A PROPERTY TOUR&rdquo; button hides automatically on the public portal until a valid YouTube link is added.
                </p>
              )}
            </div>
          </section>

          {/* Step 5: Legal Verification */}
          <section
            id="sec-legal"
            className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-5 scroll-mt-36"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#AC2A5E]">
                  Step 05 / Legal Due Diligence
                </span>
                <h2 className="font-display text-lg font-bold text-[#1B1C1A] mt-0.5">
                  Legal Clearance & Document Audit
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#F5F3F0] text-xs font-semibold text-[#1B1C1A]">
                <Scale className="w-4 h-4 text-[#AC2A5E]" />
                <span>Advocate Inspected</span>
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {LEGAL_OPTIONS.map((opt, idx) => {
                const checked = legalChecks.includes(opt.id);
                return (
                  <label
                    key={opt.id}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      idx === 4 ? 'md:col-span-2' : ''
                    } ${
                      checked
                        ? 'bg-[#F5F3F0] border-[#128C7E]/40'
                        : 'bg-[#FBF9F6] border-[#E4E2DF]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleLegalCheck(opt.id)}
                      className="mt-0.5 w-4 h-4 accent-[#128C7E] rounded"
                    />
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-[#1B1C1A]">{opt.title}</span>
                      <span className="text-xs text-[#45474B] mt-0.5">{opt.sub}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Step 6: Public Display Controls */}
          <section
            id="sec-controls"
            className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-4 scroll-mt-36"
          >
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#AC2A5E]">
                Step 06 / Broadcast Architecture
              </span>
              <h2 className="font-display text-lg font-bold text-[#1B1C1A] mt-0.5">
                Public Display & Syndication Controls
              </h2>
            </div>

            {[
              {
                title: 'Feature on Homepage Curated Grid',
                desc: 'Showcase as flagship verified listing across Tumkur Realtors Hub',
                icon: LayoutGrid,
                checked: featured,
                onChange: setFeatured,
              },
              {
                title: 'Show in WhatsApp Quick Broadcast Catalog',
                desc: 'Automatically index for instant investor dossier sharing via concierge desk',
                icon: MessageCircle,
                checked: whatsappCatalog,
                onChange: setWhatsappCatalog,
              },
              {
                title: 'Allow Direct Public Enquiries',
                desc: 'Enable instant inquiry and site inspection modal on public property cards',
                icon: Mail,
                checked: allowDirectEnquiries,
                onChange: setAllowDirectEnquiries,
              },
            ].map((toggle) => {
              const Icon = toggle.icon;
              return (
                <div
                  key={toggle.title}
                  className="flex items-center justify-between p-4 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] gap-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-lg bg-[#FFFFFF] border border-[#E4E2DF] flex items-center justify-center text-[#AC2A5E] shrink-0">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#1B1C1A]">{toggle.title}</div>
                      <div className="text-xs text-[#45474B]">{toggle.desc}</div>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={toggle.checked}
                      onChange={(e) => toggle.onChange(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-[#D6D4CE] rounded-full peer peer-checked:bg-[#FC8127] after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
                  </label>
                </div>
              );
            })}
          </section>
        </div>

        {/* Right Inspector & Live Simulation (4 Cols) */}
        <div className="xl:col-span-4 flex flex-col gap-6 xl:sticky xl:top-36">
          {/* Listing Readiness Card */}
          <div className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="font-display text-base font-bold text-[#1B1C1A]">
                Listing Readiness
              </span>
              <span className="font-display text-lg font-bold text-[#FC8127] tabular-nums">
                {readinessScore}%
              </span>
            </div>
            <div className="w-full bg-[#F5F3F0] rounded-full h-2 overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#FC8127] to-[#AC2A5E] h-full rounded-full transition-all duration-300"
                style={{ width: `${readinessScore}%` }}
              />
            </div>

            <div className="flex flex-col gap-2 text-xs text-[#45474B]">
              <div className="flex items-center gap-2 text-[#1B1C1A]">
                <CheckCircle2 className="w-4 h-4 text-[#128C7E] shrink-0" />
                <span>Mandatory Core Meta completed</span>
              </div>
              <div className="flex items-center gap-2 text-[#1B1C1A]">
                <CheckCircle2 className="w-4 h-4 text-[#128C7E] shrink-0" />
                <span>Infrastructure & water specs populated</span>
              </div>
              <div className="flex items-center gap-2 text-[#1B1C1A]">
                <CheckCircle2 className="w-4 h-4 text-[#128C7E] shrink-0" />
                <span>Primary 16:9 cover selected</span>
              </div>
              <div className="flex items-center gap-2 text-[#1B1C1A]">
                <CheckCircle2 className="w-4 h-4 text-[#128C7E] shrink-0" />
                <span>{legalChecks.length} legal audits attached</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Send className="w-4 h-4 text-[#FC8127]" />
              <span>
                {submitting
                  ? 'Saving Listing...'
                  : isCurrentlySold
                    ? 'Save Changes (Keep Sold)'
                    : isEditing
                      ? 'Update & Publish Changes'
                      : 'Publish Listing Live'}
              </span>
            </button>
          </div>

          {/* Real-Time Public Showcase Simulation */}
          <div className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-[#45474B]">
                Simulated Public Showcase Card
              </span>
              <Monitor className="w-4 h-4 text-[#76777B]" />
            </div>

            <div className="rounded-xl overflow-hidden bg-[#F5F3F0] border border-[#E4E2DF] flex flex-col">
              <div className="relative aspect-video">
                <ImageWithFallback
                  src={imageUrl}
                  alt={title}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded bg-[#0F1115]/85 text-white text-[10px] font-bold uppercase tracking-wider">
                  {legalBadge}
                </span>
                <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/75 text-white text-[10px] font-semibold uppercase tabular-nums">
                  {computedExtentLabel}
                </span>
              </div>
              <div className="p-4 flex flex-col gap-3 bg-[#FFFFFF]">
                <div>
                  <span className="text-[11px] font-semibold text-[#AC2A5E]">
                    {taluk} · {subCategory}
                  </span>
                  <h3 className="font-display text-base font-bold text-[#1B1C1A] leading-snug line-clamp-2 mt-0.5">
                    {title || 'Property Title Preview'}
                  </h3>
                </div>
                <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-[#F5F3F0] text-xs">
                  <div>
                    <span className="block text-[10px] text-[#76777B] uppercase">Extent</span>
                    <span className="font-semibold text-[#1B1C1A] tabular-nums">
                      {computedExtentLabel}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#76777B] uppercase">Road</span>
                    <span className="font-semibold text-[#1B1C1A] truncate block">
                      {roadFrontage.split(' ')[0]} {roadFrontage.split(' ')[1] || ''}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#76777B] uppercase">Audit</span>
                    <span className="font-semibold text-[#128C7E]">Verified</span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div>
                    <span className="block text-[10px] uppercase text-[#76777B]">Outlay</span>
                    <span className="font-display text-base font-bold text-[#AC2A5E] tabular-nums">
                      ₹{totalOutlayCrores.toFixed(2)} Cr
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handlePreview}
                    className="px-3 py-1.5 rounded-lg bg-[#0F1115] text-white text-xs font-semibold"
                  >
                    View Dossier
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Encrypted Vault */}
          <div className="bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#AC2A5E]">
                  Encrypted Vault
                </span>
                <h3 className="font-display text-base font-bold text-[#1B1C1A]">
                  Attached Land Dossiers
                </h3>
              </div>
              <FolderLock className="w-5 h-5 text-[#76777B]" />
            </div>

            <div className="flex flex-col gap-2">
              {vaultDocs.map((doc) => (
                <div
                  key={doc.name}
                  className="flex items-center justify-between p-3 rounded-lg bg-[#F5F3F0] border border-[#E4E2DF]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {doc.name.includes('Map') ? (
                      <Compass className="w-4 h-4 text-[#FC8127] shrink-0" />
                    ) : (
                      <FileText className="w-4 h-4 text-[#AC2A5E] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1B1C1A] truncate">{doc.name}</div>
                      <div className="text-[11px] text-[#76777B]">{doc.meta}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setVaultDocs((prev) => prev.filter((item) => item.name !== doc.name))
                    }
                    title="Remove attachment"
                    className="text-[#76777B] hover:text-red-600 p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setVaultDocs((prev) => [
                  ...prev,
                  {
                    name: `EC_Form15_${taluk}_${prev.length + 1}.pdf`,
                    meta: '2.1 MB · Digital Audit Added',
                  },
                ])
              }
              className="w-full h-10 rounded-lg bg-[#F5F3F0] hover:bg-[#EAE8E5] border border-[#D6D4CE] text-xs font-semibold text-[#1B1C1A]"
            >
              + Attach Verified Legal PDF
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
