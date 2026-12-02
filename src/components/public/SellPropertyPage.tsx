import { useState, type FormEvent } from 'react';
import {
  ShieldCheck,
  Trees,
  Building2,
  Factory,
  UploadCloud,
  ArrowRight,
  CheckCircle2,
  Phone,
  X,
  Loader2,
} from 'lucide-react';
import { uploadSellerPropertyImage } from '../../utils/imageUpload.ts';
import { ImageWithFallback } from '../ImageWithFallback.tsx';
import type { SiteContent } from '../../types/index.ts';

interface SellPropertyPageProps {
  siteContent: SiteContent;
  onSubmitSeller: (payload: {
    submissionId?: string;
    ownerName: string;
    mobile: string;
    whatsapp: string;
    email?: string;
    category: string;
    taluk: string;
    village: string;
    extent: string;
    expectedPrice: string;
    negotiable: boolean;
    description?: string;
    highlights: string[];
    notes: string;
    photoUrls?: string[];
  }) => Promise<{ referenceCode: string }>;
}

const HIGHLIGHT_OPTIONS = [
  'RTC / Clear Pahani',
  'TUDA Approved',
  'Active Borewell / Water',
  'KIADB / Industrial Zone',
  'Single Owner / Clear Title',
  'Tar Road Facade',
];

