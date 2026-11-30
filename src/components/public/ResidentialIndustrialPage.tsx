import { useState, useMemo, useEffect } from 'react';
import { Building2, Factory, MapPin, MessageCircle, Eye, TrendingUp, X, Heart, Scale, Youtube } from 'lucide-react';
import { ImageWithFallback } from '../ImageWithFallback.tsx';
import { matchesPropertyKeyword } from './PublicHeader.tsx';
import { parseYouTubeUrl } from '../../utils/youtube.ts';
import type { Property, SiteContent } from '../../types/index.ts';

interface ResidentialIndustrialPageProps {
  properties: Property[];
  siteContent: SiteContent;
  initialSegment?: 'residential' | 'industrial';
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

export function ResidentialIndustrialPage({
  properties,
  siteContent,
  initialSegment = 'residential',
  globalSearchQuery = '',
  onClearGlobalSearch,
  availabilityFilter = 'all',
  onAvailabilityFilterChange,
  favoriteIds = [],
  onToggleFavorite,
  compareIds = [],
  onToggleCompare,
  onOpenProperty,
}: ResidentialIndustrialPageProps) {
  const [segment, setSegment] = useState<'residential' | 'industrial'>(initialSegment);
  const [subFilter, setSubFilter] = useState<string>('all');
  const [sectorFilter, setSectorFilter] = useState<string>('all');

  useEffect(() => {
    setSegment(initialSegment);
    setSubFilter('all');
    setSectorFilter('all');
  }, [initialSegment]);

  const switchSegment = (next: 'residential' | 'industrial') => {
    setSegment(next);
    setSubFilter('all');
    setSectorFilter('all');
  };

  const segmentProperties = useMemo(
    () =>
      properties.filter(
        (p) => (p.status === 'published' || p.status === 'sold') && p.category === segment
      ),
    [properties, segment]
  );

  const baseFiltered = useMemo(() => {
    return segmentProperties.filter((p) => {
      if (subFilter !== 'all' && p.subCategory !== subFilter) return false;
      if (sectorFilter !== 'all') {
        const hay = `${p.locationLabel} ${p.taluk} ${p.corridor}`.toLowerCase();
        if (!hay.includes(sectorFilter.toLowerCase())) return false;
      }
      if (globalSearchQuery.trim() && !matchesPropertyKeyword(p, globalSearchQuery)) {
        return false;
      }
      return true;
    });
  }, [segmentProperties, subFilter, sectorFilter, globalSearchQuery]);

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

  const resiSubFilters = [
    'all',
    'Approved Layout Plots',
    'Independent Houses',
    'Luxury Duplex Villas',
  ];
  const indSubFilters = [
    'all',
    'KIADB Industrial Land',
    'Logistics / Warehouses',
    'Commercial Plots',
  ];

  const sectors =
    segment === 'residential'
      ? ['all', 'Kyatsandra', 'Shettihalli', 'Siddaganga', 'Kunigal']
      : ['all', 'Vasanthanarasapura', 'NH-48', 'Antharasanahalli'];

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-6">
      {/* Top Segment Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E4E2DF] pb-6">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#AC2A5E]">
            Prime Tumakuru Hub
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F1115] tracking-tight">
            {segment === 'residential'
              ? 'Residential Estates & TUDA Layouts'
              : 'Industrial & KIADB Logistics'}
          </h1>
          <p className="text-sm text-[#45474B]">
            Direct verification & TUDA / KIADB clearance across Tumakuru corridors.
          </p>
        </div>

        <div className="p-1 rounded-xl bg-[#EFEEEB] border border-[#E4E2DF] inline-flex items-center self-start">
          <button
            type="button"
            onClick={() => switchSegment('residential')}
            className={`px-4 py-2.5 rounded-lg inline-flex items-center gap-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              segment === 'residential'
                ? 'bg-[#0F1115] text-white'
                : 'text-[#45474B] hover:text-[#1B1C1A]'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Residential Estates</span>
          </button>
          <button
            type="button"
            onClick={() => switchSegment('industrial')}
            className={`px-4 py-2.5 rounded-lg inline-flex items-center gap-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              segment === 'industrial'
                ? 'bg-[#0F1115] text-white'
                : 'text-[#45474B] hover:text-[#1B1C1A]'
            }`}
          >
            <Factory className="w-4 h-4" />
            <span>Industrial & Logistics</span>
          </button>
        </div>
      </div>

      {/* CBIC Corridor Strategic Banner when Industrial is active */}
      {segment === 'industrial' && (
        <section className="p-6 rounded-xl bg-[#0F1115] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col gap-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FFB68B]">
              <TrendingUp className="w-4 h-4" />
              <span>Mega Growth Corridor · CBIC Tumakuru Node</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-white">
              Chennai–Bengaluru–Mumbai Industrial Hub
            </h2>
            <p className="text-sm text-white/75 leading-relaxed">
              Direct access to Japanese Industrial Township (JIT), national freight rail connectivity, and multi-lane NH-48 expressway logistics.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="p-3.5 rounded-lg bg-white/10 text-center">
              <div className="font-display text-lg font-bold text-[#FFB68B] tabular-nums">60 min</div>
              <div className="text-[11px] uppercase tracking-wider text-white/70 mt-0.5">
                BLR Airport
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-white/10 text-center">
              <div className="font-display text-lg font-bold text-[#FFB68B] tabular-nums">66 kV</div>
              <div className="text-[11px] uppercase tracking-wider text-white/70 mt-0.5">
                Grid Power
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-white/10 text-center">
              <div className="font-display text-lg font-bold text-[#FFB68B] tabular-nums">100%</div>
              <div className="text-[11px] uppercase tracking-wider text-white/70 mt-0.5">
                Clear Title
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Sub-category, Availability & Sector Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(segment === 'residential' ? resiSubFilters : indSubFilters).map((sf) => (
              <button
                key={sf}
                type="button"
                onClick={() => setSubFilter(sf)}
                className={`h-9 px-4 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  subFilter === sf
                    ? 'bg-[#0F1115] text-white'
                    : 'bg-[#F5F3F0] text-[#45474B] hover:bg-[#EAE8E5]'
                }`}
              >
                {sf === 'all' ? `All ${segment === 'residential' ? 'Residential' : 'Industrial'}` : sf}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Filter properties by availability"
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

        <div className="flex items-center gap-2 text-xs text-[#45474B] overflow-x-auto no-scrollbar">
          <span className="font-bold uppercase tracking-wider text-[#AC2A5E] shrink-0">
            {segment === 'residential' ? 'Sectors:' : 'Nodes:'}
          </span>
          {sectors.map((sec, idx) => (
            <span key={sec} className="inline-flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSectorFilter(sec)}
                className={`hover:text-[#0F1115] transition-colors ${
                  sectorFilter === sec ? 'font-bold text-[#0F1115] underline underline-offset-4' : ''
                }`}
              >
                {sec === 'all' ? 'All Locations' : sec}
              </button>
              {idx < sectors.length - 1 && <span aria-hidden="true">·</span>}
            </span>
          ))}
        </div>

        {globalSearchQuery.trim() && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#E4E2DF] text-xs">
            <span className="text-[#45474B]">
              Keyword filter: <strong className="text-[#1B1C1A]">"{globalSearchQuery}"</strong>
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums font-semibold text-[#AC2A5E]">{filtered.length} matching</span>
            </span>
            <button
              type="button"
              onClick={() => onClearGlobalSearch?.()}
              className="inline-flex items-center gap-1 font-semibold text-[#0F1115] hover:text-[#AC2A5E]"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear keyword</span>
            </button>
          </div>
        )}
      </div>

      {/* Property Cards */}
      {filtered.length === 0 ? (
        <div className="p-12 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] text-center flex flex-col items-center gap-2">
          <p className="font-semibold text-[#1B1C1A]">No properties match the selected sector, availability, or keyword filter.</p>
          <button
            type="button"
            onClick={() => {
              setSubFilter('all');
              setSectorFilter('all');
              onAvailabilityFilterChange?.('all');
              onClearGlobalSearch?.();
            }}
            className="mt-2 px-4 py-2 rounded-lg bg-[#0F1115] text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                <div className="relative h-52 overflow-hidden bg-[#EFEEEB]">
                  <ImageWithFallback
                    src={item.imageUrl}
                    alt={item.title}
                    className={`w-full h-full object-cover transition-transform duration-500 ${
                      isSold ? 'blur-[5px] scale-105 brightness-90' : 'group-hover:scale-105'
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0F1115]/85 via-black/20 to-transparent" />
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
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#FFB68B] font-semibold">
                        {item.subCategory}
                      </span>
                      <div className="font-display text-lg font-bold tabular-nums">
                        {item.priceLabel}{' '}
                        <span className="text-xs font-normal text-white/80">{item.priceUnit}</span>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-white/90">{item.legalBadge}</span>
                  </div>
                </div>

                <div className="p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-xs text-[#76777B] font-medium">
                    <span className="text-[#AC2A5E] font-semibold">{item.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.surveyNo}</span>
                  </div>

                  <h2 className="font-display text-lg font-bold text-[#1B1C1A] leading-snug">
                    {item.title}
                  </h2>

                  <p className="text-xs text-[#45474B] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#AC2A5E] shrink-0" />
                    <span>{item.locationLabel}</span>
                  </p>

                  <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-[#F5F3F0] text-xs">
                    {item.specs.slice(0, 4).map((spec) => (
                      <div key={spec.label} className="flex flex-col">
                        <span className="text-[10px] uppercase text-[#76777B]">{spec.label}</span>
                        <span className="font-semibold text-[#1B1C1A] tabular-nums">{spec.value}</span>
                      </div>
                    ))}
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
                <div className="grid grid-cols-2 gap-2.5">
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
                        `Hi Tumkur Realtors, I am interested in ${item.title} (${item.code}) at ${item.locationLabel}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-10 rounded-lg bg-[#128C7E] hover:bg-[#0E7468] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenProperty(item, 'details')}
                    className="h-10 rounded-lg bg-[#EFEEEB] hover:bg-[#E4E2DF] text-[#1B1C1A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    <span>{isSold ? 'Sold Reference' : 'View Details'}</span>
                  </button>
                </div>
              </div>
            </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
