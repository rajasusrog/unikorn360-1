import { 
  CreatorApplicationFormData, 
  CreatorApplicationRecord, 
  ApplicationStatus,
  CreatorEvaluation,
  CreatorStatusLookupResult
} from '../types/creator';
import { servicesDb } from '../lib/supabase';
import { sanitizeCsvCell } from '../lib/securityPolicy';
import { CREATOR_CATEGORIES, CREATOR_DISTRICTS } from '../lib/creatorShared';

export const TN_DISTRICTS = [...CREATOR_DISTRICTS];

export const CONTENT_CATEGORIES = [...CREATOR_CATEGORIES];

export const COLLABORATION_TYPES = [
  'UGC Video Creation Only',
  'Sponsored Reel / Short',
  'Video Creation & Publishing',
  'Product Reviews & Unboxing',
  'Photography & Still Assets',
  'Voice-over & Script Narration',
  'Event Coverage & Store Walkthrough',
  'On-location Shooting',
  'Long-term Brand Partnerships'
];

export const EQUIPMENT_OPTIONS = [
  'High-End Smartphone (iPhone / Pixel / Samsung S-series)',
  'Mirrorless / DSLR Camera (Sony, Canon, Fujifilm)',
  'Wireless Lavalier Microphone (DJI, Rode, Hollyland)',
  'Studio Softbox / Key Lighting',
  'Motorized Gimbal / Stabilizer',
  '4K Drone / Aerial Video',
  'Dedicated Video Editing Workstation (Final Cut / Premiere / DaVinci)'
];

export const REGIONAL_DIALECTS = [
  'Standard / Neutral Tamil',
  'Chennai Tamil / Madras Bashai',
  'Kongu Tamil (Coimbatore / Erode / Salem)',
  'Madurai Tamil',
  'Nellai / Tirunelveli Tamil',
  'Thanjavur / Delta Tamil',
  'Kanniyakumari / Nanjil Tamil',
  'North Arcot / Vellore / Tirupathur Tamil'
];

let currentUploadSessionId: string | null = null;
let currentSubmissionSecret: string | null = null;
let inFlightUploadSessionPromise: Promise<{ uploadSessionId: string; submissionSecret: string }> | null = null;

export class CreatorApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly correlationId?: string;
  public readonly retryable: boolean;

  constructor(
    message: string,
    options?: {
      status?: number;
      code?: string;
      correlationId?: string;
      retryable?: boolean;
    }
  ) {
    super(message);
    this.name = 'CreatorApiError';
    this.status = options?.status ?? 500;
    this.code = options?.code || 'CREATOR_API_ERROR';
    this.correlationId = options?.correlationId;
    this.retryable =
      options?.retryable ?? (this.status >= 500 || this.status === 429 || this.status === 408);
  }
}

const SESSION_RESET_ERROR_CODES = new Set([
  'EXPIRED_SESSION',
  'MISSING_UPLOAD_SESSION',
  'INVALID_SESSION_ID',
  'COMPLETED_SESSION',
  'INVALID_SUBMISSION_SECRET',
  'DUPLICATE_SESSION_CONFLICT'
]);

function shouldResetSessionForError(code?: string, message?: string): boolean {
  if (code && SESSION_RESET_ERROR_CODES.has(code)) {
    return true;
  }
  if (!code && typeof message === 'string') {
    return /session has expired|upload session invalid|already been completed/i.test(message);
  }
  return false;
}

function buildSafeClientErrorMessage(rawError: unknown, fallback: string): string {
  if (typeof rawError !== 'string') return fallback;
  const trimmed = rawError.trim();
  if (!trimmed) return fallback;
  // Never surface raw SQL, PostgREST schema traces, or stack traces to browser users
  if (
    /\b(PGRST\d+|SQLSTATE|postgres|postgrest|relation\s+"|column\s+"|syntax error at or near|stack trace)\b/i.test(
      trimmed
    )
  ) {
    return fallback;
  }
  return trimmed.slice(0, 320);
}

try {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem('unikorn360_admin_token');
    window.localStorage.removeItem('unikorn360_admin_pin');
    window.localStorage.removeItem('unikorn360_admin_session');
    window.localStorage.removeItem('unikorn360_creator_network_applications');
  }
} catch {
  // Ignore storage access errors in restricted browsing contexts
}