export function SellPropertyPage({ siteContent, onSubmitSeller }: SellPropertyPageProps) {
  const [submissionId, setSubmissionId] = useState(
    () => `SELL-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`
  );
  const [ownerName, setOwnerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('agri');
  const [taluk, setTaluk] = useState('');
  const [village, setVillage] = useState('');
  const [extent, setExtent] = useState('');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [negotiable, setNegotiable] = useState(true);
  const [description, setDescription] = useState('');
  const [highlights, setHighlights] = useState<string[]>([
    'RTC / Clear Pahani',
    'Single Owner / Clear Title',
  ]);
  const [notes, setNotes] = useState('');
  const [uploadedPhotos, setUploadedPhotos] = useState<{ url: string; filename: string }[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [referenceCode, setReferenceCode] = useState<string | null>(null);

  const toggleHighlight = (h: string) => {
    setHighlights((prev) => (prev.includes(h) ? prev.filter((item) => item !== h) : [...prev, h]));
  };

  const handlePhotoFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadError('');
    setUploadingPhotos(true);
    try {
      const selected = Array.from(files).slice(0, Math.max(0, 10 - uploadedPhotos.length));
      for (const file of selected) {
        const res = await uploadSellerPropertyImage(file, submissionId);
        setUploadedPhotos((prev) => [...prev, { url: res.url, filename: res.filename }]);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload selected photograph.'
      );
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!ownerName.trim() || mobile.trim().length < 10 || !taluk) {
      setError('Please enter your full legal name, 10-digit mobile number, and Taluk.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await onSubmitSeller({
        submissionId,
        ownerName: ownerName.trim(),
        mobile: mobile.trim(),
        whatsapp: whatsapp.trim(),
        email: email.trim() || undefined,
        category,
        taluk,
        village: village.trim(),
        extent: extent.trim(),
        expectedPrice: expectedPrice.trim(),
        negotiable,
        description: description.trim() || undefined,
        highlights,
        notes: notes.trim(),
        photoUrls: uploadedPhotos.map((p) => p.url),
      });
      setReferenceCode(res.referenceCode);
      setSubmissionId(`SELL-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`);
      setOwnerName('');
      setMobile('');
      setWhatsapp('');
      setEmail('');
      setVillage('');
      setExtent('');
      setExpectedPrice('');
      setDescription('');
      setNotes('');
      setUploadedPhotos([]);
    } catch {
      setError('Could not submit property mandate. Please call our direct desk.');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    {
      num: '01',
      title: 'Submit Details',
      desc: `Submit your property specifications through this confidential portal or call ${siteContent.phoneDisplay}.`,
    },
    {
      num: '02',
      title: 'Physical Verification & Legal Check',
      desc: 'Our Tumakuru revenue team verifies RTC/Pahani, survey boundaries, and encumbrance certificates.',
    },
    {
      num: '03',
      title: 'Targeted Buyer Matching',
      desc: 'We privately match your parcel with pre-vetted Bengaluru investors, industrialists, and family buyers.',
    },
    {
      num: '04',
      title: 'Transparent Registration',
      desc: 'Direct price finalization with landowner and end-to-end sub-registrar execution support.',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 flex flex-col gap-10">
      {/* Hero + Trust Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 flex flex-col gap-5">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#AC2A5E]">
            Seller Advisory Desk
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F1115] tracking-tight leading-tight [text-wrap:balance]">
            Looking to Sell Your Property in <span className="text-[#AC2A5E]">Tumakuru?</span>
          </h1>
          <p className="text-sm sm:text-base text-[#45474B] leading-relaxed">
            Let your property reach the right buyers. We help landowners showcase their assets discreetly, connect with genuine verified buyers, and achieve fair market valuation.
          </p>

          <div className="p-4 rounded-xl bg-[#EAE8E5] border border-[#D6D4CE] flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#AC2A5E] shrink-0 mt-0.5" />
            <div className="flex flex-col">
              <span className="font-semibold text-sm text-[#1B1C1A]">{siteContent.kannadaMotto}</span>
              <span className="text-xs text-[#45474B] mt-0.5">
                "Nimma Kanasina Aasti, Namma Javabdari" — Tumakuru's trusted real estate counsel.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3.5 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF]">
              <div className="font-display text-xl font-bold text-[#1B1C1A] tabular-nums">500+</div>
              <div className="text-[10px] uppercase tracking-wider text-[#45474B] font-semibold mt-1">
                Verified Buyers
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF]">
              <div className="font-display text-xl font-bold text-[#1B1C1A] tabular-nums">100%</div>
              <div className="text-[10px] uppercase tracking-wider text-[#45474B] font-semibold mt-1">
                Confidential
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF]">
              <div className="font-display text-xl font-bold text-[#1B1C1A]">Free</div>
              <div className="text-[10px] uppercase tracking-wider text-[#45474B] font-semibold mt-1">
                Valuation Guide
              </div>
            </div>
          </div>

          {/* 4 Steps Lifecycle */}
          <div className="pt-4 flex flex-col gap-3">
            <h2 className="font-display text-xl font-bold text-[#0F1115]">How It Works for Sellers</h2>
            <div className="flex flex-col gap-3">
              {steps.map((s) => (
                <div
                  key={s.num}
                  className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E4E2DF] flex items-start gap-3.5"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#EAE8E5] flex items-center justify-center font-display text-sm font-bold text-[#AC2A5E] shrink-0 tabular-nums">
                    {s.num}
                  </div>
                  <div className="flex flex-col">
                    <h3 className="text-sm font-bold text-[#1B1C1A]">{s.title}</h3>
                    <p className="text-xs text-[#45474B] mt-0.5 leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Confidential Property Listing Form */}
        <div className="lg:col-span-7">
          <div className="bg-[#FFFFFF] rounded-xl border border-[#E4E2DF] p-6 sm:p-8 shadow-sm flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-[#EFEEEB] pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#AC2A5E]">
                  Confidential Form
                </span>
                <h2 className="font-display text-2xl font-bold text-[#1B1C1A] mt-0.5">
                  List Property For Sale
                </h2>
              </div>
              <a
                href={`tel:${siteContent.phoneDisplay.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F1115] bg-[#F5F3F0] px-3 py-2 rounded-lg border border-[#E4E2DF]"
              >
                <Phone className="w-3.5 h-3.5 text-[#AC2A5E]" />
                <span className="tabular-nums">{siteContent.phoneDisplay}</span>
              </a>
            </div>

            {referenceCode && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex flex-col gap-1.5">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                  <span>Property Mandate Logged — Ref: {referenceCode}</span>
                </div>
                <p className="text-xs text-emerald-800">
                  Your submission is now queued in our Tumkur Realtors Admin Desk for confidential verification. No details are published publicly without your sign-off.
                </p>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-6">
              {/* 1. Owner Details */}
              <div className="flex flex-col gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#AC2A5E]">
                  1. Owner Details
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-[#45474B]">Full Legal Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Kumar Patel"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      className="h-11 px-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-[#45474B]">Email Address</label>
                    <input
                      type="email"
                      placeholder="e.g. owner@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-11 px-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-[#45474B]">Mobile Number *</label>
                    <div className="relative flex items-center">
                      <span className="absolute left-3 text-xs font-bold text-[#45474B]">+91</span>
                      <input
                        type="tel"
                        required
                        placeholder="9876543210"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        className="w-full h-11 pl-11 pr-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-[#45474B]">WhatsApp Number</label>
                    <div className="relative flex items-center">
                      <span className="absolute left-3 text-xs font-bold text-[#45474B]">+91</span>
                      <input
                        type="tel"
                        placeholder="7204711699"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        className="w-full h-11 pl-11 pr-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <hr className="border-[#EFEEEB]" />

              {/* 2. Category */}
              <div className="flex flex-col gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#AC2A5E]">
                  2. Category & Classification
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'agri', label: 'Agricultural Land', icon: Trees },
                    { id: 'res', label: 'Residential Plot / Villa', icon: Building2 },
                    { id: 'ind', label: 'Industrial / KIADB', icon: Factory },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = category === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCategory(opt.id)}
                        className={`p-3 rounded-lg border text-left flex items-center gap-2.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#AC2A5E] text-white border-[#AC2A5E]'
                            : 'bg-[#F5F3F0] text-[#1B1C1A] border-[#D6D4CE] hover:bg-[#EAE8E5]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <hr className="border-[#EFEEEB]" />

              {/* 3. Location */}
              <div className="flex flex-col gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#AC2A5E]">
                  3. Location & Taluk
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-[#45474B]">Select Taluk *</label>
                    <select
                      required
                      value={taluk}
                      onChange={(e) => setTaluk(e.target.value)}
                      className="h-11 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                    >
                      <option value="">-- Choose Taluk --</option>
                      <option value="Tumakuru">Tumakuru City / Rural</option>
                      <option value="Kunigal">Kunigal</option>
                      <option value="Gubbi">Gubbi</option>
                      <option value="Tiptur">Tiptur</option>
                      <option value="Koratagere">Koratagere</option>
                      <option value="Sira">Sira</option>
                      <option value="Pavagada">Pavagada</option>
                      <option value="Madhugiri">Madhugiri</option>
                      <option value="Turuvekere">Turuvekere</option>
                      <option value="Chikkanayakanahalli">Chikkanayakanahalli</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-[#45474B]">
                      Village / Area / Layout Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Vasanthanarasapura, Kyatsandra"
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      className="h-11 px-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                    />
                  </div>
                </div>
              </div>

              <hr className="border-[#EFEEEB]" />

              {/* 4. Extent, Price & Highlights */}
              <div className="flex flex-col gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#AC2A5E]">
                  4. Extent, Price & Documents
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-[#45474B]">Property Extent / Size *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 5 Acres 14 Guntas or 30x40 Sq.ft"
                      value={extent}
                      onChange={(e) => setExtent(e.target.value)}
                      className="h-11 px-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-[#45474B]">Expected Valuation (₹) *</label>
                    <div className="flex gap-2 items-center">
                      <input
                        type="text"
                        required
                        placeholder="e.g. 75 Lakhs"
                        value={expectedPrice}
                        onChange={(e) => setExpectedPrice(e.target.value)}
                        className="flex-1 h-11 px-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A]"
                      />
                      <label className="h-11 px-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] flex items-center gap-1.5 text-xs font-medium cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={negotiable}
                          onChange={(e) => setNegotiable(e.target.checked)}
                          className="accent-[#AC2A5E]"
                        />
                        <span>Negotiable</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  <label className="text-xs font-semibold text-[#45474B]">
                    Key Highlights & Legal Status
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {HIGHLIGHT_OPTIONS.map((opt) => {
                      const active = highlights.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => toggleHighlight(opt)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-[#FFDBC9] text-[#321200] border-[#F37A1F]'
                              : 'bg-[#F5F3F0] text-[#45474B] border-[#D6D4CE]'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-[#45474B]">Property Description</label>
                  <textarea
                    rows={3}
                    placeholder="Describe your property (crop/plantation details, road frontage, water source, zoning, or building specifications)..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="p-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                  />
                </div>

                {/* Upload Property Photographs */}
                <label className="mt-1 p-4 rounded-xl bg-[#F5F3F0] hover:bg-[#EAE8E5] border border-dashed border-[#C6C6CB] flex flex-col items-center justify-center gap-1 cursor-pointer text-center transition-colors">
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    disabled={uploadingPhotos}
                    onChange={(e) => {
                      handlePhotoFilesSelected(e.target.files);
                      e.target.value = '';
                    }}
                  />
                  {uploadingPhotos ? (
                    <Loader2 className="w-6 h-6 text-[#AC2A5E] animate-spin" />
                  ) : (
                    <UploadCloud className="w-6 h-6 text-[#AC2A5E]" />
                  )}
                  <span className="text-xs font-semibold text-[#1B1C1A]">
                    {uploadingPhotos
                      ? 'Optimizing and uploading property photographs...'
                      : uploadedPhotos.length > 0
                        ? `${uploadedPhotos.length} photograph(s) uploaded — Click to add more`
                        : 'Click to upload property photographs (Optional, up to 10)'}
                  </span>
                  <span className="text-[11px] text-[#76777B]">Supports JPG, JPEG, PNG, WEBP (Max 20MB each)</span>
                </label>

                {uploadError && (
                  <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    {uploadError}
                  </div>
                )}

                {uploadedPhotos.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                    {uploadedPhotos.map((photo, idx) => (
                      <div
                        key={`${photo.url}-${idx}`}
                        className="relative aspect-square rounded-lg overflow-hidden border border-[#D6D4CE] bg-[#F5F3F0]"
                      >
                        <ImageWithFallback
                          src={photo.url}
                          alt={photo.filename}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setUploadedPhotos((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remove ${photo.filename}`}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#0F1115]/80 text-white flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-[#45474B]">Additional Details</label>
                  <textarea
                    rows={2}
                    placeholder="Additional confidential details (tree count, borewell depth, preferred callback time)..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="p-3.5 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:border-[#0F1115]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || uploadingPhotos}
                className="w-full h-12 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-sm font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <span>
                  {uploadingPhotos
                    ? 'Uploading Photographs...'
                    : submitting
                      ? 'Submitting Mandate...'
                      : 'Submit Property For Sale'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <p className="text-[11px] text-center text-[#76777B]">
                Your details are 100% confidential. No public listing appears without owner approval.
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
