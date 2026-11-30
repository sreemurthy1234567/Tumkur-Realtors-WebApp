import { useState, useMemo, useRef, useEffect, type FormEvent } from 'react';
import {
  ArrowRight,
  Search,
  MapPin,
  ShieldCheck,
  MessageCircle,
  Eye,
  Lock,
  CheckCircle2,
  Building2,
  Scale,
  Users,
  FileCheck2,
  Sprout,
  Car,
  X,
  ChevronDown,
  Check,
  Heart,
  Youtube,
  Play,
} from 'lucide-react';
import { IMAGE_ASSETS } from '../../data/seedData.ts';
import { ImageWithFallback } from '../ImageWithFallback.tsx';
import { BrandMark } from '../BrandMark.tsx';
import { matchesPropertyKeyword } from './PublicHeader.tsx';
import { parseYouTubeUrl } from '../../utils/youtube.ts';
import type { Property, PropertyCategory, PublicRoute, SiteContent } from '../../types/index.ts';

interface HomePageProps {
  properties: Property[];
  siteContent: SiteContent;
  searchQuery?: string;
  onClearSearch?: () => void;
  availabilityFilter?: 'all' | 'available' | 'sold';
  onAvailabilityFilterChange?: (next: 'all' | 'available' | 'sold') => void;
  favoriteIds?: string[];
  onToggleFavorite?: (propertyId: string) => void;
  compareIds?: string[];
  onToggleCompare?: (propertyId: string) => void;
  customRegion?: string;
  onCustomRegionChange?: (value: string) => void;
  onSubmitCustomSearchRequest?: (payload: {
    name: string;
    phone: string;
    category: 'all' | PropertyCategory;
    preferredLocation: string;
    budgetGuideline: string;
    notes: string;
  }) => Promise<void>;
  onNavigate: (route: PublicRoute, segment?: 'residential' | 'industrial') => void;
  onOpenProperty: (property: Property, mode: 'details' | 'visit' | 'tour') => void;
  onSubmitEnquiry: (payload: {
    name: string;
    phone: string;
    buyerType: string;
    propertyTitle: string;
    source: 'Web Form';
    notes: string;
    preferredLocation?: string;
  }) => Promise<void>;
}

const TUMAKURU_TALUKS = [
  'Tumakuru',
  'Gubbi',
  'Kunigal',
  'Tiptur',
  'Sira',
  'Turuvekere',
  'Koratagere',
  'Madhugiri',
  'Pavagada',
  'Chikkanayakanahalli',
] as const;

