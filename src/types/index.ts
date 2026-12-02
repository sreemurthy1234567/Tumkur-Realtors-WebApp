export type PropertyCategory = 'agricultural' | 'residential' | 'industrial';

export type PropertyStatus = 'published' | 'draft' | 'under_offer' | 'unavailable' | 'sold';

export type PublicRoute =
  | 'home'
  | 'agricultural'
  | 'residential-industrial'
  | 'sell'
  | 'admin-login'
  | 'reset-password'
  | 'admin';

export type AdminTab =
  | 'dashboard'
  | 'manage-properties'
  | 'add-property'
  | 'categories'
  | 'enquiries'
  | 'seller-submissions'
  | 'mandates'
  | 'cms-content'
  | 'media'
  | 'seo'
  | 'users'
  | 'settings';

export interface Property {
  id: string;
  code: string;
  surveyNo: string;
  title: string;
  category: PropertyCategory;
  subCategory: string;
  taluk: string;
  corridor: string;
  locationLabel: string;
  extentLabel: string;
  acresNumeric?: number;
  priceLabel: string;
  priceUnit: string;
  totalPriceCrores: number;
  negotiable: boolean;
  status: PropertyStatus;
  soldDate?: string;
  saleRemarks?: string;
  featured: boolean;
  legalBadge: string;
  legalChecks: string[];
  description: string;
  metaDescription?: string;
  imageUrl: string;
  images?: string[];
  youtubeUrl?: string;
  galleryCount: number;
  propertyLead?: string;
  specs: {
    label: string;
    value: string;
  }[];
  highlights: string[];
  annualRevenue?: string;
  waterSource?: string;
  soilType?: string;
  roadFrontage?: string;
  powerSupply?: string;
  views: number;
  leadsCount: number;
  createdAt: string;
}

export type EnquiryStatus = 'new' | 'callback' | 'in_progress' | 'scheduled' | 'closed';

export interface Enquiry {
  id: string;
  name: string;
  phone: string;
  whatsapp?: string;
  email?: string;
  buyerType: string;
  propertyId?: string;
  propertyTitle: string;
  propertyCategory?: PropertyCategory;
  source: 'WhatsApp' | 'Web Form' | 'Site Visit' | 'Seller Desk';
  status: EnquiryStatus;
  assignedTo: string;
  notes: string;
  preferredLocation?: string;
  preferredDate?: string;
  createdAt: string;
}

export type SellerSubmissionStatus = 'pending_review' | 'approved' | 'rejected';

export interface SellerSubmission {
  id: string;
  referenceCode: string;
  ownerName: string;
  mobile: string;
  whatsapp?: string;
  email?: string;
  category: PropertyCategory;
  taluk: string;
  village?: string;
  locationLabel: string;
  extent: string;
  expectedPrice: string;
  negotiable: boolean;
  description?: string;
  highlights: string[];
  notes: string;
  photoUrls?: string[];
  status: SellerSubmissionStatus;
  publishedPropertyId?: string;
  reviewedByEmail?: string;
  createdAt: string;
}

export interface BuyerMandate {
  id: string;
  clientName: string;
  organization: string;
  phone: string;
  category: PropertyCategory;
  preferredTaluks: string[];
  customLocation?: string;
  budgetRange: string;
  extentRequired: string;
  requirements: string;
  urgency: 'Immediate' | '30 Days' | 'Quarter';
  status: 'Active' | 'Matched' | 'Closed';
}

export interface SiteContent {
  heroTagline: string;
  heroHeadlineLine1: string;
  heroHeadlineLine2: string;
  heroSubtext: string;
  kannadaMotto: string;
  officeAddress: string;
  phoneDisplay: string;
  whatsappNumber: string;
  email: string;
  metrics: {
    titleClear: string;
    acresBrokered: string;
    hiddenMarkup: string;
  };
  seoTitle: string;
  seoDescription: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'SUPER ADMIN' | 'PROPERTY LEAD' | 'LEGAL AUDITOR';
  status: 'Active' | 'Invited';
  lastActive: string;
}

export interface DeletedPropertyRecord {
  id: string;
  propertyCode: string;
  propertyTitle: string;
  propertyJson: string;
  saleRemarks?: string;
  deletedByEmail: string;
  deletedAt: string;
}

export interface SystemBackupRecord {
  id: string;
  reason: string;
  createdByEmail: string;
  propertyCount: number;
  enquiryCount: number;
  mandateCount: number;
  snapshotJson: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface AuthSession {
  token: string;
  uid?: string;
  user: {
    name: string;
    email: string;
    role: 'SUPER ADMIN' | 'PROPERTY LEAD';
  };
}
