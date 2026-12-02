import { useState, useEffect, useCallback, useMemo } from 'react';
import { CheckCircle2, X, Scale, MessageCircle } from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, testConnection } from './lib/firebase.ts';
import {
  resolveFirebaseAdminSession,
  migrateLegacyDataIfNeeded,
  ensureDailyAutomaticBackup,
  subscribePublicPortal,
  subscribeAdminPortal,
  createPropertyInDb,
  updatePropertyInDb,
  deletePropertyWithVault,
  restoreDeletedPropertyFromVault,
  createPublicEnquiryInDb,
  createPublicSearchRequestInDb,
  createSellerSubmissionInDb,
  updateSellerSubmissionStatusInDb,
  approveSellerSubmissionAsDraftInDb,
  updateEnquiryInDb,
  addMandateInDb,
  saveSiteContentInDb,
  createSystemBackupSnapshot,
} from './lib/firestoreDb.ts';
import {
  INITIAL_PROPERTIES,
  INITIAL_SITE_CONTENT,
  INITIAL_ENQUIRIES,
  INITIAL_MANDATES,
  INITIAL_ADMIN_USERS,
} from './data/seedData.ts';
import { PublicHeader } from './components/public/PublicHeader.tsx';
import { PublicFooter } from './components/public/PublicFooter.tsx';
import { MobileBottomBar } from './components/public/MobileBottomBar.tsx';
import { PropertyDossierModal } from './components/public/PropertyDossierModal.tsx';
import { PropertyComparisonModal } from './components/public/PropertyComparisonModal.tsx';
import { HomePage } from './components/public/HomePage.tsx';
import { AgriculturalPage } from './components/public/AgriculturalPage.tsx';
import { ResidentialIndustrialPage } from './components/public/ResidentialIndustrialPage.tsx';
import { SellPropertyPage } from './components/public/SellPropertyPage.tsx';
import { AdminLogin } from './components/admin/AdminLogin.tsx';
import { ResetPasswordPage } from './components/admin/ResetPasswordPage.tsx';
import { AdminWorkspace } from './components/admin/AdminWorkspace.tsx';
import { isPasswordResetActionUrl } from './lib/passwordReset.ts';
import type {
  PublicRoute,
  Property,
  PropertyCategory,
  SiteContent,
  Enquiry,
  SellerSubmission,
  SellerSubmissionStatus,
  BuyerMandate,
  AdminUser,
  AuthSession,
  DeletedPropertyRecord,
  SystemBackupRecord,
  AuditLogRecord,
} from './types/index.ts';

const FAVORITES_STORAGE_KEY = 'tumkur_favorite_ids';
const ADMIN_LOGIN_PATH = '/admin/login';
const RESET_PASSWORD_PATH = '/reset-password';
const FIREBASE_AUTH_ACTION_PATH = '/__/auth/action';

function getInitialRouteFromUrl(): PublicRoute {
  if (typeof window !== 'undefined') {
    if (
      isPasswordResetActionUrl(
        window.location.pathname,
        window.location.search,
        window.location.hash
      )
    ) {
      return 'reset-password';
    }
    const cleanPath = window.location.pathname.replace(/\/+$/, '');
    if (cleanPath === ADMIN_LOGIN_PATH) {
      return 'admin-login';
    }
  }
  return 'home';
}

