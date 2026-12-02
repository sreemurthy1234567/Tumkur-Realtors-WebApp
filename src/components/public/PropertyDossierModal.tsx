import { useState, useEffect, useMemo, useRef, type FormEvent } from 'react';
import {
  X,
  MapPin,
  ShieldCheck,
  MessageCircle,
  Calendar,
  CheckCircle2,
  Heart,
  Scale,
  Youtube,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  UserCheck,
} from 'lucide-react';
import { ImageWithFallback } from '../ImageWithFallback.tsx';
import { ResponsiveYouTubePlayer } from '../ResponsiveYouTubePlayer.tsx';
import { parseYouTubeUrl } from '../../utils/youtube.ts';
import type { Property, PropertyCategory, SiteContent } from '../../types/index.ts';

interface PropertyDossierModalProps {
  property: Property | null;
  mode: 'details' | 'visit' | 'tour';
  onClose: () => void;
  siteContent: SiteContent;
  isFavorite?: boolean;
  onToggleFavorite?: (propertyId: string) => void;
  isCompared?: boolean;
  onToggleCompare?: (propertyId: string) => void;
  onExploreAvailable?: () => void;
  preferredCustomLocation?: string;
  onSubmitEnquiry: (payload: {
    name: string;
    phone: string;
    email?: string;
    buyerType: string;
    propertyId: string;
    propertyTitle: string;
    propertyCategory?: PropertyCategory;
    source: 'Web Form' | 'Site Visit';
    notes: string;
    preferredLocation?: string;
    preferredDate?: string;
  }) => Promise<void>;
}

