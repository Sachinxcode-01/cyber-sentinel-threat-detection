/**
 * Phase 09 – core history types.
 * Shared between services, API routes and UI components.
 */

export type AssessmentStatus = 'complete' | 'partial' | 'inconclusive';
export type RetentionDays = 7 | 30 | 90 | 365 | -1; // -1 = until manually deleted

/** Minimal record returned by the scan history API. */
export interface HistoryScanRecord {
  /** Database UUID (scan_history.id) */
  id: string;
  /** Client-side scan identifier */
  scanId: string;
  /** User-editable title (sanitized) */
  title: string | null;
  /** Scanner category used */
  scannerType: string;
  /** Input classification */
  inputType: string;
  /** 0-100 or null for inconclusive */
  riskScore: number | null;
  riskLevel: string;
  assessmentStatus: AssessmentStatus;
  categories: string[];
  findingsCount: number;
  analyzedContentPreview: string;
  isBookmarked: boolean;
  summaryPayload: {
    engineVersion?: string;
    rulesVersion?: string;
    extractedUrls?: string[];
    explanations?: string[];
  };
  analyzedAt: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string | null;
}

/** Filters accepted by the history list endpoint */
export interface HistoryFilters {
  search?: string;
  scannerType?: string;
  riskLevel?: string;
  assessmentStatus?: AssessmentStatus;
  isBookmarked?: boolean;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
  sortBy?: 'newest' | 'oldest' | 'highest_risk' | 'lowest_risk' | 'recently_updated';
}

/** Minimal collection record */
export interface CollectionRecord {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  itemCount?: number;
}

/** Personal analytics summary */
export interface PersonalAnalyticsSummary {
  totalScans: number;
  highRiskCount: number;
  criticalRiskCount: number;
  incompleteCount: number;
  bookmarkedCount: number;
  avgRiskScore: number | null;
  mostCommonCategory: string | null;
  latestAssessmentAt: string | null;
  scansByDay: Array<{ date: string; count: number }>;
  riskDistribution: Array<{ level: string; count: number }>;
  categoryDistribution: Array<{ category: string; count: number }>;
  scannerBreakdown: Array<{ scannerType: string; count: number }>;
}
