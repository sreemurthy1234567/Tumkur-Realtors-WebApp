import { useState, useMemo } from 'react';
import { Search, SlidersHorizontal, MapPin, MessageCircle, Calendar, ShieldCheck, X, Heart, Scale, Youtube, Eye } from 'lucide-react';
import { ImageWithFallback } from '../ImageWithFallback.tsx';
import { matchesPropertyKeyword } from './PublicHeader.tsx';
import { parseYouTubeUrl } from '../../utils/youtube.ts';
import type { Property, SiteContent } from '../../types/index.ts';

interface AgriculturalPageProps {
  properties: Property[];
  siteContent: SiteContent;
  globalSearchQuery?: string;
  onClearGlobalSearch?: () => void;
  availabilityFilter?: 'all' | 'available' | 'sold';
  onAvailabilityFilterChange?: (next: 'all' | 'available' | 'sold') => void;
  favoriteIds?: string[];
  onToggleFavorite?: (propertyId: string) => void;
  compareIds?: string[];
  onToggleCompare?: (propertyId: string) => void;
  onOpenProperty: (property: Property, mode: 'details' | 'visit' | 'tour') => void;
}

export function AgriculturalPage({
  properties,
  siteContent,
  globalSearchQuery = '',
  onClearGlobalSearch,
  availabilityFilter = 'all',
  onAvailabilityFilterChange,
  favoriteIds = [],
  onToggleFavorite,
  compareIds = [],
  onToggleCompare,
  onOpenProperty,
}: AgriculturalPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [subCategory, setSubCategory] = useState<string>('all');
  const [talukFilter, setTalukFilter] = useState<string>('all');
  const [waterFilter, setWaterFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  const agriProperties = useMemo(
    () =>
      properties.filter(
        (p) => (p.status === 'published' || p.status === 'sold') && p.category === 'agricultural'
      ),
    [properties]
  );

  const baseFiltered = useMemo(() => {
    return agriProperties.filter((p) => {
      if (subCategory !== 'all' && p.subCategory !== subCategory) return false;
      if (talukFilter !== 'all' && p.taluk.toLowerCase() !== talukFilter.toLowerCase()) return false;
      if (waterFilter !== 'all' && !(p.waterSource || '').toLowerCase().includes(waterFilter.toLowerCase())) {
        return false;
      }
      if (globalSearchQuery.trim() && !matchesPropertyKeyword(p, globalSearchQuery)) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${p.title} ${p.taluk} ${p.locationLabel} ${p.description} ${p.subCategory}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [agriProperties, subCategory, talukFilter, waterFilter, searchQuery, globalSearchQuery]);

  const availabilityCounts = useMemo(() => {
    const available = baseFiltered.filter((p) => p.status === 'published').length;
    const sold = baseFiltered.filter((p) => p.status === 'sold').length;
    return { all: baseFiltered.length, available, sold };
  }, [baseFiltered]);

  const filtered = useMemo(() => {
    const list = baseFiltered.filter((p) => {
      if (availabilityFilter === 'available') return p.status === 'published';
      if (availabilityFilter === 'sold') return p.status === 'sold';
      return true;
    });
    return [...list].sort((a, b) => {
      if (a.status === b.status) return 0;
      if (a.status === 'published') return -1;
      if (b.status === 'published') return 1;
      return 0;
    });
  }, [baseFiltered, availabilityFilter]);

  const categories = [
    { id: 'all', label: 'All Farmlands', count: agriProperties.length },
    {
      id: 'Coconut & Areca',
      label: 'Coconut & Areca',
      count: agriProperties.filter((p) => p.subCategory === 'Coconut & Areca').length,
    },
    {
      id: 'Organic & Mango Orchards',
      label: 'Organic & Mango Orchards',
      count: agriProperties.filter((p) => p.subCategory === 'Organic & Mango Orchards').length,
    },
    {
      id: 'Farmhouse Retreats',
      label: 'Farmhouse Retreats',
      count: agriProperties.filter((p) => p.subCategory === 'Farmhouse Retreats').length,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E4E2DF] pb-6">
        <div className="flex flex-col gap-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#AC2A5E]">
            <span>Tumakuru Premier Farmlands</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{agriProperties.length} Verified Holdings</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F1115] tracking-tight">
            Plantations & Agricultural Holdings
          </h1>
          <p className="text-sm sm:text-base text-[#45474B] leading-relaxed">
            Curated coconut & areca plantations, fertile red soil estates, and signature countryside weekend retreats across Gubbi, Kunigal, and Tiptur.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex items-center gap-2.5 shrink-0">
          <ShieldCheck className="w-5 h-5 text-[#AC2A5E] shrink-0" />
          <div className="flex flex-col text-xs">
            <span className="font-semibold text-[#1B1C1A] italic">"{siteContent.kannadaMotto}"</span>
            <span className="text-[#45474B]">100% RTC & Legal Scrutiny Guaranteed</span>
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 bg-[#FFFFFF] rounded-lg border border-[#D6D4CE] px-3.5 h-11 flex items-center gap-2.5 focus-within:border-[#0F1115]">
            <Search className="w-4 h-4 text-[#76777B] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Taluk (Gubbi, Tiptur, Kunigal), crop type, or soil..."
              className="w-full bg-transparent text-sm text-[#1B1C1A] placeholder:text-[#76777B] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[#76777B] hover:text-[#1B1C1A]"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className={`h-11 px-4 rounded-lg border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
              showFilters || talukFilter !== 'all' || waterFilter !== 'all'
                ? 'bg-[#0F1115] text-white border-[#0F1115]'
                : 'bg-[#FFFFFF] text-[#1B1C1A] border-[#D6D4CE] hover:bg-[#F5F3F0]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Taluk & Water Filters</span>
          </button>
        </div>

        {/* Expandable Filter Panel */}
        {showFilters && (
          <div className="p-4 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#45474B]">Taluk Belt</label>
              <select
                value={talukFilter}
                onChange={(e) => setTalukFilter(e.target.value)}
                className="h-10 px-3 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
              >
                <option value="all">All Taluks</option>
                <option value="Gubbi">Gubbi</option>
                <option value="Kunigal">Kunigal</option>
                <option value="Tiptur">Tiptur</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-[#45474B]">Irrigation / Water Source</label>
              <select
                value={waterFilter}
                onChange={(e) => setWaterFilter(e.target.value)}
                className="h-10 px-3 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
              >
                <option value="all">Any Water Source</option>
                <option value="Borewell">Borewell</option>
                <option value="Canal">Canal / River</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setTalukFilter('all');
                setWaterFilter('all');
                setSubCategory('all');
                setSearchQuery('');
              }}
              className="h-10 px-4 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] text-xs font-semibold text-[#1B1C1A] hover:bg-[#EAE8E5]"
            >
              Reset All Filters
            </button>
          </div>
        )}

        {/* Subcategory Segmented Controls + Availability Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSubCategory(cat.id)}
                className={`h-9 px-4 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors ${
                  subCategory === cat.id
                    ? 'bg-[#0F1115] text-white'
                    : 'bg-[#F5F3F0] text-[#45474B] hover:bg-[#EAE8E5] hover:text-[#1B1C1A]'
                }`}
              >
                <span>{cat.label}</span>
                <span className="tabular-nums opacity-75">({cat.count})</span>
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Filter agricultural holdings by availability"
            className="inline-flex items-center gap-1 p-1 bg-[#FFFFFF] border border-[#E4E2DF] rounded-lg overflow-x-auto max-w-full"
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
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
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
        </div>
      </div>

      {/* Listings Grid */}
      {filtered.length === 0 ? (
        <div className="p-12 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] text-center flex flex-col items-center gap-2">
          <p className="font-semibold text-[#1B1C1A]">No agricultural holdings matched your filter criteria.</p>
          <button
            type="button"
            onClick={() => {
              setSubCategory('all');
              setTalukFilter('all');
              setWaterFilter('all');
              setSearchQuery('');
              onAvailabilityFilterChange?.('all');
              onClearGlobalSearch?.();
            }}
            className="mt-2 px-4 py-2 rounded-lg bg-[#0F1115] text-white text-xs font-semibold"
          >
            View All Farmlands
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((item) => {
            const isFav = favoriteIds.includes(item.id);
            const isCompared = compareIds.includes(item.id);
            const yt = parseYouTubeUrl(item.youtubeUrl);
            const isSold = item.status === 'sold';
            return (
            <article
              key={item.id}
              className={`rounded-xl border border-[#E4E2DF] overflow-hidden flex flex-col justify-between group transition-opacity ${
                isSold ? 'bg-[#F9F8F6] opacity-80 hover:opacity-95' : 'bg-[#FFFFFF]'
              }`}
            >
              <div>
                <div className="relative aspect-[16/9] overflow-hidden bg-[#EFEEEB]">
                  <ImageWithFallback
                    src={item.imageUrl}
                    alt={item.title}
                    className={`w-full h-full object-cover transition-transform duration-500 ${
                      isSold ? 'blur-[5px] scale-105 brightness-90' : 'group-hover:scale-105'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F1115]/90 via-[#0F1115]/25 to-transparent" />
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
                            onToggleCompare(item.id);
                          }}
                          aria-label={isCompared ? `Remove ${item.title} from comparison` : `Add ${item.title} to comparison`}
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
                            onToggleFavorite(item.id);
                          }}
                          aria-label={isFav ? `Remove ${item.title} from favorites` : `Save ${item.title} to favorites`}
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
                  <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between text-white">
                    <div>
                      <div className="flex items-center gap-1 text-xs text-[#F5F3F0]/90">
                        <MapPin className="w-3.5 h-3.5 text-[#F37A1F]" />
                        <span>{item.locationLabel}</span>
                      </div>
                      <div className="font-display text-2xl font-bold tracking-tight tabular-nums mt-0.5">
                        {item.priceLabel}{' '}
                        <span className="text-xs font-normal text-white/80">{item.priceUnit}</span>
                      </div>
                    </div>
                    {item.annualRevenue && (
                      <div className="text-right">
                        <span className="text-[10px] uppercase tracking-wider text-white/70 block">
                          Annual Yield
                        </span>
                        <span className="text-sm font-semibold text-[#FC8127] tabular-nums">
                          {item.annualRevenue}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-5 flex flex-col gap-3.5">
                  <div className="flex items-center gap-2 text-xs text-[#76777B] font-medium">
                    <span className="text-[#AC2A5E] font-semibold">{item.subCategory}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.extentLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.code}</span>
                  </div>

                  <h2 className="font-display text-xl font-bold text-[#0F1115] leading-snug">
                    {item.title}
                  </h2>

                  <p className="text-sm text-[#45474B] leading-relaxed">{item.description}</p>

                  <div className="grid grid-cols-3 divide-x divide-[#D6D4CE] bg-[#F5F3F0] py-2.5 px-2 rounded-lg text-center">
                    <div className="flex flex-col px-2">
                      <span className="text-[10px] uppercase text-[#76777B] font-semibold">
                        Water Supply
                      </span>
                      <span className="text-xs font-semibold text-[#0F1115] mt-0.5">
                        {item.waterSource || 'Borewell'}
                      </span>
                    </div>
                    <div className="flex flex-col px-2">
                      <span className="text-[10px] uppercase text-[#76777B] font-semibold">
                        Soil Profile
                      </span>
                      <span className="text-xs font-semibold text-[#0F1115] mt-0.5">
                        {item.soilType || 'Red Loam'}
                      </span>
                    </div>
                    <div className="flex flex-col px-2">
                      <span className="text-[10px] uppercase text-[#76777B] font-semibold">
                        Legal Status
                      </span>
                      <span className="text-xs font-semibold text-[#AC2A5E] mt-0.5">
                        {item.legalBadge}
                      </span>
                    </div>
                  </div>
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
                      onClick={() => onOpenProperty(item, 'tour')}
                      className="h-10 w-full rounded-lg bg-gradient-to-r from-[#AC2A5E] to-[#FC8127] hover:from-[#8C0B46] hover:to-[#E06A14] text-white font-display text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap"
                    >
                      <Youtube className="w-4 h-4 shrink-0" />
                      <span>TAKE A PROPERTY TOUR</span>
                    </button>
                  )
                )}
                {isSold ? (
                  <div className="flex flex-col gap-2">
                    <div className="grid grid-cols-2 gap-3">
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
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        title="Site visits disabled — Property Sold"
                        className="h-10 rounded-lg bg-[#EAE8E5] text-[#76777B] border border-[#D6D4CE] text-xs font-semibold inline-flex items-center justify-center gap-1.5 opacity-55 cursor-not-allowed"
                      >
                        <Calendar className="w-4 h-4" />
                        <span>Schedule Visit</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenProperty(item, 'details')}
                      className="h-10 w-full rounded-lg bg-[#EFEEEB] hover:bg-[#E4E2DF] text-[#1B1C1A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                      <span>View Sold Reference</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <a
                      href={`https://wa.me/${siteContent.whatsappNumber}?text=${encodeURIComponent(
                        `Hello Tumkur Realtors, I am interested in ${item.title} (${item.code}) in ${item.taluk} Taluk.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-10 rounded-lg bg-[#128C7E] hover:bg-[#0E7468] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onOpenProperty(item, 'visit')}
                      className="h-10 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Schedule Visit</span>
                    </button>
                  </div>
                )}
              </div>
            </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
