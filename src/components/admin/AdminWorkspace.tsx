import { useState } from 'react';
import {
  LayoutDashboard,
  Building,
  PlusSquare,
  FolderTree,
  Mail,
  Compass,
  FileEdit,
  Image,
  BarChart3,
  Users,
  SlidersHorizontal,
  LogOut,
  Search,
  MessageCircle,
  ExternalLink,
  Plus,
  Menu,
  X,
  ShieldCheck,
  FileCheck2,
} from 'lucide-react';
import { BrandMark } from '../BrandMark.tsx';
import { AdminDashboard } from './AdminDashboard.tsx';
import { ManageProperties } from './ManageProperties.tsx';
import { AddEditProperty } from './AddEditProperty.tsx';
import {
  EnquiriesCrmView,
  BuyerMandatesView,
  PropertyCategoriesView,
  CmsEditorView,
  MediaLibraryView,
  AdminUsersView,
  SellerSubmissionsView,
} from './AdminCrmViews.tsx';
import type {
  AdminTab,
  AuthSession,
  Property,
  Enquiry,
  SellerSubmission,
  SellerSubmissionStatus,
  BuyerMandate,
  SiteContent,
  AdminUser,
  PropertyStatus,
  DeletedPropertyRecord,
  SystemBackupRecord,
  AuditLogRecord,
} from '../../types/index.ts';

