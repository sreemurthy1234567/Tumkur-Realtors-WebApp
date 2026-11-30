import { useState, useMemo } from 'react';
import {
  Download,
  ExternalLink,
  PlusCircle,
  MessageCircle,
  ChevronRight,
  Edit3,
  CheckCircle2,
  Calendar,
  Compass,
  Mail,
} from 'lucide-react';
import { ImageWithFallback } from '../ImageWithFallback.tsx';
import type { Property, Enquiry, BuyerMandate, AdminTab } from '../../types/index.ts';

interface AdminDashboardProps {
  userName: string;
  properties: Property[];
  enquiries: Enquiry[];
  mandates: BuyerMandate[];
  onNavigateTab: (tab: AdminTab) => void;
  onEditProperty: (property: Property) => void;
  onTogglePublish: (property: Property) => void;
  onViewPublic: () => void;
  onExportReport: () => void;
}

export function AdminDashboard({
  userName,
  properties,
  enquiries,
  mandates,
  onNavigateTab,
  onEditProperty,
  onTogglePublish,
  onViewPublic,
  onExportReport,
}: AdminDashboardProps) {
  const [chartWindow, setChartWindow] = useState<'30d' | '90d' | 'year'>('30d');

  const stats = useMemo(() => {
    const total = properties.length;
    const agri = properties.filter((p) => p.category === 'agricultural').length;
    const resi = properties.filter((p) => p.category === 'residential').length;
    const ind = properties.filter((p) => p.category === 'industrial').length;
    const published = properties.filter((p) => p.status === 'published').length;
    const sold = properties.filter((p) => p.status === 'sold').length;
    const draft = properties.filter((p) => p.status === 'draft').length;
    const newLeads = enquiries.filter((e) => e.status === 'new' || e.status === 'callback').length;
    const scheduledVisits = enquiries.filter((e) => e.status === 'scheduled').length;
    const activePercent = total > 0 ? ((published / total) * 100).toFixed(1) : '0.0';
    return { total, agri, resi, ind, published, sold, draft, newLeads, scheduledVisits, activePercent };
  }, [properties, enquiries]);

  // Taluk distribution from live properties
  const talukDistribution = useMemo(() => {
    const counts: Record<string, number> = { Gubbi: 0, Tumakuru: 0, Kunigal: 0, Tiptur: 0 };
    properties.forEach((p) => {
      const t = p.taluk.toLowerCase();
      if (t.includes('gubbi')) counts.Gubbi += 1;
      else if (t.includes('kunigal')) counts.Kunigal += 1;
      else if (t.includes('tiptur')) counts.Tiptur += 1;
      else counts.Tumakuru += 1;
    });
    const total = Math.max(1, properties.length);
    return [
      { label: 'Gubbi Taluk', count: counts.Gubbi, pct: Math.round((counts.Gubbi / total) * 100), color: '#1A1C20' },
      { label: 'Tumakuru City / Sira', count: counts.Tumakuru, pct: Math.round((counts.Tumakuru / total) * 100), color: '#FC8127' },
      { label: 'Kunigal Corridor', count: counts.Kunigal, pct: Math.round((counts.Kunigal / total) * 100), color: '#753400' },
      { label: 'Tiptur Belt', count: counts.Tiptur, pct: Math.round((counts.Tiptur / total) * 100), color: '#E74680' },
    ];
  }, [properties]);

  const chartSeries = useMemo(() => {
    if (chartWindow === '30d') {
      return [
        { label: 'Nov', agri: 70, resi: 50, ind: 25 },
        { label: 'Dec', agri: 85, resi: 65, ind: 35 },
        { label: 'Jan', agri: 100, resi: 80, ind: 45 },
        { label: 'Feb', agri: 115, resi: 95, ind: 55 },
        { label: 'Mar', agri: 130, resi: 110, ind: 70 },
        { label: 'Apr', agri: 145, resi: 125, ind: 85 },
      ];
    }
    if (chartWindow === '90d') {
      return [
        { label: 'Q1', agri: 92, resi: 70, ind: 40 },
        { label: 'Q2', agri: 108, resi: 88, ind: 54 },
        { label: 'Q3', agri: 122, resi: 98, ind: 68 },
        { label: 'Q4', agri: 136, resi: 115, ind: 80 },
        { label: 'Q1*', agri: 142, resi: 120, ind: 86 },
        { label: 'Now', agri: 150, resi: 132, ind: 94 },
      ];
    }
    return [
      { label: '2021', agri: 55, resi: 38, ind: 18 },
      { label: '2022', agri: 78, resi: 58, ind: 30 },
      { label: '2023', agri: 96, resi: 74, ind: 48 },
      { label: '2024', agri: 118, resi: 96, ind: 66 },
      { label: '2025', agri: 138, resi: 118, ind: 82 },
      { label: '2026', agri: 152, resi: 134, ind: 96 },
    ];
  }, [chartWindow]);

  return (
    <div className="flex flex-col gap-6">
      {/* Top Architectural Welcome Banner */}
      <div className="rounded-xl bg-[#FFFFFF] border border-[#E4E2DF] p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="text-xs font-bold uppercase tracking-widest text-[#AC2A5E]">
            Executive Terminal · Live Public Portal Synced
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1B1C1A] tracking-tight">
            Welcome back, {userName}
          </h1>
          <p className="text-sm text-[#45474B] max-w-2xl">
            Tumakuru Real Estate operations console — overseeing plantation belts, TUDA layouts, and NH-48 KIADB industrial corridors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onExportReport}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#EFEEEB] hover:bg-[#E4E2DF] text-[#1B1C1A] text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV Report</span>
          </button>
          <button
            type="button"
            onClick={onViewPublic}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F5F3F0] hover:bg-[#EAE8E5] text-[#1B1C1A] text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4 text-[#AC2A5E]" />
            <span>View Public Portal</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('add-property')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F1115] hover:bg-[#23262F] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4 text-[#FC8127]" />
            <span>Add New Property</span>
          </button>
        </div>
      </div>

      {/* Primary 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E4E2DF] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#45474B] uppercase tracking-wider">
            <span>Total Portfolio Assets</span>
            <span className="text-[#994600]">+{Math.max(1, stats.draft)} recent</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-4xl font-bold text-[#1B1C1A] tabular-nums">
              {stats.total}
            </span>
            <span className="text-xs text-[#76777B]">Parcels</span>
          </div>
          <div className="text-xs text-[#45474B] bg-[#F5F3F0] px-3 py-1.5 rounded-lg tabular-nums">
            <strong className="text-[#1B1C1A]">{stats.agri}</strong> Agri ·{' '}
            <strong className="text-[#1B1C1A]">{stats.resi}</strong> Resi ·{' '}
            <strong className="text-[#1B1C1A]">{stats.ind}</strong> KIADB
          </div>
        </div>

        <div className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E4E2DF] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#45474B] uppercase tracking-wider">
            <span>Active Listings</span>
            <span className="text-[#128C7E]">Publicly Visible</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-4xl font-bold text-[#1B1C1A] tabular-nums">
              {stats.published}
            </span>
            <span className="text-xs font-semibold text-[#AC2A5E]">Live Online</span>
          </div>
          <p className="text-xs text-[#45474B] tabular-nums">
            {stats.activePercent}% of inventory actively listed on client portal
          </p>
        </div>

        <div className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E4E2DF] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#45474B] uppercase tracking-wider">
            <span>Sold / Concluded</span>
            <CheckCircle2 className="w-4 h-4 text-[#128C7E]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-4xl font-bold text-[#1B1C1A] tabular-nums">
              {stats.sold}
            </span>
            <span className="text-xs text-[#76777B]">Deals Closed</span>
          </div>
          <div className="bg-[#F5F3F0] px-3 py-1.5 rounded-lg flex items-center justify-between text-xs">
            <span className="text-[#45474B]">Facilitation Volume</span>
            <span className="font-bold text-[#AC2A5E] tabular-nums">₹18.4 Cr</span>
          </div>
        </div>

        <div className="p-5 rounded-xl bg-[#FFFFFF] border border-[#E4E2DF] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#45474B] uppercase tracking-wider">
            <span>Pending Legal Checks</span>
            <span className="text-[#B31B54]">Under Scrutiny</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-4xl font-bold text-[#1B1C1A] tabular-nums">
              {stats.draft}
            </span>
            <span className="text-xs text-[#76777B]">In Draft Review</span>
          </div>
          <p className="text-xs text-[#45474B]">
            RTC Title Verification & 11E Sketch audits queued for approval
          </p>
        </div>
      </div>

      {/* Secondary 3 Sub-Metrics Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('enquiries')}
          className="p-4 rounded-xl bg-[#F5F3F0] hover:bg-[#EAE8E5] border border-[#E4E2DF] flex items-center justify-between text-left transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#FFFFFF] border border-[#E4E2DF] flex items-center justify-center text-[#0F1115]">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider font-semibold text-[#45474B]">
                Customer Leads
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-display text-lg font-bold text-[#1B1C1A] tabular-nums">
                  {enquiries.length}
                </span>
                <span className="text-xs font-semibold text-[#AC2A5E] tabular-nums">
                  · {stats.newLeads} Action Needed
                </span>
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#76777B]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('enquiries')}
          className="p-4 rounded-xl bg-[#F5F3F0] hover:bg-[#EAE8E5] border border-[#E4E2DF] flex items-center justify-between text-left transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#FFFFFF] border border-[#E4E2DF] flex items-center justify-center text-[#AC2A5E]">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider font-semibold text-[#45474B]">
                Site Inspections
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-display text-lg font-bold text-[#1B1C1A] tabular-nums">
                  {Math.max(1, stats.scheduledVisits)} Scheduled
                </span>
                <span className="text-xs text-[#45474B]">· Gubbi & Kunigal</span>
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#76777B]" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('mandates')}
          className="p-4 rounded-xl bg-[#F5F3F0] hover:bg-[#EAE8E5] border border-[#E4E2DF] flex items-center justify-between text-left transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#FFFFFF] border border-[#E4E2DF] flex items-center justify-center text-[#994600]">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider font-semibold text-[#45474B]">
                Buyer Mandates
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-display text-lg font-bold text-[#1B1C1A] tabular-nums">
                  {mandates.length} Active
                </span>
                <span className="text-xs font-semibold text-[#994600]">· High Intent</span>
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#76777B]" />
        </button>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Grouped Inquiry Bar Chart (7 cols) */}
        <div className="lg:col-span-7 p-6 rounded-xl bg-[#FFFFFF] border border-[#E4E2DF] flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#AC2A5E]">
                Demand Analytics
              </span>
              <h2 className="font-display text-lg font-bold text-[#1B1C1A]">
                Inquiries & Portfolio Trajectory
              </h2>
            </div>
            <div className="inline-flex p-1 bg-[#F5F3F0] rounded-lg text-xs">
              {(
                [
                  { id: '30d', label: '30 Days' },
                  { id: '90d', label: '90 Days' },
                  { id: 'year', label: 'Year' },
                ] as const
              ).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setChartWindow(w.id)}
                  className={`px-3 py-1 rounded-md font-semibold transition-colors ${
                    chartWindow === w.id
                      ? 'bg-[#FFFFFF] text-[#1B1C1A] shadow-xs'
                      : 'text-[#45474B] hover:text-[#1B1C1A]'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#45474B]">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-[#1A1C20]" />
              <span>Farmlands & Estates</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-[#FC8127]" />
              <span>Residential Layouts</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-xs bg-[#AC2A5E]" />
              <span>KIADB Industrial</span>
            </div>
          </div>

          <div className="w-full pt-2">
            <svg className="w-full h-52 overflow-visible" viewBox="0 0 600 185" preserveAspectRatio="none">
              <line x1="0" y1="30" x2="600" y2="30" stroke="#EFEEEB" strokeDasharray="4 4" />
              <line x1="0" y1="80" x2="600" y2="80" stroke="#EFEEEB" strokeDasharray="4 4" />
              <line x1="0" y1="130" x2="600" y2="130" stroke="#EFEEEB" strokeDasharray="4 4" />
              <line x1="0" y1="175" x2="600" y2="175" stroke="#D6D4CE" />
              {chartSeries.map((pt, idx) => {
                const baseX = 35 + idx * 96;
                return (
                  <g key={pt.label}>
                    <rect x={baseX} y={175 - pt.agri} width="12" height={pt.agri} rx="2" fill="#1A1C20" />
                    <rect x={baseX + 15} y={175 - pt.resi} width="12" height={pt.resi} rx="2" fill="#FC8127" />
                    <rect x={baseX + 30} y={175 - pt.ind} width="12" height={pt.ind} rx="2" fill="#AC2A5E" />
                  </g>
                );
              })}
            </svg>
            <div className="grid grid-cols-6 text-center text-[11px] font-semibold text-[#45474B] pt-2">
              {chartSeries.map((pt) => (
                <span key={pt.label}>{pt.label}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Taluk Geographic Spread Donut (5 cols) */}
        <div className="lg:col-span-5 p-6 rounded-xl bg-[#FFFFFF] border border-[#E4E2DF] flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#AC2A5E]">
                Spatial Mapping
              </span>
              <h2 className="font-display text-lg font-bold text-[#1B1C1A]">
                Taluk Geographic Spread
              </h2>
            </div>
            <Compass className="w-5 h-5 text-[#76777B]" />
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 42 42">
                <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="#F5F3F0" strokeWidth="5" />
                {talukDistribution.reduce<{ offset: number; els: React.ReactNode[] }>(
                  (acc, item) => {
                    const el = (
                      <circle
                        key={item.label}
                        cx="21"
                        cy="21"
                        r="15.915"
                        fill="transparent"
                        stroke={item.color}
                        strokeDasharray={`${item.pct} ${100 - item.pct}`}
                        strokeDashoffset={-acc.offset}
                        strokeWidth="5"
                      />
                    );
                    acc.offset += item.pct;
                    acc.els.push(el);
                    return acc;
                  },
                  { offset: 0, els: [] }
                ).els}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-xl font-bold text-[#1B1C1A] tabular-nums">
                  {stats.total}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-[#76777B] font-semibold">
                  Assets
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full">
              {talukDistribution.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F5F3F0] text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-medium text-[#1B1C1A]">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="text-[#45474B]">{item.count}</span>
                    <span className="font-bold text-[#1B1C1A]">{item.pct}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="text-right">
            <button
              type="button"
              onClick={() => onNavigateTab('categories')}
              className="text-xs font-semibold text-[#AC2A5E] hover:underline inline-flex items-center gap-1"
            >
              <span>Detailed Zoning & Land Classification</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Operational Dual Column */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Recent Customer Enquiries (7 cols) */}
        <div className="xl:col-span-7 p-6 rounded-xl bg-[#FFFFFF] border border-[#E4E2DF] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#AC2A5E]">
                Live Website Intake
              </span>
              <h2 className="font-display text-lg font-bold text-[#1B1C1A]">
                Recent Customer Enquiries
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('enquiries')}
              className="text-xs font-semibold text-[#45474B] hover:text-[#1B1C1A] inline-flex items-center gap-1"
            >
              <span>View All ({enquiries.length})</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {enquiries.slice(0, 4).map((enq) => (
              <div
                key={enq.id}
                className="p-4 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-sm text-[#1B1C1A]">{enq.name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#AC2A5E] font-semibold uppercase text-[11px]">
                      {enq.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-xs text-[#45474B] tabular-nums">
                    {enq.phone} · {enq.buyerType}
                  </div>
                  <div className="text-xs text-[#1B1C1A] font-medium truncate mt-0.5">
                    {enq.propertyTitle}
                  </div>
                  <div className="text-[11px] text-[#76777B]">
                    {enq.source} · {enq.createdAt}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`https://wa.me/${enq.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FFFFFF] border border-[#D6D4CE] hover:bg-[#EAE8E5] text-xs font-semibold text-[#1B1C1A]"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#128C7E]" />
                    <span>WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('enquiries')}
                    className="px-3 py-1.5 rounded-lg bg-[#0F1115] text-white text-xs font-semibold"
                  >
                    Manage
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Inventory Quick Action (5 cols) */}
        <div className="xl:col-span-5 p-6 rounded-xl bg-[#FFFFFF] border border-[#E4E2DF] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#AC2A5E]">
                Catalog Health
              </span>
              <h2 className="font-display text-lg font-bold text-[#1B1C1A]">
                Live Inventory Quick Action
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('manage-properties')}
              className="text-xs font-semibold text-[#45474B] hover:text-[#1B1C1A] inline-flex items-center gap-1"
            >
              <span>Catalog CMS</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {properties.slice(0, 4).map((prop) => {
              const isLive = prop.status === 'published';
              return (
                <div
                  key={prop.id}
                  className="p-3 rounded-xl bg-[#F5F3F0] border border-[#E4E2DF] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ImageWithFallback
                      src={prop.imageUrl}
                      alt={prop.title}
                      className="w-14 h-14 rounded-lg object-cover shrink-0"
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-semibold text-[#1B1C1A] truncate">
                        {prop.title}
                      </span>
                      <span className="text-xs text-[#45474B] tabular-nums">
                        {prop.taluk} · <strong className="text-[#1B1C1A]">{prop.priceLabel}</strong>
                      </span>
                      <span className="text-[11px] text-[#AC2A5E] font-medium">
                        {prop.code} · {prop.legalBadge}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onTogglePublish(prop)}
                      disabled={prop.status === 'sold'}
                      title={prop.status === 'sold' ? 'Manage Sold properties inside Catalog CMS' : undefined}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider transition-colors ${
                        isLive
                          ? 'bg-[#128C7E] text-white'
                          : prop.status === 'sold'
                            ? 'bg-[#AC2A5E] text-white cursor-default'
                            : 'bg-[#E4E2DF] text-[#45474B]'
                      }`}
                    >
                      {isLive ? 'Available' : prop.status}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditProperty(prop)}
                      className="inline-flex items-center gap-1 text-xs text-[#45474B] hover:text-[#1B1C1A] font-medium"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
