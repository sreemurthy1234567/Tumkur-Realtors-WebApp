import { useState, useMemo, useRef, useEffect, type FormEvent } from 'react';
import { MessageCircle, Search, X, MapPin, ArrowRight, Heart, Trash2 } from 'lucide-react';
import { BrandMark } from '../BrandMark.tsx';
import { ImageWithFallback } from '../ImageWithFallback.tsx';
import type { Property, PublicRoute, SiteContent } from '../../types/index.ts';

interface PublicHeaderProps {
  activeRoute: PublicRoute;
  onNavigate: (route: PublicRoute, sectionId?: string) => void;
  siteContent: SiteContent;
  properties: Property[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onOpenProperty: (property: Property, mode: 'details' | 'visit' | 'tour') => void;
  favoriteIds: string[];
  onToggleFavorite: (propertyId: string) => void;
  onClearFavorites: () => void;
}

export function matchesPropertyKeyword(property: Property, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const tokens = q.split(/\s+/).filter(Boolean);
  const haystack = [
    property.title,
    property.locationLabel,
    property.taluk,
    property.corridor,
    property.category,
    property.subCategory,
    property.code,
    property.surveyNo,
    property.legalBadge,
    ...property.highlights,
  ]
    .join(' ')
    .toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

export function PublicHeader({
  activeRoute,
  onNavigate,
  siteContent,
  properties,
  searchQuery,
  onSearchChange,
  onOpenProperty,
  favoriteIds,
  onToggleFavorite,
  onClearFavorites,
}: PublicHeaderProps) {
  const [focused, setFocused] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const favoritesContainerRef = useRef<HTMLDivElement>(null);

  const navItems: { label: string; route: PublicRoute }[] = [
    { label: 'Home', route: 'home' },
    { label: 'Agricultural', route: 'agricultural' },
    { label: 'Residential & Industrial', route: 'residential-industrial' },
    { label: 'Sell Property', route: 'sell' },
  ];

  const matchingProperties = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return properties
      .filter(
        (p) =>
          (p.status === 'published' || p.status === 'sold') &&
          matchesPropertyKeyword(p, searchQuery)
      )
      .sort((a, b) => (a.status === b.status ? 0 : a.status === 'published' ? -1 : 1))
      .slice(0, 5);
  }, [properties, searchQuery]);

  const totalMatches = useMemo(() => {
    if (!searchQuery.trim()) return 0;
    return properties.filter(
      (p) =>
        (p.status === 'published' || p.status === 'sold') &&
        matchesPropertyKeyword(p, searchQuery)
    ).length;
  }, [properties, searchQuery]);