interface AdminWorkspaceProps {
  session: AuthSession;
  properties: Property[];
  enquiries: Enquiry[];
  mandates: BuyerMandate[];
  siteContent: SiteContent;
  adminUsers: AdminUser[];
  sellerSubmissions?: SellerSubmission[];
  deletedProperties?: DeletedPropertyRecord[];
  backups?: SystemBackupRecord[];
  auditLogs?: AuditLogRecord[];
  onLogout: () => void;
  onViewPublicPortal: () => void;
  onPreviewProperty: (property: Property) => void;
  onCreateProperty: (payload: Partial<Property>) => Promise<void>;
  onUpdateProperty: (id: string, patch: Partial<Property>) => Promise<void>;
  onDeleteProperty: (id: string) => Promise<void>;
  onUpdateEnquiry: (id: string, patch: Partial<Enquiry>) => Promise<void>;
  onUpdateSellerSubmissionStatus?: (id: string, status: SellerSubmissionStatus) => Promise<void>;
  onApproveSellerSubmission?: (submission: SellerSubmission) => Promise<void>;
  onAddMandate: (payload: Omit<BuyerMandate, 'id'>) => Promise<void>;
  onSaveCms: (patch: Partial<SiteContent>) => Promise<void>;
  onCreateBackup?: () => Promise<void>;
  onRestoreDeletedProperty?: (record: DeletedPropertyRecord) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminWorkspace({
  session,
  properties,
  enquiries,
  mandates,
  siteContent,
  adminUsers,
  sellerSubmissions = [],
  deletedProperties = [],
  backups = [],
  auditLogs = [],
  onLogout,
  onViewPublicPortal,
  onPreviewProperty,
  onCreateProperty,
  onUpdateProperty,
  onDeleteProperty,
  onUpdateEnquiry,
  onUpdateSellerSubmissionStatus,
  onApproveSellerSubmission,
  onAddMandate,
  onSaveCms,
  onCreateBackup,
  onRestoreDeletedProperty,
  onNotify,
}: AdminWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const newLeadsCount = enquiries.filter(
    (e) => e.status === 'new' || e.status === 'callback'
  ).length;
  const pendingSellersCount = sellerSubmissions.filter(
    (s) => s.status === 'pending_review'
  ).length;

  const handleExportCsv = () => {
    const headers = [
      'Code',
      'SurveyNo',
      'Title',
      'Category',
      'SubCategory',
      'Taluk',
      'Extent',
      'PriceLabel',
      'OutlayCrores',
      'Status',
      'Views',
      'Leads',
    ];
    const escapeCell = (val: string | number) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = properties.map((p) =>
      [
        p.code,
        p.surveyNo,
        p.title,
        p.category,
        p.subCategory,
        p.taluk,
        p.extentLabel,
        p.priceLabel,
        p.totalPriceCrores,
        p.status,
        p.views,
        p.leadsCount,
      ]
        .map(escapeCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `tumkur-realtors-portfolio-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Portfolio inventory CSV exported.');
  };

  const handleDuplicateProperty = async (prop: Property) => {
    await onCreateProperty({
      ...prop,
      id: undefined,
      code: `${prop.code}-COPY`,
      title: `${prop.title} (Copy)`,
      status: 'draft',
      featured: false,
    });
    onNotify(`Duplicated ${prop.code} as Draft.`);
  };

  const handleTogglePublish = async (prop: Property) => {
    const nextStatus: PropertyStatus = prop.status === 'published' ? 'draft' : 'published';
    await onUpdateProperty(prop.id, { status: nextStatus });
    onNotify(`${prop.code} switched to ${nextStatus === 'published' ? 'Live' : 'Draft'}.`);
  };

  const handleSaveAddEdit = async (payload: Partial<Property>, publishStatus: PropertyStatus) => {
    if (editingProperty) {
      await onUpdateProperty(editingProperty.id, { ...payload, status: publishStatus });
      onNotify(
        `${editingProperty.code} ${
          publishStatus === 'published'
            ? 'published live'
            : publishStatus === 'sold'
              ? 'updated (Sold)'
              : 'saved as draft'
        }.`
      );
    } else {
      await onCreateProperty({ ...payload, status: publishStatus });
      onNotify(
        `New listing ${publishStatus === 'published' ? 'published to public portal' : 'saved as draft'}.`
      );
    }
    setEditingProperty(null);
    setActiveTab('manage-properties');
  };

  const navGroups: {
    group: string;
    items: { id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }[];
  }[] = [
    {
      group: 'Operations',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'manage-properties', label: 'Manage Properties', icon: Building },
        { id: 'add-property', label: 'Add New Property', icon: PlusSquare },
        { id: 'categories', label: 'Property Categories', icon: FolderTree },
      ],
    },
    {
      group: 'CRM & Leads',
      items: [
        {
          id: 'enquiries',
          label: 'Customer Enquiries',
          icon: Mail,
          badge: newLeadsCount > 0 ? newLeadsCount : undefined,
        },
        {
          id: 'seller-submissions',
          label: 'Seller Submissions',
          icon: FileCheck2,
          badge: pendingSellersCount > 0 ? pendingSellersCount : undefined,
        },
        { id: 'mandates', label: 'Buyer Requirements', icon: Compass },
      ],
    },
    {
      group: 'Content & Platform',
      items: [
        { id: 'cms-content', label: 'Website Content / CMS', icon: FileEdit },
        { id: 'media', label: 'Media Library', icon: Image },
        { id: 'seo', label: 'SEO Management', icon: BarChart3 },
        { id: 'users', label: 'Admin Users & Roles', icon: Users },
        { id: 'settings', label: 'Website Settings', icon: SlidersHorizontal },
      ],
    },
  ];

  const selectTab = (tab: AdminTab) => {
    if (tab !== 'add-property') {
      setEditingProperty(null);
    }
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between">
      <div className="flex flex-col">
        {/* Sidebar Header */}
        <div className="px-6 pt-6 pb-4 flex flex-col gap-2 border-b border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BrandMark className="w-9 h-9 shrink-0" />
              <div className="flex flex-col">
                <span className="font-display text-base font-bold text-white tracking-tight leading-none">
                  Tumkur Realtors
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#FC8127] mt-1">
                  CMS EXECUTIVE
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-white/70 hover:text-white p-1"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-xs text-[#9CA3AF] leading-relaxed">
            {siteContent.heroTagline}
          </p>
          <div className="pt-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#FFDBC9]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FC8127]" />
              <span>{session.user.role}</span>
            </span>
          </div>
        </div>

        {/* Navigation Groups */}
        <div className="px-4 py-4 flex flex-col gap-5">
          {navGroups.map((grp) => (
            <div key={grp.group} className="flex flex-col gap-1">
              <span className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-[#828489]">
                {grp.group}
              </span>
              <nav className="flex flex-col gap-0.5 mt-1" aria-label={grp.group}>
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTab(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-colors text-left ${
                        active
                          ? 'bg-[#FFFFFF] text-[#0F1115] font-semibold shadow-xs'
                          : 'text-[#C6C6CC] hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-[#AC2A5E]' : 'text-[#9CA3AF]'
                          }`}
                        />
                        <span>{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span className="px-2 py-0.5 rounded-md bg-[#FC8127] text-white text-[10px] font-bold tabular-nums">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Vault & Logout */}
      <div className="p-4 mx-4 mb-4 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-white truncate">{session.user.name}</div>
          <div className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            Encrypted Session
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          title="Sign Out"
          className="p-2 rounded-lg text-[#C6C6CC] hover:text-white hover:bg-white/10 transition-colors"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FBF9F6] text-[#1B1C1A]">
      {/* Fixed Left Desktop Sidebar */}
      <aside className="hidden lg:block fixed left-0 top-0 h-screen w-72 bg-[#1A1C20] z-40 overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-[#1A1C20] z-10 overflow-y-auto">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="lg:pl-72 flex flex-col min-h-screen">
        {/* Top Command Bar */}
        <header className="sticky top-0 z-30 h-16 bg-[#FBF9F6]/95 backdrop-blur-xl border-b border-[#E4E2DF] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-lg">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg bg-[#FFFFFF] border border-[#E4E2DF] text-[#1B1C1A]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative w-full">
              <Search className="w-4 h-4 text-[#76777B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && activeTab !== 'manage-properties') {
                    setActiveTab('manage-properties');
                  }
                }}
                placeholder="Search properties, ID, taluk, survey no..."
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-[#F5F3F0] border border-[#D6D4CE] text-sm text-[#1B1C1A] focus:outline-none focus:bg-[#FFFFFF]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={`https://wa.me/${siteContent.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E4E2DF] hover:bg-[#F5F3F0] text-xs font-semibold text-[#1B1C1A]"
            >
              <MessageCircle className="w-4 h-4 text-[#128C7E]" />
              <span>WhatsApp Desk</span>
            </a>

            <button
              type="button"
              onClick={onViewPublicPortal}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FFFFFF] border border-[#E4E2DF] hover:bg-[#F5F3F0] text-xs font-semibold text-[#1B1C1A]"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#AC2A5E]" />
              <span>Public Portal</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingProperty(null);
                setActiveTab('add-property');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-[#FC8127] to-[#E74680] text-white text-xs font-semibold shadow-xs hover:opacity-95"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Property</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              title="Log out"
              className="hidden xl:flex items-center gap-2 pl-2 text-left"
            >
              <div className="w-8 h-8 rounded-full bg-[#0F1115] text-white flex items-center justify-center text-xs font-bold">
                {session.user.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-[#1B1C1A] leading-tight">
                  {session.user.name}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-[#76777B]">
                  {session.user.role}
                </span>
              </div>
            </button>
          </div>
        </header>

        {/* Active Admin Module */}
        <main className="flex-1 p-4 sm:p-6">
          {activeTab === 'dashboard' && (
            <AdminDashboard
              userName={session.user.name}
              properties={properties}
              enquiries={enquiries}
              mandates={mandates}
              onNavigateTab={(tab) => selectTab(tab)}
              onEditProperty={(prop) => {
                setEditingProperty(prop);
                setActiveTab('add-property');
              }}
              onTogglePublish={handleTogglePublish}
              onViewPublic={onViewPublicPortal}
              onExportReport={handleExportCsv}
            />
          )}

          {activeTab === 'manage-properties' && (
            <ManageProperties
              properties={properties}
              userRole={session.user.role}
              authToken={session.token}
              globalSearch={globalSearch}
              onAddNew={() => {
                setEditingProperty(null);
                setActiveTab('add-property');
              }}
              onEditFull={(prop) => {
                setEditingProperty(prop);
                setActiveTab('add-property');
              }}
              onUpdateProperty={onUpdateProperty}
              onDuplicateProperty={handleDuplicateProperty}
              onDeleteProperty={onDeleteProperty}
              onExportCsv={handleExportCsv}
              onPreviewProperty={onPreviewProperty}
            />
          )}

          {activeTab === 'add-property' && (
            <AddEditProperty
              initialProperty={editingProperty}
              userRole={session.user.role}
              authToken={session.token}
              onSaveProperty={handleSaveAddEdit}
              onPreviewProperty={onPreviewProperty}
              onBackToManage={() => selectTab('manage-properties')}
              onBackToDashboard={() => selectTab('dashboard')}
            />
          )}

          {activeTab === 'categories' && (
            <PropertyCategoriesView
              properties={properties}
              onOpenManage={() => selectTab('manage-properties')}
            />
          )}

          {activeTab === 'enquiries' && (
            <EnquiriesCrmView enquiries={enquiries} onUpdateEnquiry={onUpdateEnquiry} />
          )}

          {activeTab === 'seller-submissions' && (
            <SellerSubmissionsView
              submissions={sellerSubmissions}
              onUpdateStatus={async (id, status) => {
                if (onUpdateSellerSubmissionStatus) {
                  await onUpdateSellerSubmissionStatus(id, status);
                }
              }}
              onApproveAsDraft={async (sub) => {
                if (onApproveSellerSubmission) {
                  await onApproveSellerSubmission(sub);
                  setActiveTab('manage-properties');
                }
              }}
            />
          )}

          {activeTab === 'mandates' && (
            <BuyerMandatesView
              mandates={mandates}
              properties={properties}
              onAddMandate={onAddMandate}
            />
          )}

          {(activeTab === 'cms-content' || activeTab === 'seo' || activeTab === 'settings') && (
            <CmsEditorView
              mode={activeTab}
              siteContent={siteContent}
              properties={properties}
              userRole={session.user.role}
              deletedProperties={deletedProperties}
              backups={backups}
              auditLogs={auditLogs}
              onUpdateProperty={onUpdateProperty}
              onSaveCms={async (patch) => {
                await onSaveCms(patch);
                onNotify('Portal settings published live.');
              }}
              onCreateBackup={onCreateBackup}
              onRestoreDeletedProperty={onRestoreDeletedProperty}
            />
          )}

          {activeTab === 'media' && <MediaLibraryView properties={properties} />}

          {activeTab === 'users' && <AdminUsersView adminUsers={adminUsers} />}
        </main>
      </div>
    </div>
  );
}
