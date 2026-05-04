export interface PrivacyPolicy {
  id: string;
  title: string;
  mdx: string;
  version: string;
  updatedAt: string;
  isActive: boolean;
  companyName: string;
  language: string;
  status: "Active" | "Archived" | "Draft";
  effectiveDate: string;
  contactEmail: string;
  previousVersionUrl?: string;
  relatedPolicies?: { title: string; href: string }[];
  tldr: string[];
  highlights: string[];
  dataCategories: string[];
  thirdPartyServices: string[];
  userRights: string[];
}