export function PropertyDossierModal({
  property,
  mode,
  onClose,
  siteContent,
  isFavorite = false,
  onToggleFavorite,
  isCompared = false,
  onToggleCompare,
  onExploreAvailable,
  preferredCustomLocation = '',
  onSubmitEnquiry,
}: PropertyDossierModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-05');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [showVideoTour, setShowVideoTour] = useState(
    Boolean(property && property.status !== 'sold' && mode === 'tour')
  );
  const videoContainerRef = useRef<HTMLDivElement>(null);

  const youtube = useMemo(() => parseYouTubeUrl(property?.youtubeUrl), [property?.youtubeUrl]);
  const isSold = property?.status === 'sold';

  const galleryImages = useMemo(() => {
    if (!property) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    if (property.imageUrl) {
      seen.add(property.imageUrl);
      list.push(property.imageUrl);
    }
    if (Array.isArray(property.images)) {
      for (const img of property.images) {
        if (img && !seen.has(img)) {
          seen.add(img);
          list.push(img);
        }
      }
    }
    return list;
  }, [property]);

  useEffect(() => {
    setSubmitted(false);
    setError('');
    setActiveImageIdx(0);
    const shouldAutoOpenTour =
      property?.status !== 'sold' &&
      mode === 'tour' &&
      Boolean(parseYouTubeUrl(property?.youtubeUrl).isValid);
    setShowVideoTour(shouldAutoOpenTour);
    if (shouldAutoOpenTour) {
      setTimeout(() => {
        videoContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 80);
    }
  }, [property?.id, property?.status, property?.youtubeUrl, property?.imageUrl, mode]);

  if (!property) return null;

  const activePhoto = galleryImages[activeImageIdx] || property.imageUrl;
  const propertyLeadName = property.propertyLead || 'Shwetha';

  const handleToggleTour = () => {
    if (isSold) return;
    const next = !showVideoTour;
    setShowVideoTour(next);
    if (next) {
      setTimeout(() => {
        videoContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSold) return;
    setError('');
    if (name.trim().length < 2 || phone.trim().length < 8) {
      setError('Please enter your full name and a valid 10-digit mobile number.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitEnquiry({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        buyerType: mode === 'visit' ? 'Site Inspection Request' : 'Dossier Inquiry',
        propertyId: property.id,
        propertyTitle: `${property.title} (${property.code})`,
        propertyCategory: property.category,
        source: mode === 'visit' ? 'Site Visit' : 'Web Form',
        preferredLocation: preferredCustomLocation.trim() || undefined,
        notes:
          notes.trim() ||
          `Requested ${mode === 'visit' ? 'escorted site visit' : 'RTC & title documents'}.`,
        preferredDate: mode === 'visit' ? preferredDate : undefined,
      });
      setSubmitted(true);
    } catch {
      setError('Unable to submit right now. Please reach us directly on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1115]/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dossier-modal-title"
    >
      <div className="w-full max-w-2xl bg-[#FFFFFF] rounded-xl shadow-2xl overflow-hidden my-auto border border-[#E4E2DF]">
        {/* Header image + gallery switcher + title */}
        <div className="relative h-60 w-full bg-[#EFEEEB] overflow-hidden">
          <ImageWithFallback
            src={activePhoto}
            alt={property.title}
            className={`w-full h-full object-cover transition-all ${
              isSold ? 'blur-[5px] scale-105 brightness-90' : ''
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F1115]/90 via-[#0F1115]/35 to-transparent" />

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveImageIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length)
                }
                aria-label="Previous property photograph"
                className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-[#0F1115]/70 hover:bg-[#0F1115] text-white flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveImageIdx((i) => (i + 1) % galleryImages.length)}
                aria-label="Next property photograph"
                className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-[#0F1115]/70 hover:bg-[#0F1115] text-white flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <div className="absolute top-3 left-4 z-10 px-2.5 py-1 rounded bg-[#0F1115]/75 text-white text-[11px] font-semibold tabular-nums">
                Photo {activeImageIdx + 1} / {galleryImages.length}
              </div>
            </>
          )}

          {isSold && (
            <>
              <div
                className={`absolute ${
                  galleryImages.length > 1 ? 'top-11' : 'top-3'
                } left-4 z-10 px-3 py-1 rounded bg-[#AC2A5E] text-white text-[11px] font-display font-bold uppercase tracking-[0.18em] shadow-lg`}
              >
                PROPERTY SOLD
              </div>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="px-6 py-2 rounded-lg bg-[#0F1115]/85 border-2 border-white/80 text-white font-display text-2xl font-bold uppercase tracking-[0.28em] shadow-2xl -rotate-6">
                  SOLD
                </span>
              </div>
            </>
          )}

          <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
            {onToggleCompare && (
              <button
                type="button"
                onClick={() => onToggleCompare(property.id)}
                aria-label={isCompared ? 'Remove from comparison' : 'Add to comparison'}
                aria-pressed={isCompared}
                className={`h-10 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  isCompared
                    ? 'bg-[#FC8127] text-white'
                    : 'bg-[#0F1115]/70 hover:bg-[#0F1115] text-white'
                }`}
              >
                <Scale className="w-4 h-4" />
                <span>{isCompared ? 'Compared' : 'Compare'}</span>
              </button>
            )}
            {onToggleFavorite && (
              <button
                type="button"
                onClick={() => onToggleFavorite(property.id)}
                aria-label={isFavorite ? 'Remove from My Favorites' : 'Save to My Favorites'}
                aria-pressed={isFavorite}
                className="w-10 h-10 rounded-lg bg-[#0F1115]/70 hover:bg-[#0F1115] text-white flex items-center justify-center transition-colors"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isFavorite ? 'fill-[#E74680] text-[#E74680]' : 'text-white'
                  }`}
                />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="w-10 h-10 rounded-lg bg-[#0F1115]/70 hover:bg-[#0F1115] text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="absolute bottom-4 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-white">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#FFB68B] font-medium">
                <span>{property.code}</span>
                <span aria-hidden="true">·</span>
                <span>{property.surveyNo}</span>
                <span aria-hidden="true">·</span>
                <span>{property.legalBadge}</span>
              </div>
              <h2
                id="dossier-modal-title"
                className="font-display text-xl sm:text-2xl font-bold leading-snug mt-0.5"
              >
                {property.title}
              </h2>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <div className="font-display text-xl font-bold tabular-nums">
                {property.priceLabel}
              </div>
              <div className="text-xs text-white/75">{property.priceUnit}</div>
            </div>
          </div>
        </div>

        {/* Gallery Thumbnail Strip (when multiple photographs exist) */}
        {galleryImages.length > 1 && (
          <div className="px-6 pt-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {galleryImages.map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 border-2 transition-all ${
                  activeImageIdx === idx
                    ? 'border-[#FC8127] shadow-xs'
                    : 'border-transparent opacity-75 hover:opacity-100'
                }`}
              >
                <ImageWithFallback
                  src={imgUrl}
                  alt={`${property.title} view ${idx + 1}`}
                  className={`w-full h-full object-cover ${
                    isSold ? 'blur-[3px] brightness-90' : ''
                  }`}
                />
              </button>
            ))}
          </div>
        )}

        {/* Body (block flow avoids flex-shrink distortion on video/media) */}
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {isSold && (
            <div className="px-4 py-3 rounded-lg bg-[#FFF1F5] border border-[#AC2A5E]/30 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-[#AC2A5E] text-white text-[11px] font-display font-bold uppercase tracking-wider">
                  PROPERTY SOLD
                </span>
                <span className="text-xs font-semibold text-[#1B1C1A]">
                  Concluded Portfolio Reference
                  {property.soldDate ? ` · Sold ${property.soldDate}` : ''}
                </span>
              </div>
              <span className="text-[11px] font-medium text-[#76777B]">Read-Only Dossier</span>
            </div>
          )}

          {/* Location + Prominent TAKE A PROPERTY TOUR button near main photograph & highlights */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFEEEB]">
            <div className="flex flex-col gap-1.5 min-w-0">
              <div className="flex items-center gap-2 text-sm text-[#45474B]">
                <MapPin className="w-4 h-4 text-[#AC2A5E] shrink-0" />
                <span className="font-medium text-[#1B1C1A]">{property.locationLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{property.taluk} Taluk</span>
              </div>
              {property.highlights.length > 0 && (
                <p className="text-xs text-[#76777B] font-medium">
                  {property.highlights.slice(0, 4).join(' · ')}
                </p>
              )}
              <div className="inline-flex items-center gap-1.5 text-xs text-[#45474B] pt-0.5">
                <UserCheck className="w-3.5 h-3.5 text-[#128C7E] shrink-0" />
                <span>
                  Property Lead: <strong className="text-[#1B1C1A]">{propertyLeadName}</strong>
                </span>
              </div>
            </div>

            {youtube.isValid && youtube.embedUrl && (
              isSold ? (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Property Tour is disabled because this property has been sold"
                  className="h-11 px-5 rounded-lg bg-[#EAE8E5] text-[#76777B] border border-[#D6D4CE] font-display text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 opacity-60 cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <Youtube className="w-4 h-4 shrink-0" />
                  <span>TAKE A PROPERTY TOUR</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleToggleTour}
                  aria-expanded={showVideoTour}
                  className="h-11 px-5 rounded-lg bg-gradient-to-r from-[#AC2A5E] to-[#FC8127] hover:from-[#8C0B46] hover:to-[#E06A14] text-white font-display text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-sm transition-all whitespace-nowrap shrink-0"
                >
                  <Youtube className="w-4 h-4 shrink-0" />
                  <span>{showVideoTour ? 'Hide Property Tour' : 'TAKE A PROPERTY TOUR'}</span>
                </button>
              )
            )}
          </div>

          {/* Dedicated Embedded Video Player Section (only rendered for non-sold properties with valid YouTube URL) */}
          {!isSold && youtube.isValid && youtube.embedUrl && showVideoTour && (
            <div
              ref={videoContainerRef}
              className="w-full shrink-0 rounded-xl overflow-hidden border border-[#E4E2DF] bg-[#0F1115]"
            >
              <div className="px-4 py-2.5 flex items-center justify-between gap-3 border-b border-white/10 text-white">
                <div className="flex items-center gap-2 text-xs font-semibold min-w-0">
                  <Youtube className="w-4 h-4 text-[#FC8127] shrink-0" />
                  <span className="truncate">Official Video Walkthrough · {property.code}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {youtube.watchUrl && (
                    <a
                      href={youtube.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-semibold text-[#FFB68B] hover:text-white inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>YouTube</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowVideoTour(false)}
                    className="text-[11px] font-semibold text-white/70 hover:text-white"
                  >
                    Close Player
                  </button>
                </div>
              </div>
              <ResponsiveYouTubePlayer
                embedUrl={youtube.embedUrl}
                title={`Property Tour - ${property.title}`}
                videoKey={`${property.id}-${youtube.videoId}`}
                autoplay
              />
            </div>
          )}

          <p className="text-sm text-[#45474B] leading-relaxed">{property.description}</p>

          {/* Specs grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {property.specs.map((spec) => (
              <div key={spec.label} className="p-3 rounded-lg bg-[#F5F3F0] border border-[#E4E2DF]">
                <div className="text-[11px] uppercase tracking-wider text-[#76777B] font-semibold">
                  {spec.label}
                </div>
                <div className="text-sm font-semibold text-[#1B1C1A] mt-0.5 tabular-nums">
                  {spec.value}
                </div>
              </div>
            ))}
          </div>

          {/* Legal Verification Checks */}
          <div className="p-4 rounded-lg bg-[#F5F3F0] border border-[#E4E2DF] flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1B1C1A]">
              <ShieldCheck className="w-4 h-4 text-[#128C7E]" />
              <span>Verified Legal & Title Checklist</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#45474B]">
              {property.legalChecks.map((check) => (
                <div key={check} className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#128C7E] shrink-0" />
                  <span>{check}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Read-Only Sold Notice OR Direct Inquiry / Site Visit Form */}
          {isSold ? (
            <div className="p-6 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex flex-col items-start gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#AC2A5E]">
                  PROPERTY SOLD
                </span>
                <h3 className="font-display text-lg font-bold text-[#1B1C1A]">
                  This Property Has Been Sold!
                </h3>
                <p className="text-sm text-[#45474B] leading-relaxed">
                  This property is no longer available. You can explore our other available properties or contact Tumkur Realtors for similar property options.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (onExploreAvailable) {
                    onExploreAvailable();
                  } else {
                    onClose();
                  }
                }}
                className="h-11 px-6 rounded-lg bg-[#0F1115] hover:bg-[#AC2A5E] text-white font-display text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap"
              >
                EXPLORE AVAILABLE PROPERTIES
              </button>
            </div>
          ) : submitted ? (
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 flex flex-col gap-1">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <span>Advisory Request Logged Successfully</span>
              </div>
              <p className="text-xs text-emerald-800">
                Our Tumakuru property specialist will contact you at {phone} with verified RTC
                extracts and site visit coordination.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-3 pt-2 border-t border-[#E4E2DF]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#AC2A5E]">
                  {mode === 'visit'
                    ? 'Schedule Escorted Site Visit'
                    : 'Request Title Dossier & Callback'}
                </span>
                <span className="text-xs text-[#76777B]">100% Confidential</span>
              </div>

              {error && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Your Full Name *"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                />
                <input
                  type="tel"
                  required
                  placeholder="Mobile Number (+91) *"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                />
                <input
                  type="email"
                  placeholder="Email Address (optional)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                />
              </div>

              {mode === 'visit' && (
                <div className="flex items-center gap-3">
                  <label className="text-xs font-medium text-[#45474B] flex items-center gap-1.5 shrink-0">
                    <Calendar className="w-4 h-4 text-[#AC2A5E]" />
                    <span>Preferred Visit Date:</span>
                  </label>
                  <input
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                  />
                </div>
              )}

              {preferredCustomLocation.trim() && (
                <div className="px-3 py-2 rounded-lg bg-[#FFF5EE] border border-[#FC8127]/40 text-xs text-[#994600] font-semibold flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#FC8127] shrink-0" />
                  <span>Preferred Location / Region: {preferredCustomLocation.trim()}</span>
                </div>
              )}

              <input
                type="text"
                placeholder="Questions on survey boundaries, pricing, or documents (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
              />

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 h-11 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-60"
                >
                  {submitting
                    ? 'Submitting Request...'
                    : mode === 'visit'
                      ? 'Confirm Site Visit Request'
                      : 'Request Verified Documents'}
                </button>
                <a
                  href={`https://wa.me/${siteContent.whatsappNumber}?text=${encodeURIComponent(
                    `Hello Tumkur Realtors, I am interested in ${property.title} (${property.code}) in ${property.locationLabel}. Please share details.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 px-5 rounded-lg bg-[#128C7E] hover:bg-[#0E7468] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Direct</span>
                </a>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