  const favoriteProperties = useMemo(() => {
    const idSet = new Set(favoriteIds);
    return properties.filter((p) => idSet.has(p.id));
  }, [properties, favoriteIds]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setFocused(false);
      }
      if (
        favoritesContainerRef.current &&
        !favoritesContainerRef.current.contains(event.target as Node)
      ) {
        setFavoritesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmitSearch = (e: FormEvent) => {
    e.preventDefault();
    setFocused(false);
    if (activeRoute === 'home') {
      const el = document.getElementById('featured-properties');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (activeRoute === 'sell' || activeRoute === 'admin-login' || activeRoute === 'admin') {
      onNavigate('home', 'featured-properties');
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FBF9F6]/95 backdrop-blur-xl border-b border-[#E4E2DF]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#AC2A5E] rounded-md"
        >
          <BrandMark className="w-8 h-8 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-[#0F1115] whitespace-nowrap shrink-0">
            Tumkur Realtors
          </span>
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-4 xl:gap-5" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const isActive = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 pb-0.5 border-b-2 ${
                  isActive
                    ? 'text-[#0F1115] border-[#AC2A5E]'
                    : 'text-[#45474B] border-transparent hover:text-[#0F1115] hover:border-[#D6D4CE]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Keyword Search Bar + My Favorites + Primary WhatsApp Action */}
        <div className="flex items-center gap-2 flex-1 lg:flex-initial justify-end">
          <div ref={searchContainerRef} className="relative flex-1 lg:flex-initial max-w-[200px] sm:max-w-[230px] lg:w-44 xl:w-52">
            <form
              onSubmit={handleSubmitSearch}
              role="search"
              aria-label="Filter properties by location, taluk, or type"
              className="relative flex items-center w-full"
            >
              <Search className="w-3.5 h-3.5 text-[#76777B] absolute left-3 pointer-events-none shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => {
                  setFocused(true);
                  setFavoritesOpen(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setFocused(false);
                  }
                }}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setFocused(true);
                }}
                placeholder="Location, taluk, type..."
                aria-label="Search properties by location, taluk, or property type"
                className="w-full h-9 pl-8 pr-7 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-xs font-medium text-[#1B1C1A] placeholder:text-[#76777B] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F1115] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear keyword search"
                  className="absolute right-2 text-[#76777B] hover:text-[#1B1C1A] p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            {/* Live Keyword Match Dropdown */}
            {focused && searchQuery.trim().length > 0 && (
              <div className="absolute top-12 right-0 w-[calc(100vw-2rem)] sm:w-96 bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl shadow-2xl overflow-hidden z-50">
                <div className="px-4 py-2.5 bg-[#F5F3F0] border-b border-[#E4E2DF] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1B1C1A] tabular-nums">
                    {totalMatches} matching {totalMatches === 1 ? 'property' : 'properties'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      setFocused(false);
                    }}
                    className="text-[#AC2A5E] font-semibold hover:underline"
                  >
                    Clear
                  </button>
                </div>

                {matchingProperties.length === 0 ? (
                  <div className="p-5 text-center text-xs text-[#45474B]">
                    No verified properties found for "<strong className="text-[#1B1C1A]">{searchQuery}</strong>". Try "Gubbi", "Kyatsandra", "KIADB", or "Coconut".
                  </div>
                ) : (
                  <div className="divide-y divide-[#EFEEEB] max-h-80 overflow-y-auto">
                    {matchingProperties.map((prop) => (
                      <button
                        key={prop.id}
                        type="button"
                        onClick={() => {
                          setFocused(false);
                          onOpenProperty(prop, 'details');
                        }}
                        className="w-full p-3.5 text-left hover:bg-[#FBF9F6] transition-colors flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#AC2A5E] capitalize">
                            <span>{prop.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{prop.taluk}</span>
                            {prop.status === 'sold' && (
                              <span className="ml-1 px-1.5 py-0.5 rounded bg-[#AC2A5E] text-white text-[9px] font-bold uppercase tracking-wider">
                                SOLD
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-bold text-[#1B1C1A] truncate mt-0.5">
                            {prop.title}
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-[#76777B] mt-0.5 truncate">
                            <MapPin className="w-3 h-3 shrink-0 text-[#AC2A5E]" />
                            <span className="truncate">{prop.locationLabel}</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-bold text-[#1B1C1A] tabular-nums">
                            {prop.priceLabel}
                          </div>
                          <div className="text-[10px] text-[#76777B]">{prop.extentLabel}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {totalMatches > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFocused(false);
                      if (activeRoute === 'home') {
                        document
                          .getElementById('featured-properties')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      } else if (activeRoute === 'sell') {
                        onNavigate('home', 'featured-properties');
                      }
                    }}
                    className="w-full px-4 py-2.5 bg-[#0F1115] text-white text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#23262F] transition-colors"
                  >
                    <span>Apply Filter in Property Grid</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* My Favorites Section */}
          <div ref={favoritesContainerRef} className="relative shrink-0">
            <button
              type="button"
              aria-expanded={favoritesOpen}
              aria-label="My Favorites"
              onClick={() => {
                setFavoritesOpen((o) => !o);
                setFocused(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setFavoritesOpen(false);
              }}
              className={`h-9 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                favoritesOpen
                  ? 'bg-[#0F1115] text-white border-[#0F1115]'
                  : 'bg-[#FFFFFF] hover:bg-[#F5F3F0] text-[#1B1C1A] border-[#D6D4CE]'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 shrink-0 ${
                  favoriteProperties.length > 0
                    ? 'fill-[#E74680] text-[#E74680]'
                    : favoritesOpen
                      ? 'text-white'
                      : 'text-[#AC2A5E]'
                }`}
              />
              <span className="hidden md:inline">My Favorites</span>
              <span
                className={`tabular-nums text-[11px] font-bold ${
                  favoritesOpen ? 'text-[#FFB68B]' : 'text-[#AC2A5E]'
                }`}
              >
                ({favoriteProperties.length})
              </span>
            </button>

            {favoritesOpen && (
              <section
                aria-label="My Favorites"
                className="absolute top-12 right-0 w-[calc(100vw-2rem)] sm:w-96 bg-[#FFFFFF] border border-[#E4E2DF] rounded-xl shadow-2xl overflow-hidden z-50"
              >
                <div className="px-4 py-3 bg-[#F5F3F0] border-b border-[#E4E2DF] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Heart className="w-4 h-4 fill-[#E74680] text-[#E74680]" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#1B1C1A]">
                      My Favorites ({favoriteProperties.length})
                    </span>
                  </div>
                  {favoriteProperties.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearFavorites}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#AC2A5E] hover:underline"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear All</span>
                    </button>
                  )}
                </div>

                {favoriteProperties.length === 0 ? (
                  <div className="p-6 text-center flex flex-col items-center gap-2">
                    <Heart className="w-7 h-7 text-[#D6D4CE]" />
                    <p className="text-xs font-semibold text-[#1B1C1A]">
                      No saved properties yet
                    </p>
                    <p className="text-[11px] text-[#76777B] max-w-[240px]">
                      Click the heart icon on any property card to save it here for side-by-side comparison.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#EFEEEB] max-h-80 overflow-y-auto">
                    {favoriteProperties.map((prop) => (
                      <div
                        key={prop.id}
                        className="p-3 hover:bg-[#FBF9F6] transition-colors flex items-center gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setFavoritesOpen(false);
                            onOpenProperty(prop, 'details');
                          }}
                          className="flex items-center gap-3 min-w-0 flex-1 text-left"
                        >
                          <div className="relative w-14 h-12 rounded-lg overflow-hidden shrink-0 bg-[#EFEEEB]">
                            <ImageWithFallback
                              src={prop.imageUrl}
                              alt={prop.title}
                              className={`w-full h-full object-cover ${
                                prop.status === 'sold' ? 'blur-[2.5px] brightness-90 scale-105' : ''
                              }`}
                            />
                            {prop.status === 'sold' && (
                              <span className="absolute inset-0 bg-[#0F1115]/45 flex items-center justify-center text-[9px] font-display font-bold uppercase tracking-wider text-white">
                                SOLD
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#AC2A5E] capitalize">
                              <span className="truncate">
                                {prop.taluk} · {prop.extentLabel}
                              </span>
                              {prop.status === 'sold' && (
                                <span className="px-1.5 py-0.5 rounded bg-[#AC2A5E] text-white text-[9px] font-bold uppercase tracking-wider shrink-0">
                                  SOLD
                                </span>
                              )}
                            </div>
                            <div className="text-xs font-bold text-[#1B1C1A] truncate">
                              {prop.title}
                            </div>
                            <div className="text-xs font-semibold text-[#45474B] tabular-nums">
                              {prop.priceLabel}{' '}
                              <span className="text-[10px] font-normal text-[#76777B]">
                                {prop.priceUnit}
                              </span>
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(prop.id)}
                          aria-label={`Remove ${prop.title} from favorites`}
                          title="Remove from My Favorites"
                          className="p-1.5 rounded-lg hover:bg-[#EAE8E5] text-[#76777B] hover:text-[#AC2A5E] shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>

          <a
            href={`https://wa.me/${siteContent.whatsappNumber}?text=Hello%20Tumkur%20Realtors,%20I%20would%20like%20to%20consult%20regarding%20verified%20properties%20in%20Tumakuru.`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0F1115] hover:bg-[#252830] text-white text-xs font-semibold tracking-wide whitespace-nowrap shrink-0 transition-colors duration-150"
          >
            <MessageCircle className="w-4 h-4 text-[#25D366]" />
            <span>WhatsApp Desk</span>
          </a>
        </div>
      </div>
    </header>
  );
}
