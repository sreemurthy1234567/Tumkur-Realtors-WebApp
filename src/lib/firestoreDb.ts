import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  type QueryConstraint,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from './firebase.ts';
import { handleFirestoreError, OperationType } from './firestoreErrors.ts';
import {
  deleteCloudStorageObjectIfUnused,
  extractMediaId,
  promoteSellerPhotoToPropertyMedia,
} from './mediaResolver.ts';
import type {
  Property,
  PropertyCategory,
  PropertyStatus,
  Enquiry,
  SellerSubmission,
  SellerSubmissionStatus,
  BuyerMandate,
  SiteContent,
  AdminUser,
  AuthSession,
  DeletedPropertyRecord,
  SystemBackupRecord,
  AuditLogRecord,
} from '../types/index.ts';

const BOOTSTRAP_SUPER_ADMIN_EMAIL = 'tumkur.realtors@gmail.com';
const VALID_STATUSES = new Set<PropertyStatus>([
  'published',
  'draft',
  'under_offer',
  'unavailable',
  'sold',
]);

function cleanUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

function formatServerTime(val: unknown): string {
  if (val && typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function getAuthorizedEmailList(adminUsers?: AdminUser[], currentEmail?: string): string[] {
  const set = new Set<string>([BOOTSTRAP_SUPER_ADMIN_EMAIL]);
  if (currentEmail) set.add(currentEmail.toLowerCase());
  if (Array.isArray(adminUsers)) {
    for (const u of adminUsers) {
      if (u.email && u.email.includes('@')) {
        set.add(u.email.trim().toLowerCase());
      }
    }
  }
  return Array.from(set).slice(0, 10);
}

function sanitizeImageUrl(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > 1000) return null;
  if (
    trimmed.startsWith('media://') ||
    trimmed.startsWith('seller_media://') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/src/assets/')
  ) {
    if (trimmed.includes('..') || trimmed.includes('\\')) return null;
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function normalizePropertyMedia(
  rawImages: unknown,
  rawFeaturedUrl: unknown,
  fallbackDefault: string
): { images: string[]; imageUrl: string; galleryCount: number } {
  const seen = new Set<string>();
  const images: string[] = [];

  if (Array.isArray(rawImages)) {
    for (const item of rawImages) {
      const clean = sanitizeImageUrl(item);
      if (clean && !seen.has(clean)) {
        seen.add(clean);
        images.push(clean);
      }
    }
  }

  const cleanFeatured = sanitizeImageUrl(rawFeaturedUrl);
  if (cleanFeatured && !seen.has(cleanFeatured)) {
    images.unshift(cleanFeatured);
  }

  if (images.length === 0) {
    images.push(fallbackDefault);
  }

  const imageUrl = cleanFeatured && images.includes(cleanFeatured) ? cleanFeatured : images[0];
  return { images, imageUrl, galleryCount: images.length };
}

function stripFirestoreMetaFromProperty(docData: Record<string, unknown>): Property {
  const {
    authorizedEmails: _ae,
    serverCreatedAt: _sca,
    serverUpdatedAt: _sua,
    saleRemarks: _sr,
    ...rest
  } = docData;
  return rest as unknown as Property;
}

function stripFirestoreMeta<T>(docData: Record<string, unknown>): T {
  const {
    authorizedEmails: _ae,
    serverCreatedAt: _sca,
    serverUpdatedAt: _sua,
    ...rest
  } = docData;
  return rest as unknown as T;
}

export async function resolveFirebaseAdminSession(user: User): Promise<AuthSession | null> {
  if (!user.email || !user.emailVerified) {
    return null;
  }
  const email = user.email.trim().toLowerCase();
  const token = await user.getIdToken();

  if (email === BOOTSTRAP_SUPER_ADMIN_EMAIL) {
    const adminRef = doc(db, 'admins', user.uid);
    const displayName = user.displayName || 'Srinivas Murthy B H';
    try {
      await setDoc(
        adminRef,
        {
          uid: user.uid,
          email,
          name: displayName,
          role: 'SUPER ADMIN',
          serverUpdatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.error('Could not sync super admin UID record:', err);
    }
    return {
      token,
      uid: user.uid,
      user: {
        name: displayName,
        email,
        role: 'SUPER ADMIN',
      },
    };
  }

  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    if (!snap.exists()) {
      return null;
    }
    const data = snap.data() as { name?: string; role?: string };
    if (data.role !== 'SUPER ADMIN' && data.role !== 'PROPERTY LEAD') {
      return null;
    }
    return {
      token,
      uid: user.uid,
      user: {
        name: data.name || user.displayName || email,
        email,
        role: data.role,
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `admins/${user.uid}`);
  }
}

export async function writeAuditLog(params: {
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  authorizedEmails?: string[];
}): Promise<void> {
  const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const ref = doc(db, 'audit_logs', id);
  try {
    await setDoc(ref, {
      id,
      actorEmail: params.actorEmail.slice(0, 140),
      actorRole: params.actorRole.slice(0, 40),
      action: params.action.slice(0, 80),
      targetType: params.targetType.slice(0, 40),
      targetId: params.targetId.slice(0, 128),
      summary: params.summary.slice(0, 400),
      authorizedEmails: getAuthorizedEmailList(undefined, params.actorEmail),
      serverCreatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.error('Audit log write failed:', err);
  }
}

let migrationInFlight: Promise<boolean> | null = null;

/**
 * Idempotent, non-destructive migration from legacy store.json / seed state
 * into permanent Cloud Firestore. Only populates Firestore if site_content/main
 * does not exist yet — never overwrites or resets existing cloud records.
 */
export async function migrateLegacyDataIfNeeded(session: AuthSession): Promise<boolean> {
  if (migrationInFlight) {
    return migrationInFlight;
  }
  migrationInFlight = runLegacyMigrationOnce(session).finally(() => {
    migrationInFlight = null;
  });
  return migrationInFlight;
}

async function runLegacyMigrationOnce(session: AuthSession): Promise<boolean> {
  const siteRef = doc(db, 'site_content', 'main');
  let existingSiteSnap;
  try {
    existingSiteSnap = await getDoc(siteRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'site_content/main');
  }

  if (existingSiteSnap.exists()) {
    return false; // Already initialized in Firestore — preserve all cloud data untouched
  }

  const res = await fetch('/api/migration/snapshot');
  if (!res.ok) {
    throw new Error('Failed to load initial migration snapshot.');
  }
  const snapshot = (await res.json()) as {
    properties: Property[];
    enquiries: Enquiry[];
    mandates: BuyerMandate[];
    siteContent: SiteContent;
    adminUsers: AdminUser[];
  };

  const authEmails = getAuthorizedEmailList(snapshot.adminUsers, session.user.email);

  // 1. Migrate properties + internal saleRemarks (split into property_notes)
  for (const prop of snapshot.properties || []) {
    const propRef = doc(db, 'properties', prop.id);
    const existingProp = await getDoc(propRef);
    if (!existingProp.exists()) {
      const { saleRemarks, ...publicFields } = prop;
      const media = normalizePropertyMedia(
        publicFields.images,
        publicFields.imageUrl,
        '/src/assets/images/agri_coconut_areca_1796011079338.jpg'
      );
      await setDoc(
        propRef,
        cleanUndefined({
          ...publicFields,
          images: media.images,
          imageUrl: media.imageUrl,
          galleryCount: Math.max(publicFields.galleryCount || 0, media.galleryCount),
          propertyLead: publicFields.propertyLead || 'Shwetha',
          authorizedEmails: authEmails,
          serverCreatedAt: serverTimestamp(),
          serverUpdatedAt: serverTimestamp(),
        })
      );
      if (saleRemarks && saleRemarks.trim()) {
        await setDoc(doc(db, 'property_notes', prop.id), {
          propertyId: prop.id,
          saleRemarks: saleRemarks.trim().slice(0, 2000),
          updatedBy: session.user.email,
          authorizedEmails: authEmails,
          serverCreatedAt: serverTimestamp(),
          serverUpdatedAt: serverTimestamp(),
        });
      }
    }
  }

  // 2. Migrate customer enquiries
  for (const enq of snapshot.enquiries || []) {
    const enqRef = doc(db, 'enquiries', enq.id);
    const existingEnq = await getDoc(enqRef);
    if (!existingEnq.exists()) {
      await setDoc(
        enqRef,
        cleanUndefined({
          ...enq,
          status: 'new',
          assignedTo: 'Shwetha',
          authorizedEmails: authEmails,
          serverCreatedAt: serverTimestamp(),
          serverUpdatedAt: serverTimestamp(),
        })
      );
      if (enq.status && enq.status !== 'new') {
        await updateDoc(enqRef, {
          status: enq.status,
          assignedTo: enq.assignedTo || 'Shwetha',
          serverUpdatedAt: serverTimestamp(),
        });
      }
    }
  }

  // 3. Migrate buyer mandates
  for (const mnd of snapshot.mandates || []) {
    const mndRef = doc(db, 'mandates', mnd.id);
    const existingMnd = await getDoc(mndRef);
    if (!existingMnd.exists()) {
      await setDoc(
        mndRef,
        cleanUndefined({
          ...mnd,
          status: 'Active',
          authorizedEmails: authEmails,
          serverCreatedAt: serverTimestamp(),
          serverUpdatedAt: serverTimestamp(),
        })
      );
      if (mnd.status && mnd.status !== 'Active') {
        await updateDoc(mndRef, {
          status: mnd.status,
          serverUpdatedAt: serverTimestamp(),
        });
      }
    }
  }

  // 4. Migrate admin directory
  for (const usr of snapshot.adminUsers || []) {
    const usrRef = doc(db, 'admin_users', usr.id);
    const existingUsr = await getDoc(usrRef);
    if (!existingUsr.exists()) {
      await setDoc(
        usrRef,
        cleanUndefined({
          ...usr,
          authorizedEmails: authEmails,
          serverCreatedAt: serverTimestamp(),
          serverUpdatedAt: serverTimestamp(),
        })
      );
    }
  }

  // 5. Commit site_content/main last as atomic initialization marker
  await setDoc(siteRef, {
    ...snapshot.siteContent,
    authorizedEmails: authEmails,
    serverUpdatedAt: serverTimestamp(),
  });

  await writeAuditLog({
    actorEmail: session.user.email,
    actorRole: session.user.role,
    action: 'DATABASE_MIGRATION',
    targetType: 'system',
    targetId: 'firestore-init',
    summary: `Migrated ${snapshot.properties.length} properties, ${snapshot.enquiries.length} enquiries, and ${snapshot.mandates.length} mandates to persistent Cloud Firestore.`,
  });

  return true;
}

export function subscribePublicPortal(handlers: {
  onProperties: (props: Property[], fromFirestore: boolean) => void;
  onSiteContent: (content: SiteContent, fromFirestore: boolean) => void;
  onUninitializedFallback: () => void;
}): () => void {
  let siteExistsInCloud: boolean | null = null;
  let propsCount = 0;

  const propsQuery = query(
    collection(db, 'properties'),
    where('status', 'in', ['published', 'sold'])
  );

  const unsubProps = onSnapshot(
    propsQuery,
    (snap) => {
      const list = snap.docs
        .map((d) => stripFirestoreMetaFromProperty(d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      propsCount = list.length;
      if (siteExistsInCloud === true || list.length > 0) {
        handlers.onProperties(list, true);
      } else if (siteExistsInCloud === false && list.length === 0) {
        handlers.onUninitializedFallback();
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'properties');
    }
  );

  const unsubSite = onSnapshot(
    doc(db, 'site_content', 'main'),
    (snap) => {
      siteExistsInCloud = snap.exists();
      if (snap.exists()) {
        handlers.onSiteContent(stripFirestoreMeta<SiteContent>(snap.data()), true);
      } else if (propsCount === 0) {
        handlers.onUninitializedFallback();
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, 'site_content/main');
    }
  );

  return () => {
    unsubProps();
    unsubSite();
  };
}

export function subscribeAdminPortal(
  session: AuthSession,
  handlers: {
    onProperties: (props: Property[]) => void;
    onEnquiries: (enquiries: Enquiry[]) => void;
    onMandates: (mandates: BuyerMandate[]) => void;
    onSiteContent: (content: SiteContent) => void;
    onAdminUsers: (users: AdminUser[]) => void;
    onDeletedProperties: (records: DeletedPropertyRecord[]) => void;
    onBackups: (records: SystemBackupRecord[]) => void;
    onAuditLogs: (records: AuditLogRecord[]) => void;
    onSellerSubmissions?: (records: SellerSubmission[]) => void;
  }
): () => void {
  const email = session.user.email.toLowerCase();
  const isBootstrap = email === BOOTSTRAP_SUPER_ADMIN_EMAIL;
  const authFilter: QueryConstraint[] = isBootstrap
    ? []
    : [where('authorizedEmails', 'array-contains', email)];

  let latestProps: Property[] = [];
  const notesMap = new Map<string, string>();

  const emitMergedProperties = () => {
    const merged = latestProps.map((p) => ({
      ...p,
      saleRemarks: notesMap.get(p.id) ?? p.saleRemarks,
    }));
    handlers.onProperties(merged);
  };

  const unsubProps = onSnapshot(
    query(collection(db, 'properties'), ...authFilter),
    (snap) => {
      latestProps = snap.docs
        .map((d) => stripFirestoreMetaFromProperty(d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      emitMergedProperties();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'properties')
  );

  const unsubNotes = onSnapshot(
    query(collection(db, 'property_notes'), ...authFilter),
    (snap) => {
      notesMap.clear();
      snap.docs.forEach((d) => {
        const data = d.data() as { propertyId?: string; saleRemarks?: string };
        if (data.propertyId && data.saleRemarks) {
          notesMap.set(data.propertyId, data.saleRemarks);
        }
      });
      emitMergedProperties();
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'property_notes')
  );

  const unsubEnq = onSnapshot(
    query(collection(db, 'enquiries'), ...authFilter),
    (snap) => {
      const list = snap.docs
        .map((d) => ({
          ...stripFirestoreMeta<Enquiry>(d.data() as Record<string, unknown>),
          _ts: formatServerTime(d.data().serverCreatedAt),
        }))
        .sort((a, b) => b._ts.localeCompare(a._ts))
        .map(({ _ts: _ignored, ...item }) => item as Enquiry);
      handlers.onEnquiries(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'enquiries')
  );

  const unsubMandates = onSnapshot(
    query(collection(db, 'mandates'), ...authFilter),
    (snap) => {
      const list = snap.docs
        .map((d) => ({
          ...stripFirestoreMeta<BuyerMandate>(d.data() as Record<string, unknown>),
          _ts: formatServerTime(d.data().serverCreatedAt),
        }))
        .sort((a, b) => b._ts.localeCompare(a._ts))
        .map(({ _ts: _ignored, ...item }) => item as BuyerMandate);
      handlers.onMandates(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'mandates')
  );

  const unsubSite = onSnapshot(
    doc(db, 'site_content', 'main'),
    (snap) => {
      if (snap.exists()) {
        handlers.onSiteContent(stripFirestoreMeta<SiteContent>(snap.data()));
      }
    },
    (error) => handleFirestoreError(error, OperationType.GET, 'site_content/main')
  );

  const unsubUsers = onSnapshot(
    query(collection(db, 'admin_users'), ...authFilter),
    (snap) => {
      const list = snap.docs.map((d) =>
        stripFirestoreMeta<AdminUser>(d.data() as Record<string, unknown>)
      );
      handlers.onAdminUsers(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'admin_users')
  );

  const unsubDeleted = onSnapshot(
    query(collection(db, 'deleted_properties'), ...authFilter),
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            propertyCode: String(data.propertyCode || ''),
            propertyTitle: String(data.propertyTitle || ''),
            propertyJson: String(data.propertyJson || '{}'),
            saleRemarks: typeof data.saleRemarks === 'string' ? data.saleRemarks : undefined,
            deletedByEmail: String(data.deletedByEmail || ''),
            deletedAt: formatServerTime(data.serverCreatedAt),
          };
        })
        .sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
      handlers.onDeletedProperties(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'deleted_properties')
  );

  const unsubBackups = onSnapshot(
    query(collection(db, 'system_backups'), ...authFilter),
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            reason: String(data.reason || ''),
            createdByEmail: String(data.createdByEmail || ''),
            propertyCount: Number(data.propertyCount || 0),
            enquiryCount: Number(data.enquiryCount || 0),
            mandateCount: Number(data.mandateCount || 0),
            snapshotJson: String(data.snapshotJson || '{}'),
            createdAt: formatServerTime(data.serverCreatedAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      handlers.onBackups(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'system_backups')
  );

  const unsubAudit = onSnapshot(
    query(collection(db, 'audit_logs'), ...authFilter),
    (snap) => {
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            actorEmail: String(data.actorEmail || ''),
            actorRole: String(data.actorRole || ''),
            action: String(data.action || ''),
            targetType: String(data.targetType || ''),
            targetId: String(data.targetId || ''),
            summary: String(data.summary || ''),
            createdAt: formatServerTime(data.serverCreatedAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 50);
      handlers.onAuditLogs(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'audit_logs')
  );

  const unsubSellerSubmissions = handlers.onSellerSubmissions
    ? onSnapshot(
        query(collection(db, 'seller_submissions'), ...authFilter),
        (snap) => {
          const list = snap.docs
            .map((d) => ({
              ...stripFirestoreMeta<SellerSubmission>(d.data() as Record<string, unknown>),
              _ts: formatServerTime(d.data().serverCreatedAt),
            }))
            .sort((a, b) => b._ts.localeCompare(a._ts))
            .map(({ _ts: _ignored, ...item }) => item as SellerSubmission);
          handlers.onSellerSubmissions?.(list);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, 'seller_submissions')
      )
    : () => {};

  return () => {
    unsubProps();
    unsubNotes();
    unsubEnq();
    unsubMandates();
    unsubSite();
    unsubUsers();
    unsubDeleted();
    unsubBackups();
    unsubAudit();
    unsubSellerSubmissions();
  };
}

export async function createPropertyInDb(
  payload: Partial<Property>,
  session: AuthSession,
  adminUsers: AdminUser[]
): Promise<Property> {
  if (!payload.title || !payload.category || !payload.taluk) {
    throw new Error('Title, category, and taluk are required.');
  }

  const media = normalizePropertyMedia(
    payload.images,
    payload.imageUrl,
    '/src/assets/images/agri_coconut_areca_1796011079338.jpg'
  );
  const requestedLead =
    typeof payload.propertyLead === 'string' && payload.propertyLead.trim()
      ? payload.propertyLead.trim().slice(0, 80)
      : 'Shwetha';
  const resolvedLead = session.user.role === 'SUPER ADMIN' ? requestedLead : 'Shwetha';

  const id = `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const prefix =
    payload.category === 'agricultural'
      ? 'TR-AG'
      : payload.category === 'residential'
        ? 'TR-RS'
        : 'TR-IN';
  const code =
    payload.code?.trim() || `${prefix}-${Math.floor(300 + Math.random() * 600)}`;

  const nowIso = new Date().toISOString();
  const authEmails = getAuthorizedEmailList(adminUsers, session.user.email);

  const created: Property = {
    id,
    code,
    surveyNo: payload.surveyNo || 'Sy. Verified',
    title: payload.title.trim(),
    category: payload.category,
    subCategory: payload.subCategory || 'General',
    taluk: payload.taluk.trim(),
    corridor: payload.corridor || payload.taluk.toLowerCase(),
    locationLabel: payload.locationLabel || `${payload.taluk}, Tumakuru`,
    extentLabel: payload.extentLabel || '1.0 Acre',
    acresNumeric: payload.acresNumeric,
    priceLabel: payload.priceLabel || '₹45 Lakhs',
    priceUnit: payload.priceUnit || '/ Acre',
    totalPriceCrores: payload.totalPriceCrores ?? 1.0,
    negotiable: payload.negotiable ?? true,
    status: payload.status || 'published',
    soldDate:
      payload.status === 'sold'
        ? payload.soldDate?.trim() || nowIso.slice(0, 10)
        : undefined,
    featured: payload.featured ?? false,
    legalBadge: payload.legalBadge || 'Title Clear',
    legalChecks: payload.legalChecks || ['RTC Verified', 'Single Owner'],
    description: payload.description || '',
    metaDescription:
      typeof payload.metaDescription === 'string' && payload.metaDescription.trim()
        ? payload.metaDescription.trim().slice(0, 320)
        : undefined,
    imageUrl: media.imageUrl,
    images: media.images,
    youtubeUrl: payload.youtubeUrl ? String(payload.youtubeUrl).trim() : undefined,
    galleryCount: media.galleryCount,
    propertyLead: resolvedLead,
    specs: payload.specs || [],
    highlights: payload.highlights || [],
    annualRevenue: payload.annualRevenue,
    waterSource: payload.waterSource,
    soilType: payload.soilType,
    roadFrontage: payload.roadFrontage,
    powerSupply: payload.powerSupply,
    views: 1,
    leadsCount: 0,
    createdAt: nowIso,
  };

  const docPayload = cleanUndefined({
    ...created,
    updatedAt: nowIso,
    authorizedEmails: authEmails,
    serverCreatedAt: serverTimestamp(),
    serverUpdatedAt: serverTimestamp(),
  });

  try {
    await setDoc(doc(db, 'properties', id), docPayload);
    if (payload.saleRemarks && payload.saleRemarks.trim()) {
      await setDoc(doc(db, 'property_notes', id), {
        propertyId: id,
        saleRemarks: payload.saleRemarks.trim().slice(0, 2000),
        updatedBy: session.user.email,
        authorizedEmails: authEmails,
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `properties/${id}`);
  }

  await writeAuditLog({
    actorEmail: session.user.email,
    actorRole: session.user.role,
    action: 'PROPERTY_CREATED',
    targetType: 'property',
    targetId: id,
    summary: `Created ${created.code} (${created.title}) with status ${created.status}.`,
  });

  return {
    ...created,
    saleRemarks: payload.saleRemarks?.trim() || undefined,
  };
}

export async function updatePropertyInDb(
  id: string,
  patch: Partial<Property>,
  current: Property,
  allProperties: Property[],
  session: AuthSession,
  adminUsers: AdminUser[]
): Promise<Property> {
  if (patch.status !== undefined) {
    if (!VALID_STATUSES.has(patch.status)) {
      throw new Error('Invalid property status.');
    }
    if (
      current.status === 'sold' &&
      patch.status === 'published' &&
      session.user.role !== 'SUPER ADMIN'
    ) {
      throw new Error(
        'Only authorized Super Administrators can revert a sold property to Available.'
      );
    }
  }

  if (patch.propertyLead !== undefined) {
    const nextLead = String(patch.propertyLead || '').trim().slice(0, 80) || 'Shwetha';
    const currentLead = current.propertyLead || 'Shwetha';
    if (nextLead !== currentLead && session.user.role !== 'SUPER ADMIN') {
      throw new Error('Only Super Administrators can reassign the Property Lead.');
    }
    patch = { ...patch, propertyLead: nextLead };
  }

  const nextPatch = { ...patch };
  if (nextPatch.images !== undefined || nextPatch.imageUrl !== undefined) {
    const media = normalizePropertyMedia(
      nextPatch.images !== undefined ? nextPatch.images : current.images,
      nextPatch.imageUrl !== undefined ? nextPatch.imageUrl : current.imageUrl,
      current.imageUrl || '/src/assets/images/agri_coconut_areca_1796011079338.jpg'
    );
    nextPatch.images = media.images;
    nextPatch.imageUrl = media.imageUrl;
    nextPatch.galleryCount = media.galleryCount;
  }

  const nextStatus = nextPatch.status ?? current.status;
  let soldDate = current.soldDate;
  let saleRemarks = current.saleRemarks;

  if (nextStatus === 'sold') {
    soldDate =
      typeof nextPatch.soldDate === 'string' && nextPatch.soldDate.trim()
        ? nextPatch.soldDate.trim()
        : current.soldDate || new Date().toISOString().slice(0, 10);
    if (typeof nextPatch.saleRemarks === 'string') {
      saleRemarks = nextPatch.saleRemarks.trim() || undefined;
    }
  } else if (nextPatch.status === 'published' && current.status === 'sold') {
    soldDate = undefined;
    saleRemarks = undefined;
  } else if (typeof nextPatch.saleRemarks === 'string') {
    saleRemarks = nextPatch.saleRemarks.trim() || undefined;
  }

  const nowIso = new Date().toISOString();
  const authEmails = getAuthorizedEmailList(adminUsers, session.user.email);

  const { saleRemarks: _omitRemarks, ...cleanPatchWithoutRemarks } = nextPatch;
  const { saleRemarks: _omitCurrRemarks, ...cleanCurrentWithoutRemarks } = current;

  const updatedPublic: Property = {
    ...cleanCurrentWithoutRemarks,
    ...cleanPatchWithoutRemarks,
    id: current.id,
    propertyLead: nextPatch.propertyLead ?? current.propertyLead ?? 'Shwetha',
    soldDate,
  };

  if (typeof updatedPublic.youtubeUrl === 'string') {
    updatedPublic.youtubeUrl = updatedPublic.youtubeUrl.trim() || undefined;
  }
  if (typeof updatedPublic.metaDescription === 'string') {
    updatedPublic.metaDescription = updatedPublic.metaDescription.trim().slice(0, 320) || undefined;
  }

  const propRef = doc(db, 'properties', id);
  try {
    const snap = await getDoc(propRef);
    const existingServerCreatedAt = snap.exists() ? snap.data().serverCreatedAt : serverTimestamp();
    await setDoc(
      propRef,
      cleanUndefined({
        ...updatedPublic,
        updatedAt: nowIso,
        authorizedEmails: authEmails,
        serverCreatedAt: existingServerCreatedAt,
        serverUpdatedAt: serverTimestamp(),
      })
    );

    const noteRef = doc(db, 'property_notes', id);
    if (saleRemarks) {
      const noteSnap = await getDoc(noteRef);
      if (noteSnap.exists()) {
        await updateDoc(noteRef, {
          saleRemarks: saleRemarks.slice(0, 2000),
          updatedBy: session.user.email,
          authorizedEmails: authEmails,
          serverUpdatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(noteRef, {
          propertyId: id,
          saleRemarks: saleRemarks.slice(0, 2000),
          updatedBy: session.user.email,
          authorizedEmails: authEmails,
          serverCreatedAt: serverTimestamp(),
          serverUpdatedAt: serverTimestamp(),
        });
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `properties/${id}`);
  }

  // Safely clean up media exclusively removed from this property (never delete images used elsewhere)
  if (nextPatch.images !== undefined) {
    const previousUrls = new Set(current.images || [current.imageUrl]);
    const retainedUrls = new Set(updatedPublic.images || [updatedPublic.imageUrl]);
    const otherPropertyUrls = new Set<string>();
    for (const p of allProperties) {
      if (p.id === id) continue;
      if (p.imageUrl) otherPropertyUrls.add(p.imageUrl);
      for (const img of p.images || []) otherPropertyUrls.add(img);
    }
    for (const oldUrl of previousUrls) {
      if (!retainedUrls.has(oldUrl) && !otherPropertyUrls.has(oldUrl)) {
        const mediaId = extractMediaId(oldUrl);
        if (mediaId) {
          deleteDoc(doc(db, 'property_media', mediaId)).catch(() => {});
        } else {
          deleteCloudStorageObjectIfUnused(oldUrl).catch(() => {});
        }
      }
    }
  }

  await writeAuditLog({
    actorEmail: session.user.email,
    actorRole: session.user.role,
    action: nextStatus === 'sold' && current.status !== 'sold' ? 'PROPERTY_MARKED_SOLD' : 'PROPERTY_UPDATED',
    targetType: 'property',
    targetId: id,
    summary: `Updated ${updatedPublic.code} (status: ${updatedPublic.status}).`,
  });

  return {
    ...updatedPublic,
    saleRemarks,
  };
}

export async function deletePropertyWithVault(
  id: string,
  allProperties: Property[],
  session: AuthSession,
  adminUsers: AdminUser[]
): Promise<void> {
  if (session.user.role !== 'SUPER ADMIN') {
    throw new Error('Only Super Administrators can delete property listings.');
  }
  const target = allProperties.find((p) => p.id === id);
  if (!target) {
    throw new Error('Property not found.');
  }

  const authEmails = getAuthorizedEmailList(adminUsers, session.user.email);
  const { saleRemarks, ...publicFields } = target;

  // Archive to deleted_properties vault FIRST to protect against accidental deletion
  try {
    await setDoc(
      doc(db, 'deleted_properties', id),
      cleanUndefined({
        id,
        propertyCode: target.code,
        propertyTitle: target.title,
        propertyJson: JSON.stringify(publicFields),
        saleRemarks: saleRemarks || undefined,
        deletedByEmail: session.user.email,
        authorizedEmails: authEmails,
        serverCreatedAt: serverTimestamp(),
      })
    );
    await deleteDoc(doc(db, 'properties', id));
    await deleteDoc(doc(db, 'property_notes', id)).catch(() => {});
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `properties/${id}`);
  }

  await writeAuditLog({
    actorEmail: session.user.email,
    actorRole: session.user.role,
    action: 'PROPERTY_ARCHIVED_TO_VAULT',
    targetType: 'property',
    targetId: id,
    summary: `Moved ${target.code} (${target.title}) to Recovery Vault.`,
  });
}

export async function restoreDeletedPropertyFromVault(
  record: DeletedPropertyRecord,
  session: AuthSession,
  adminUsers: AdminUser[]
): Promise<void> {
  if (session.user.role !== 'SUPER ADMIN') {
    throw new Error('Only Super Administrators can restore deleted properties.');
  }

  const parsed = JSON.parse(record.propertyJson) as Property;
  const authEmails = getAuthorizedEmailList(adminUsers, session.user.email);

  try {
    await setDoc(
      doc(db, 'properties', parsed.id),
      cleanUndefined({
        ...parsed,
        authorizedEmails: authEmails,
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      })
    );
    if (record.saleRemarks && record.saleRemarks.trim()) {
      await setDoc(doc(db, 'property_notes', parsed.id), {
        propertyId: parsed.id,
        saleRemarks: record.saleRemarks.trim().slice(0, 2000),
        updatedBy: session.user.email,
        authorizedEmails: authEmails,
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      });
    }
    await deleteDoc(doc(db, 'deleted_properties', record.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `properties/${parsed.id}`);
  }

  await writeAuditLog({
    actorEmail: session.user.email,
    actorRole: session.user.role,
    action: 'PROPERTY_RESTORED',
    targetType: 'property',
    targetId: parsed.id,
    summary: `Restored ${parsed.code} (${parsed.title}) from Recovery Vault.`,
  });
}

export async function createPublicEnquiryInDb(payload: {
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
}): Promise<Enquiry> {
  const id = `ENQ-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;
  const cleanEmail = payload.email?.trim().slice(0, 140) || undefined;
  const created: Enquiry = {
    id,
    name: payload.name.trim().slice(0, 120),
    phone: payload.phone.trim().slice(0, 40),
    email: cleanEmail,
    buyerType: String(payload.buyerType || 'Direct Buyer').trim().slice(0, 100),
    propertyId: payload.propertyId ? String(payload.propertyId).slice(0, 128) : undefined,
    propertyTitle: String(payload.propertyTitle || 'General Tumakuru Advisory').trim().slice(0, 240),
    propertyCategory: payload.propertyCategory,
    source: payload.source || 'Web Form',
    status: 'new',
    assignedTo: 'Shwetha',
    notes: String(payload.notes || '').trim().slice(0, 2000),
    preferredLocation: payload.preferredLocation?.trim().slice(0, 200) || undefined,
    preferredDate: payload.preferredDate ? String(payload.preferredDate).slice(0, 40) : undefined,
    createdAt: new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
  };

  try {
    await setDoc(
      doc(db, 'enquiries', id),
      cleanUndefined({
        ...created,
        authorizedEmails: [BOOTSTRAP_SUPER_ADMIN_EMAIL],
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `enquiries/${id}`);
  }

  return created;
}

export async function createPublicSearchRequestInDb(payload: {
  name: string;
  phone: string;
  category: 'all' | 'agricultural' | 'residential' | 'industrial';
  preferredLocation: string;
  budgetGuideline: string;
  notes: string;
}): Promise<{ enquiry: Enquiry; mandate: BuyerMandate }> {
  const trimmedName = payload.name.trim().slice(0, 120);
  const trimmedPhone = payload.phone.trim().slice(0, 40);
  const trimmedLocation = payload.preferredLocation.trim().slice(0, 200);
  const mappedCategory =
    payload.category === 'residential' || payload.category === 'industrial'
      ? payload.category
      : 'agricultural';

  const budgetLabelMap: Record<string, string> = {
    any: 'Flexible / Any Budget',
    under50: 'Under ₹50 Lakhs',
    '50to1cr': '₹50 Lakhs – ₹1.00 Crore',
    '1crto3cr': '₹1.00 Cr – ₹3.00 Crores',
    '3crto5cr': '₹3.00 Cr – ₹5.00 Crores',
    '5crto10cr': '₹5.00 Cr – ₹10.00 Crores',
    above10cr: '₹10.00 Cr+',
  };
  const resolvedBudget =
    budgetLabelMap[String(payload.budgetGuideline || 'any')] ||
    String(payload.budgetGuideline || 'Flexible / Any Budget').trim();

  const enqId = `ENQ-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;
  const mndId = `MND-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;
  const cleanNotes = payload.notes.trim();
  const createdLabel = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const enquiry: Enquiry = {
    id: enqId,
    name: trimmedName,
    phone: trimmedPhone,
    buyerType: 'Custom Location Search Request',
    propertyTitle: `Custom Region Search: ${trimmedLocation} (${payload.category === 'all' ? 'All Categories' : mappedCategory})`.slice(0, 240),
    source: 'Web Form',
    status: 'new',
    assignedTo: 'Shwetha',
    preferredLocation: trimmedLocation,
    notes: (cleanNotes
      ? `Budget: ${resolvedBudget}. ${cleanNotes}`
      : `Custom location search request submitted from homepage for "${trimmedLocation}" (${resolvedBudget}).`
    ).slice(0, 2000),
    createdAt: createdLabel,
  };

  const mandate: BuyerMandate = {
    id: mndId,
    clientName: trimmedName,
    organization: 'Custom Location Search Request',
    phone: trimmedPhone,
    category: mappedCategory,
    preferredTaluks: [trimmedLocation],
    customLocation: trimmedLocation,
    budgetRange: resolvedBudget.slice(0, 100),
    extentRequired: 'Custom Requirement',
    requirements: (cleanNotes
      ? `Preferred Location / Region: ${trimmedLocation}. ${cleanNotes}`
      : `Visitor requested matching options in custom location: ${trimmedLocation}.`
    ).slice(0, 2000),
    urgency: 'Immediate',
    status: 'Active',
  };

  try {
    await setDoc(
      doc(db, 'enquiries', enqId),
      cleanUndefined({
        ...enquiry,
        authorizedEmails: [BOOTSTRAP_SUPER_ADMIN_EMAIL],
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      })
    );
    await setDoc(
      doc(db, 'mandates', mndId),
      cleanUndefined({
        ...mandate,
        authorizedEmails: [BOOTSTRAP_SUPER_ADMIN_EMAIL],
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `enquiries/${enqId}`);
  }

  return { enquiry, mandate };
}

export async function createSellerSubmissionInDb(payload: {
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
}): Promise<{ submission: SellerSubmission; referenceCode: string }> {
  const mappedCategory: PropertyCategory =
    payload.category === 'res' || payload.category === 'residential'
      ? 'residential'
      : payload.category === 'ind' || payload.category === 'industrial'
        ? 'industrial'
        : 'agricultural';

  const prefix =
    mappedCategory === 'agricultural'
      ? 'TR-AG'
      : mappedCategory === 'residential'
        ? 'TR-RS'
        : 'TR-IN';
  const code = `${prefix}-${Math.floor(200 + Math.random() * 700)}`;
  const rawId = payload.submissionId?.trim();
  const submissionId =
    rawId && /^[a-zA-Z0-9_-]{4,128}$/.test(rawId)
      ? rawId
      : `SELL-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;

  const cleanTaluk = payload.taluk.trim().slice(0, 80);
  const cleanVillage = payload.village?.trim().slice(0, 120) || undefined;
  const locationLabel = cleanVillage
    ? `${cleanVillage}, ${cleanTaluk} Taluk`
    : `${cleanTaluk} Taluk, Tumakuru`;

  const cleanPhotos = (payload.photoUrls || [])
    .map((u) => sanitizeImageUrl(u))
    .filter((u): u is string => Boolean(u))
    .slice(0, 20);

  const submission: SellerSubmission = {
    id: submissionId,
    referenceCode: code,
    ownerName: payload.ownerName.trim().slice(0, 120),
    mobile: `+91 ${payload.mobile.trim()}`.slice(0, 40),
    whatsapp: payload.whatsapp ? `+91 ${payload.whatsapp.trim()}`.slice(0, 40) : undefined,
    email: payload.email?.trim().slice(0, 140) || undefined,
    category: mappedCategory,
    taluk: cleanTaluk,
    village: cleanVillage,
    locationLabel: locationLabel.slice(0, 200),
    extent: (payload.extent.trim() || 'Pending Verification').slice(0, 100),
    expectedPrice: (payload.expectedPrice.trim() || 'On Request').slice(0, 100),
    negotiable: Boolean(payload.negotiable),
    description: payload.description?.trim().slice(0, 4000) || undefined,
    highlights: (payload.highlights || []).map((h) => String(h).slice(0, 100)).slice(0, 20),
    notes: String(payload.notes || '').trim().slice(0, 2000),
    photoUrls: cleanPhotos,
    status: 'pending_review',
    publishedPropertyId: '',
    createdAt: new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
  };

  try {
    await setDoc(
      doc(db, 'seller_submissions', submissionId),
      cleanUndefined({
        ...submission,
        authorizedEmails: [BOOTSTRAP_SUPER_ADMIN_EMAIL],
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `seller_submissions/${submissionId}`);
  }

  return { submission, referenceCode: code };
}

export async function updateSellerSubmissionStatusInDb(
  id: string,
  status: SellerSubmissionStatus,
  session: AuthSession,
  adminUsers: AdminUser[],
  notes?: string
): Promise<void> {
  const authEmails = getAuthorizedEmailList(adminUsers, session.user.email);
  try {
    await updateDoc(
      doc(db, 'seller_submissions', id),
      cleanUndefined({
        status,
        reviewedByEmail: session.user.email,
        ...(notes !== undefined ? { notes: notes.slice(0, 2000) } : {}),
        authorizedEmails: authEmails,
        serverUpdatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `seller_submissions/${id}`);
  }
}

export async function approveSellerSubmissionAsDraftInDb(
  submission: SellerSubmission,
  session: AuthSession,
  adminUsers: AdminUser[]
): Promise<Property> {
  const authEmails = getAuthorizedEmailList(adminUsers, session.user.email);
  const fallbackAsset =
    submission.category === 'residential'
      ? '/src/assets/images/resi_gated_plots_1796011080605.jpg'
      : submission.category === 'industrial'
        ? '/src/assets/images/ind_kiadb_logistics_1796011081743.jpg'
        : '/src/assets/images/agri_coconut_areca_1796011079338.jpg';

  const propId = `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const promotedPhotos: string[] = [];
  for (const rawUrl of submission.photoUrls || []) {
    const promoted = await promoteSellerPhotoToPropertyMedia(rawUrl, authEmails, propId);
    if (promoted) promotedPhotos.push(promoted);
  }
  const images = promotedPhotos.length > 0 ? promotedPhotos : [fallbackAsset];

  const created = await createPropertyInDb(
    {
      code: submission.referenceCode,
      title: `${submission.extent} ${submission.category === 'agricultural' ? 'Agricultural Parcel' : submission.category === 'residential' ? 'Residential Property' : 'Industrial Land'} in ${submission.taluk}`,
      category: submission.category,
      subCategory:
        submission.category === 'agricultural'
          ? 'Farm & Plantation'
          : submission.category === 'residential'
            ? 'Residential Plot'
            : 'Industrial Parcel',
      taluk: submission.taluk,
      corridor: submission.taluk.toLowerCase(),
      locationLabel: submission.locationLabel,
      extentLabel: submission.extent,
      priceLabel: submission.expectedPrice.startsWith('₹')
        ? submission.expectedPrice
        : `₹${submission.expectedPrice}`,
      priceUnit: submission.negotiable ? 'Negotiable' : 'Fixed Price',
      negotiable: submission.negotiable,
      status: 'draft',
      featured: false,
      legalBadge: 'Pending Legal Audit',
      legalChecks: submission.highlights.length > 0 ? submission.highlights : ['RTC Verification Pending'],
      description:
        submission.description ||
        submission.notes ||
        `Owner submission ${submission.referenceCode} from ${submission.ownerName} (${submission.mobile}).`,
      imageUrl: images[0],
      images,
      highlights: submission.highlights,
      saleRemarks: `Seller: ${submission.ownerName} · Mobile: ${submission.mobile}${submission.email ? ` · Email: ${submission.email}` : ''}. ${submission.notes}`.trim(),
    },
    session,
    adminUsers
  );

  try {
    await updateDoc(doc(db, 'seller_submissions', submission.id), {
      status: 'approved',
      publishedPropertyId: created.id,
      reviewedByEmail: session.user.email,
      authorizedEmails: authEmails,
      serverUpdatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `seller_submissions/${submission.id}`);
  }

  return created;
}

export async function updateEnquiryInDb(
  id: string,
  patch: Partial<Enquiry>,
  session: AuthSession,
  adminUsers: AdminUser[]
): Promise<void> {
  const ref = doc(db, 'enquiries', id);
  const authEmails = getAuthorizedEmailList(adminUsers, session.user.email);
  try {
    await updateDoc(
      ref,
      cleanUndefined({
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.assignedTo !== undefined ? { assignedTo: patch.assignedTo } : {}),
        ...(patch.notes !== undefined ? { notes: patch.notes.slice(0, 2000) } : {}),
        authorizedEmails: authEmails,
        serverUpdatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `enquiries/${id}`);
  }
}

export async function addMandateInDb(
  payload: Omit<BuyerMandate, 'id'>,
  session: AuthSession,
  adminUsers: AdminUser[]
): Promise<BuyerMandate> {
  const id = `MND-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;
  const authEmails = getAuthorizedEmailList(adminUsers, session.user.email);
  const customLoc = payload.customLocation?.trim().slice(0, 200) || undefined;
  const mandate: BuyerMandate = {
    id,
    ...payload,
    preferredTaluks:
      payload.preferredTaluks.length > 0
        ? payload.preferredTaluks
        : customLoc
          ? [customLoc]
          : [],
    customLocation: customLoc,
    status: 'Active',
  };

  try {
    await setDoc(
      doc(db, 'mandates', id),
      cleanUndefined({
        ...mandate,
        authorizedEmails: authEmails,
        serverCreatedAt: serverTimestamp(),
        serverUpdatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `mandates/${id}`);
  }
  return mandate;
}

export async function saveSiteContentInDb(
  current: SiteContent,
  patch: Partial<SiteContent>,
  session: AuthSession,
  adminUsers: AdminUser[]
): Promise<SiteContent> {
  const mergedMetrics = {
    ...current.metrics,
    ...(patch.metrics ?? {}),
  };
  const updated: SiteContent = {
    heroTagline: String(patch.heroTagline ?? current.heroTagline ?? '').slice(0, 200),
    heroHeadlineLine1: String(patch.heroHeadlineLine1 ?? current.heroHeadlineLine1 ?? '').slice(0, 160),
    heroHeadlineLine2: String(patch.heroHeadlineLine2 ?? current.heroHeadlineLine2 ?? '').slice(0, 160),
    heroSubtext: String(patch.heroSubtext ?? current.heroSubtext ?? '').slice(0, 600),
    kannadaMotto: String(patch.kannadaMotto ?? current.kannadaMotto ?? '').slice(0, 200),
    officeAddress: String(patch.officeAddress ?? current.officeAddress ?? '').slice(0, 240),
    phoneDisplay: String(patch.phoneDisplay ?? current.phoneDisplay ?? '').slice(0, 40),
    whatsappNumber: String(patch.whatsappNumber ?? current.whatsappNumber ?? '').slice(0, 30),
    email: String(patch.email ?? current.email ?? '').slice(0, 120),
    metrics: {
      titleClear: String(mergedMetrics.titleClear ?? '100%').slice(0, 20),
      acresBrokered: String(mergedMetrics.acresBrokered ?? '68+').slice(0, 20),
      hiddenMarkup: String(mergedMetrics.hiddenMarkup ?? '₹0').slice(0, 20),
    },
    seoTitle: String(patch.seoTitle ?? current.seoTitle ?? '').slice(0, 200),
    seoDescription: String(patch.seoDescription ?? current.seoDescription ?? '').slice(0, 400),
  };
  const authEmails = getAuthorizedEmailList(adminUsers, session.user.email);
  const ref = doc(db, 'site_content', 'main');
  try {
    await setDoc(ref, {
      ...updated,
      authorizedEmails: authEmails,
      serverUpdatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'site_content/main');
  }
  await writeAuditLog({
    actorEmail: session.user.email,
    actorRole: session.user.role,
    action: 'CMS_SETTINGS_UPDATED',
    targetType: 'site_content',
    targetId: 'main',
    summary: 'Updated website CMS content / SEO metadata.',
  });
  return updated;
}

export async function createSystemBackupSnapshot(params: {
  reason: string;
  session: AuthSession;
  properties: Property[];
  enquiries: Enquiry[];
  mandates: BuyerMandate[];
  siteContent: SiteContent;
  adminUsers: AdminUser[];
}): Promise<SystemBackupRecord> {
  const id = `bkp_${Date.now()}`;
  const authEmails = getAuthorizedEmailList(params.adminUsers, params.session.user.email);
  const snapshotJson = JSON.stringify({
    exportedAt: new Date().toISOString(),
    properties: params.properties,
    enquiries: params.enquiries,
    mandates: params.mandates,
    siteContent: params.siteContent,
    adminUsers: params.adminUsers,
  });

  if (snapshotJson.length > 740000) {
    throw new Error('Backup payload exceeds Firestore single-document snapshot limit.');
  }

  try {
    await setDoc(doc(db, 'system_backups', id), {
      id,
      reason: params.reason.slice(0, 160),
      createdByEmail: params.session.user.email,
      propertyCount: params.properties.length,
      enquiryCount: params.enquiries.length,
      mandateCount: params.mandates.length,
      snapshotJson,
      authorizedEmails: authEmails,
      serverCreatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `system_backups/${id}`);
  }

  return {
    id,
    reason: params.reason,
    createdByEmail: params.session.user.email,
    propertyCount: params.properties.length,
    enquiryCount: params.enquiries.length,
    mandateCount: params.mandates.length,
    snapshotJson,
    createdAt: new Date().toISOString(),
  };
}

export async function ensureDailyAutomaticBackup(session: AuthSession): Promise<void> {
  try {
    const email = session.user.email.toLowerCase();
    const isBootstrap = email === BOOTSTRAP_SUPER_ADMIN_EMAIL;
    const authFilter: QueryConstraint[] = isBootstrap
      ? []
      : [where('authorizedEmails', 'array-contains', email)];
    const snap = await getDocs(query(collection(db, 'system_backups'), ...authFilter));
    const now = Date.now();
    const hasRecent = snap.docs.some((d) => {
      const ts = d.data().serverCreatedAt;
      if (ts && typeof ts.toDate === 'function') {
        return now - ts.toDate().getTime() < 24 * 60 * 60 * 1000;
      }
      return false;
    });
    if (hasRecent) return;

    const [propsSnap, enqSnap, mndSnap, siteSnap, usersSnap] = await Promise.all([
      getDocs(query(collection(db, 'properties'), ...authFilter)),
      getDocs(query(collection(db, 'enquiries'), ...authFilter)),
      getDocs(query(collection(db, 'mandates'), ...authFilter)),
      getDoc(doc(db, 'site_content', 'main')),
      getDocs(query(collection(db, 'admin_users'), ...authFilter)),
    ]);

    const properties = propsSnap.docs.map((d) =>
      stripFirestoreMetaFromProperty(d.data() as Record<string, unknown>)
    );
    const enquiries = enqSnap.docs.map((d) =>
      stripFirestoreMeta<Enquiry>(d.data() as Record<string, unknown>)
    );
    const mandates = mndSnap.docs.map((d) =>
      stripFirestoreMeta<BuyerMandate>(d.data() as Record<string, unknown>)
    );
    const adminUsers = usersSnap.docs.map((d) =>
      stripFirestoreMeta<AdminUser>(d.data() as Record<string, unknown>)
    );
    const siteContent = siteSnap.exists()
      ? stripFirestoreMeta<SiteContent>(siteSnap.data() as Record<string, unknown>)
      : ({} as SiteContent);

    await createSystemBackupSnapshot({
      reason: 'Scheduled Automatic Daily Backup',
      session,
      properties,
      enquiries,
      mandates,
      siteContent,
      adminUsers,
    });
  } catch (err) {
    console.error('Automatic daily backup skipped:', err);
  }
}