export interface UploadResult {
  storagePath: string;
  originalFilename: string;
  fileSize: number;
  mimeType: string;
}

const API_BASE_URL = (
  typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_BASE_URL
    ? String((import.meta as any).env.VITE_API_BASE_URL)
    : ''
).replace(/\/+$/, '');

function resolveApiUrl(path: string): string {
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function mapBackendCreatorRecord(app: any): CreatorApplicationRecord {
  const assets = Array.isArray(app.assets) ? app.assets : [];
  const mediaKitAsset = assets.find((a: any) => a.file_type === 'media_kit');
  const insights = app.audience_insights && typeof app.audience_insights === 'object'
    ? app.audience_insights
    : {};

  return {
    id: app.id,
    referenceNumber: app.application_reference,
    fullName: app.full_name || '',
    whatsapp: app.whatsapp_number || '',
    email: app.email || '',
    state: app.state || 'Tamil Nadu',
    district: app.district || '',
    cityTown: app.town || '',
    contactLanguage: app.contact_language || 'Tamil',
    is18Plus: insights.is18Plus !== false,
    primaryPlatform: app.social_platforms?.[0] || 'Instagram',
    instagramUrl: app.instagram_url || '',
    youtubeUrl: app.youtube_url || '',
    otherPlatformUrl: app.other_profile_urls?.[0] || '',
    followerCount: app.follower_count || '',
    subscriberCount: app.subscriber_count || '',
    averageViewsLast10: app.average_views || '',
    publishingFrequency: app.publishing_frequency || '',
    categories: Array.isArray(app.creator_categories) ? app.creator_categories : [],
    otherCategoryText: typeof insights.otherCategoryText === 'string' ? insights.otherCategoryText : '',
    primaryLanguage: app.languages?.[0] || 'Tamil',
    additionalLanguages: Array.isArray(app.languages) ? app.languages.slice(1) : [],
    regionalDialects: Array.isArray(app.dialects) ? app.dialects : [],
    classification: app.creator_classification || 'l1_community',
    audienceLocation: app.audience_location || '',
    genderBreakdown:
      typeof insights.genderBreakdown === 'string'
        ? insights.genderBreakdown
        : typeof insights.gender === 'string'
          ? insights.gender
          : '',
    topAgeGroup:
      typeof insights.topAgeGroup === 'string'
        ? insights.topAgeGroup
        : typeof insights.age === 'string'
          ? insights.age
          : '',
    hasPriorCollabs: app.previous_collaborations?.hasPrior ? 'yes' : 'no',
    priorCollabDetails: app.previous_collaborations?.details || '',
    sampleLinks: Array.isArray(app.portfolio_urls) ? app.portfolio_urls : [],
    uploadedVideos: assets
      .filter((a: any) => a.file_type === 'video_sample')
      .map((a: any) => ({
        id: a.id,
        name: a.original_filename,
        size: Number(a.file_size),
        type: a.mime_type,
        category: 'video' as const,
        progress: 100,
        status: 'ready' as const,
        storagePath: a.storage_path
      })),
    uploadedInsights: assets
      .filter((a: any) => a.file_type === 'audience_insight')
      .map((a: any) => ({
        id: a.id,
        name: a.original_filename,
        size: Number(a.file_size),
        type: a.mime_type,
        category: 'insight' as const,
        progress: 100,
        status: 'ready' as const,
        storagePath: a.storage_path
      })),
    uploadedMediaKit: mediaKitAsset
      ? {
          id: mediaKitAsset.id || 'mk',
          name: mediaKitAsset.original_filename,
          size: Number(mediaKitAsset.file_size),
          type: mediaKitAsset.mime_type || 'application/pdf',
          category: 'mediakit' as const,
          progress: 100,
          status: 'ready' as const,
          storagePath: mediaKitAsset.storage_path
        }
      : null,
    collaborationTypes: Array.isArray(app.collaboration_preferences) ? app.collaboration_preferences : [],
    rateUgcVideo: app.expected_rates?.ugc || '',
    rateSponsoredReel: app.expected_rates?.sponsoredReel || '',
    rateStory: app.expected_rates?.story || '',
    rateAdditionalProduction: app.expected_rates?.additionalProduction || '',
    rateOnLocationDaily: app.expected_rates?.onLocationDaily || '',
    travelAvailability: app.travel_availability || '',
    preferredCampaignLocations:
      typeof insights.preferredCampaignLocations === 'string'
        ? insights.preferredCampaignLocations
        : '',
    equipmentSummary: Array.isArray(insights.equipmentSummary)
      ? insights.equipmentSummary.filter((e: unknown): e is string => typeof e === 'string')
      : [],
    equipmentOther: typeof insights.equipmentOther === 'string' ? insights.equipmentOther : '',
    additionalNotes: typeof insights.additionalNotes === 'string' ? insights.additionalNotes : '',
    consentAccuracy: true,
    consentProcessing: true,
    consentContact: true,
    consentBrandSharing: true,
    submittedAt: app.created_at,
    status: app.application_status as ApplicationStatus,
    adminNotes: typeof app.admin_notes === 'string' ? app.admin_notes : undefined,
    campaignMatches: Array.isArray(app.campaign_matches) ? app.campaign_matches : [],
    payments: Array.isArray(app.payments) ? app.payments : undefined,
    activityLog: Array.isArray(app.activity_log) ? app.activity_log : [],
    evaluations: Array.isArray(app.evaluations) ? app.evaluations : undefined,
    latestScore: typeof app.latest_score === 'number' ? app.latest_score : app.latest_score ? Number(app.latest_score) : undefined
  };
}

export const creatorService = {
  getUploadSessionId: (): string | null => currentUploadSessionId,
  getSubmissionSecret: (): string | null => currentSubmissionSecret,

  resetUploadSession: (): void => {
    currentUploadSessionId = null;
    currentSubmissionSecret = null;
    inFlightUploadSessionPromise = null;
  },

  ensureUploadSession: async (): Promise<{ uploadSessionId: string; submissionSecret: string }> => {
    if (currentUploadSessionId && currentSubmissionSecret) {
      return {
        uploadSessionId: currentUploadSessionId,
        submissionSecret: currentSubmissionSecret
      };
    }

    if (inFlightUploadSessionPromise) {
      return inFlightUploadSessionPromise;
    }

    inFlightUploadSessionPromise = (async () => {
      let res: Response;
      try {
        res = await fetch(resolveApiUrl('/api/creators/upload-session'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
      } catch {
        throw new CreatorApiError(
          'Unable to reach the creator registration server. Please check your internet connection and retry.',
          {
            status: 0,
            code: 'NETWORK_ERROR',
            retryable: true
          }
        );
      }

      const contentType = res.headers.get('content-type') || '';
      const payload = contentType.includes('application/json')
        ? ((await res.json().catch(() => ({}))) as Record<string, any>)
        : {};

      if (!res.ok) {
        if (res.status === 405 || contentType.includes('text/html')) {
          throw new CreatorApiError(
            'Creator upload session service is temporarily unavailable. Please retry in a moment.',
            {
              status: res.status,
              code: 'API_UNAVAILABLE',
              retryable: true
            }
          );
        }

        throw new CreatorApiError(
          buildSafeClientErrorMessage(
            payload.error,
            'Unable to initialize your secure upload session right now. Please try again.'
          ),
          {
            status: res.status,
            code: typeof payload.code === 'string' ? payload.code : 'UPLOAD_SESSION_FAILED',
            correlationId:
              typeof payload.correlationId === 'string' ? payload.correlationId : undefined,
            retryable: typeof payload.retryable === 'boolean' ? payload.retryable : res.status >= 500 || res.status === 429
          }
        );
      }

      if (!payload.uploadSessionId || !payload.submissionSecret) {
        throw new CreatorApiError(
          'Unable to obtain valid upload session credentials. Please retry.',
          {
            status: 502,
            code: 'INVALID_SESSION_RESPONSE',
            retryable: true
          }
        );
      }

      currentUploadSessionId = String(payload.uploadSessionId);
      currentSubmissionSecret = String(payload.submissionSecret);

      return {
        uploadSessionId: currentUploadSessionId,
        submissionSecret: currentSubmissionSecret
      };
    })().finally(() => {
      inFlightUploadSessionPromise = null;
    });

    return inFlightUploadSessionPromise;
  },

  // Obtain active SDK-managed admin access token Bearer header
  getAuthHeaders: async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    const token = await servicesDb.getAccessToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  },

  // Secure File Upload using Supabase Signed Upload URLs with Progress Tracking & Session Binding
  uploadFileSecurely: async (
    file: File,
    category: 'video_sample' | 'audience_insight' | 'media_kit',
    onProgress: (percent: number) => void
  ): Promise<UploadResult> => {
    onProgress(10);

    const session = await creatorService.ensureUploadSession();

    // 1. Request signature from server with uploadSessionId and submissionSecret
    const signRes = await fetch(resolveApiUrl('/api/creators/upload-sign'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uploadSessionId: session.uploadSessionId,
        submissionSecret: session.submissionSecret,
        filename: file.name,
        fileType: file.type || 'application/octet-stream',
        fileSize: file.size,
        category
      })
    });

    if (!signRes.ok) {
      const contentType = signRes.headers.get('content-type') || '';
      const errJson = contentType.includes('application/json')
        ? ((await signRes.json().catch(() => ({}))) as Record<string, any>)
        : {};
      if (signRes.status === 405 || contentType.includes('text/html')) {
        throw new CreatorApiError(
          'Upload authorization service is temporarily unavailable. Please retry in a moment.',
          {
            status: signRes.status,
            code: 'UPLOAD_API_UNAVAILABLE',
            retryable: true
          }
        );
      }
      const errCode = typeof errJson.code === 'string' ? errJson.code : undefined;
      if (shouldResetSessionForError(errCode, errJson.error)) {
        creatorService.resetUploadSession();
      }
      throw new CreatorApiError(
        buildSafeClientErrorMessage(
          errJson.error,
          'Unable to authorize secure file upload right now. Please try again.'
        ),
        {
          status: signRes.status,
          code: errCode || 'UPLOAD_SIGN_FAILED',
          correlationId:
            typeof errJson.correlationId === 'string' ? errJson.correlationId : undefined,
          retryable:
            typeof errJson.retryable === 'boolean'
              ? errJson.retryable
              : signRes.status >= 500 || signRes.status === 429
        }
      );
    }

    const signData = await signRes.json();
    if (signData.uploadSessionId) {
      currentUploadSessionId = signData.uploadSessionId;
    }
    if (signData.submissionSecret) {
      currentSubmissionSecret = signData.submissionSecret;
    }
    onProgress(25);

    // 2. Direct upload using Supabase signed URL (accepts both canonical and legacy mode names)
    if (
      (signData.mode === 'direct_signed_url' || signData.mode === 'signed-url') &&
      signData.signedUrl
    ) {
      return new Promise<UploadResult>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', signData.signedUrl, true);
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const pct = Math.round(25 + (e.loaded / e.total) * 70);
            onProgress(Math.min(pct, 98));
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            onProgress(100);
            resolve({
              storagePath: signData.storagePath,
              originalFilename: file.name,
              fileSize: file.size,
              mimeType: file.type || 'application/octet-stream'
            });
          } else {
            reject(new Error(`Storage rejected upload with status ${xhr.status}.`));
          }
        };

        xhr.onerror = () => {
          reject(new Error('Network error during file upload. Please check connection.'));
        };

        xhr.send(file);
      });
    }

    // 3. Fallback: Server Relay Upload (Node local dev / test mode)
    return new Promise<UploadResult>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = (reader.result as string).split(',')[1];
          onProgress(50);

          const relayRes = await fetch(resolveApiUrl('/api/creators/upload-relay'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              uploadSessionId: currentUploadSessionId,
              submissionSecret: currentSubmissionSecret,
              storagePath: signData.storagePath,
              fileData: base64,
              fileType: file.type || 'application/octet-stream',
              originalFilename: file.name,
              fileSize: file.size,
              category
            })
          });

          if (!relayRes.ok) {
            const err = (await relayRes.json().catch(() => ({}))) as Record<string, any>;
            const errCode = typeof err.code === 'string' ? err.code : undefined;
            if (shouldResetSessionForError(errCode, err.error)) {
              creatorService.resetUploadSession();
            }
            throw new CreatorApiError(
              buildSafeClientErrorMessage(err.error, 'File upload could not be completed. Please retry.'),
              {
                status: relayRes.status,
                code: errCode || 'UPLOAD_RELAY_FAILED',
                correlationId:
                  typeof err.correlationId === 'string' ? err.correlationId : undefined,
                retryable: relayRes.status >= 500 || relayRes.status === 429
              }
            );
          }

          onProgress(100);
          resolve({
            storagePath: signData.storagePath,
            originalFilename: file.name,
            fileSize: file.size,
            mimeType: file.type || 'application/octet-stream'
          });
        } catch (e: any) {
          reject(e);
        }
      };

      reader.onerror = () => reject(new Error('Failed to read file from disk.'));
      reader.readAsDataURL(file);
    });
  },

  // Submit Application to Backend API
  submitApplication: async (
    formData: CreatorApplicationFormData,
    security?: { turnstileToken?: string; website_hp?: string }
  ): Promise<CreatorApplicationRecord> => {
    const session = await creatorService.ensureUploadSession();

    const readyVideos = formData.uploadedVideos.filter((v) => v.status === 'ready' && Boolean(v.storagePath));
    const readyInsights = formData.uploadedInsights.filter((i) => i.status === 'ready' && Boolean(i.storagePath));
    const readyMediaKit =
      formData.uploadedMediaKit && formData.uploadedMediaKit.status === 'ready' && formData.uploadedMediaKit.storagePath
        ? formData.uploadedMediaKit
        : null;

    const payload = {
      ...formData,
      uploadedVideos: readyVideos,
      uploadedInsights: readyInsights,
      uploadedMediaKit: readyMediaKit,
      uploadSessionId: session.uploadSessionId,
      submissionSecret: session.submissionSecret,
      ...(security?.turnstileToken ? { turnstileToken: security.turnstileToken } : {}),
      ...(security?.website_hp !== undefined ? { website_hp: security.website_hp } : {})
    };

    let res: Response;
    try {
      res = await fetch(resolveApiUrl('/api/creators/apply'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch {
      throw new CreatorApiError(
        'Network error while submitting your creator application. Your form details are preserved—please retry.',
        {
          status: 0,
          code: 'NETWORK_ERROR',
          retryable: true
        }
      );
    }

    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? ((await res.json().catch(() => ({}))) as Record<string, any>)
      : {};

    if (!res.ok) {
      if (res.status === 405 || contentType.includes('text/html')) {
        throw new CreatorApiError(
          'Application submission service is temporarily unavailable. Your form details are preserved—please retry shortly.',
          {
            status: res.status,
            code: 'APPLICATION_API_UNAVAILABLE',
            retryable: true
          }
        );
      }
      const errCode = typeof data.code === 'string' ? data.code : undefined;
      if (shouldResetSessionForError(errCode, data.error)) {
        creatorService.resetUploadSession();
      }
      throw new CreatorApiError(
        buildSafeClientErrorMessage(
          data.error,
          'Unable to submit your creator application right now. Please check your details and try again.'
        ),
        {
          status: res.status,
          code: errCode || 'APPLICATION_SUBMIT_FAILED',
          correlationId: typeof data.correlationId === 'string' ? data.correlationId : undefined,
          retryable:
            typeof data.retryable === 'boolean'
              ? data.retryable
              : res.status >= 500 || res.status === 429 || shouldResetSessionForError(errCode, data.error)
        }
      );
    }

    creatorService.resetUploadSession();

    const createdRecord: CreatorApplicationRecord = {
      ...formData,
      uploadedVideos: readyVideos,
      uploadedInsights: readyInsights,
      uploadedMediaKit: readyMediaKit,
      id: data.id || `app-${Date.now()}`,
      referenceNumber: data.referenceNumber,
      submittedAt: new Date().toISOString(),
      status: 'pending'
    };

    return createdRecord;
  },

  // Public Privacy-Safe Application Status Lookup
  checkApplicationStatus: async (
    referenceNumber: string,
    contact: string,
    security?: { turnstileToken?: string; website_hp?: string }
  ): Promise<CreatorStatusLookupResult> => {
    const res = await fetch(resolveApiUrl('/api/creators/status'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        referenceNumber: referenceNumber.trim().toUpperCase(),
        contact: contact.trim(),
        ...(security?.turnstileToken ? { turnstileToken: security.turnstileToken } : {}),
        ...(security?.website_hp !== undefined ? { website_hp: security.website_hp } : {})
      })
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, any>;
    if (!res.ok) {
      throw new CreatorApiError(
        buildSafeClientErrorMessage(
          data.error,
          'Unable to look up application status right now. Please try again.'
        ),
        {
          status: res.status,
          code: typeof data.code === 'string' ? data.code : 'STATUS_LOOKUP_FAILED',
          correlationId: typeof data.correlationId === 'string' ? data.correlationId : undefined,
          retryable: res.status >= 500 || res.status === 429
        }
      );
    }

    if (!data?.application || typeof data.application !== 'object') {
      throw new CreatorApiError('Status service returned an unexpected response. Please try again.', {
        status: 502,
        code: 'STATUS_RESPONSE_INVALID',
        retryable: true
      });
    }

    return data.application as CreatorStatusLookupResult;
  },

  // Fetch Applications and Intelligence Stats for Admin Dashboard
  getApplications: async (filters?: {
    status?: string;
    classification?: string;
    district?: string;
    town?: string;
    language?: string;
    dialect?: string;
    category?: string;
    platform?: string;
    followerRange?: string;
    search?: string;
  }): Promise<{ applications: CreatorApplicationRecord[]; stats: any }> => {
    const queryParams = new URLSearchParams();
    if (filters?.status && filters.status !== 'all') queryParams.append('status', filters.status);
    if (filters?.classification && filters.classification !== 'all') queryParams.append('classification', filters.classification);
    if (filters?.district && filters.district !== 'all') queryParams.append('district', filters.district);
    if (filters?.town) queryParams.append('town', filters.town);
    if (filters?.language && filters.language !== 'all') queryParams.append('language', filters.language);
    if (filters?.dialect && filters.dialect !== 'all') queryParams.append('dialect', filters.dialect);
    if (filters?.category && filters.category !== 'all') queryParams.append('category', filters.category);
    if (filters?.platform && filters.platform !== 'all') queryParams.append('platform', filters.platform);
    if (filters?.followerRange && filters.followerRange !== 'all') queryParams.append('followerRange', filters.followerRange);
    if (filters?.search) queryParams.append('search', filters.search);

    const url = resolveApiUrl(`/api/admin/creators${queryParams.toString() ? `?${queryParams.toString()}` : ''}`);
    const res = await fetch(url, {
      headers: await creatorService.getAuthHeaders()
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error || `Request failed with status ${res.status}`);
    }

    const data = await res.json();
    if (Array.isArray(data.applications)) {
      const mappedApps: CreatorApplicationRecord[] = data.applications.map(mapBackendCreatorRecord);
      return { applications: mappedApps, stats: data.stats || null };
    }
    return { applications: [], stats: null };
  },

  // Fetch Full Dossier with Assets and Evaluations (mapped to CreatorApplicationRecord)
  getApplicationDossier: async (id: string): Promise<CreatorApplicationRecord> => {
    const res = await fetch(resolveApiUrl(`/api/admin/creators/${id}`), {
      headers: await creatorService.getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Failed to fetch dossier (${res.status})`);
    }
    const data = await res.json();
    return mapBackendCreatorRecord(data.application);
  },

  // Generate Short-Lived Signed Download URL for Admin Preview
  getSignedDownloadUrl: async (storagePath: string): Promise<string | null> => {
    const res = await fetch(resolveApiUrl('/api/admin/creators/signed-download'), {
      method: 'POST',
      headers: await creatorService.getAuthHeaders(),
      body: JSON.stringify({ storagePath })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to get signed download URL');
    }
    const data = await res.json();
    return data.signedUrl;
  },

  // Update Status & Notes in Supabase
  updateApplicationStatus: async (
    id: string, 
    status: ApplicationStatus, 
    notes?: string
  ): Promise<void> => {
    const res = await fetch(resolveApiUrl(`/api/admin/creators/${id}/status`), {
      method: 'PATCH',
      headers: await creatorService.getAuthHeaders(),
      body: JSON.stringify({ status, adminNotes: notes })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Status update failed (${res.status})`);
    }
  },

  // Update Internal Campaign Matches
  updateCampaignMatches: async (id: string, campaignMatches: string[]): Promise<void> => {
    const res = await fetch(resolveApiUrl(`/api/admin/creators/${id}/campaigns`), {
      method: 'PATCH',
      headers: await creatorService.getAuthHeaders(),
      body: JSON.stringify({ campaignMatches })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Campaign update failed (${res.status})`);
    }
  },

  // Record Creator Payment
  recordPayment: async (id: string, payment: {
    campaign_name: string;
    amount: number;
    status: 'paid' | 'processing' | 'pending';
    payment_date: string;
    reference_utr?: string;
    notes?: string;
  }): Promise<void> => {
    const res = await fetch(resolveApiUrl(`/api/admin/creators/${id}/payments`), {
      method: 'POST',
      headers: await creatorService.getAuthHeaders(),
      body: JSON.stringify(payment)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to record payment');
    }
  },

  // Save 100-Point UNIKORN360 Creator Score Evaluation Matrix
  submitEvaluation: async (id: string, evaluation: CreatorEvaluation): Promise<{ total_score: number }> => {
    const res = await fetch(resolveApiUrl(`/api/admin/creators/${id}/evaluate`), {
      method: 'POST',
      headers: await creatorService.getAuthHeaders(),
      body: JSON.stringify(evaluation)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to submit evaluation score.');
    }

    const data = await res.json();
    return { total_score: data.total_score || 0 };
  },

  deleteApplication: async (id: string): Promise<void> => {
    const res = await fetch(resolveApiUrl(`/api/admin/creators/${id}`), {
      method: 'DELETE',
      headers: await creatorService.getAuthHeaders()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || `Delete failed (${res.status})`);
    }
  },

  buildCSVContent: (apps: CreatorApplicationRecord[]): string => {
    const includePayments = apps.some(app => Array.isArray(app.payments));

    const headers = [
      'Reference',
      'Name',
      'Status',
      'Classification',
      'UNIKORN360 Creator Score / 100',
      'WhatsApp',
      'Email',
      'District',
      'City/Town',
      'Primary Platform',
      'Followers',
      'Subscribers',
      'Average Views',
      'Categories',
      'Languages',
      'Regional Dialects',
      'UGC Rate (INR)',
      'Sponsored Reel Rate (INR)',
      'Story Rate (INR)',
      'On-Location Daily Rate (INR)',
      'Assigned Campaigns',
      ...(includePayments ? ['Total Paid (INR)'] : []),
      'Submitted Date'
    ];

    const rows = apps.map(app => {
      const totalPaid = (app.payments || [])
        .filter(p => p.status === 'paid')
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

      return [
        sanitizeCsvCell(app.referenceNumber),
        sanitizeCsvCell(app.fullName),
        sanitizeCsvCell(app.status),
        sanitizeCsvCell(app.classification),
        sanitizeCsvCell(app.latestScore ?? 'Not Evaluated'),
        sanitizeCsvCell(app.whatsapp),
        sanitizeCsvCell(app.email),
        sanitizeCsvCell(app.district),
        sanitizeCsvCell(app.cityTown),
        sanitizeCsvCell(app.primaryPlatform),
        sanitizeCsvCell(app.followerCount),
        sanitizeCsvCell(app.subscriberCount),
        sanitizeCsvCell(app.averageViewsLast10),
        sanitizeCsvCell(app.categories.join('; ')),
        sanitizeCsvCell([app.primaryLanguage, ...(app.additionalLanguages || [])].join('; ')),
        sanitizeCsvCell((app.regionalDialects || []).join('; ')),
        sanitizeCsvCell(app.rateUgcVideo),
        sanitizeCsvCell(app.rateSponsoredReel),
        sanitizeCsvCell(app.rateStory),
        sanitizeCsvCell(app.rateOnLocationDaily),
        sanitizeCsvCell((app.campaignMatches || []).join('; ')),
        ...(includePayments ? [sanitizeCsvCell(totalPaid)] : []),
        sanitizeCsvCell(new Date(app.submittedAt).toLocaleDateString())
      ];
    });

    return [headers.map((h) => sanitizeCsvCell(h)).join(','), ...rows.map(r => r.join(','))].join('\n');
  },

  exportCSV: async (customApps?: CreatorApplicationRecord[]): Promise<void> => {
    let apps = customApps;
    if (!apps || apps.length === 0) {
      const result = await creatorService.getApplications();
      apps = result.applications;
    }
    if (!apps || apps.length === 0) return;

    const csvBody = creatorService.buildCSVContent(apps);
    const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', objectUrl);
    link.setAttribute('download', `unikorn360_creator_intelligence_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
};
