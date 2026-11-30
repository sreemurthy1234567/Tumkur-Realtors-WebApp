import { X, Scale, MapPin, Eye, MessageCircle, Plus, CheckCircle2 } from 'lucide-react';
import { ImageWithFallback } from '../ImageWithFallback.tsx';
import type { Property, SiteContent } from '../../types/index.ts';

interface PropertyComparisonModalProps {
  open: boolean;
  onClose: () => void;
  selectedProperties: Property[];
  allProperties: Property[];
  siteContent: SiteContent;
  onRemoveProperty: (propertyId: string) => void;
  onAddProperty: (propertyId: string) => void;
  onClearAll: () => void;
  onOpenDossier: (property: Property) => void;
}

export function PropertyComparisonModal({
  open,
  onClose,
  selectedProperties,
  allProperties,
  siteContent,
  onRemoveProperty,
  onAddProperty,
  onClearAll,
  onOpenDossier,
}: PropertyComparisonModalProps) {
  if (!open) return null;

  const selectedIds = new Set(selectedProperties.map((p) => p.id));
  const availableToAdd = allProperties.filter(
    (p) => p.status === 'published' && !selectedIds.has(p.id)
  );
  const emptySlotsCount = Math.max(0, 3 - selectedProperties.length);

  const getSpecValue = (prop: Property, keyword: string): string => {
    const match = prop.specs.find((s) =>
      s.label.toLowerCase().includes(keyword.toLowerCase())
    );
    return match?.value || '—';
  };

  const rows: {
    label: string;
    render: (prop: Property) => React.ReactNode;
  }[] = [
    {
      label: 'Availability',
      render: (p) =>
        p.status === 'sold' ? (
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#AC2A5E] text-white text-[10px] font-display font-bold uppercase tracking-wider">
            PROPERTY SOLD
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold uppercase tracking-wider">
            Available
          </span>
        ),
    },
    {
      label: 'Asking Price',
      render: (p) => (
        <div>
          <div className="font-display text-base font-bold text-[#1B1C1A] tabular-nums">
            {p.priceLabel}
          </div>
          <div className="text-[11px] text-[#76777B]">{p.priceUnit}</div>
        </div>
      ),
    },
    {
      label: 'Total Est. Outlay',
      render: (p) => (
        <div className="flex flex-col gap-0.5 tabular-nums">
          <span className="font-bold text-[#AC2A5E]">
            ₹{p.totalPriceCrores.toFixed(2)} Crore
          </span>
          <span className="text-[11px] text-[#45474B]">
            {p.negotiable ? 'Slightly Negotiable' : 'Fixed Price'}
          </span>
        </div>
      ),
    },
    {
      label: 'Land / Area Extent',
      render: (p) => (
        <span className="font-semibold text-[#1B1C1A] tabular-nums">{p.extentLabel}</span>
      ),
    },
    {
      label: 'Taluk',
      render: (p) => <span className="font-semibold text-[#1B1C1A]">{p.taluk}</span>,
    },
    {
      label: 'Location & Corridor',
      render: (p) => (
        <span className="inline-flex items-start gap-1 text-xs text-[#45474B]">
          <MapPin className="w-3.5 h-3.5 text-[#AC2A5E] shrink-0 mt-0.5" />
          <span>{p.locationLabel}</span>
        </span>
      ),
    },
    {
      label: 'Category & Type',
      render: (p) => (
        <div className="capitalize">
          <span className="font-semibold text-[#1B1C1A]">{p.category}</span>
          <span className="block text-[11px] text-[#76777B]">{p.subCategory}</span>
        </div>
      ),
    },
    {
      label: 'Legal Verification',
      render: (p) => (
        <div className="flex flex-col gap-1">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#128C7E]">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{p.legalBadge}</span>
          </span>
          <span className="text-[11px] text-[#76777B]">
            {p.surveyNo} · {p.legalChecks.slice(0, 2).join(', ')}
          </span>
        </div>
      ),
    },
    {
      label: 'Road Frontage',
      render: (p) => (
        <span className="text-xs text-[#1B1C1A]">
          {p.roadFrontage || getSpecValue(p, 'road')}
        </span>
      ),
    },
    {
      label: 'Water / Power Supply',
      render: (p) => {
        const specWater = getSpecValue(p, 'water');
        const specPower = getSpecValue(p, 'power');
        return (
          <span className="text-xs text-[#1B1C1A]">
            {p.waterSource || p.powerSupply || (specWater !== '—' ? specWater : specPower)}
          </span>
        );
      },
    },
    {
      label: 'Soil / Approval Profile',
      render: (p) => {
        const specSanction = getSpecValue(p, 'sanction');
        const specZone = getSpecValue(p, 'zone');
        return (
          <span className="text-xs text-[#1B1C1A]">
            {p.soilType || (specSanction !== '—' ? specSanction : specZone)}
          </span>
        );
      },
    },
    {
      label: 'Key Highlights',
      render: (p) => (
        <span className="text-xs text-[#45474B] leading-relaxed">
          {p.highlights.slice(0, 3).join(' · ')}
        </span>
      ),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1115]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
    >
      <div className="w-full max-w-5xl bg-[#FFFFFF] rounded-xl shadow-2xl border border-[#E4E2DF] overflow-hidden my-auto flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#F5F3F0] border-b border-[#E4E2DF] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-[#0F1115] text-white flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4 text-[#FC8127]" />
            </span>
            <div>
              <h2
                id="compare-modal-title"
                className="font-display text-lg font-bold text-[#1B1C1A]"
              >
                Side-by-Side Property Comparison
              </h2>
              <p className="text-xs text-[#45474B] tabular-nums">
                Comparing {selectedProperties.length} of 3 maximum properties across Tumakuru
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedProperties.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] hover:bg-[#EAE8E5] text-xs font-semibold text-[#1B1C1A]"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison modal"
              className="w-9 h-9 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] hover:bg-[#EAE8E5] text-[#1B1C1A] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Comparison Table Body */}
        <div className="overflow-auto flex-1 p-5">
          {selectedProperties.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center gap-3">
              <Scale className="w-8 h-8 text-[#D6D4CE]" />
              <p className="text-sm font-semibold text-[#1B1C1A]">
                No properties selected for comparison yet.
              </p>
              <p className="text-xs text-[#45474B] max-w-sm">
                Select up to 3 listings using the Compare button on property cards, or pick one below to get started.
              </p>
              {availableToAdd.length > 0 && (
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) onAddProperty(e.target.value);
                  }}
                  className="mt-2 h-10 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-xs font-medium text-[#1B1C1A]"
                >
                  <option value="" disabled>
                    + Select a property to compare...
                  </option>
                  {availableToAdd.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.title} ({p.priceLabel})
                    </option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <div className="min-w-[680px]">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="align-top">
                    <th className="w-44 p-3 text-[11px] font-bold uppercase tracking-wider text-[#76777B] border-b border-[#E4E2DF]">
                      Attribute
                    </th>
                    {selectedProperties.map((prop) => {
                      const isSold = prop.status === 'sold';
                      return (
                      <th
                        key={prop.id}
                        className="p-3 border-b border-[#E4E2DF] w-[26%] font-normal"
                      >
                        <div className="flex flex-col gap-2.5">
                          <div className="relative aspect-video rounded-lg overflow-hidden bg-[#EFEEEB]">
                            <ImageWithFallback
                              src={prop.imageUrl}
                              alt={prop.title}
                              className={`w-full h-full object-cover ${
                                isSold ? 'blur-[4px] scale-105 brightness-90' : ''
                              }`}
                            />
                            {isSold && (
                              <div className="absolute inset-0 bg-[#0F1115]/35 flex items-center justify-center pointer-events-none">
                                <span className="px-3 py-1 rounded bg-[#0F1115]/85 border border-white/80 text-white font-display text-xs font-bold uppercase tracking-[0.2em] -rotate-6">
                                  SOLD
                                </span>
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => onRemoveProperty(prop.id)}
                              aria-label={`Remove ${prop.title} from comparison`}
                              className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full bg-[#0F1115]/75 hover:bg-[#0F1115] text-white flex items-center justify-center"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div>
                            <div className="text-[11px] font-mono font-bold text-[#AC2A5E]">
                              {prop.code}
                            </div>
                            <div className="font-display text-sm font-bold text-[#1B1C1A] leading-snug line-clamp-2 mt-0.5">
                              {prop.title}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenDossier(prop);
                              }}
                              className="flex-1 h-8 rounded-md bg-[#0F1115] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{isSold ? 'Sold Reference' : 'Dossier'}</span>
                            </button>
                            {isSold ? (
                              <button
                                type="button"
                                disabled
                                aria-disabled="true"
                                title="Enquiries disabled — Property Sold"
                                className="h-8 px-2.5 rounded-md bg-[#EAE8E5] text-[#76777B] border border-[#D6D4CE] text-[11px] font-semibold inline-flex items-center justify-center opacity-55 cursor-not-allowed"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <a
                                href={`https://wa.me/${siteContent.whatsappNumber}?text=${encodeURIComponent(
                                  `Hello Tumkur Realtors, I am comparing ${prop.title} (${prop.code}). Please share details.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-8 px-2.5 rounded-md bg-[#128C7E] text-white text-[11px] font-semibold inline-flex items-center justify-center"
                                title="Inquire on WhatsApp"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      </th>
                      );
                    })}

                    {Array.from({ length: emptySlotsCount }).map((_, idx) => (
                      <th
                        key={`empty-${idx}`}
                        className="p-3 border-b border-[#E4E2DF] w-[26%] font-normal align-middle"
                      >
                        <div className="h-44 rounded-lg border border-dashed border-[#D6D4CE] bg-[#FBF9F6] p-3 flex flex-col items-center justify-center text-center gap-2">
                          <Plus className="w-5 h-5 text-[#76777B]" />
                          <span className="text-xs font-semibold text-[#45474B]">
                            Add Property ({selectedProperties.length + idx + 1}/3)
                          </span>
                          {availableToAdd.length > 0 && (
                            <select
                              defaultValue=""
                              onChange={(e) => {
                                if (e.target.value) onAddProperty(e.target.value);
                              }}
                              className="w-full h-9 px-2 rounded-md bg-[#FFFFFF] border border-[#D6D4CE] text-[11px] text-[#1B1C1A]"
                            >
                              <option value="" disabled>
                                Choose listing...
                              </option>
                              {availableToAdd.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.code} · {p.taluk} · {p.priceLabel}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEEEB]">
                  {rows.map((row, rowIdx) => (
                    <tr
                      key={row.label}
                      className={rowIdx % 2 === 1 ? 'bg-[#FBF9F6]' : 'bg-[#FFFFFF]'}
                    >
                      <td className="p-3 text-xs font-semibold text-[#45474B] align-top">
                        {row.label}
                      </td>
                      {selectedProperties.map((prop) => (
                        <td key={prop.id} className="p-3 text-xs align-top">
                          {row.render(prop)}
                        </td>
                      ))}
                      {Array.from({ length: emptySlotsCount }).map((_, idx) => (
                        <td
                          key={`empty-cell-${idx}`}
                          className="p-3 text-xs text-[#C6C6CB] align-top"
                        >
                          —
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