export function HomePage({
  properties,
  siteContent,
  searchQuery = '',
  onClearSearch,
  availabilityFilter = 'all',
  onAvailabilityFilterChange,
  favoriteIds = [],
  onToggleFavorite,
  compareIds = [],
  onToggleCompare,
  customRegion = '',
  onCustomRegionChange,
  onSubmitCustomSearchRequest,
  onNavigate,
  onOpenProperty,
  onSubmitEnquiry,
}: HomePageProps) {
  const [activeTab, setActiveTab] = useState<'all' | PropertyCategory>('all');
  const [searchType, setSearchType] = useState<'all' | PropertyCategory>('all');
  const [selectedRegions, setSelectedRegions] = useState<string[]>(['all']);
  const [localCustomRegion, setLocalCustomRegion] = useState(customRegion);
  const [customRegionError, setCustomRegionError] = useState('');
  const [regionMenuOpen, setRegionMenuOpen] = useState(false);
  const regionDropdownRef = useRef<HTMLDivElement>(null);
  const customRegionInputRef = useRef<HTMLInputElement>(null);
  const [searchBudget, setSearchBudget] = useState<string>('any');

  // Custom search request inline form state
  const [reqName, setReqName] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqNotes, setReqNotes] = useState('');
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [reqSuccess, setReqSuccess] = useState(false);
  const [reqError, setReqError] = useState('');

  useEffect(() => {
    setLocalCustomRegion(customRegion);
  }, [customRegion]);

  const effectiveCustomRegion = customRegion || localCustomRegion;
  const isOtherRegionSelected = selectedRegions.includes('Others');

  const updateCustomRegionValue = (next: string) => {
    setLocalCustomRegion(next);
    onCustomRegionChange?.(next);
    if (next.trim()) {
      setCustomRegionError('');
    }
    setReqSuccess(false);
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        regionDropdownRef.current &&
        !regionDropdownRef.current.contains(e.target as Node)
      ) {
        setRegionMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const toggleRegion = (region: string) => {
    if (region === 'Others') {
      setSelectedRegions(['Others']);
      setRegionMenuOpen(false);
      setCustomRegionError('');
      setTimeout(() => {
        customRegionInputRef.current?.focus();
      }, 40);
      return;
    }
    if (region === 'all') {
      setSelectedRegions(['all']);
      setCustomRegionError('');
      onCustomRegionChange?.('');
      return;
    }
    setCustomRegionError('');
    onCustomRegionChange?.('');
    setSelectedRegions((prev) => {
      const withoutAllOrOthers = prev.filter((r) => r !== 'all' && r !== 'Others');
      const next = withoutAllOrOthers.includes(region)
        ? withoutAllOrOthers.filter((r) => r !== region)
        : [...withoutAllOrOthers, region];
      return next.length === 0 ? ['all'] : next;
    });
  };

  const regionSummaryLabel = useMemo(() => {
    if (isOtherRegionSelected) {
      return effectiveCustomRegion.trim()
        ? `Others: ${effectiveCustomRegion.trim()}`
        : 'Others';
    }
    if (selectedRegions.includes('all') || selectedRegions.length === 0) {
      return 'All Tumkur Hubs';
    }
    if (selectedRegions.length <= 2) {
      return selectedRegions.join(', ');
    }
    return `${selectedRegions.length} Taluks (${selectedRegions.slice(0, 2).join(', ')} +${selectedRegions.length - 2})`;
  }, [selectedRegions, isOtherRegionSelected, effectiveCustomRegion]);

  // Seller quick form state
  const [sellerName, setSellerName] = useState('');
  const [sellerPhone, setSellerPhone] = useState('');
  const [sellerAssetType, setSellerAssetType] = useState('');
  const [sellerLocation, setSellerLocation] = useState('');
  const [sellerSubmitting, setSellerSubmitting] = useState(false);
  const [sellerSuccess, setSellerSuccess] = useState(false);

  const publicPortfolioProperties = useMemo(
    () => properties.filter((p) => p.status === 'published' || p.status === 'sold'),
    [properties]
  );

  const baseMatchingListings = useMemo(() => {
    return publicPortfolioProperties.filter((p) => {
      if (activeTab !== 'all' && p.category !== activeTab) return false;
      if (isOtherRegionSelected) {
        const needle = effectiveCustomRegion.trim().toLowerCase();
        if (needle) {
          const hay = `${p.corridor} ${p.taluk} ${p.locationLabel} ${p.title} ${p.description} ${p.highlights.join(' ')}`.toLowerCase();
          const tokens = needle.split(/[\s,]+/).filter((t) => t.length >= 2);
          const matchesCustom =
            hay.includes(needle) ||
            (tokens.length > 0 && tokens.some((tok) => hay.includes(tok)));
          if (!matchesCustom) return false;
        }
      } else if (!selectedRegions.includes('all') && selectedRegions.length > 0) {
        const hay = `${p.corridor} ${p.taluk} ${p.locationLabel}`.toLowerCase();
        const matchesAny = selectedRegions.some((taluk) =>
          hay.includes(taluk.toLowerCase())
        );
        if (!matchesAny) return false;
      }
      if (searchBudget !== 'any') {
        if (searchBudget === 'under50' && p.totalPriceCrores >= 0.5) return false;
        if (searchBudget === '50to1cr' && (p.totalPriceCrores < 0.5 || p.totalPriceCrores > 1.0)) return false;
        if (searchBudget === '1crto3cr' && (p.totalPriceCrores <= 1.0 || p.totalPriceCrores > 3.0)) return false;
        if (searchBudget === '3crto5cr' && (p.totalPriceCrores <= 3.0 || p.totalPriceCrores > 5.0)) return false;
        if (searchBudget === '5crto10cr' && (p.totalPriceCrores <= 5.0 || p.totalPriceCrores > 10.0)) return false;
        if (searchBudget === 'above10cr' && p.totalPriceCrores <= 10.0) return false;
      }
      if (searchQuery.trim() && !matchesPropertyKeyword(p, searchQuery)) return false;
      return true;
    });
  }, [
    publicPortfolioProperties,
    activeTab,
    selectedRegions,
    isOtherRegionSelected,
    effectiveCustomRegion,
    searchBudget,
    searchQuery,
  ]);

  const availabilityCounts = useMemo(() => {
    const available = baseMatchingListings.filter((p) => p.status === 'published').length;
    const sold = baseMatchingListings.filter((p) => p.status === 'sold').length;
    return { all: baseMatchingListings.length, available, sold };
  }, [baseMatchingListings]);

  const filteredListings = useMemo(() => {
    const list = baseMatchingListings.filter((p) => {
      if (availabilityFilter === 'available') return p.status === 'published';
      if (availabilityFilter === 'sold') return p.status === 'sold';
      return true;
    });
    // Always show Available Properties first before Sold reference properties
    return [...list].sort((a, b) => {
      if (a.status === b.status) return 0;
      if (a.status === 'published') return -1;
      if (b.status === 'published') return 1;
      return 0;
    });
  }, [baseMatchingListings, availabilityFilter]);

  const handleQuickFilter = (e?: FormEvent) => {
    e?.preventDefault();
    if (isOtherRegionSelected && !effectiveCustomRegion.trim()) {
      setCustomRegionError('Please specify your preferred location / region.');
      customRegionInputRef.current?.focus();
      return;
    }
    setCustomRegionError('');
    setRegionMenuOpen(false);
    setActiveTab(searchType);
    const el = document.getElementById('featured-properties');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    setActiveTab('all');
    setSearchType('all');
    setSelectedRegions(['all']);
    updateCustomRegionValue('');
    setCustomRegionError('');
    setSearchBudget('any');
    onAvailabilityFilterChange?.('all');
    onClearSearch?.();
  };

  const handleCustomSearchRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setReqError('');
    if (!effectiveCustomRegion.trim()) {
      setReqError('Please specify your preferred location / region first.');
      return;
    }
    if (reqName.trim().length < 2 || reqPhone.trim().length < 8) {
      setReqError('Please enter your name and valid 10-digit mobile number.');
      return;
    }
    setReqSubmitting(true);
    try {
      if (onSubmitCustomSearchRequest) {
        await onSubmitCustomSearchRequest({
          name: reqName.trim(),
          phone: reqPhone.trim(),
          category: searchType,
          preferredLocation: effectiveCustomRegion.trim(),
          budgetGuideline: searchBudget,
          notes: reqNotes.trim(),
        });
      } else {
        await onSubmitEnquiry({
          name: reqName.trim(),
          phone: reqPhone.trim(),
          buyerType: 'Custom Location Search Request',
          propertyTitle: `Custom Region Search: ${effectiveCustomRegion.trim()}`,
          source: 'Web Form',
          preferredLocation: effectiveCustomRegion.trim(),
          notes: reqNotes.trim() || `Preferred Location / Region: ${effectiveCustomRegion.trim()}`,
        });
      }
      setReqSuccess(true);
      setReqName('');
      setReqPhone('');
      setReqNotes('');
    } catch {
      setReqError('Unable to log your search request right now. Please try again.');
    } finally {
      setReqSubmitting(false);
    }
  };

  const handleSellerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!sellerName.trim() || !sellerPhone.trim() || !sellerAssetType) return;
    setSellerSubmitting(true);
    try {
      await onSubmitEnquiry({
        name: sellerName.trim(),
        phone: sellerPhone.trim(),
        buyerType: 'Confidential Seller Consultation',
        propertyTitle: `${sellerAssetType} · ${sellerLocation || 'Tumakuru'}`,
        source: 'Web Form',
        notes: `Private seller valuation & placement request for ${sellerAssetType} at ${sellerLocation || 'Tumakuru'}.`,
      });
      setSellerSuccess(true);
      setSellerName('');
      setSellerPhone('');
      setSellerAssetType('');
      setSellerLocation('');
    } finally {
      setSellerSubmitting(false);
    }
  };

  const trustPillars = [
    {
      icon: ShieldCheck,
      title: 'Verified Properties',
      desc: '100% legal scrutiny, 30-year RTC inspection, revenue tracing, and RERA/TUDA compliance checks prior to listing.',
    },
    {
      icon: Scale,
      title: 'Zero Hidden Markups',
      desc: 'Direct landowner negotiations with transparent valuation benchmarks and clear advisory terms.',
    },
    {
      icon: Users,
      title: 'Direct Landowner Connect',
      desc: 'Speak directly with verified title holders without layered intermediaries or speculative brokers.',
    },
    {
      icon: FileCheck2,
      title: 'End-to-End Legal Desk',
      desc: 'Dedicated Tumakuru revenue advocates handling EC, 11E Tippani, A-Khata transfer, and registration.',
    },
    {
      icon: Sprout,
      title: 'Agronomic & Soil Insights',
      desc: 'Borewell discharge checks, drip network evaluation, and red-loam soil suitability for plantation buyers.',
    },
    {
      icon: Car,
      title: 'Escorted Site Visits',
      desc: 'Private vehicle inspections with boundary verification across Gubbi, Kunigal, Tiptur, and KIADB corridors.',
    },
  ];

  return (
    <div className="flex flex-col w-full">
      {/* Top Heritage Advisory Ribbon */}
      <div className="w-full bg-[#14161C] text-[#D8D9DE] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between text-xs">
          <span className="uppercase tracking-[0.16em] text-[#E3A362] font-semibold">
            Tumakuru Premier Land & Property Advisory
          </span>
          <span className="text-[#A6A8B2] hidden sm:inline">
            {siteContent.officeAddress} · RERA & Title Clear Inventory
          </span>
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative w-full overflow-hidden bg-[#0F1115] text-white">
        <div className="absolute inset-0">
          <ImageWithFallback
            src={IMAGE_ASSETS.heroAerial}
            alt="Aerial view of Tumakuru agricultural coconut groves and expressway infrastructure"
            className="w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F1115] via-[#0F1115]/85 to-[#0F1115]/55" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F1115] via-transparent to-transparent" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Hero Statement (7 cols) */}
          <div className="lg:col-span-7 flex flex-col justify-center gap-6">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FFB68B]">
              {siteContent.heroTagline}
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.08] text-white [text-wrap:balance]">
              {siteContent.heroHeadlineLine1}
              <br />
              <span className="text-[#FC8127]">{siteContent.heroHeadlineLine2}</span>
            </h1>

            <p className="text-base sm:text-lg text-white/80 max-w-xl leading-relaxed">
              {siteContent.heroSubtext}
            </p>

            <div className="flex items-center gap-2.5 text-[#E0A87A] text-sm font-medium">
              <ShieldCheck className="w-5 h-5 text-[#FC8127] shrink-0" />
              <span className="italic">"{siteContent.kannadaMotto}"</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <a
                href="#featured-properties"
                className="h-12 px-6 rounded-lg bg-[#AC2A5E] hover:bg-[#8C0B46] text-white text-sm font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Properties</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => onNavigate('sell')}
                className="h-12 px-6 rounded-lg bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Building2 className="w-4 h-4" />
                <span>Sell Your Property</span>
              </button>
            </div>
          </div>

          {/* Right Quick Search Advisory Card (5 cols) */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <form
              onSubmit={handleQuickFilter}
              className="bg-[#FFFFFF] text-[#1B1C1A] rounded-xl p-6 shadow-2xl border border-[#E4E2DF] flex flex-col gap-4"
            >
              <div className="flex items-center justify-between border-b border-[#EFEEEB] pb-3">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#AC2A5E]">
                  Quick Search Advisory
                </span>
                <span className="text-xs font-medium text-[#45474B]">100% Title Verified</span>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="heroSearchType" className="text-[11px] font-semibold uppercase tracking-wider text-[#45474B]">
                    Property Category
                  </label>
                  <select
                    id="heroSearchType"
                    value={searchType}
                    onChange={(e) => setSearchType(e.target.value as 'all' | PropertyCategory)}
                    className="h-11 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm font-medium text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                  >
                    <option value="all">All Categories</option>
                    <option value="agricultural">Agricultural Land & Farms</option>
                    <option value="residential">Residential Plots & Villas</option>
                    <option value="industrial">Industrial & KIADB</option>
                  </select>
                </div>

                <div ref={regionDropdownRef} className="relative flex flex-col gap-1">
                  <label htmlFor="heroSearchLocation" className="text-[11px] font-semibold uppercase tracking-wider text-[#45474B]">
                    Region / Corridor (Multi-Select Taluks)
                  </label>
                  <button
                    id="heroSearchLocation"
                    type="button"
                    aria-expanded={regionMenuOpen}
                    onClick={() => setRegionMenuOpen((o) => !o)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setRegionMenuOpen(false);
                    }}
                    className="h-11 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm font-medium text-[#1B1C1A] focus:outline-none focus:border-[#0F1115] flex items-center justify-between gap-2 text-left"
                  >
                    <span className="truncate">{regionSummaryLabel}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#45474B] shrink-0 transition-transform duration-150 ${
                        regionMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {regionMenuOpen && (
                    <div
                      role="group"
                      aria-label="Select Tumakuru Taluks"
                      className="absolute top-[calc(100%+6px)] left-0 right-0 z-30 bg-[#FFFFFF] border border-[#D6D4CE] rounded-xl shadow-2xl p-3 flex flex-col gap-2.5"
                    >
                      {/* Exclusive Single-Selection Option */}
                      <label className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-[#F5F3F0] hover:bg-[#EAE8E5] cursor-pointer transition-colors">
                        <span className="flex items-center gap-2.5 text-xs font-bold text-[#0F1115]">
                          <input
                            type="checkbox"
                            checked={selectedRegions.includes('all')}
                            onChange={() => toggleRegion('all')}
                            className="w-4 h-4 accent-[#0F1115] rounded cursor-pointer"
                          />
                          <span>All Tumkur Hubs</span>
                        </span>
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-[#AC2A5E]">
                          All Taluks
                        </span>
                      </label>

                      <div className="border-t border-[#EFEEEB] pt-2">
                        <div className="text-[10px] uppercase tracking-wider font-semibold text-[#76777B] px-1 mb-1.5">
                          Select Specific Taluks (Multiple)
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-0.5">
                          {TUMAKURU_TALUKS.map((taluk) => {
                            const checked =
                              !selectedRegions.includes('all') &&
                              !isOtherRegionSelected &&
                              selectedRegions.includes(taluk);
                            return (
                              <label
                                key={taluk}
                                className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors border ${
                                  checked
                                    ? 'bg-[#FFF5EE] border-[#FC8127] text-[#0F1115] font-semibold'
                                    : 'bg-[#FBF9F6] border-transparent hover:bg-[#F5F3F0] text-[#45474B]'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleRegion(taluk)}
                                  className="w-3.5 h-3.5 accent-[#AC2A5E] rounded cursor-pointer shrink-0"
                                />
                                <span className="truncate">{taluk}</span>
                              </label>
                            );
                          })}
                          {/* Last Option: Others */}
                          <label
                            className={`col-span-2 flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors border ${
                              isOtherRegionSelected
                                ? 'bg-[#FFF5EE] border-[#FC8127] text-[#0F1115] font-semibold'
                                : 'bg-[#FBF9F6] border-[#E4E2DF] hover:bg-[#F5F3F0] text-[#45474B]'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={isOtherRegionSelected}
                                onChange={() => toggleRegion('Others')}
                                className="w-3.5 h-3.5 accent-[#AC2A5E] rounded cursor-pointer shrink-0"
                              />
                              <span>Others</span>
                            </span>
                            <span className="text-[10px] font-medium text-[#76777B]">
                              Custom Location / Region
                            </span>
                          </label>
                        </div>
                      </div>

                      <div className="pt-1.5 border-t border-[#EFEEEB] flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => toggleRegion('all')}
                          className="text-[11px] font-semibold text-[#45474B] hover:text-[#0F1115]"
                        >
                          Reset to All Hubs
                        </button>
                        <button
                          type="button"
                          onClick={() => setRegionMenuOpen(false)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-[#0F1115] text-white text-[11px] font-semibold"
                        >
                          <Check className="w-3 h-3" />
                          <span>Done</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Dynamic Custom Location Text Input when "Others" is Selected */}
                {isOtherRegionSelected && (
                  <div className="flex flex-col gap-1.5 p-3 rounded-lg bg-[#FFF5EE] border border-[#FC8127]/45">
                    <label
                      htmlFor="customRegionInput"
                      className="text-[11px] font-bold text-[#994600]"
                    >
                      Specify Your Preferred Location / Region <span className="text-[#AC2A5E]">*</span>
                    </label>
                    <input
                      id="customRegionInput"
                      ref={customRegionInputRef}
                      type="text"
                      required={isOtherRegionSelected}
                      value={effectiveCustomRegion}
                      onChange={(e) => updateCustomRegionValue(e.target.value)}
                      placeholder="Enter your preferred location, village, taluk, district or corridor..."
                      className="h-10 px-3 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] text-sm text-[#1B1C1A] placeholder:text-[#76777B] focus:outline-none focus:border-[#AC2A5E]"
                    />
                    {customRegionError && (
                      <p className="text-[11px] font-semibold text-red-700">{customRegionError}</p>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <label htmlFor="heroSearchBudget" className="text-[11px] font-semibold uppercase tracking-wider text-[#45474B]">
                    Budget Guideline
                  </label>
                  <select
                    id="heroSearchBudget"
                    value={searchBudget}
                    onChange={(e) => setSearchBudget(e.target.value)}
                    className="h-11 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm font-medium text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                  >
                    <option value="any">Flexible / Any Budget</option>
                    <option value="under50">Under ₹50 Lakhs</option>
                    <option value="50to1cr">₹50 Lakhs – ₹1.00 Crore</option>
                    <option value="1crto3cr">₹1.00 Cr – ₹3.00 Crores</option>
                    <option value="3crto5cr">₹3.00 Cr – ₹5.00 Crores</option>
                    <option value="5crto10cr">₹5.00 Cr – ₹10.00 Crores</option>
                    <option value="above10cr">₹10.00 Cr+</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors mt-1"
              >
                <Search className="w-4 h-4" />
                <span>Discover Matching Deals</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Full-Width Trust Metric Strip */}
      <section className="w-full bg-[#F5F3F0] border-b border-[#E4E2DF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-3 divide-x divide-[#D6D4CE] text-center">
          <div className="flex flex-col px-2">
            <span className="font-display text-2xl sm:text-3xl font-bold text-[#0F1115] tabular-nums">
              {siteContent.metrics.titleClear}
            </span>
            <span className="text-xs uppercase tracking-wider text-[#45474B] font-semibold mt-1">
              Title Clear
            </span>
          </div>
          <div className="flex flex-col px-2">
            <span className="font-display text-2xl sm:text-3xl font-bold text-[#AC2A5E] tabular-nums">
              {siteContent.metrics.acresBrokered}
            </span>
            <span className="text-xs uppercase tracking-wider text-[#45474B] font-semibold mt-1">
              Acres Brokered
            </span>
          </div>
          <div className="flex flex-col px-2">
            <span className="font-display text-2xl sm:text-3xl font-bold text-[#0F1115] tabular-nums">
              {siteContent.metrics.hiddenMarkup}
            </span>
            <span className="text-xs uppercase tracking-wider text-[#45474B] font-semibold mt-1">
              Hidden Markups
            </span>
          </div>
        </div>
      </section>

      {/* 3 Main Property Categories */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 flex flex-col gap-8">
        <div className="flex flex-col gap-2 max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#AC2A5E]">
            Strategic Segments
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1C1A] tracking-tight">
            Curated Portfolio Categories
          </h2>
          <p className="text-sm sm:text-base text-[#45474B]">
            From high-yield coconut plantations to NH-48 KIADB commercial parcels, every asset is vetted for legal clarity and long-term appreciation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Agricultural */}
          <article className="bg-[#FFFFFF] rounded-xl border border-[#E4E2DF] overflow-hidden flex flex-col group">
            <div className="relative h-56 overflow-hidden bg-[#EFEEEB]">
              <ImageWithFallback
                src={IMAGE_ASSETS.agriCoconut}
                alt="Coconut and areca nut plantation in Tumakuru"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-xs font-semibold">
                <span>Agricultural Land</span>
                <span className="text-[#FFB68B]">From ₹26L / Acre</span>
              </div>
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2">
                <h3 className="font-display text-xl font-bold text-[#1B1C1A]">
                  Agricultural & Plantation Land
                </h3>
                <p className="text-sm text-[#45474B] leading-relaxed">
                  Fertile coconut plantations, yielding areca nut farms, mango orchards, and countryside retreats across Gubbi, Tiptur, and Kunigal.
                </p>
                <div className="text-xs text-[#76777B] pt-1">
                  Coconut Groves · Areca Farms · Mango Orchards · Farmhouses
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('agricultural')}
                className="h-11 w-full rounded-lg bg-[#F5F3F0] hover:bg-[#0F1115] text-[#1B1C1A] hover:text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Explore Agricultural</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>

          {/* Residential */}
          <article className="bg-[#FFFFFF] rounded-xl border border-[#E4E2DF] overflow-hidden flex flex-col group">
            <div className="relative h-56 overflow-hidden bg-[#EFEEEB]">
              <ImageWithFallback
                src={IMAGE_ASSETS.resiVilla}
                alt="Luxury residential villa in Kyatsandra Tumakuru"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-xs font-semibold">
                <span>Residential Estates</span>
                <span className="text-[#FFB68B]">RERA & TUDA Approved</span>
              </div>
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2">
                <h3 className="font-display text-xl font-bold text-[#1B1C1A]">
                  Residential Plots & Luxury Homes
                </h3>
                <p className="text-sm text-[#45474B] leading-relaxed">
                  A-Khata gated layout sites, architectural duplex villas, and independent bungalows in Kyatsandra, Siddaganga Ext, and SS Puram.
                </p>
                <div className="text-xs text-[#76777B] pt-1">
                  Gated Plots · Duplex Villas · Independent Houses · Apartments
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('residential-industrial', 'residential')}
                className="h-11 w-full rounded-lg bg-[#F5F3F0] hover:bg-[#0F1115] text-[#1B1C1A] hover:text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Explore Residential</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>

          {/* Industrial */}
          <article className="bg-[#FFFFFF] rounded-xl border border-[#E4E2DF] overflow-hidden flex flex-col group">
            <div className="relative h-56 overflow-hidden bg-[#EFEEEB]">
              <ImageWithFallback
                src={IMAGE_ASSETS.indKiadb}
                alt="KIADB industrial warehouse and manufacturing park along NH-48 Tumakuru"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-xs font-semibold">
                <span>Industrial & KIADB</span>
                <span className="text-[#FFB68B]">NH-48 Corridor Ready</span>
              </div>
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-2">
                <h3 className="font-display text-xl font-bold text-[#1B1C1A]">
                  Industrial Land & Logistics Hubs
                </h3>
                <p className="text-sm text-[#45474B] leading-relaxed">
                  KIADB allotted manufacturing plots, PEB factory sheds, and highway-frontage logistics warehouses across Vasanthanarasapura and CBIC node.
                </p>
                <div className="text-xs text-[#76777B] pt-1">
                  KIADB Plots · Factory Sheds · Logistics Warehouses · Highway Frontage
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('residential-industrial', 'industrial')}
                className="h-11 w-full rounded-lg bg-[#F5F3F0] hover:bg-[#0F1115] text-[#1B1C1A] hover:text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>Explore Industrial</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Interactive Featured Property Listings */}
      <section id="featured-properties" className="w-full bg-[#F5F3F0] border-y border-[#E4E2DF] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#AC2A5E]">
                Handpicked Portfolio
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1C1A] tracking-tight">
                Featured Property Listings
              </h2>
              <p className="text-sm text-[#45474B]">
                Every property is physically inspected, document-verified, and priced transparently.
              </p>
            </div>

            {/* Interactive Segmented Filter Tabs */}
            <div className="inline-flex items-center gap-1 p-1 bg-[#EAE8E5] rounded-lg self-start overflow-x-auto max-w-full">
              {(
                [
                  { id: 'all', label: 'All Categories' },
                  { id: 'agricultural', label: 'Agricultural' },
                  { id: 'residential', label: 'Residential' },
                  { id: 'industrial', label: 'Industrial' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    activeTab === tab.id
                      ? 'bg-[#0F1115] text-white'
                      : 'text-[#45474B] hover:text-[#1B1C1A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Property Availability Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter by availability status"
              className="inline-flex items-center gap-1.5 p-1 bg-[#FFFFFF] border border-[#E4E2DF] rounded-lg overflow-x-auto max-w-full"
            >
              {(
                [
                  { id: 'all', label: 'All Properties', count: availabilityCounts.all },
                  { id: 'available', label: 'Available Properties', count: availabilityCounts.available },
                  { id: 'sold', label: 'Sold Properties', count: availabilityCounts.sold },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onAvailabilityFilterChange?.(opt.id)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                    availabilityFilter === opt.id
                      ? opt.id === 'sold'
                        ? 'bg-[#AC2A5E] text-white'
                        : 'bg-[#0F1115] text-white'
                      : 'text-[#45474B] hover:text-[#1B1C1A] hover:bg-[#F5F3F0]'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="tabular-nums opacity-75">({opt.count})</span>
                </button>
              ))}
            </div>
            <span className="text-xs text-[#76777B]">
              Available listings are displayed first · Sold listings are shown for reference
            </span>
          </div>

          {(searchQuery.trim() || (!selectedRegions.includes('all') && selectedRegions.length > 0)) && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#E4E2DF] text-xs">
              <div className="flex flex-wrap items-center gap-2 text-[#45474B]">
                {isOtherRegionSelected ? (
                  <span>
                    Preferred Location / Region:{' '}
                    <strong className="text-[#1B1C1A]">
                      {effectiveCustomRegion.trim() || 'Others'}
                    </strong>
                  </span>
                ) : (
                  !selectedRegions.includes('all') &&
                  selectedRegions.length > 0 && (
                    <span>
                      Taluks: <strong className="text-[#1B1C1A]">{selectedRegions.join(', ')}</strong>
                    </span>
                  )
                )}
                {searchQuery.trim() && !selectedRegions.includes('all') && selectedRegions.length > 0 && (
                  <span aria-hidden="true">·</span>
                )}
                {searchQuery.trim() && (
                  <span>
                    Keyword: <strong className="text-[#1B1C1A]">"{searchQuery}"</strong>
                  </span>
                )}
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-semibold text-[#AC2A5E]">
                  {filteredListings.length} matching
                </span>
              </div>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 font-semibold text-[#0F1115] hover:text-[#AC2A5E]"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset filters</span>
              </button>
            </div>
          )}

          {/* Custom Location Search Request Panel when "Others" + Location entered */}
          {isOtherRegionSelected && effectiveCustomRegion.trim() && (
            <div className="bg-[#FFFFFF] rounded-xl border border-[#FC8127]/45 p-5 shadow-xs flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#AC2A5E]">
                    Custom Region Search &amp; Buyer Requirement
                  </span>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#1B1C1A]">
                    Looking for property in &ldquo;{effectiveCustomRegion.trim()}&rdquo;?
                  </h3>
                  <p className="text-xs text-[#45474B]">
                    Submit your preferred location request directly to our Tumakuru land advisory team for off-market &amp; upcoming inventory.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FFF5EE] border border-[#FC8127]/40 text-xs font-semibold text-[#994600]">
                  <MapPin className="w-3.5 h-3.5 text-[#FC8127]" />
                  <span>{effectiveCustomRegion.trim()}</span>
                </span>
              </div>

              {reqSuccess ? (
                <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    Search request logged for &ldquo;{effectiveCustomRegion.trim()}&rdquo;. Our advisory desk has added this under Customer Enquiries and Buyer Requirements.
                  </span>
                </div>
              ) : (
                <form
                  onSubmit={handleCustomSearchRequestSubmit}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center"
                >
                  {reqError && (
                    <div className="sm:col-span-2 lg:col-span-12 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                      {reqError}
                    </div>
                  )}
                  <input
                    type="text"
                    required
                    placeholder="Your Full Name *"
                    value={reqName}
                    onChange={(e) => setReqName(e.target.value)}
                    className="lg:col-span-3 h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Mobile Number (+91) *"
                    value={reqPhone}
                    onChange={(e) => setReqPhone(e.target.value)}
                    className="lg:col-span-3 h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                  />
                  <input
                    type="text"
                    placeholder="Extent, road width, or requirements (optional)"
                    value={reqNotes}
                    onChange={(e) => setReqNotes(e.target.value)}
                    className="lg:col-span-3 h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                  />
                  <button
                    type="submit"
                    disabled={reqSubmitting}
                    className="lg:col-span-3 h-10 px-4 rounded-lg bg-[#AC2A5E] hover:bg-[#8C0B46] text-white text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    {reqSubmitting ? 'Saving Request...' : 'Submit Search Request'}
                  </button>
                </form>
              )}
            </div>
          )}

          {filteredListings.length === 0 ? (
            <div className="bg-[#FFFFFF] rounded-xl border border-[#E4E2DF] p-10 text-center flex flex-col items-center gap-3">
              <p className="text-base font-semibold text-[#1B1C1A]">
                No properties match your active corridor, availability, or budget filter.
              </p>
              <p className="text-sm text-[#45474B]">
                Reset filters to view all currently verified Tumakuru inventory.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-lg bg-[#0F1115] text-white text-xs font-semibold"
              >
                Show All Properties
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredListings.map((property) => {
                const isFav = favoriteIds.includes(property.id);
                const isCompared = compareIds.includes(property.id);
                const yt = parseYouTubeUrl(property.youtubeUrl);
                const isSold = property.status === 'sold';
                return (
                <article
                  key={property.id}
                  className={`rounded-xl border border-[#E4E2DF] overflow-hidden flex flex-col justify-between group transition-opacity ${
                    isSold ? 'bg-[#F9F8F6] opacity-80 hover:opacity-95' : 'bg-[#FFFFFF]'
                  }`}
                >
                  <div>
                    <div className="relative h-52 bg-[#EFEEEB] overflow-hidden">
                      <ImageWithFallback
                        src={property.imageUrl}
                        alt={property.title}
                        className={`w-full h-full object-cover transition-transform duration-500 ${
                          isSold ? 'blur-[5px] scale-105 brightness-90' : 'group-hover:scale-105'
                        }`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                      {isSold && (
                        <>
                          <div className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded bg-[#AC2A5E] text-white text-[10px] font-display font-bold uppercase tracking-[0.16em] shadow-md">
                            SOLD
                          </div>
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <span className="px-5 py-1.5 rounded-lg bg-[#0F1115]/85 border-2 border-white/80 text-white font-display text-xl font-bold uppercase tracking-[0.24em] shadow-xl -rotate-6">
                              SOLD
                            </span>
                          </div>
                        </>
                      )}
                      {(onToggleCompare || onToggleFavorite) && (
                        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
                          {onToggleCompare && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleCompare(property.id);
                              }}
                              aria-label={isCompared ? `Remove ${property.title} from comparison` : `Add ${property.title} to comparison`}
                              aria-pressed={isCompared}
                              className={`h-9 px-2.5 rounded-full backdrop-blur-xs text-[11px] font-semibold inline-flex items-center gap-1 transition-all active:scale-95 ${
                                isCompared
                                  ? 'bg-[#FC8127] text-white'
                                  : 'bg-[#0F1115]/65 hover:bg-[#0F1115]/90 text-white'
                              }`}
                            >
                              <Scale className="w-3.5 h-3.5" />
                              <span>{isCompared ? 'Compared' : 'Compare'}</span>
                            </button>
                          )}
                          {onToggleFavorite && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavorite(property.id);
                              }}
                              aria-label={isFav ? `Remove ${property.title} from favorites` : `Save ${property.title} to favorites`}
                              aria-pressed={isFav}
                              className="w-9 h-9 rounded-full bg-[#0F1115]/65 hover:bg-[#0F1115]/90 backdrop-blur-xs text-white flex items-center justify-center transition-transform active:scale-95"
                            >
                              <Heart
                                className={`w-4 h-4 transition-colors ${
                                  isFav ? 'fill-[#E74680] text-[#E74680]' : 'text-white'
                                }`}
                              />
                            </button>
                          )}
                        </div>
                      )}
                      <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                        <div className="font-display text-lg font-bold tabular-nums">
                          {property.priceLabel}{' '}
                          <span className="text-xs font-normal text-white/80">{property.priceUnit}</span>
                        </div>
                        <span className="text-[11px] font-semibold text-[#FFB68B] uppercase tracking-wider">
                          {property.legalBadge}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 flex flex-col gap-3">
                      <div className="flex items-center gap-2 text-xs text-[#76777B] font-medium">
                        <span className="text-[#AC2A5E] font-semibold capitalize">{property.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{property.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{property.taluk}</span>
                      </div>

                      <h3 className="font-display text-lg font-bold text-[#1B1C1A] leading-snug">
                        {property.title}
                      </h3>

                      <div className="flex items-center gap-1.5 text-xs text-[#45474B]">
                        <MapPin className="w-3.5 h-3.5 text-[#AC2A5E] shrink-0" />
                        <span className="truncate">{property.locationLabel}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 py-2.5 px-3 rounded-lg bg-[#F5F3F0] text-xs">
                        {property.specs.slice(0, 2).map((spec) => (
                          <div key={spec.label} className="flex flex-col">
                            <span className="text-[10px] uppercase tracking-wider text-[#76777B]">
                              {spec.label}
                            </span>
                            <span className="font-semibold text-[#1B1C1A] tabular-nums">
                              {spec.value}
                            </span>
                          </div>
                        ))}
                      </div>

                      <p className="text-xs text-[#45474B] leading-relaxed">
                        {property.highlights.slice(0, 3).join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 flex flex-col gap-2.5">
                    {yt.isValid && (
                      isSold ? (
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          title="Property Tour is disabled for sold listings"
                          className="h-10 w-full rounded-lg bg-[#EAE8E5] text-[#76777B] border border-[#D6D4CE] font-display text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 opacity-55 cursor-not-allowed whitespace-nowrap"
                        >
                          <Youtube className="w-4 h-4 shrink-0" />
                          <span>TAKE A PROPERTY TOUR</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenProperty(property, 'tour')}
                          className="h-10 w-full rounded-lg bg-gradient-to-r from-[#AC2A5E] to-[#FC8127] hover:from-[#8C0B46] hover:to-[#E06A14] text-white font-display text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap"
                        >
                          <Youtube className="w-4 h-4 shrink-0" />
                          <span>TAKE A PROPERTY TOUR</span>
                        </button>
                      )
                    )}
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenProperty(property, 'details')}
                        className="h-10 rounded-lg bg-[#EFEEEB] hover:bg-[#E4E2DF] text-[#1B1C1A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        <span>{isSold ? 'Sold Reference' : 'Details'}</span>
                      </button>
                      {isSold ? (
                        <button
                          type="button"
                          disabled
                          aria-disabled="true"
                          title="Enquiries disabled — Property Sold"
                          className="h-10 rounded-lg bg-[#EAE8E5] text-[#76777B] border border-[#D6D4CE] text-xs font-semibold inline-flex items-center justify-center gap-1.5 opacity-55 cursor-not-allowed"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>WhatsApp</span>
                        </button>
                      ) : (
                        <a
                          href={`https://wa.me/${siteContent.whatsappNumber}?text=${encodeURIComponent(
                            `Hello Tumkur Realtors, I am interested in ${property.title} (${property.code}). Please share documents.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-10 rounded-lg bg-[#128C7E] hover:bg-[#0E7468] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </div>
                </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Dedicated PROPERTY VIDEO TOURS Section */}
      {(() => {
        const videoTourProperties = properties.filter(
          (p) => p.status === 'published' && parseYouTubeUrl(p.youtubeUrl).isValid
        );
        return (
          <section
            id="property-video-tours"
            className="w-full bg-[#FFFFFF] border-b border-[#E4E2DF] py-14"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="flex flex-col gap-1.5 max-w-2xl">
                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#AC2A5E] inline-flex items-center gap-1.5">
                    <Youtube className="w-4 h-4 shrink-0" />
                    <span>Tumkur Realtors YouTube Walkthroughs</span>
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1C1A] tracking-tight">
                    PROPERTY VIDEO TOURS
                  </h2>
                  <p className="text-sm text-[#45474B]">
                    Inspect road frontage, soil profile, borewells, and verified boundaries via complete on-site video tours before scheduling your visit.
                  </p>
                </div>
                <div className="text-xs font-semibold text-[#76777B] tabular-nums shrink-0">
                  {videoTourProperties.length} Verified Video {videoTourProperties.length === 1 ? 'Tour' : 'Tours'}
                </div>
              </div>

              {videoTourProperties.length === 0 ? (
                <div className="p-10 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] text-center text-sm text-[#45474B]">
                  New property walkthrough videos from our Tumakuru field team are being published shortly.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {videoTourProperties.map((property) => {
                    const yt = parseYouTubeUrl(property.youtubeUrl);
                    return (
                      <article
                        key={`tour-${property.id}`}
                        className="bg-[#FBF9F6] rounded-xl border border-[#E4E2DF] overflow-hidden flex flex-col justify-between group"
                      >
                        <div>
                          <button
                            type="button"
                            onClick={() => onOpenProperty(property, 'tour')}
                            aria-label={`Watch Property Tour for ${property.title}`}
                            className="relative w-full aspect-video bg-[#0F1115] overflow-hidden block text-left"
                          >
                            <ImageWithFallback
                              src={yt.thumbnailUrl || property.imageUrl}
                              fallbackSrc={property.imageUrl}
                              alt={`YouTube walkthrough thumbnail for ${property.title}`}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/15" />
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="w-14 h-14 rounded-full bg-[#AC2A5E]/95 group-hover:bg-[#FC8127] text-white flex items-center justify-center shadow-xl transition-all duration-200 group-hover:scale-110">
                                <Play className="w-6 h-6 fill-current ml-0.5" />
                              </span>
                            </div>
                            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-white font-semibold">
                              <span className="tabular-nums">{property.priceLabel}</span>
                              <span className="text-[#FFB68B]">{property.extentLabel}</span>
                            </div>
                          </button>

                          <div className="p-5 flex flex-col gap-2.5">
                            <div className="flex items-center gap-2 text-xs font-medium text-[#76777B]">
                              <span className="text-[#AC2A5E] font-semibold capitalize">
                                {property.category}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{property.subCategory}</span>
                              <span aria-hidden="true">·</span>
                              <span>{property.code}</span>
                            </div>

                            <h3 className="font-display text-lg font-bold text-[#1B1C1A] leading-snug">
                              {property.title}
                            </h3>

                            <div className="flex items-center gap-1.5 text-xs text-[#45474B]">
                              <MapPin className="w-3.5 h-3.5 text-[#AC2A5E] shrink-0" />
                              <span className="truncate">
                                {property.locationLabel} · {property.taluk}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="px-5 pb-5">
                          <button
                            type="button"
                            onClick={() => onOpenProperty(property, 'tour')}
                            className="h-11 w-full rounded-lg bg-[#0F1115] hover:bg-[#AC2A5E] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                          >
                            <Youtube className="w-4 h-4 text-[#FC8127]" />
                            <span>Watch Property Tour</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        );
      })()}

      {/* Why Choose Tumkur Realtors (Trust Pillars) */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 flex flex-col gap-8">
        <div className="flex flex-col gap-2 max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#AC2A5E]">
            The Advisory Standard
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1C1A] tracking-tight">
            Your Property Journey, Our Responsibility.
          </h2>
          <p className="text-sm sm:text-base text-[#45474B]">
            We believe real estate transactions should be transparent, informed, and hassle-free with zero speculation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {trustPillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="p-5 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex items-start gap-4"
              >
                <div className="w-10 h-10 rounded-lg bg-[#FFFFFF] border border-[#E4E2DF] flex items-center justify-center text-[#AC2A5E] shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-display text-base font-bold text-[#1B1C1A]">{pillar.title}</h3>
                  <p className="text-xs sm:text-sm text-[#45474B] leading-relaxed">{pillar.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Founder Spotlight: Srinivas Murthy B H */}
      <section
        id="founder-spotlight"
        aria-labelledby="founder-spotlight-heading"
        className="w-full bg-[#FFFFFF] border-t border-[#E4E2DF] py-16 lg:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left Column: Enhanced Founder Portrait & Identity */}
            <div className="lg:col-span-5 flex flex-col gap-5 lg:sticky lg:top-24">
              <div className="relative rounded-2xl bg-[#F5F3F0] border border-[#E4E2DF] p-2.5 sm:p-3 overflow-hidden group">
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#EFEEEB]">
                  <ImageWithFallback
                    src={IMAGE_ASSETS.founderPortrait}
                    fallbackSrc="/assets/aistudio/PP_Size_65f1ff73.Jpg"
                    alt="Srinivas Murthy B H, Founder of Tumkur Realtors"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0F1115]/25 via-transparent to-transparent" />
                </div>
              </div>

              <div className="flex flex-col gap-1.5 px-1">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0F1115] tracking-tight">
                    Srinivas Murthy B H
                  </h3>
                  <BrandMark className="w-6 h-6 shrink-0" />
                </div>
                <p className="font-display text-xs font-bold uppercase tracking-[0.16em] text-[#AC2A5E]">
                  Founder – Tumkur Realtors
                </p>
                <p className="text-sm font-medium text-[#45474B] pt-1 leading-relaxed">
                  &ldquo;Local Understanding. Real Estate Insights. Trusted Guidance.&rdquo;
                </p>
              </div>
            </div>

            {/* Right Column: Editorial Founder Message & Investment Perspective */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="flex flex-col gap-3 border-b border-[#E4E2DF] pb-6">
                <div className="inline-flex items-center gap-2.5">
                  <span className="inline-block w-7 h-0.5 bg-[#FC8127]" aria-hidden="true" />
                  <span className="font-display text-xs font-bold uppercase tracking-[0.18em] text-[#AC2A5E]">
                    A MESSAGE FROM OUR FOUNDER
                  </span>
                </div>
                <h2
                  id="founder-spotlight-heading"
                  className="font-display text-3xl sm:text-4xl font-bold text-[#0F1115] tracking-tight [text-wrap:balance]"
                >
                  WHY TUMKUR? <span className="text-[#AC2A5E]">WHY NOW?</span>
                </h2>
              </div>

              <div className="flex flex-col gap-4 text-[15px] sm:text-base text-[#1B1C1A]/85 leading-[1.75] max-w-2xl">
                <p>
                  Tumkur is more than just a growing city. It is a region with enormous potential, strategic connectivity, a strong agricultural foundation and promising opportunities across multiple real estate segments.
                </p>
                <p>
                  Its proximity to Bengaluru, connectivity through major highways and the development of industrial and infrastructure corridors make Tumkur an interesting destination for long-term property investors.
                </p>
                <p>
                  Whether you are considering agricultural land, residential property or industrial investments, Tumkur offers opportunities worth exploring.
                </p>
                <p>
                  But investing in real estate is not just about buying land. It is about understanding the location, evaluating the property&rsquo;s potential, verifying its documentation and making an informed decision.
                </p>
                <p>
                  At Tumkur Realtors, our commitment is to help you identify the right opportunities with transparent information and honest guidance.
                </p>
                <p className="font-semibold text-[#0F1115] pt-1">
                  I believe that the right property decision begins with the right knowledge.
                </p>
              </div>

              {/* Closing Signature & Ethos */}
              <div className="mt-2 pt-6 border-t border-[#E4E2DF] flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                <div className="flex flex-col gap-1">
                  <span className="font-display text-lg font-bold text-[#0F1115] tracking-tight">
                    Srinivas Murthy B H
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#45474B]">
                    Founder, Tumkur Realtors
                  </span>
                  <p className="text-xs sm:text-sm font-medium text-[#AC2A5E] pt-1.5">
                    &ldquo;Your Property. Your Investment. Our Responsibility.&rdquo;
                  </p>
                </div>

                <a
                  href="#featured-properties"
                  onClick={() => {
                    setActiveTab('all');
                  }}
                  className="h-12 px-6 rounded-lg bg-[#0F1115] hover:bg-[#AC2A5E] text-white font-display text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2.5 transition-colors duration-200 whitespace-nowrap shrink-0 self-start sm:self-auto"
                >
                  <span>EXPLORE TUMKUR PROPERTIES</span>
                  <ArrowRight className="w-4 h-4 text-[#FC8127]" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Private Property Seller Consultation Card */}
      <section id="seller-desk" className="w-full bg-[#0F1115] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 flex flex-col gap-3">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#FC8127]">
              Confidential Property Placement
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Private Property Seller Consultation
            </h2>
            <p className="text-sm sm:text-base text-white/75 leading-relaxed max-w-lg">
              Connect directly with qualified institutional buyers, family offices, and industrial developers without noisy public listings.
            </p>
            <div className="pt-2 flex flex-wrap gap-6 text-xs text-white/70">
              <span>500+ Verified Buyers</span>
              <span>·</span>
              <span>100% Discreet Mandate</span>
              <span>·</span>
              <span>Response within 2 Business Hours</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-[#181A22] rounded-xl p-6 border border-white/10 flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
                  <Lock className="w-4 h-4 text-[#FC8127]" />
                  <span>High-Discretion Mandate</span>
                </div>
                <span className="text-xs text-white/50">Tumakuru Desk</span>
              </div>

              {sellerSuccess ? (
                <div className="p-4 rounded-lg bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-sm flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>
                    Thank you. Your confidential appraisal mandate has been logged for our senior land consultant.
                  </span>
                </div>
              ) : (
                <form onSubmit={handleSellerSubmit} className="flex flex-col gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Owner / Representative Name *"
                    value={sellerName}
                    onChange={(e) => setSellerName(e.target.value)}
                    className="h-11 px-3.5 bg-[#232733] border border-white/10 rounded-lg text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-[#FC8127]"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Direct Mobile Number (+91) *"
                    value={sellerPhone}
                    onChange={(e) => setSellerPhone(e.target.value)}
                    className="h-11 px-3.5 bg-[#232733] border border-white/10 rounded-lg text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-[#FC8127]"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      required
                      value={sellerAssetType}
                      onChange={(e) => setSellerAssetType(e.target.value)}
                      className="h-11 px-3 bg-[#232733] border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-[#FC8127]"
                    >
                      <option value="" disabled>
                        Asset Type *
                      </option>
                      <option value="Agricultural Land">Agricultural Land</option>
                      <option value="Residential Plot / Villa">Residential Plot / Villa</option>
                      <option value="Industrial KIADB">Industrial KIADB</option>
                    </select>
                    <input
                      type="text"
                      required
                      placeholder="Location / Extent *"
                      value={sellerLocation}
                      onChange={(e) => setSellerLocation(e.target.value)}
                      className="h-11 px-3.5 bg-[#232733] border border-white/10 rounded-lg text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-[#FC8127]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sellerSubmitting}
                    className="h-12 mt-1 rounded-lg bg-[#AC2A5E] hover:bg-[#8C0B46] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{sellerSubmitting ? 'Submitting...' : 'Request Confidential Appraisal'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