export default function App() {
  const [activeRoute, setActiveRoute] = useState<PublicRoute>(getInitialRouteFromUrl);
  const [resIndSegment, setResIndSegment] = useState<'residential' | 'industrial'>('residential');
  const [properties, setProperties] = useState<Property[]>(INITIAL_PROPERTIES);
  const [siteContent, setSiteContent] = useState<SiteContent>(INITIAL_SITE_CONTENT);
  const [enquiries, setEnquiries] = useState<Enquiry[]>(INITIAL_ENQUIRIES);
  const [mandates, setMandates] = useState<BuyerMandate[]>(INITIAL_MANDATES);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>(INITIAL_ADMIN_USERS);
  const [sellerSubmissions, setSellerSubmissions] = useState<SellerSubmission[]>([]);
  const [deletedProperties, setDeletedProperties] = useState<DeletedPropertyRecord[]>([]);
  const [backups, setBackups] = useState<SystemBackupRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [resetLoginNotice, setResetLoginNotice] = useState<{
    email: string;
    completed: boolean;
  } | null>(null);

  const [modalProperty, setModalProperty] = useState<Property | null>(null);
  const [modalMode, setModalMode] = useState<'details' | 'visit' | 'tour'>('details');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'sold'>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [headerSearchQuery, setHeaderSearchQuery] = useState('');
  const [preferredCustomLocation, setPreferredCustomLocation] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((id): id is string => typeof id === 'string');
        }
      }
    } catch {
      // Ignore malformed localStorage
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoriteIds]);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const handleToggleFavorite = useCallback(
    (propertyId: string) => {
      setFavoriteIds((prev) => {
        const exists = prev.includes(propertyId);
        const next = exists ? prev.filter((id) => id !== propertyId) : [propertyId, ...prev];
        notify(exists ? 'Removed from My Favorites.' : 'Saved to My Favorites.');
        return next;
      });
    },
    [notify]
  );

  const handleClearFavorites = useCallback(() => {
    setFavoriteIds([]);
    notify('Cleared all saved favorites.');
  }, [notify]);

  const handleToggleCompare = useCallback(
    (propertyId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(propertyId)) {
          notify('Removed property from comparison.');
          return prev.filter((id) => id !== propertyId);
        }
        if (prev.length >= 3) {
          notify('Maximum 3 properties can be compared side by side.');
          return prev;
        }
        const next = [...prev, propertyId];
        notify(`Added to comparison (${next.length}/3).`);
        return next;
      });
    },
    [notify]
  );

  const handleAddToCompare = useCallback(
    (propertyId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(propertyId) || prev.length >= 3) return prev;
        return [...prev, propertyId];
      });
    },
    []
  );

  const handleClearCompare = useCallback(() => {
    setCompareIds([]);
    setCompareModalOpen(false);
  }, []);

  // Verify Firestore connectivity and ensure opening the URL always requires explicit login
  useEffect(() => {
    testConnection();
    try {
      localStorage.removeItem('tumkur_admin_session');
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('firebase:authUser:') || key.startsWith('firebase:persistence:')) {
          localStorage.removeItem(key);
        }
      }
      if (typeof indexedDB !== 'undefined') {
        indexedDB.deleteDatabase('firebaseLocalStorageDb');
      }
    } catch {
      // Ignore storage errors
    }

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setSession(null);
        setAuthReady(true);
        return;
      }
      try {
        const resolved = await resolveFirebaseAdminSession(firebaseUser);
        if (!resolved) {
          await signOut(auth);
          setSession(null);
          setAuthReady(true);
          return;
        }
        await migrateLegacyDataIfNeeded(resolved);
        ensureDailyAutomaticBackup(resolved);
        setSession(resolved);
      } catch (err) {
        console.error('Auth initialization error:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubAuth();
  }, []);

  // Real-time Firestore subscriptions (Admin full view vs Public view)
  useEffect(() => {
    if (!authReady) return;

    if (session) {
      return subscribeAdminPortal(session, {
        onProperties: setProperties,
        onEnquiries: setEnquiries,
        onMandates: setMandates,
        onSiteContent: setSiteContent,
        onAdminUsers: setAdminUsers,
        onDeletedProperties: setDeletedProperties,
        onBackups: setBackups,
        onAuditLogs: setAuditLogs,
        onSellerSubmissions: setSellerSubmissions,
      });
    }

    let fallbackLoaded = false;
    return subscribePublicPortal({
      onProperties: (list) => {
        setProperties(list);
      },
      onSiteContent: (content) => {
        setSiteContent(content);
      },
      onUninitializedFallback: () => {
        if (fallbackLoaded) return;
        fallbackLoaded = true;
        fetch('/api/migration/snapshot')
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (!data) return;
            if (Array.isArray(data.properties)) {
              setProperties(
                data.properties.filter(
                  (p: Property) => p.status === 'published' || p.status === 'sold'
                )
              );
            }
            if (data.siteContent) setSiteContent(data.siteContent);
          })
          .catch(() => {});
      },
    });
  }, [authReady, session]);

  useEffect(() => {
    const handlePopState = () => {
      const cleanPath = window.location.pathname.replace(/\/+$/, '');
      if (
        isPasswordResetActionUrl(
          window.location.pathname,
          window.location.search,
          window.location.hash
        )
      ) {
        setActiveRoute('reset-password');
      } else if (cleanPath === ADMIN_LOGIN_PATH) {
        setActiveRoute('admin-login');
      } else if (
        activeRoute === 'admin-login' ||
        activeRoute === 'reset-password' ||
        activeRoute === 'admin'
      ) {
        setActiveRoute('home');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeRoute]);

  const publicProperties = properties.filter((p) => p.status === 'published' || p.status === 'sold');
  const activeModalProperty = modalProperty
    ? properties.find((p) => p.id === modalProperty.id) ?? modalProperty
    : null;

  useEffect(() => {
    const resolvedTitle = activeModalProperty
      ? `${activeModalProperty.title} | Tumkur Realtors`
      : siteContent.seoTitle;
    const resolvedDescription = activeModalProperty
      ? activeModalProperty.metaDescription?.trim() || activeModalProperty.description
      : siteContent.seoDescription;

    if (resolvedTitle) {
      document.title = resolvedTitle;
    }

    const upsertMeta = (attrName: 'name' | 'property', key: string, value: string) => {
      if (!value) return;
      let tag = document.querySelector(`meta[${attrName}="${key}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attrName, key);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', value);
    };

    upsertMeta('name', 'description', resolvedDescription);
    upsertMeta('property', 'og:title', resolvedTitle);
    upsertMeta('property', 'og:description', resolvedDescription);

    const scriptId = 'tumkur-seo-jsonld';
    let ldScript = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = scriptId;
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }

    const jsonLd = activeModalProperty
      ? {
          '@context': 'https://schema.org',
          '@type': 'RealEstateListing',
          name: activeModalProperty.title,
          description: resolvedDescription,
          identifier: activeModalProperty.code,
          address: {
            '@type': 'PostalAddress',
            addressLocality: activeModalProperty.taluk,
            addressRegion: 'Karnataka',
            addressCountry: 'IN',
          },
        }
      : {
          '@context': 'https://schema.org',
          '@type': 'RealEstateAgent',
          name: 'Tumkur Realtors',
          description: siteContent.seoDescription,
          telephone: siteContent.phoneDisplay,
          email: siteContent.email,
        };

    ldScript.textContent = JSON.stringify(jsonLd);
  }, [activeModalProperty, siteContent]);

  const handleNavigate = (route: PublicRoute, segmentOrSection?: string) => {
    const cleanPath = window.location.pathname.replace(/\/+$/, '');
    if (route === 'admin-login') {
      if (cleanPath !== ADMIN_LOGIN_PATH || Boolean(window.location.search)) {
        window.history.pushState({}, '', ADMIN_LOGIN_PATH);
      }
    } else if (route === 'reset-password') {
      if (cleanPath !== RESET_PASSWORD_PATH) {
        window.history.pushState({}, '', RESET_PASSWORD_PATH);
      }
    } else if (route !== 'admin') {
      if (
        cleanPath === ADMIN_LOGIN_PATH ||
        cleanPath === RESET_PASSWORD_PATH ||
        cleanPath === FIREBASE_AUTH_ACTION_PATH ||
        Boolean(window.location.search)
      ) {
        window.history.pushState({}, '', '/');
      }
    }
    if (
      route === 'residential-industrial' &&
      (segmentOrSection === 'industrial' || segmentOrSection === 'residential')
    ) {
      setResIndSegment(segmentOrSection);
    }
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (segmentOrSection && segmentOrSection !== 'industrial' && segmentOrSection !== 'residential') {
      setTimeout(() => {
        const el = document.getElementById(segmentOrSection);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  };

  const handleSubmitPublicEnquiry = async (payload: {
    name: string;
    phone: string;
    email?: string;
    buyerType: string;
    propertyId?: string;
    propertyTitle: string;
    propertyCategory?: PropertyCategory;
    source: 'WhatsApp' | 'Web Form' | 'Site Visit' | 'Seller Desk';
    notes: string;
    preferredLocation?: string;
    preferredDate?: string;
  }) => {
    const targetProperty = payload.propertyId
      ? properties.find((p) => p.id === payload.propertyId)
      : undefined;
    if (targetProperty && (targetProperty.status === 'sold' || targetProperty.status === 'unavailable')) {
      throw new Error('This property has been sold; new enquiries are disabled.');
    }

    const created = await createPublicEnquiryInDb(payload);
    setEnquiries((prev) => [created, ...prev]);
  };

  const handleSubmitCustomSearchRequest = async (payload: {
    name: string;
    phone: string;
    category: 'all' | 'agricultural' | 'residential' | 'industrial';
    preferredLocation: string;
    budgetGuideline: string;
    notes: string;
  }) => {
    const data = await createPublicSearchRequestInDb(payload);
    setEnquiries((prev) => [data.enquiry, ...prev]);
    setMandates((prev) => [data.mandate, ...prev]);
    notify(`Search request saved for ${payload.preferredLocation}.`);
  };

  const handleSubmitSeller = async (payload: {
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
  }) => {
    const data = await createSellerSubmissionInDb(payload);
    setSellerSubmissions((prev) => [data.submission, ...prev]);
    return { referenceCode: data.referenceCode };
  };

  const handleLoginSuccess = async (newSession: AuthSession) => {
    await migrateLegacyDataIfNeeded(newSession);
    ensureDailyAutomaticBackup(newSession);
    setSession(newSession);
    setActiveRoute('admin');
    window.scrollTo({ top: 0 });
  };

  const handleLogout = async () => {
    await signOut(auth).catch(() => {});
    try {
      localStorage.removeItem('tumkur_admin_session');
    } catch {
      // Ignore storage errors
    }
    setSession(null);
    if (window.location.pathname.replace(/\/+$/, '') !== ADMIN_LOGIN_PATH) {
      window.history.replaceState({}, '', ADMIN_LOGIN_PATH);
    }
    setActiveRoute('admin-login');
  };

  const handleCreateProperty = async (payload: Partial<Property>) => {
    if (!session) {
      await handleLogout();
      return;
    }
    const created = await createPropertyInDb(payload, session, adminUsers);
    setProperties((prev) => (prev.some((p) => p.id === created.id) ? prev : [created, ...prev]));
  };

  const handleUpdateProperty = async (id: string, patch: Partial<Property>) => {
    if (!session) {
      await handleLogout();
      return;
    }
    const current = properties.find((p) => p.id === id);
    if (!current) throw new Error('Property not found.');
    try {
      const updated = await updatePropertyInDb(
        id,
        patch,
        current,
        properties,
        session,
        adminUsers
      );
      setProperties((prev) => prev.map((p) => (p.id === id ? updated : p)));
      notify(
        updated.status === 'sold'
          ? `${updated.code} marked as SOLD across public portal.`
          : `Updated ${updated.code} (${updated.status.replace('_', ' ')}).`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Update property failed';
      notify(msg);
      throw err;
    }
  };

  const handleDeleteProperty = async (id: string) => {
    if (!session) {
      await handleLogout();
      return;
    }
    try {
      await deletePropertyWithVault(id, properties, session, adminUsers);
      setProperties((prev) => prev.filter((p) => p.id !== id));
      notify('Listing archived to Recovery Vault and removed from active portfolio.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Delete property failed';
      notify(msg);
      throw err;
    }
  };

  const handleRestoreDeletedProperty = async (record: DeletedPropertyRecord) => {
    if (!session) return;
    await restoreDeletedPropertyFromVault(record, session, adminUsers);
    notify(`Restored ${record.propertyCode} back to active portfolio.`);
  };

  const handleCreateBackup = async () => {
    if (!session) return;
    await createSystemBackupSnapshot({
      reason: 'Manual Administrator Snapshot',
      session,
      properties,
      enquiries,
      mandates,
      siteContent,
      adminUsers,
    });
    notify('Cloud Firestore backup snapshot saved.');
  };

  const handleUpdateEnquiry = async (id: string, patch: Partial<Enquiry>) => {
    if (!session) {
      await handleLogout();
      return;
    }
    await updateEnquiryInDb(id, patch, session, adminUsers);
    setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
    notify(`Enquiry ${id} updated.`);
  };

  const handleUpdateSellerSubmissionStatus = async (
    id: string,
    status: SellerSubmissionStatus
  ) => {
    if (!session) {
      await handleLogout();
      return;
    }
    await updateSellerSubmissionStatusInDb(id, status, session, adminUsers);
    setSellerSubmissions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status, reviewedByEmail: session.user.email } : s))
    );
    notify(`Seller submission ${id} marked ${status.replace('_', ' ')}.`);
  };

  const handleApproveSellerSubmission = async (submission: SellerSubmission) => {
    if (!session) {
      await handleLogout();
      return;
    }
    const createdProp = await approveSellerSubmissionAsDraftInDb(submission, session, adminUsers);
    setProperties((prev) =>
      prev.some((p) => p.id === createdProp.id) ? prev : [createdProp, ...prev]
    );
    setSellerSubmissions((prev) =>
      prev.map((s) =>
        s.id === submission.id
          ? {
              ...s,
              status: 'approved',
              publishedPropertyId: createdProp.id,
              reviewedByEmail: session.user.email,
            }
          : s
      )
    );
    notify(`Approved ${submission.referenceCode} as draft listing ${createdProp.code}.`);
  };

  const handleAddMandate = async (payload: Omit<BuyerMandate, 'id'>) => {
    if (!session) {
      await handleLogout();
      return;
    }
    const created = await addMandateInDb(payload, session, adminUsers);
    setMandates((prev) => (prev.some((m) => m.id === created.id) ? prev : [created, ...prev]));
    notify(`Registered buyer mandate ${created.id}.`);
  };

  const handleSaveCms = async (patch: Partial<SiteContent>) => {
    if (!session) {
      await handleLogout();
      return;
    }
    const updated = await saveSiteContentInDb(siteContent, patch, session, adminUsers);
    setSiteContent(updated);
  };

  const openModal = (property: Property, mode: 'details' | 'visit' | 'tour' = 'details') => {
    setModalProperty(property);
    setModalMode(mode);
  };

  const handleExploreAvailable = () => {
    setModalProperty(null);
    setAvailabilityFilter('available');
    if (
      activeRoute === 'sell' ||
      activeRoute === 'admin-login' ||
      activeRoute === 'reset-password' ||
      activeRoute === 'admin'
    ) {
      handleNavigate('home', 'featured-properties');
    } else if (activeRoute === 'home') {
      setTimeout(() => {
        document.getElementById('featured-properties')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const compareProperties = useMemo(
    () =>
      compareIds
        .map((id) => properties.find((p) => p.id === id))
        .filter((p): p is Property => Boolean(p)),
    [compareIds, properties]
  );

  return (
    <div className="min-h-screen bg-[#FBF9F6] text-[#1B1C1A] font-sans antialiased">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 bg-[#0F1115] text-white px-4 py-3 rounded-xl shadow-xl border border-white/10 flex items-center gap-2.5 text-xs font-semibold"
        >
          <CheckCircle2 className="w-4 h-4 text-[#25D366] shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-white/60 hover:text-white ml-1"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Admin Routes vs Public Portal */}
      {activeRoute === 'admin-login' && (
        <AdminLogin
          siteContent={siteContent}
          prefillEmail={resetLoginNotice?.email}
          resetCompleted={resetLoginNotice?.completed}
          onDismissResetBanner={() => setResetLoginNotice(null)}
          onLoginSuccess={handleLoginSuccess}
          onBackToSite={() => {
            setResetLoginNotice(null);
            handleNavigate('home');
          }}
        />
      )}

      {activeRoute === 'reset-password' && (
        <ResetPasswordPage
          siteContent={siteContent}
          onNavigateToLogin={(prefillEmail, resetCompleted) => {
            if (prefillEmail || resetCompleted) {
              setResetLoginNotice({
                email: prefillEmail || '',
                completed: Boolean(resetCompleted),
              });
            } else {
              setResetLoginNotice(null);
            }
            handleNavigate('admin-login');
          }}
          onBackToSite={() => {
            setResetLoginNotice(null);
            handleNavigate('home');
          }}
        />
      )}

      {activeRoute === 'admin' && session && (
        <AdminWorkspace
          session={session}
          properties={properties}
          enquiries={enquiries}
          mandates={mandates}
          siteContent={siteContent}
          adminUsers={adminUsers}
          sellerSubmissions={sellerSubmissions}
          deletedProperties={deletedProperties}
          backups={backups}
          auditLogs={auditLogs}
          onLogout={handleLogout}
          onViewPublicPortal={() => handleNavigate('home')}
          onPreviewProperty={(prop) => openModal(prop, 'details')}
          onCreateProperty={handleCreateProperty}
          onUpdateProperty={handleUpdateProperty}
          onDeleteProperty={handleDeleteProperty}
          onUpdateEnquiry={handleUpdateEnquiry}
          onUpdateSellerSubmissionStatus={handleUpdateSellerSubmissionStatus}
          onApproveSellerSubmission={handleApproveSellerSubmission}
          onAddMandate={handleAddMandate}
          onSaveCms={handleSaveCms}
          onCreateBackup={handleCreateBackup}
          onRestoreDeletedProperty={handleRestoreDeletedProperty}
          onNotify={notify}
        />
      )}

      {activeRoute !== 'admin-login' &&
        activeRoute !== 'reset-password' &&
        !(activeRoute === 'admin' && session) && (
        <>
          <PublicHeader
            activeRoute={activeRoute}
            onNavigate={handleNavigate}
            siteContent={siteContent}
            properties={publicProperties}
            searchQuery={headerSearchQuery}
            onSearchChange={setHeaderSearchQuery}
            onOpenProperty={openModal}
            favoriteIds={favoriteIds}
            onToggleFavorite={handleToggleFavorite}
            onClearFavorites={handleClearFavorites}
          />

          <main className="pb-16 md:pb-0">
            {activeRoute === 'home' && (
              <HomePage
                siteContent={siteContent}
                properties={publicProperties}
                searchQuery={headerSearchQuery}
                onClearSearch={() => setHeaderSearchQuery('')}
                availabilityFilter={availabilityFilter}
                onAvailabilityFilterChange={setAvailabilityFilter}
                favoriteIds={favoriteIds}
                onToggleFavorite={handleToggleFavorite}
                compareIds={compareIds}
                onToggleCompare={handleToggleCompare}
                customRegion={preferredCustomLocation}
                onCustomRegionChange={setPreferredCustomLocation}
                onSubmitCustomSearchRequest={handleSubmitCustomSearchRequest}
                onNavigate={handleNavigate}
                onOpenProperty={openModal}
                onSubmitEnquiry={handleSubmitPublicEnquiry}
              />
            )}

            {activeRoute === 'agricultural' && (
              <AgriculturalPage
                siteContent={siteContent}
                properties={publicProperties}
                globalSearchQuery={headerSearchQuery}
                onClearGlobalSearch={() => setHeaderSearchQuery('')}
                availabilityFilter={availabilityFilter}
                onAvailabilityFilterChange={setAvailabilityFilter}
                favoriteIds={favoriteIds}
                onToggleFavorite={handleToggleFavorite}
                compareIds={compareIds}
                onToggleCompare={handleToggleCompare}
                onOpenProperty={openModal}
              />
            )}

            {activeRoute === 'residential-industrial' && (
              <ResidentialIndustrialPage
                siteContent={siteContent}
                properties={publicProperties}
                initialSegment={resIndSegment}
                globalSearchQuery={headerSearchQuery}
                onClearGlobalSearch={() => setHeaderSearchQuery('')}
                availabilityFilter={availabilityFilter}
                onAvailabilityFilterChange={setAvailabilityFilter}
                favoriteIds={favoriteIds}
                onToggleFavorite={handleToggleFavorite}
                compareIds={compareIds}
                onToggleCompare={handleToggleCompare}
                onOpenProperty={openModal}
              />
            )}

            {activeRoute === 'sell' && (
              <SellPropertyPage
                siteContent={siteContent}
                onSubmitSeller={handleSubmitSeller}
              />
            )}
          </main>

          {/* Floating Compare Tray */}
          {compareProperties.length > 0 && !compareModalOpen && (() => {
            const availableForWhatsapp = compareProperties.filter((p) => p.status !== 'sold');
            return (
              <div className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-3xl bg-[#0F1115] text-white rounded-xl shadow-2xl border border-white/15 px-3.5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-[#FC8127] text-white flex items-center justify-center shrink-0">
                    <Scale className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold tabular-nums">
                      Compare Properties ({compareProperties.length}/3)
                    </div>
                    <div className="text-[11px] text-white/70 truncate">
                      {compareProperties.map((p) => p.code).join(' · ')}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-auto">
                  <button
                    type="button"
                    onClick={handleClearCompare}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-white/75 hover:text-white whitespace-nowrap"
                  >
                    Clear
                  </button>
                  {availableForWhatsapp.length === 0 ? (
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      title="WhatsApp enquiry is disabled for sold properties"
                      className="px-3 py-1.5 rounded-lg bg-white/10 text-white/45 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-not-allowed"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Chat on WhatsApp</span>
                    </button>
                  ) : (
                    <a
                      href={`https://wa.me/${siteContent.whatsappNumber}?text=${encodeURIComponent(
                        `Hello Tumkur Realtors, I am comparing these properties and would like details & pricing:\n${availableForWhatsapp
                          .map((p, idx) => `${idx + 1}. ${p.title} (${p.code}) - ${p.taluk}, ${p.priceLabel}`)
                          .join('\n')}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[#128C7E] hover:bg-[#0E7468] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Chat on WhatsApp</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setCompareModalOpen(true)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#AC2A5E] hover:bg-[#8C0B46] text-white text-xs font-semibold whitespace-nowrap transition-colors"
                  >
                    Compare Now
                  </button>
                </div>
              </div>
            );
          })()}

          <PublicFooter siteContent={siteContent} onNavigate={handleNavigate} />
          <MobileBottomBar activeRoute={activeRoute} onNavigate={handleNavigate} />
        </>
      )}

      {/* Property Dossier & Site Visit Modal */}
      <PropertyDossierModal
        property={activeModalProperty}
        mode={modalMode}
        onClose={() => setModalProperty(null)}
        siteContent={siteContent}
        isFavorite={activeModalProperty ? favoriteIds.includes(activeModalProperty.id) : false}
        onToggleFavorite={handleToggleFavorite}
        isCompared={activeModalProperty ? compareIds.includes(activeModalProperty.id) : false}
        onToggleCompare={handleToggleCompare}
        preferredCustomLocation={preferredCustomLocation}
        onSubmitEnquiry={handleSubmitPublicEnquiry}
        onExploreAvailable={handleExploreAvailable}
      />

      {/* Side-by-Side Property Comparison Modal */}
      <PropertyComparisonModal
        open={compareModalOpen}
        onClose={() => setCompareModalOpen(false)}
        selectedProperties={compareProperties}
        allProperties={publicProperties}
        siteContent={siteContent}
        onRemoveProperty={(id) =>
          setCompareIds((prev) => prev.filter((item) => item !== id))
        }
        onAddProperty={handleAddToCompare}
        onClearAll={handleClearCompare}
        onOpenDossier={(prop) => openModal(prop, 'details')}
      />
    </div>
  );
}
