import { api } from "@/lib/api";
import type { AuthUser } from "@/lib/auth";
import type { Paginated } from "@/lib/mappers";

export type AuthResponse = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
};

export const authApi = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>("/auth/login", { email, password }, false),
  register: (payload: {
    name: string;
    email: string;
    phone?: string;
    password: string;
  }) => api.post<AuthResponse>("/auth/register", payload, false),
  me: () => api.get<AuthUser>("/auth/me"),
  updateMe: (body: Record<string, unknown>) =>
    api.put<AuthUser>("/auth/me", body),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    api.post<AuthUser>("/auth/me/password", body),
  uploadAvatar: async (file: File) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("avatar", file);
    const res = await fetch(`${base}/auth/me/avatar`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(
        json?.error?.message || json?.message || "Failed to upload photo"
      );
    }
    return json.data as AuthUser;
  },
};

export type StoreDto = {
  id: string;
  code: string;
  name: string;
  city: string;
  state?: string | null;
  pincode?: string | null;
  address?: string | null;
  phone: string;
  email?: string | null;
  managerId?: string | null;
  manager?: { id: string; name: string; email?: string } | null;
  gstin?: string | null;
  workingHours?: string | null;
  notes?: string | null;
  status: string;
  openedOn?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    leads?: number;
    projects?: number;
    users?: number;
    quotations?: number;
  };
};

export const storesApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<StoreDto>>("/stores", query),
  get: (id: string) => api.get<StoreDto>(`/stores/${id}`),
  create: (body: Record<string, unknown>) => api.post<StoreDto>("/stores", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<StoreDto>(`/stores/${id}`, body),
  remove: (id: string) => api.delete<{ id: string }>(`/stores/${id}`),
};

export type LeadDto = {
  id: string;
  clientName: string;
  phone: string;
  alternatePhone?: string | null;
  email?: string | null;
  clientAddress?: string | null;
  storeId?: string | null;
  store?: { id: string; name: string; code: string } | null;
  projectName?: string | null;
  projectType?: string | null;
  scope?: string | null;
  budget?: string | null;
  source?: string | null;
  campaignType?: string | null;
  campaignId?: string | null;
  campaignName?: string | null;
  campaignUrl?: string | null;
  createdFromWhatsApp?: boolean;
  status: string;
  salesOwnerId?: string | null;
  salesOwner?: { id: string; name: string } | null;
  assignedToId?: string | null;
  assignedTo?: { id: string; name: string } | null;
  description?: string | null;
  latestRemark?: string | null;
  tentativeStart?: string | null;
  financialYear?: string | null;
  tags?: string | null;
  createdAt: string;
  updatedAt: string;
  followUps?: Array<{
    id: string;
    date: string;
    type: string;
    note?: string | null;
    by?: { id: string; name: string } | null;
    nextDate?: string | null;
    nextTime?: string | null;
  }>;
  quotations?: Array<{ id: string }>;
  _count?: { quotations: number };
  project?: { id: string; name: string } | null;
};

export type LeadQuotationSummaryBucket = {
  count: number;
  amount: number;
};

export type WhatsAppInboxItemDto = {
  id: string;
  clientName: string;
  phone: string;
  status: string;
  projectId?: string | null;
  projectName?: string | null;
  projectStatus?: string | null;
  assignedToId?: string | null;
  salesOwnerId?: string | null;
  assigneeName?: string | null;
  leadOwnerName?: string | null;
  updatedAt: string;
  viewMode?: "project" | "lead" | "campaign" | "vendor" | "archive";
  campaignType?: string | null;
  campaignName?: string | null;
  campaignUrl?: string | null;
  vendorId?: string | null;
  displayTitle?: string;
  displaySubtitle?: string;
  lastMessage?: {
    body?: string | null;
    preview?: string;
    mediaType?: string | null;
    direction?: string;
    createdAt?: string;
  } | null;
  unreadCount: number;
  hasConversation: boolean;
  hasLead?: boolean;
  contactId?: string | null;
  isSalesLead?: boolean;
  canAddToLeads?: boolean;
  archived?: boolean;
  deletedAt?: string | null;
};

export type LeadMessageDto = {
  id: string;
  leadId: string;
  direction: "INBOUND" | "OUTBOUND";
  channel: string;
  body?: string | null;
  templateName?: string | null;
  mediaUrl?: string | null;
  mediaType?: "image" | "document" | "video" | "audio" | null;
  mediaFilename?: string | null;
  locationLat?: number | null;
  locationLng?: number | null;
  locationName?: string | null;
  locationAddress?: string | null;
  externalId?: string | null;
  status: "PENDING" | "SENT" | "DELIVERED" | "READ" | "FAILED";
  sentBy?: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
  warning?: string;
  forwarded?: boolean;
  rawPayload?: {
    status?: string;
    type?: string;
    location?: {
      latitude?: number;
      longitude?: number;
      name?: string;
      address?: string;
    };
    locationLat?: number;
    locationLng?: number;
    locationName?: string;
    locationAddress?: string;
    errors?: Array<{
      code?: number;
      title?: string;
      message?: string;
      error_data?: { details?: string };
    }>;
  } | null;
};

export type LeadSendMessageResult = LeadMessageDto & {
  messages?: LeadMessageDto[];
};

function postLeadMessageWithProgress(
  url: string,
  form: FormData,
  token: string | null,
  onUploadProgress?: (percent: number) => void
): Promise<LeadSendMessageResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.timeout = 10 * 60 * 1000;
    xhr.upload.onprogress = (event) => {
      if (!onUploadProgress) return;
      if (event.lengthComputable && event.total > 0) {
        onUploadProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
        return;
      }
      onUploadProgress(0);
    };
    xhr.upload.onload = () => onUploadProgress?.(100);
    xhr.onload = () => {
      let json: { data?: LeadSendMessageResult; error?: { message?: string }; message?: string } | null =
        null;
      try {
        json = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        json = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve((json?.data || json) as LeadSendMessageResult);
        return;
      }
      reject(
        new Error(
          json?.error?.message ||
            json?.message ||
            (xhr.status === 413
              ? "File is too large to upload."
              : "Failed to send attachment")
        )
      );
    };
    xhr.onerror = () => reject(new Error("Network error while sending the file. Check your connection and try again."));
    xhr.ontimeout = () =>
      reject(new Error("Upload timed out. Large files can take a few minutes — try again on a stable connection."));
    xhr.send(form);
  });
}

export type LeadWorkspaceDto = {
  lead: LeadDto;
  quotations: Array<{
    id: string;
    title: string;
    status: string;
    amount: number | string;
    version: number;
    createdAt: string;
    updatedAt: string;
    clientName: string;
  }>;
  quotationSummary: {
    total: LeadQuotationSummaryBucket;
    internalPending: LeadQuotationSummaryBucket;
    clientNegotiation: LeadQuotationSummaryBucket;
    clientAccepted: LeadQuotationSummaryBucket;
  };
  followUps: NonNullable<LeadDto["followUps"]>;
  messages?: LeadMessageDto[];
  counts: {
    quotations: number;
    followUps: number;
    deals: number;
  };
};

export type LeadAssigneeUserDto = {
  id: string;
  name: string;
  role?: string;
  roleLabel?: string | null;
  accessRoleKey?: string | null;
};

export type LeadAssigneesDto = {
  all: LeadAssigneeUserDto[];
  sales: LeadAssigneeUserDto[];
  designTeam: LeadAssigneeUserDto[];
};

export const leadsApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<LeadDto>>("/leads", query),
  listAssignees: () => api.get<LeadAssigneesDto>("/leads/assignees"),
  get: (id: string) => api.get<LeadDto>(`/leads/${id}`),
  getWorkspace: (id: string) =>
    api.get<LeadWorkspaceDto>(`/leads/${id}/workspace`),
  create: (body: Record<string, unknown>) => api.post<LeadDto>("/leads", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<LeadDto>(`/leads/${id}`, body),
  remove: (id: string) => api.delete<{ id: string }>(`/leads/${id}`),
  addFollowUp: (id: string, body: Record<string, unknown>) =>
    api.post(`/leads/${id}/follow-ups`, body),
  bulkUpdate: (body: {
    leadIds: string[];
    action: string;
    assigneeIds?: string[];
    status?: string;
    source?: string;
    projectType?: string;
  }) => api.post<{ updated: number }>("/leads/bulk", body),
  bulkDelete: (leadIds: string[]) =>
    api.post<{ updated: number }>("/leads/bulk", {
      leadIds,
      action: "DELETE",
    }),
  convertToProject: (
    id: string,
    payload: { projectId?: string; projectName?: string }
  ) =>
    api.post<{ project: { id: string; name: string }; lead: LeadDto }>(
      `/leads/${id}/convert-to-project`,
      payload
    ),
  listMessages: (id: string) =>
    api.get<LeadMessageDto[]>(`/leads/${id}/messages`),
  addToLeads: (body: {
    contactId?: string;
    leadId?: string;
    storeId?: string | null;
  }) =>
    api.post<{ lead: LeadDto; alreadyLead?: boolean }>(
      "/leads/messaging/add-to-leads",
      body
    ),
  getMessagingInbox: (query?: {
    search?: string;
    viewMode?: "project" | "lead" | "campaign" | "vendor" | "archive";
    leadStatus?: string;
    projectStatus?: string;
    campaignType?: string;
    status?: string;
    projectId?: string;
    leadId?: string;
  }) => api.get<WhatsAppInboxItemDto[]>("/leads/messaging/inbox", query),
  archiveMessagingProfile: (body: {
    contactId?: string;
    leadId?: string;
    phone?: string;
    clientName?: string;
  }) =>
    api.post<{
      id: string;
      contactId: string;
      leadId?: string | null;
      phone?: string;
      clientName?: string;
      deletedAt?: string | null;
    }>("/leads/messaging/archive", body),
  restoreMessagingProfile: (body: { contactId?: string; leadId?: string }) =>
    api.post<{
      id: string;
      contactId: string;
      leadId?: string | null;
      phone?: string;
      clientName?: string;
      deletedAt?: string | null;
    }>("/leads/messaging/restore", body),
  sendMessage: async (
    id: string,
    payload: {
      body?: string;
      templateName?: string;
      languageCode?: string;
      bodyValues?: string[];
      useTemplate?: boolean;
      file?: File;
      files?: File[];
      locationLat?: number;
      locationLng?: number;
      locationName?: string;
      locationAddress?: string;
      onUploadProgress?: (percent: number) => void;
    }
  ): Promise<LeadSendMessageResult> => {
    const { onUploadProgress, ...rest } = payload;
    const files = (rest.files || []).filter(Boolean);
    if (rest.file) files.unshift(rest.file);
    if (files.length) {
      const { tokenStorage } = await import("@/lib/auth");
      const base = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
      ).replace(/\/$/, "");
      const token = tokenStorage.getAccessToken();
      const form = new FormData();
      if (rest.body?.trim()) form.append("body", rest.body.trim());
      files.forEach((file) => form.append("file", file, file.name || "document"));
      return postLeadMessageWithProgress(
        `${base}/leads/${id}/messages`,
        form,
        token,
        onUploadProgress
      );
    }
    return api.post<LeadSendMessageResult>(`/leads/${id}/messages`, rest);
  },
  deleteMessage: (leadId: string, messageId: string) =>
    api.delete<{ id: string }>(`/leads/${leadId}/messages/${messageId}`),
  forwardMessage: (leadId: string, messageId: string, leadIds: string[]) =>
    api.post<{
      forwarded: number;
      failed: Array<{ leadId: string; error: string }>;
      targets: Array<{ leadId: string; clientName: string | null }>;
    }>(`/leads/${leadId}/messages/${messageId}/forward`, { leadIds }),
};

export type WhatsAppStatusDto = {
  provider: string;
  environment: string;
  configured: boolean;
  webhookReady: boolean;
  appSecretSet: boolean;
  phoneNumberId: string | null;
  businessAccountId: string | null;
  apiVersion: string;
  defaultTemplate: string | null;
  defaultLanguage: string;
  templateCheck: {
    ok: boolean;
    reason?: string;
    approvedTemplates?: string[];
  };
  approvedTemplates: Array<{
    name: string;
    language: string;
    category?: string | null;
    bodyParamCount?: number;
    headerFormat?: string | null;
    bodyText?: string | null;
    footerText?: string | null;
    buttons?: Array<{ type: string; text: string }>;
  }>;
  templatePreviewDefaults?: {
    headerImage?: string | null;
    servicesLine?: string | null;
  };
  webhookPath: string;
  recommendedWebhookUrl?: string | null;
  publicApiUrlConfigured?: boolean;
  inboundMessageCount?: number;
  webhookActivity?: {
    lastReceivedAt: string | null;
    lastProcessed: number;
    totalReceived: number;
    lastError: string | null;
  };
};

export const messagingApi = {
  getStatus: () => api.get<WhatsAppStatusDto>("/webhooks/status"),
};

export type MetaLeadAdsStatusDto = {
  enabled: boolean;
  configured: boolean;
  hasAccessToken: boolean;
  hasDedicatedAccessToken?: boolean;
  usingWhatsAppTokenFallback?: boolean;
  hasVerifyToken: boolean;
  hasAppSecret: boolean;
  pageId?: string | null;
  pageName?: string | null;
  adAccountId?: string | null;
  apiVersion: string;
  defaultSource: string;
  recommendedWebhookUrl?: string | null;
  webhookPath: string;
  verifyTokenHint: string;
  subscribeField: string;
  /** Facebook Page Lead Generation Terms of Service */
  leadgenTosAccepted?: boolean | null;
  leadgenTosAcceptUrl?: string | null;
  leadgenTosError?: string | null;
};

export type MetaAdsCampaignDto = {
  key: string;
  campaignId?: string | null;
  campaignName: string;
  campaignUrl?: string | null;
  leadCount: number;
  /** CRM leads linked to this campaign id/name */
  crmLeadCount?: number;
  /** Meta Ads Manager insights lead actions */
  metaLeadCount?: number;
  byStatus: Array<{ status: string; count: number }>;
  lastLeadAt?: string | null;
  source: "crm" | "meta" | "both";
  metaStatus?: string | null;
  configuredStatus?: string | null;
  objective?: string | null;
  dailyBudget?: string | null;
  lifetimeBudget?: string | null;
  startTime?: string | null;
  stopTime?: string | null;
  updatedTime?: string | null;
  destinationType?: string | null;
  callToAction?: string | null;
  whatsappPhone?: string | null;
};

export type MetaLeadAdsLeadDto = {
  id: string;
  clientName: string;
  phone: string;
  email?: string | null;
  status: string;
  source?: string | null;
  campaignType?: string | null;
  campaignId?: string | null;
  campaignName?: string | null;
  campaignUrl?: string | null;
  metaLeadgenId?: string | null;
  latestRemark?: string | null;
  createdAt: string;
  assignedTo?: { id: string; name: string } | null;
  salesOwner?: { id: string; name: string } | null;
};

export type MetaAdsOverviewDto = {
  connection: MetaLeadAdsStatusDto;
  stats: {
    total: number;
    today: number;
    week: number;
    byStatus: { status: string; count: number }[];
  };
  recent: Array<{
    id: string;
    clientName: string;
    phone: string;
    status: string;
    campaignName?: string | null;
    createdAt: string;
  }>;
  features: Array<{
    key: string;
    label: string;
    ready: boolean;
    href: string;
  }>;
};

export type MetaLeadAdsSyncResultDto = {
  pages: number;
  forms: number;
  scanned: number;
  created: number;
  merged: number;
  duplicates: number;
  skipped: number;
  errors: number;
  pageResults: Array<{
    pageId: string;
    pageName?: string | null;
    forms: number;
    created: number;
    merged: number;
    duplicates: number;
    skipped: number;
    errors: number;
    errorSamples: string[];
  }>;
};

export const metaLeadAdsApi = {
  getStatus: () => api.get<MetaLeadAdsStatusDto>("/meta-leads/status"),
  getBalance: () =>
    api.get<{
      adAccountId: string;
      currency?: string;
      balance?: number | null;
      kind?: "available" | "due";
      addFundsUrl: string;
      error?: string | null;
    }>("/meta-leads/balance"),
  getOverview: () => api.get<MetaAdsOverviewDto>("/meta-leads/overview"),
  listLeads: (query?: {
    search?: string;
    page?: number;
    limit?: number;
    campaignKey?: string;
    campaignId?: string;
    campaignName?: string;
  }) =>
    api.get<{
      items: MetaLeadAdsLeadDto[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>("/meta-leads/leads", query),
  listCampaigns: (query?: { search?: string }) =>
    api.get<{
      items: MetaAdsCampaignDto[];
      total: number;
      adAccountId?: string | null;
      metaError?: string | null;
      fromMeta?: boolean;
    }>("/meta-leads/campaigns", query),
  createCampaign: (body: {
    name: string;
    objective?: string;
    status?: "PAUSED" | "ACTIVE";
    specialAdCategories?: string[];
  }) => api.post<MetaAdsCampaignDto>("/meta-leads/campaigns", body),
  publishFullLeadAd: (body: MetaAdsPublishPayload) =>
    api.post<MetaAdsPublishResultDto>("/meta-leads/campaigns/publish", body),
  updateAdSetBudget: (id: string, dailyBudget: number) =>
    api.post<{
      id: string;
      dailyBudget?: string | null;
      campaignDailyBudget?: string | null;
      budgetOn?: "campaign" | "adset";
    }>(`/meta-leads/adsets/${encodeURIComponent(id)}/budget`, { dailyBudget }),
  listAdSets: (query?: { search?: string }) =>
    api.get<{
      items: MetaAdsAdSetDto[];
      total: number;
      adAccountId?: string | null;
      metaError?: string | null;
      fromMeta?: boolean;
    }>("/meta-leads/adsets", query),
  listAds: (query?: { search?: string }) =>
    api.get<{
      items: MetaAdsAdDto[];
      total: number;
      adAccountId?: string | null;
      metaError?: string | null;
      fromMeta?: boolean;
    }>("/meta-leads/ads", query),
  setDeliveryStatus: (body: {
    level: "campaign" | "adset" | "ad";
    id: string;
    status: "ACTIVE" | "PAUSED";
  }) =>
    api.post<{
      id: string;
      level: string;
      name?: string | null;
      status: string;
      configuredStatus: string;
    }>("/meta-leads/delivery", body),
  listLeadForms: () =>
    api.get<{ items: MetaLeadFormDto[]; pageId: string }>("/meta-leads/lead-forms"),
  uploadAdImage: (body: {
    imageUrl?: string;
    imageBase64?: string;
    imageHash?: string;
    imageName?: string;
  }) => api.post<{ hash: string; adAccountId: string }>("/meta-leads/ad-images", body),
  getCampaign: (
    campaignKey: string,
    query?: { page?: number; limit?: number; search?: string; sync?: string }
  ) =>
    api.get<{
      campaign: MetaAdsCampaignDto;
      leads: {
        items: MetaLeadAdsLeadDto[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      };
      emptyReason?: string | null;
      isWhatsAppCampaign?: boolean;
      sync?: {
        scanned: number;
        created: number;
        merged: number;
        duplicates: number;
        skipped: number;
        errors: number;
      } | null;
    }>(`/meta-leads/campaigns/${encodeURIComponent(campaignKey)}`, query),
  getInsights: (query?: { datePreset?: string }) =>
    api.get<MetaAdsInsightsDto>("/meta-leads/insights", query),
  syncAll: (body?: { limit?: number; formId?: string }) =>
    api.post<MetaLeadAdsSyncResultDto>("/meta-leads/sync", body || {}),
};

export type MetaAdsAdSetDto = {
  id: string;
  name: string;
  status?: string | null;
  configuredStatus?: string | null;
  campaignId?: string | null;
  campaignName?: string | null;
  dailyBudget?: string | null;
  campaignDailyBudget?: string | null;
  lifetimeBudget?: string | null;
  optimizationGoal?: string | null;
  billingEvent?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  updatedTime?: string | null;
  countries?: string[];
};

export type MetaAdsAdDto = {
  id: string;
  name: string;
  status?: string | null;
  configuredStatus?: string | null;
  adsetId?: string | null;
  adsetName?: string | null;
  campaignId?: string | null;
  campaignName?: string | null;
  updatedTime?: string | null;
  creativeId?: string | null;
  creativeName?: string | null;
  thumbnailUrl?: string | null;
  title?: string | null;
  body?: string | null;
};

export type MetaLeadFormDto = {
  id: string;
  name: string;
  status?: string | null;
  leadsCount?: number;
  createdTime?: string | null;
  locale?: string | null;
};

export type MetaAdsPublishPayload = {
  name: string;
  objective?: string;
  status?: "PAUSED" | "ACTIVE";
  specialAdCategories?: string[];
  dailyBudget: number;
  ageMin?: number;
  ageMax?: number;
  countries?: string[];
  gender?: "all" | "male" | "female";
  genders?: number[];
  primaryText?: string;
  headline?: string;
  description?: string;
  ctaType?: string;
  link?: string;
  imageUrl?: string;
  imageBase64?: string;
  imageHash?: string;
  imageName?: string;
  leadFormId?: string;
  formName?: string;
  privacyUrl?: string;
  privacyLinkText?: string;
  adsetName?: string;
  adName?: string;
  creativeName?: string;
  startTime?: string;
  endTime?: string;
};

export type MetaAdsPublishResultDto = {
  key: string;
  campaignId: string;
  campaignName: string;
  adsetId: string;
  formId: string;
  creativeId: string;
  adId: string;
  imageHash?: string | null;
  metaStatus: string;
  objective: string;
  source: string;
  adAccountId: string;
  pageId: string;
  dailyBudget: number;
};

export type MetaAdsInsightMetricsDto = {
  impressions: number;
  clicks: number;
  spend: number;
  cpc?: number | null;
  ctr?: number | null;
  reach?: number | null;
  frequency?: number | null;
  leads: number;
  costPerLead?: number | null;
  dateStart?: string | null;
  dateStop?: string | null;
  campaignId?: string | null;
  campaignName?: string | null;
  crmLeads?: number;
};

export type MetaAdsInsightsDto = {
  datePreset: string;
  range: { start: string; end: string };
  connection: MetaLeadAdsStatusDto;
  crm: {
    totalLeads: number;
    byStatus: Array<{ status: string; count: number }>;
    bySource: Array<{ source: string; count: number }>;
    byCampaign: Array<{
      key: string;
      campaignId?: string | null;
      campaignName: string;
      leadCount: number;
    }>;
    daily: Array<{ date: string; leads: number }>;
  };
  meta: {
    adAccountId?: string | null;
    error?: string | null;
    account?: MetaAdsInsightMetricsDto | null;
    balance?: {
      currency?: string;
      balance?: number | null;
      amountSpent?: number | null;
      spendCap?: number | null;
      prepaid?: boolean;
      kind?: "available" | "due";
      error?: string | null;
    } | null;
    campaigns: MetaAdsInsightMetricsDto[];
    daily: Array<{
      date?: string | null;
      impressions: number;
      clicks: number;
      spend: number;
      leads: number;
    }>;
  };
};

export type TelephonyStatusDto = {
  provider: string;
  configured: boolean;
  sipConfigured: boolean;
  amiConfigured: boolean;
  httpConfigured: boolean;
  exotelConfigured?: boolean;
  knowlarityConfigured?: boolean;
  knowlarityMissing?: string[];
  knowlarityKNumber?: string | null;
  knowlarityCallerId?: string | null;
  knowlarityLogPushUrl?: string | null;
  clickToCallReady: boolean;
  webrtcReady: boolean;
  sipHost: string | null;
  sipPort: number;
  sipDid: string | null;
  sipTrunkName: string;
  sipCodecs: string;
  sipWssUrl: string | null;
  sipUsername: string | null;
  defaultExtension: string | null;
  exotelSubdomain?: string | null;
  exotelCallerId?: string | null;
  exotelMissing?: string[];
  exotelTrial?: boolean;
  exotelLive?: {
    authOk?: boolean;
    subdomain?: string;
    accountType?: string | null;
    accountStatus?: string | null;
    kycStatus?: string | null;
    callerId?: string | null;
    exophoneCount?: number;
    message?: string | null;
  } | null;
  webhookPath: string;
  recommendedWebhookUrl?: string | null;
  publicApiUrlConfigured?: boolean;
  webhookActivity?: {
    lastReceivedAt: string | null;
    lastProcessed: number;
    totalReceived: number;
    lastError: string | null;
  };
};

export type CallLogDto = {
  id: string;
  leadId?: string | null;
  userId?: string | null;
  direction: string;
  status: string;
  fromNumber?: string | null;
  toNumber: string;
  agentExtension?: string | null;
  didNumber?: string | null;
  durationSec?: number | null;
  recordingUrl?: string | null;
  externalId?: string | null;
  provider: string;
  note?: string | null;
  startedAt: string;
  endedAt?: string | null;
  lead?: { id: string; clientName: string; phone: string } | null;
  user?: { id: string; name: string; sipExtension?: string | null } | null;
};

export const telephonyApi = {
  getStatus: () => api.get<TelephonyStatusDto>("/telephony/status"),
  listCalls: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<CallLogDto>>("/telephony/calls", query),
  clickToCall: (body: {
    to?: string;
    phone?: string;
    leadId?: string;
    extension?: string;
    agentNumber?: string;
    note?: string;
  }) =>
    api.post<{
      call: CallLogDto;
      originate: { mode: string; dialFallback?: string; message?: string };
    }>("/telephony/calls", body),
  saveExotel: (body: { exophone?: string; agentNumber?: string }) =>
    api.put<TelephonyStatusDto & { saved?: { exophone?: string; agentNumber?: string } }>(
      "/telephony/exotel",
      body
    ),
};

export type CustomerWebsiteShop = {
  account: { id: string; email: string; phone: string; lastLoginAt?: string | null } | null;
  addresses: Array<{
    id: string;
    name: string;
    phone: string;
    line1: string;
    city: string;
    state: string;
    pin: string;
  }>;
  cart: Array<{
    id: string;
    title: string;
    quantity: number;
    price?: number;
    discountedPrice: number;
    imgs?: { thumbnails?: string[]; previews?: string[] };
  }>;
  wishlist: Array<{
    id: string;
    title: string;
    price?: number;
    discountedPrice: number;
    imgs?: { thumbnails?: string[]; previews?: string[] };
  }>;
  orders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    projectId?: string | null;
    total: number;
    createdAt: string;
    items: Array<{ id: string; title: string; quantity: number; price: number; imageUrl?: string | null }>;
  }>;
  projects?: Array<{
    id: string;
    name: string;
    status: string;
    statusLabel: string;
    progress: number;
    projectType?: string;
    address?: string;
    startDate?: string | null;
    endDate?: string | null;
    latestRemark?: string;
  }>;
};

export type CustomerDto = {
  id: string;
  name: string;
  phone: string;
  alternatePhone?: string | null;
  email?: string | null;
  storeId?: string | null;
  store?: { id: string; name: string } | null;
  type: string;
  status: string;
  city?: string | null;
  address?: string | null;
  source?: string | null;
  ownerId?: string | null;
  owner?: { id: string; name: string } | null;
  tags?: string | null;
  notes?: string | null;
  lastContact?: string | null;
  createdAt: string;
  updatedAt: string;
  websiteUser?: { id: string; email: string; phone: string; lastLoginAt?: string | null } | null;
  websiteShop?: CustomerWebsiteShop | null;
  _count?: { projects?: number };
};

export type CustomerMessageKind = "whatsapp" | "broadcast" | "marketing";

export type CustomerMessageSendResult = {
  kind: CustomerMessageKind;
  sent: number;
  failed: number;
  results: Array<{
    customerId: string;
    name: string;
    phone: string;
    ok: boolean;
    error?: string;
    templateName?: string | null;
    messageStatus?: string | null;
    deliveryStatus?: string | null;
    warning?: string | null;
    to?: string | null;
    waId?: string | null;
  }>;
};

export const customersApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<CustomerDto>>("/customers", query),
  get: (id: string) => api.get<CustomerDto>(`/customers/${id}`),
  create: (body: Record<string, unknown>) =>
    api.post<CustomerDto>("/customers", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<CustomerDto>(`/customers/${id}`, body),
  updateOrderStatus: (id: string, orderId: string, status: string) =>
    api.put<CustomerWebsiteShop["orders"][number]>(`/customers/${id}/orders/${orderId}`, {
      status,
    }),
  convertOrderToProject: (id: string, orderId: string) =>
    api.post<{
      alreadyConverted?: boolean;
      project: NonNullable<CustomerWebsiteShop["projects"]>[number];
      order: CustomerWebsiteShop["orders"][number];
    }>(`/customers/${id}/orders/${orderId}/convert-to-project`, {}),
  remove: (id: string) => api.delete<{ id: string }>(`/customers/${id}`),
  sendMessages: async (body: {
    customerIds: string[];
    kind: CustomerMessageKind;
    body?: string;
    templateName?: string;
    languageCode?: string;
    headerImage?: File;
  }) => {
    if (body.headerImage) {
      const { tokenStorage } = await import("@/lib/auth");
      const base = (
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
      ).replace(/\/$/, "");
      const token = tokenStorage.getAccessToken();
      const form = new FormData();
      form.append("customerIds", JSON.stringify(body.customerIds));
      form.append("kind", body.kind);
      if (body.body?.trim()) form.append("body", body.body.trim());
      if (body.templateName) form.append("templateName", body.templateName);
      if (body.languageCode) form.append("languageCode", body.languageCode);
      form.append("headerImage", body.headerImage);
      const res = await fetch(`${base}/customers/messages`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      const text = await res.text();
      const json = text ? JSON.parse(text) : null;
      if (!res.ok) {
        throw new Error(
          json?.error?.message || json?.message || "Failed to send WhatsApp"
        );
      }
      return json.data as CustomerMessageSendResult;
    }
    return api.post<CustomerMessageSendResult>("/customers/messages", body);
  },
};

export type DashboardDto = {
  summary: {
    stores: number;
    leads: number;
    openLeads: number;
    wonLeads: number;
    customers: number;
    projects: number;
    activeProjects: number;
    quotations: number;
    quotationsSent: number;
    revenueCollected: number | string;
    revenueThisMonth: number | string;
    pendingPayments: number | string;
    pendingPaymentCount: number;
    warrantyOpen: number;
    warrantyOverdue: number;
    followUpsDueCount?: number;
  };
  view?: "sales" | "operations";
  pipeline: Array<{ stage: string; count: number }>;
  storePerformance: Array<{
    id: string;
    store: string;
    city: string;
    leads: number;
    projects: number;
    revenue: number;
    conversion: string;
  }>;
  followUpsDue: Array<{
    id: string;
    leadId: string;
    client: string;
    store: string;
    type: string;
    when: string;
    overdue: boolean;
  }>;
  recentLeads: LeadDto[];
  recentProjects: Array<{
    id: string;
    name: string;
    clientName?: string | null;
    status: string;
    progress: number;
    store?: { id: string; name: string } | null;
    assignedTo?: { id: string; name: string } | null;
  }>;
  recentQuotations: Array<{
    id: string;
    title: string;
    client: string;
    amount: number;
    status: string;
    store?: { id: string; name: string } | null;
    createdAt: string;
  }>;
};

export const dashboardApi = {
  get: (storeId?: string) =>
    api.get<DashboardDto>("/dashboard", storeId ? { storeId } : undefined),
};

export type DesignGenerationDto = {
  id: string;
  mode: "designing" | "elevation";
  style: string;
  scope: string;
  userPrompt?: string | null;
  enrichedPrompt?: string | null;
  analysis?: string | null;
  sourceImageUrl?: string | null;
  sourceImageUrls?: string[] | null;
  resultImageUrl: string;
  threadId?: string;
  createdAt: string;
};

function postDesignGenerateWithTimeout(
  url: string,
  form: FormData,
  token: string | null,
  options?: { signal?: AbortSignal; timeoutMs?: number }
): Promise<DesignGenerationDto> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    /** Multi-image edits commonly take 3–8 minutes end-to-end. */
    xhr.timeout = options?.timeoutMs ?? 10 * 60 * 1000;

    const onAbort = () => {
      try {
        xhr.abort();
      } catch {
        /* ignore */
      }
    };
    options?.signal?.addEventListener("abort", onAbort);

    xhr.onload = () => {
      options?.signal?.removeEventListener("abort", onAbort);
      let json: {
        data?: DesignGenerationDto;
        error?: { message?: string };
        message?: string;
      } | null = null;
      try {
        json = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        json = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && json?.data) {
        resolve(json.data);
        return;
      }
      reject(
        new Error(
          json?.error?.message ||
            json?.message ||
            (xhr.status === 413
              ? "Images are too large to upload."
              : "Image generation failed")
        )
      );
    };
    xhr.onerror = () => {
      options?.signal?.removeEventListener("abort", onAbort);
      reject(
        new Error(
          "Failed to fetch. The image may still be generating — checking history…"
        )
      );
    };
    xhr.ontimeout = () => {
      options?.signal?.removeEventListener("abort", onAbort);
      reject(
        new Error(
          "Generation timed out. The image may still be generating — checking history…"
        )
      );
    };
    xhr.onabort = () => {
      options?.signal?.removeEventListener("abort", onAbort);
      reject(
        new Error(
          options?.signal?.aborted
            ? "Generation cancelled"
            : "Generation timed out. Please try again."
        )
      );
    };
    xhr.send(form);
  });
}

export const designApi = {
  history: () => api.get<DesignGenerationDto[]>("/design/history"),
  generate: async (
    payload: {
      mode: "designing" | "elevation";
      style?: string;
      scope?: string;
      prompt?: string;
      images: File[];
      threadId?: string;
    },
    options?: { signal?: AbortSignal }
  ) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("mode", payload.mode);
    if (payload.style?.trim()) form.append("style", payload.style.trim());
    if (payload.scope?.trim()) form.append("scope", payload.scope.trim());
    if (payload.prompt?.trim()) form.append("prompt", payload.prompt.trim());
    if (payload.threadId?.trim()) form.append("threadId", payload.threadId.trim());
    payload.images.forEach((file) => form.append("image", file));

    return postDesignGenerateWithTimeout(
      `${base}/design/generate`,
      form,
      token,
      { signal: options?.signal, timeoutMs: 10 * 60 * 1000 }
    );
  },
  download: async (id: string, mode: "designing" | "elevation") => {
    const { tokenStorage } = await import("@/lib/auth");
    const { downloadDesignAsset } = await import("@/lib/designAssets");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const fallback = `${mode}-${id.slice(0, 8)}.png`;
    await downloadDesignAsset(
      `${base}/design/${id}/download`,
      fallback,
      token ? { Authorization: `Bearer ${token}` } : undefined
    );
  },
};

export type ElevationSeriesMaterialDto = {
  id?: string;
  material: string;
  sizes?: string;
  code?: string;
  thickness?: string;
  imageUrl?: string | null;
  sortOrder?: number;
};

export type ElevationSeriesDto = {
  id: string;
  name: string;
  description?: string | null;
  sortOrder?: number;
  materials: ElevationSeriesMaterialDto[];
  createdAt?: string;
  updatedAt?: string;
};

export const elevationSeriesApi = {
  list: () => api.get<ElevationSeriesDto[]>("/elevation-series"),
  get: (id: string) => api.get<ElevationSeriesDto>(`/elevation-series/${id}`),
  create: (body: {
    name: string;
    description?: string | null;
    sortOrder?: number;
    materials?: ElevationSeriesMaterialDto[];
  }) => api.post<ElevationSeriesDto>("/elevation-series", body),
  update: (
    id: string,
    body: {
      name?: string;
      description?: string | null;
      sortOrder?: number;
      materials?: ElevationSeriesMaterialDto[];
    }
  ) => api.put<ElevationSeriesDto>(`/elevation-series/${id}`, body),
  remove: (id: string) => api.delete<{ id: string }>(`/elevation-series/${id}`),
};

export type ProjectTaskDto = {
  id: string;
  projectId: string;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  startDate?: string | null;
  dueDate?: string | null;
  assignedToId?: string | null;
  assignedTo?: { id: string; name: string; vendorId?: string | null } | null;
  createdBy?: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
};

export const projectsApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<Record<string, unknown>>>("/projects", query),
  get: (id: string) => api.get<Record<string, unknown>>(`/projects/${id}`),
  create: (body: Record<string, unknown>) => api.post("/projects", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put(`/projects/${id}`, body),
  complete: (id: string) =>
    api.post<{ project: Record<string, unknown> }>(`/projects/${id}/complete`, {}),
  remove: (id: string) => api.delete(`/projects/${id}`),
  listTaskAssignees: () =>
    api.get<{
      users: Array<{
        id: string;
        name: string;
        vendorId?: string | null;
        vendorName?: string | null;
      }>;
      vendors: Array<{ id: string; name: string }>;
    }>("/projects/task-assignees"),
  listTasks: (id: string) =>
    api.get<ProjectTaskDto[]>(`/projects/${id}/tasks`),
  createTask: (id: string, body: Record<string, unknown>) =>
    api.post<ProjectTaskDto>(`/projects/${id}/tasks`, body),
  updateTask: (
    id: string,
    taskId: string,
    body: Record<string, unknown>
  ) => api.put<ProjectTaskDto>(`/projects/${id}/tasks/${taskId}`, body),
  removeTask: (id: string, taskId: string) =>
    api.delete(`/projects/${id}/tasks/${taskId}`),
  uploadFile: async (id: string, file: File, kind: "elevation" | "video" | "document") => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("file", file);
    form.append("kind", kind);
    const res = await fetch(`${base}/projects/${id}/files`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const payload = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(
        payload?.error?.message || payload?.message || "File upload failed"
      );
    }
    return payload.data as Record<string, unknown>;
  },
  listFiles: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<Record<string, unknown>>>("/projects/files", query),
  listProjectFiles: (id: string) =>
    api.get<Array<Record<string, unknown>>>(`/projects/${id}/files`),
  removeFile: (id: string, fileId: string) =>
    api.delete<{ id: string }>(`/projects/${id}/files/${fileId}`),
};

export const quotationsApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<Record<string, unknown>>>("/quotations", query),
  get: (id: string) => api.get<Record<string, unknown>>(`/quotations/${id}`),
  create: (body: Record<string, unknown>) => api.post("/quotations", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put(`/quotations/${id}`, body),
  remove: (id: string) => api.delete(`/quotations/${id}`),
  createInvoice: (id: string) =>
    api.post<InvoiceDto>(`/quotations/${id}/invoice`, {}),
  uploadAsset: async (id: string, file: File) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${base}/quotations/${id}/assets`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const payload = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(
        payload?.error?.message || payload?.message || "Image upload failed"
      );
    }
    return payload.data as { url: string };
  },
};

export const paymentsApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<Record<string, unknown>>>("/payments", query),
  create: (body: Record<string, unknown>) => api.post("/payments", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put(`/payments/${id}`, body),
  remove: (id: string) => api.delete(`/payments/${id}`),
};

export type InvoiceItemDto = {
  id?: string;
  sortOrder?: number;
  name: string;
  hsn?: string;
  qty: number;
  uom?: string;
  rate: number;
  discountPct?: number;
  taxPct?: number;
};

export type InvoiceDto = {
  id: string;
  seq: number;
  code: string;
  projectId?: string | null;
  project?: { id: string; name: string; clientName?: string | null; address?: string | null } | null;
  projectName?: string;
  clientName: string;
  billTo?: string;
  shipTo?: string;
  invoiceDate: string;
  dueDate?: string | null;
  status: string;
  template?: string;
  notes?: string;
  additionalCharge?: number;
  additionalDiscount?: number;
  amount: number;
  createdBy?: { id: string; name: string } | null;
  items?: InvoiceItemDto[];
  createdAt: string;
  updatedAt: string;
};

export const invoicesApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<InvoiceDto>>("/invoices", query),
  get: (id: string) => api.get<InvoiceDto>(`/invoices/${id}`),
  create: (body: Record<string, unknown>) => api.post<InvoiceDto>("/invoices", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<InvoiceDto>(`/invoices/${id}`, body),
  remove: (id: string) => api.delete<{ id: string }>(`/invoices/${id}`),
};

export const workOrdersApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<Record<string, unknown>>>("/work-orders", query),
  create: (body: Record<string, unknown>) => api.post("/work-orders", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put(`/work-orders/${id}`, body),
  remove: (id: string) => api.delete(`/work-orders/${id}`),
};

export type PurchaseOrderItemDto = {
  id?: string;
  sortOrder?: number;
  name: string;
  code?: string | null;
  hsn?: string | null;
  qty: number;
  unit?: string | null;
  rate: number;
  discountPct?: number;
  taxPct?: number;
  imageUrl?: string | null;
  receivedQty?: number;
};

export type PurchaseOrderCommentDto = {
  id: string;
  message: string;
  createdAt: string;
  user?: { id: string; name: string } | null;
};

export type PurchaseOrderDto = {
  id: string;
  seq: number;
  code: string;
  kind: "PO" | "WO";
  title: string;
  vendor: string;
  vendorId?: string | null;
  vendorRecord?: {
    id: string;
    name: string;
    phone?: string | null;
    email?: string | null;
    gstin?: string | null;
    address?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
  } | null;
  projectId?: string | null;
  project?: { id: string; name: string; address?: string | null } | null;
  orderState: string;
  paymentState: string;
  status: string;
  amount: number;
  paidAmount: number;
  orderDate?: string | null;
  expectedDate?: string | null;
  shippingAddress?: string | null;
  vendorBillingAddress?: string | null;
  paymentTerms?: string | null;
  termsAndConditions?: string | null;
  remark?: string | null;
  source?: string | null;
  isAdhoc?: boolean;
  orderComplete?: boolean;
  acceptanceStatus?: "PENDING" | "PARTIAL" | "ACCEPTED";
  createdBy?: { id: string; name: string } | null;
  items?: PurchaseOrderItemDto[];
  files?: Array<{
    id: string;
    fileName: string;
    fileUrl: string;
    kind?: string;
    mimeType?: string | null;
  }>;
  comments?: PurchaseOrderCommentDto[];
  followUps?: Array<{
    id: string;
    type: string;
    note?: string | null;
    date: string;
    nextDate?: string | null;
    createdAt: string;
    by?: { id: string; name: string } | null;
  }>;
  createdAt: string;
  updatedAt: string;
};

export const purchaseOrdersApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<PurchaseOrderDto>>("/purchase-orders", query),
  get: (id: string) => api.get<PurchaseOrderDto>(`/purchase-orders/${id}`),
  create: (body: Record<string, unknown>) => api.post<PurchaseOrderDto>("/purchase-orders", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<PurchaseOrderDto>(`/purchase-orders/${id}`, body),
  addComment: (id: string, message: string) =>
    api.post<PurchaseOrderDto>(`/purchase-orders/${id}/comments`, { message }),
  addFollowUp: (
    id: string,
    body: { type: string; note: string; nextDate?: string | null }
  ) =>
    api.post<{ followUp: NonNullable<PurchaseOrderDto["followUps"]>[number]; order: PurchaseOrderDto }>(
      `/purchase-orders/${id}/follow-ups`,
      body
    ),
  receive: (id: string, body: Record<string, unknown>) =>
    api.post<PurchaseOrderDto>(`/purchase-orders/${id}/receive`, body),
  remove: (id: string) => api.delete<{ id: string }>(`/purchase-orders/${id}`),
  uploadFiles: async (id: string, files: File[], kind = "RECEIPT") => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    files.forEach((file) => form.append("file", file));
    form.append("kind", kind);
    const res = await fetch(`${base}/purchase-orders/${id}/files?kind=${encodeURIComponent(kind)}`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || "Upload failed");
    }
    return json.data as PurchaseOrderDto;
  },
  scanAttachments: (id: string) =>
    api.post<PurchaseOrderDto>(`/purchase-orders/${id}/scan-attachments`, {}),
};

export type ProcurementRequestItemDto = {
  id?: string;
  sortOrder?: number;
  name: string;
  code: string;
  uom: string;
  qty: number;
  remark: string;
};

export type ProcurementRequestFileDto = {
  id: string;
  fileName: string;
  fileUrl: string;
  mimeType?: string | null;
  size: number;
};

export type ProcurementRequestDto = {
  id: string;
  seq: number;
  code: string;
  name: string;
  type: "MATERIAL" | "SERVICE";
  projectId?: string | null;
  project?: { id: string; name: string; address?: string | null } | null;
  expectedDelivery?: string | null;
  stage: "PENDING" | "APPROVED" | "ORDERED" | "CANCELLED";
  reviewStatus?: "PENDING" | "APPROVED" | "REJECTED";
  isDraft?: boolean;
  readByDaizy?: boolean;
  linkedCount: number;
  notes?: string | null;
  items?: ProcurementRequestItemDto[];
  files?: ProcurementRequestFileDto[];
  createdBy?: { id: string; name: string; avatarUrl?: string | null } | null;
  createdAt: string;
  updatedAt: string;
};

export const procurementRequestsApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<ProcurementRequestDto> & { pendingReview: number }>(
      "/procurement/requests",
      query
    ),
  get: (id: string) => api.get<ProcurementRequestDto>(`/procurement/requests/${id}`),
  create: (body: Record<string, unknown>) =>
    api.post<ProcurementRequestDto>("/procurement/requests", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<ProcurementRequestDto>(`/procurement/requests/${id}`, body),
  raise: (id: string, body: Record<string, unknown>) =>
    api.post<ProcurementRequestDto>(`/procurement/requests/${id}/raise`, body),
  copy: (id: string) =>
    api.post<ProcurementRequestDto>(`/procurement/requests/${id}/copy`, {}),
  remove: (id: string) => api.delete<{ id: string }>(`/procurement/requests/${id}`),
  uploadFiles: async (id: string, files: File[]) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    files.forEach((file) => form.append("file", file));
    const res = await fetch(`${base}/procurement/requests/${id}/files`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || "Upload failed");
    }
    return json.data as ProcurementRequestDto;
  },
  removeFile: (id: string, fileId: string) =>
    api.delete<ProcurementRequestDto>(`/procurement/requests/${id}/files/${fileId}`),
};

export type RfqItemDto = {
  id?: string;
  name: string;
  code?: string;
  uom?: string;
  qty?: number;
  remark?: string;
};

export type RfqBidDto = {
  itemId: string;
  rate: number;
  amount: number;
};

export type RfqVendorRowDto = {
  id?: string;
  vendorId: string;
  vendor?: { id: string; name: string } | null;
  deliveryDate?: string | null;
  responseStatus?: string;
  lastResponseDate?: string | null;
  totalBidding?: number;
  vendorRemark?: string;
  version?: number;
  bids?: RfqBidDto[];
};

export type RfqDto = {
  id: string;
  seq: number;
  code: string;
  publicToken: string;
  name: string;
  projectId?: string | null;
  project?: { id: string; name: string } | null;
  requestId?: string | null;
  request?: { id: string; code: string; name: string } | null;
  expectedDelivery?: string | null;
  placeOfSupply?: string | null;
  remark?: string | null;
  status: "PENDING" | "ORDERED" | "CANCELLED";
  vendors?: RfqVendorRowDto[];
  items?: RfqItemDto[];
  files?: Array<{ id: string; fileName: string; fileUrl: string }>;
  createdBy?: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
};

export const rfqApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<RfqDto>>("/procurement/rfq", query),
  get: (id: string) => api.get<RfqDto>(`/procurement/rfq/${id}`),
  getPublic: (token: string) =>
    api.get<RfqDto>(`/procurement/rfq/public/${token}`, undefined, false),
  create: (body: Record<string, unknown>) => api.post<RfqDto>("/procurement/rfq", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<RfqDto>(`/procurement/rfq/${id}`, body),
  cancel: (id: string) => api.post<RfqDto>(`/procurement/rfq/${id}/cancel`, {}),
  copy: (id: string) => api.post<RfqDto>(`/procurement/rfq/${id}/copy`, {}),
  addVendors: (id: string, vendorIds: string[]) =>
    api.post<RfqDto>(`/procurement/rfq/${id}/vendors`, { vendorIds }),
  removeVendor: (id: string, vendorId: string) =>
    api.delete<RfqDto>(`/procurement/rfq/${id}/vendors/${vendorId}`),
  fillVendor: (id: string, vendorId: string, body: Record<string, unknown>) =>
    api.post<RfqDto>(`/procurement/rfq/${id}/vendors/${vendorId}/fill`, body),
  remove: (id: string) => api.delete<{ id: string }>(`/procurement/rfq/${id}`),
  uploadFiles: async (id: string, files: File[]) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    files.forEach((file) => form.append("file", file));
    const res = await fetch(`${base}/procurement/rfq/${id}/files`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || "Upload failed");
    }
    return json.data as RfqDto;
  },
};

export type VendorAlternateContact = {
  name: string;
  phone: string;
  email: string;
};

export type VendorDto = {
  id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  contactPerson?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  category?: string | null;
  categories?: string[] | null;
  workingModel?: string | null;
  status: string;
  gstin?: string | null;
  aadhaar?: string | null;
  pan?: string | null;
  notes?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  alternateContacts?: VendorAlternateContact[] | null;
  bankHolderName?: string | null;
  bankAccountNumber?: string | null;
  ifsc?: string | null;
  accountType?: string | null;
  branchAddress?: string | null;
  tdsSlab?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type VendorProjectTotals = {
  estimatedExpenses: number;
  totalPayables: number;
  totalDisbursed: number;
  payableDues: number;
};

export type VendorProjectAssignment = {
  id: string;
  assignedAt: string;
  budget?: string | null;
  customerBudget?: string | null;
  deadline?: string | null;
  dlpHoldingPercent?: number | string | null;
  retentionPerDay?: number | string | null;
  delayDays?: number;
  retentionPercent?: number;
  retentionAmount?: number;
  estimatedExpenses: number;
  totalPayables: number;
  totalDisbursed: number;
  payableDues: number;
  project: {
    id: string;
    name: string;
    clientName?: string | null;
    status: string;
    store?: { id: string; name: string } | null;
  };
};

export type VendorDocumentDto = {
  id: string;
  vendorId: string;
  name: string;
  fileName: string;
  fileUrl: string;
  mimeType?: string | null;
  size: number;
  createdAt: string;
};

export const vendorsApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<VendorDto>>("/vendors", query),
  filters: () =>
    api.get<{
      category: string[];
      workingModel: string[];
      workingModelCounts?: {
        total: number;
        byModel: Record<string, number>;
        unassigned: number;
      };
      country: string[];
      state: string[];
      city: string[];
      created: Array<{ value: string; label: string }>;
    }>("/vendors/filters"),
  get: (id: string) => api.get<VendorDto>(`/vendors/${id}`),
  create: (body: Record<string, unknown>) => api.post<VendorDto>("/vendors", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<VendorDto>(`/vendors/${id}`, body),
  remove: (id: string) => api.delete<{ id: string }>(`/vendors/${id}`),
  categories: () =>
    api.get<Array<{ id: string; name: string; sortOrder: number }>>("/vendors/categories"),
  createCategory: (name: string) =>
    api.post<{ id: string; name: string; sortOrder: number }>("/vendors/categories", { name }),
  updateCategory: (id: string, name: string) =>
    api.put<{ id: string; name: string; sortOrder: number }>(`/vendors/categories/${id}`, { name }),
  reorderCategories: (ids: string[]) =>
    api.put<Array<{ id: string; name: string; sortOrder: number }>>("/vendors/categories/reorder", {
      ids,
    }),
  replaceCategory: (id: string, replaceWithId: string) =>
    api.post<{ id: string; replacedWith: string }>(`/vendors/categories/${id}/replace`, {
      replaceWithId,
    }),
  projects: (id: string) =>
    api.get<{
      vendor: VendorDto;
      items: VendorProjectAssignment[];
      totals: VendorProjectTotals;
    }>(`/vendors/${id}/projects`),
  assignProject: (
    id: string,
    projectId: string,
    payload?: {
      budget?: string;
      deadline?: string;
      retentionPerDay?: number | string;
      dlpHoldingPercent?: number | string;
    }
  ) =>
    api.post<{
      vendor: VendorDto;
      items: VendorProjectAssignment[];
      totals: VendorProjectTotals;
    }>(`/vendors/${id}/projects`, { projectId, ...payload }),
  updateProjectBudget: (
    id: string,
    projectId: string,
    payload: {
      budget?: string;
      deadline?: string | null;
      retentionPerDay?: number | string;
      dlpHoldingPercent?: number | string;
    }
  ) =>
    api.put<{
      vendor: VendorDto;
      items: VendorProjectAssignment[];
      totals: VendorProjectTotals;
    }>(`/vendors/${id}/projects/${projectId}`, payload),
  unassignProject: (id: string, projectId: string) =>
    api.delete<{
      vendor: VendorDto;
      items: VendorProjectAssignment[];
      totals: VendorProjectTotals;
    }>(`/vendors/${id}/projects/${projectId}`),
  documents: (id: string) =>
    api.get<{ vendor: VendorDto; items: VendorDocumentDto[] }>(`/vendors/${id}/documents`),
  removeDocument: (id: string, documentId: string) =>
    api.delete<{ id: string }>(`/vendors/${id}/documents/${documentId}`),
  uploadDocuments: async (id: string, files: File[], name?: string) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    files.forEach((file) => form.append("file", file));
    if (name?.trim()) form.append("name", name.trim());
    const res = await fetch(`${base}/vendors/${id}/documents`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || "Upload failed");
    }
    return json.data as { items: VendorDocumentDto[]; created: VendorDocumentDto[] };
  },
};

export const warrantyApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<Record<string, unknown>>>("/warranty", query),
  create: (body: Record<string, unknown>) => api.post("/warranty", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put(`/warranty/${id}`, body),
  remove: (id: string) => api.delete(`/warranty/${id}`),
};

export type WarrantyCoverageItemDto = {
  title: string;
  description?: string | null;
  durationMonths?: number | null;
  endsOn?: string | null;
  vendorWarrantyId?: string | null;
  vendorName?: string | null;
};

export type VendorWarrantyDto = {
  id: string;
  projectId: string;
  vendorId?: string | null;
  vendorName?: string | null;
  materialName: string;
  materialCategory?: string | null;
  coverageSummary?: string | null;
  startsOn?: string | null;
  endsOn?: string | null;
  documentUrl?: string | null;
  notes?: string | null;
  purchaseOrderId?: string | null;
  project?: {
    id: string;
    name: string;
    clientName?: string | null;
  } | null;
  vendor?: { id: string; name: string; phone?: string | null } | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CustomerWarrantyDto = {
  id: string;
  projectId: string;
  title: string;
  coverageSummary?: string | null;
  coverageItems?: WarrantyCoverageItemDto[] | null;
  startsOn?: string | null;
  endsOn?: string | null;
  notes?: string | null;
  authorizedSignatoryName?: string | null;
  authorizedSignatureData?: string | null;
  project?: {
    id: string;
    name: string;
    clientName?: string | null;
    phone?: string | null;
    address?: string | null;
  } | null;
  vendorWarranties?: VendorWarrantyDto[];
  createdAt?: string;
  updatedAt?: string;
};

export const warrantyCoverageApi = {
  listCustomer: (query?: Record<string, string | number | undefined>) =>
    api.get<CustomerWarrantyDto[]>("/warranty-coverage/customer", query),
  getCustomer: (id: string) =>
    api.get<CustomerWarrantyDto>(`/warranty-coverage/customer/${id}`),
  createCustomer: (body: Record<string, unknown>) =>
    api.post<CustomerWarrantyDto>("/warranty-coverage/customer", body),
  updateCustomer: (id: string, body: Record<string, unknown>) =>
    api.put<CustomerWarrantyDto>(`/warranty-coverage/customer/${id}`, body),
  removeCustomer: (id: string) =>
    api.delete<{ id: string }>(`/warranty-coverage/customer/${id}`),
  listVendor: (query?: Record<string, string | number | undefined>) =>
    api.get<VendorWarrantyDto[]>("/warranty-coverage/vendor", query),
  listVendorByProject: (projectId: string) =>
    api.get<VendorWarrantyDto[]>(`/warranty-coverage/vendor/by-project/${projectId}`),
  getVendor: (id: string) =>
    api.get<VendorWarrantyDto>(`/warranty-coverage/vendor/${id}`),
  createVendor: (body: Record<string, unknown>) =>
    api.post<VendorWarrantyDto>("/warranty-coverage/vendor", body),
  updateVendor: (id: string, body: Record<string, unknown>) =>
    api.put<VendorWarrantyDto>(`/warranty-coverage/vendor/${id}`, body),
  removeVendor: (id: string) =>
    api.delete<{ id: string }>(`/warranty-coverage/vendor/${id}`),
};

export type HrCheckInLocation = {
  id: string;
  storeId?: string | null;
  name: string;
  address?: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
};

export type HrHoliday = {
  id: string;
  date: string;
  name: string;
};

export type HrLeaveType = {
  id: string;
  name: string;
  days: number;
};

export type HrWorkingHours = {
  checkIn: string;
  checkOut: string;
  graceMinutes?: number;
  fullDayHours?: number;
  halfDayHours?: number;
  belowHalfDay?: "HALF_DAY" | "ABSENT";
  locations?: HrCheckInLocation[];
  weeklyOffs?: number[];
  holidays?: HrHoliday[];
  leaveQuotaDays?: number;
  leaveTypes?: HrLeaveType[];
};

export type HrAssignableRole = {
  id: string;
  key: string;
  label: string;
  baseRole: string;
  isGlobal: boolean;
  description?: string | null;
};

export type HrCreateEmployeeResult = {
  id: string;
  name: string;
  email?: string | null;
  userId?: string | null;
  userAccount?: {
    created: boolean;
    linked: boolean;
    userId: string | null;
    temporaryPassword?: string | null;
    hasLogin: boolean;
  };
};

export const hrApi = {
  summary: () => api.get<Record<string, unknown>>("/hr/summary"),
  listEmployees: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<Record<string, unknown>>>("/hr/employees", query),
  listAssignableRoles: () => api.get<HrAssignableRole[]>("/hr/assignable-roles"),
  createEmployee: (body: Record<string, unknown>) =>
    api.post<HrCreateEmployeeResult>("/hr/employees", body),
  updateEmployee: (id: string, body: Record<string, unknown>) =>
    api.put(`/hr/employees/${id}`, body),
  removeEmployee: (id: string) => api.delete(`/hr/employees/${id}`),
  listAttendance: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<Record<string, unknown>>>("/hr/attendance", query),
  getAttendanceRecording: (id: string) =>
    api.get<{
      id: string;
      status: string;
      mimeType: string;
      durationSec: number;
      chunkCount: number;
      transcript: string;
      transcriptStatus: string;
      transcriptError: string;
      transcriptLanguage: string;
      aiSummary: string;
      aiSummaryStatus: string;
      aiSummaryError: string;
      aiSummaryAt?: string | null;
      chunks: {
        id: string;
        seq: number;
        durationSec: number;
        status: string;
        transcript: string;
        transcriptStatus: string;
      }[];
    }>(`/hr/attendance-recordings/${id}`),
  transcribeAttendanceRecording: (id: string) =>
    api.post<{
      id: string;
      transcript: string;
      transcriptStatus: string;
      transcriptError: string;
      transcriptLanguage: string;
      aiSummary: string;
      aiSummaryStatus: string;
      aiSummaryError: string;
      chunks: {
        id: string;
        seq: number;
        durationSec: number;
        status: string;
        transcript: string;
        transcriptStatus: string;
      }[];
    }>(`/hr/attendance-recordings/${id}/transcribe`),
  summarizeAttendanceRecording: (id: string, force = false) =>
    api.post<{
      id: string;
      transcript: string;
      transcriptStatus: string;
      aiSummary: string;
      aiSummaryStatus: string;
      aiSummaryError: string;
      aiSummaryAt?: string | null;
    }>(`/hr/attendance-recordings/${id}/summary`, { force }),
  upsertAttendance: (body: Record<string, unknown>) =>
    api.post<Record<string, unknown>>("/hr/attendance", body),
  listAttendanceAudits: (query?: Record<string, string | number | undefined>) =>
    api.get<
      Paginated<Record<string, unknown>> & {
        summary?: { allOk?: number; notOk?: number; total?: number };
      }
    >("/hr/attendance-audits", query),
  upsertAttendanceAudit: (body: Record<string, unknown>) =>
    api.post<Record<string, unknown>>("/hr/attendance-audits", body),
  listAttendanceRequests: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<Record<string, unknown>>>("/hr/attendance-requests", query),
  reviewAttendanceRequest: (id: string, body: Record<string, unknown>) =>
    api.put<Record<string, unknown>>(`/hr/attendance-requests/${id}`, body),
  listLeaves: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<Record<string, unknown>>>("/hr/leaves", query),
  createLeave: (body: Record<string, unknown>) => api.post("/hr/leaves", body),
  updateLeave: (id: string, body: Record<string, unknown>) =>
    api.put(`/hr/leaves/${id}`, body),
  getSalarySlip: (query: { employeeId: string; month: string }) =>
    api.get<Record<string, unknown>>("/hr/payroll/slip", query),
  saveSalarySlip: (body: Record<string, unknown>) =>
    api.post("/hr/payroll/slip", body),
  performance: () => api.get<Record<string, unknown>>("/hr/performance"),
  createGoal: (body: Record<string, unknown>) =>
    api.post("/hr/performance/goals", body),
  updateGoal: (id: string, body: Record<string, unknown>) =>
    api.put(`/hr/performance/goals/${id}`, body),
  reports: (query?: Record<string, string | number | undefined>) =>
    api.get<Record<string, unknown>>("/hr/reports", query),
  listPolicies: () =>
    api.get<{ items: Record<string, unknown>[]; employeeCount: number; categories: string[] }>(
      "/hr/policies"
    ),
  createPolicy: (body: Record<string, unknown>) => api.post("/hr/policies", body),
  updatePolicy: (id: string, body: Record<string, unknown>) =>
    api.put(`/hr/policies/${id}`, body),
  removePolicy: (id: string) => api.delete(`/hr/policies/${id}`),
  uploadPolicyFile: async (id: string, file: File) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${base}/hr/policies/${id}/files`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || "Failed to upload file");
    }
    return json.data as Record<string, unknown>;
  },
  listDocuments: (query?: Record<string, string | number | undefined>) =>
    api.get<Record<string, unknown>>("/hr/documents", query),
  uploadDocument: async (body: { name: string; type: string; employeeId?: string; scope?: string }, file: File) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("file", file);
    form.append("name", body.name);
    form.append("type", body.type);
    if (body.employeeId) form.append("employeeId", body.employeeId);
    if (body.scope) form.append("scope", body.scope);
    const res = await fetch(`${base}/hr/documents`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || "Failed to upload document");
    }
    return json.data as Record<string, unknown>;
  },
  updateDocument: (id: string, body: Record<string, unknown>) =>
    api.put(`/hr/documents/${id}`, body),
  removeDocument: (id: string, hard?: boolean) =>
    api.delete(`/hr/documents/${id}${hard ? "?hard=true" : ""}`),
  getSettings: () =>
    api.get<HrWorkingHours>("/hr/settings"),
  saveSettings: (body: Partial<HrWorkingHours>) =>
    api.put<HrWorkingHours>("/hr/settings", body),
  listBranches: () => api.get<{ items: StoreDto[] }>("/hr/branches"),
};

export type CasualUpdateFile = {
  id: string;
  kind: "PHOTO" | "VIDEO";
  url: string;
  fileName: string;
  mimeType?: string | null;
  durationSec?: number | null;
};

export type CasualUpdate = {
  id: string;
  title?: string | null;
  note?: string | null;
  managerNote?: string | null;
  status: "SENT" | "REVIEWED";
  createdAt: string;
  files: CasualUpdateFile[];
  source?: "DAILY" | "TASK";
  taskId?: string;
};

export type CasualMessage = {
  id: string;
  body: string;
  createdAt: string;
  mine?: boolean;
  sender?: { id: string; name: string; avatarUrl?: string | null };
};

export type CasualTaskStatus = "OPEN" | "IN_PROGRESS" | "DONE";

export type CasualTaskUpdate = {
  id: string;
  note: string;
  managerNote?: string;
  createdAt: string;
  files?: CasualUpdateFile[];
  user?: { id: string; name: string } | null;
};

export type CasualTask = {
  id: string;
  title: string;
  description: string;
  dueAt?: string | null;
  status: CasualTaskStatus;
  createdAt: string;
  assignee?: { id: string; name: string } | null;
  createdBy?: { id: string; name: string } | null;
  updates: CasualTaskUpdate[];
};

export const casualApi = {
  home: () =>
    api.get<{
      user: { id: string; name: string; email?: string; phone?: string | null; avatarUrl?: string | null; roleLabel?: string };
      unreadMessages: number;
      openTaskCount?: number;
      tasks?: CasualTask[];
      updates: CasualUpdate[];
    }>("/casual/home"),
  listUpdates: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<CasualUpdate>>("/casual/updates", query),
  createUpdate: async (form: FormData) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const res = await fetch(`${base}/casual/updates`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || "Failed to submit update");
    }
    return json.data as CasualUpdate;
  },
  listMessages: () => api.get<{ items: CasualMessage[] }>("/casual/messages"),
  sendMessage: (body: { body: string }) =>
    api.post<CasualMessage>("/casual/messages", body),
  updateProfile: (body: Record<string, unknown>) =>
    api.put("/casual/profile", body),
  listMyTasks: (query?: Record<string, string | undefined>) =>
    api.get<{ items: CasualTask[] }>("/casual/tasks", query),
  addTaskUpdate: async (id: string, form: FormData) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const res = await fetch(`${base}/casual/tasks/${id}/updates`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || "Failed to submit update");
    }
    return json.data as CasualTask;
  },
  listStaff: () =>
    api.get<{ items: Array<{ id: string; name: string; email?: string }> }>("/casual/staff"),
  listAllTasks: (query?: Record<string, string | undefined>) =>
    api.get<{ items: CasualTask[] }>("/casual/admin/tasks", query),
  createTask: (body: {
    title: string;
    description?: string;
    assigneeId: string;
    dueAt?: string;
  }) => api.post<CasualTask>("/casual/admin/tasks", body),
  updateTask: (id: string, body: Record<string, unknown>) =>
    api.put<CasualTask>(`/casual/admin/tasks/${id}`, body),
  deleteTask: (id: string) => api.delete<{ id: string }>(`/casual/admin/tasks/${id}`),
};

export type ModularSizeItem = {
  id: string;
  sizeId: string;
  name: string;
  code: string;
  qty: number;
  uom: string;
  amount: number;
  vendorId?: string | null;
  vendorName?: string;
  category: string;
  subCategory: string;
  description: string;
  sortOrder: number;
};

export type ModularCatalogItem = {
  id: string;
  catalogId: string;
  name: string;
  code: string;
  category: string;
  subCategory: string;
  uom: string;
  areaSqFt: number;
  price: number;
  description: string;
  sortOrder: number;
  parts: ModularSizeItem[];
};

export type ModularCategory = {
  id: string;
  name: string;
  description: string;
  subCategories: string[];
  sortOrder: number;
};

export type ModularUom = {
  id: string;
  name: string;
  abbreviation: string;
  sortOrder: number;
};

export type ModularCatalogPdfLayout = {
  elevations?: Array<{
    id?: string;
    title?: string;
    note?: string;
    imageUrl?: string;
  }>;
  hardware?: Array<{
    id?: string;
    label?: string;
    imageUrl?: string;
  }>;
};

export type ModularCatalog = {
  id: string;
  seriesId: string;
  name: string;
  description: string;
  inclusions: string;
  sortOrder: number;
  bannerImageUrl?: string | null;
  pdfLayout?: ModularCatalogPdfLayout | null;
  items: ModularCatalogItem[];
};

export type ModularSeries = {
  id: string;
  name: string;
  description: string;
  sortOrder: number;
  catalogs: ModularCatalog[];
};

export const modularCatalogsApi = {
  tree: () =>
    api.get<{
      series: ModularSeries[];
      categories: ModularCategory[];
      uoms: ModularUom[];
    }>("/modular-catalogs/tree"),
  seedSignature: () =>
    api.post<{
      series: ModularSeries[];
      categories: ModularCategory[];
      uoms: ModularUom[];
    }>("/modular-catalogs/seed-signature"),
  createCategory: (body: { name: string; description?: string; subCategories?: string[] }) =>
    api.post<ModularCategory>("/modular-catalogs/categories", body),
  updateCategory: (id: string, body: { name?: string; description?: string; subCategories?: string[] }) =>
    api.put<ModularCategory>(`/modular-catalogs/categories/${id}`, body),
  deleteCategory: (id: string) => api.delete<{ id: string }>(`/modular-catalogs/categories/${id}`),
  createUom: (body: { name: string; abbreviation?: string }) =>
    api.post<ModularUom>("/modular-catalogs/uoms", body),
  updateUom: (id: string, body: { name?: string; abbreviation?: string }) =>
    api.put<ModularUom>(`/modular-catalogs/uoms/${id}`, body),
  deleteUom: (id: string) => api.delete<{ id: string }>(`/modular-catalogs/uoms/${id}`),
  createSeries: (body: { name: string; description?: string }) =>
    api.post<ModularSeries>("/modular-catalogs/series", body),
  updateSeries: (id: string, body: { name?: string; description?: string }) =>
    api.put<ModularSeries>(`/modular-catalogs/series/${id}`, body),
  deleteSeries: (id: string) => api.delete<{ id: string }>(`/modular-catalogs/series/${id}`),
  createCatalog: (body: { seriesId: string; name: string; description?: string; inclusions?: string }) =>
    api.post<ModularCatalog>("/modular-catalogs/catalogs", body),
  updateCatalog: (
    id: string,
    body: {
      name?: string;
      description?: string;
      inclusions?: string;
      bannerImageUrl?: string | null;
      pdfLayout?: ModularCatalogPdfLayout | null;
    }
  ) => api.put<ModularCatalog>(`/modular-catalogs/catalogs/${id}`, body),
  uploadCatalogImage: async (id: string, file: File) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("image", file);
    const res = await fetch(`${base}/modular-catalogs/catalogs/${id}/image`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const payload = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(
        payload?.error?.message || payload?.message || "Image upload failed"
      );
    }
    return payload.data as { url: string };
  },
  deleteCatalog: (id: string) => api.delete<{ id: string }>(`/modular-catalogs/catalogs/${id}`),
  createItem: (body: {
    catalogId: string;
    name: string;
    code?: string;
    category?: string;
    subCategory?: string;
    uom?: string;
    areaSqFt?: number;
    price?: number;
    description?: string;
  }) => api.post<ModularCatalogItem>("/modular-catalogs/items", body),
  updateItem: (id: string, body: Record<string, unknown>) =>
    api.put<ModularCatalogItem>(`/modular-catalogs/items/${id}`, body),
  deleteItem: (id: string) => api.delete<{ id: string }>(`/modular-catalogs/items/${id}`),
  createSizeItem: (body: {
    sizeId: string;
    name: string;
    code?: string;
    qty?: number;
    uom?: string;
    amount?: number;
    vendorId?: string | null;
    category?: string;
    subCategory?: string;
    description?: string;
  }) => api.post<ModularSizeItem>("/modular-catalogs/size-items", body),
  updateSizeItem: (id: string, body: Record<string, unknown>) =>
    api.put<ModularSizeItem>(`/modular-catalogs/size-items/${id}`, body),
  deleteSizeItem: (id: string) => api.delete<{ id: string }>(`/modular-catalogs/size-items/${id}`),
  listCollections: (query?: Record<string, string | number | undefined>) =>
    api.get<{ items: ModularOrderCollection[]; total: number }>("/modular-catalogs/collections", query),
  getCollection: (id: string) =>
    api.get<ModularOrderCollection>(`/modular-catalogs/collections/${id}`),
  createCollection: (body: Record<string, unknown>) =>
    api.post<ModularOrderCollection>("/modular-catalogs/collections", body),
  updateCollection: (id: string, body: Record<string, unknown>) =>
    api.put<ModularOrderCollection>(`/modular-catalogs/collections/${id}`, body),
  fulfillCollectionItem: (id: string, itemId: string, body: Record<string, unknown>) =>
    api.post<ModularOrderCollection>(`/modular-catalogs/collections/${id}/items/${itemId}/fulfill`, body),
};

export type ModularOrderCollectionItem = {
  id: string;
  collectionId: string;
  name: string;
  code: string;
  qty: number;
  uom: string;
  amount: number;
  vendorId?: string | null;
  vendorName?: string;
  fulfillKind?: string | null;
  purchaseOrderId?: string | null;
};

export type ModularOrderCollection = {
  id: string;
  seq: number;
  code: string;
  title: string;
  seriesName: string;
  catalogName: string;
  sizeName: string;
  seriesId?: string | null;
  catalogId?: string | null;
  sizeId?: string | null;
  projectId?: string | null;
  project?: { id: string; name: string; address?: string | null } | null;
  deliveryDate?: string | null;
  status: string;
  amount: number;
  createdAt: string;
  items: ModularOrderCollectionItem[];
};

export const usersApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<AuthUser>>("/users", query),
  get: (id: string) => api.get<AuthUser>(`/users/${id}`),
  listRoles: () =>
    api.get<
      Array<{
        key: string;
        label: string;
        global: boolean;
        description: string;
        permissions: string[];
      }>
    >("/users/roles"),
  listGroups: () =>
    api.get<{
      stores: Array<{
        id: string;
        name: string;
        code: string;
        _count: { users: number };
      }>;
      unassignedActiveUsers: number;
    }>("/users/groups"),
  create: (body: Record<string, unknown>) =>
    api.post<AuthUser>("/users", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<AuthUser>(`/users/${id}`, body),
  setProjects: (id: string, projectIds: string[]) =>
    api.put<AuthUser>(`/users/${id}/projects`, { projectIds }),
  deactivate: (id: string) => api.patch<AuthUser>(`/users/${id}/deactivate`),
  activate: (id: string) => api.patch<AuthUser>(`/users/${id}/activate`),
  remove: (id: string) => api.delete<{ id: string }>(`/users/${id}`),
};

export const rolesApi = {
  listPermissions: () =>
    api.get<
      Array<{
        id: string;
        label: string;
        description: string;
        permissions: Array<{ key: string; label: string; hint: string }>;
      }>
    >("/roles/permissions/catalog"),
  list: () => api.get<import("@/lib/permissions").AccessRoleDto[]>("/roles"),
  get: (id: string) =>
    api.get<import("@/lib/permissions").AccessRoleDto>(`/roles/${id}`),
  create: (body: Record<string, unknown>) =>
    api.post<import("@/lib/permissions").AccessRoleDto>("/roles", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<import("@/lib/permissions").AccessRoleDto>(`/roles/${id}`, body),
  duplicate: (id: string) =>
    api.post<import("@/lib/permissions").AccessRoleDto>(
      `/roles/${id}/duplicate`
    ),
  remove: (id: string) => api.delete<{ id: string }>(`/roles/${id}`),
};

export type SettingDto = {
  id: string | null;
  key: string;
  value: unknown;
  exists?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type WebsiteTestimonialDto = {
  id: string;
  review: string;
  authorName: string;
  authorRole: string;
  authorImg?: string | null;
  rating: number;
  isPublished: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
};

export const testimonialsApi = {
  list: () => api.get<WebsiteTestimonialDto[]>("/website-testimonials"),
  create: (body: Record<string, unknown>) =>
    api.post<WebsiteTestimonialDto>("/website-testimonials", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<WebsiteTestimonialDto>(`/website-testimonials/${id}`, body),
  remove: (id: string) =>
    api.delete<{ id: string }>(`/website-testimonials/${id}`),
  uploadImage: async (id: string, file: File) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("image", file);
    const res = await fetch(`${base}/website-testimonials/${id}/image`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const payload = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(
        payload?.error?.message || payload?.message || "Image upload failed"
      );
    }
    return payload.data as WebsiteTestimonialDto;
  },
  deleteImage: (id: string) =>
    api.delete<WebsiteTestimonialDto>(`/website-testimonials/${id}/image`),
};

export type WebsiteHeroBannerDto = {
  id: string;
  kind: "slide" | "side" | "promo-wide" | "promo-left" | "promo-right" | "deal" | "subscribe";
  discountText: string;
  highlightText: string;
  title: string;
  description: string;
  tag: string;
  price: number | null;
  comparePrice: number | null;
  ctaLabel: string;
  ctaHref: string;
  imageUrl?: string | null;
  isPublished: boolean;
  sortOrder: number;
};

export const heroBannersApi = {
  list: () => api.get<WebsiteHeroBannerDto[]>("/website-hero"),
  create: (body: Record<string, unknown>) =>
    api.post<WebsiteHeroBannerDto>("/website-hero", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<WebsiteHeroBannerDto>(`/website-hero/${id}`, body),
  remove: (id: string) => api.delete<{ id: string }>(`/website-hero/${id}`),
  uploadImage: async (id: string, file: File) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("image", file);
    const res = await fetch(`${base}/website-hero/${id}/image`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const payload = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(
        payload?.error?.message || payload?.message || "Image upload failed"
      );
    }
    return payload.data as WebsiteHeroBannerDto;
  },
  deleteImage: (id: string) =>
    api.delete<WebsiteHeroBannerDto>(`/website-hero/${id}/image`),
};

export type WebsiteSubscriberDto = {
  id: string;
  email: string;
  createdAt: string;
};

export const subscribersApi = {
  list: () => api.get<WebsiteSubscriberDto[]>("/website-subscribers"),
  remove: (id: string) =>
    api.delete<{ id: string }>(`/website-subscribers/${id}`),
};

export const settingsApi = {
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<SettingDto>>("/settings", query),
  getByKey: (key: string) =>
    api.get<SettingDto>(`/settings/key/${encodeURIComponent(key)}`),
  upsertByKey: (key: string, value: unknown) =>
    api.put<SettingDto>(`/settings/key/${encodeURIComponent(key)}`, { value }),
  remove: (id: string) => api.delete<{ id: string }>(`/settings/${id}`),
  /** @deprecated Prefer quotationCatalogsApi.getBundle — still backed by relational DB */
  getQuotationCatalogs: () =>
    api.get<SettingDto>("/settings/quotation-catalogs"),
  /** @deprecated Prefer quotationCatalogsApi.saveBundle */
  saveQuotationCatalogs: (value: unknown) =>
    api.put<SettingDto>("/settings/quotation-catalogs", { value }),
  getQuotationSettings: () =>
    api.get<SettingDto>("/settings/quotation-settings"),
  /** @deprecated Prefer quotationSettingsApi.saveProfile */
  saveQuotationSettings: (value: unknown) =>
    api.put<SettingDto>("/settings/quotation-settings", { value }),
};

export type QuotationCatalogCollectionDto = {
  id: string;
  name: string;
  description?: string;
  coverImage?: string;
  sortOrder?: number;
  catalogCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type QuotationCatalogBundle = {
  catalogs: Array<Record<string, unknown>>;
  categories: Array<Record<string, unknown>>;
  uoms: Array<Record<string, unknown>>;
  collections?: QuotationCatalogCollectionDto[];
};

export const quotationCatalogsApi = {
  getBundle: () =>
    api.get<QuotationCatalogBundle>("/quotation-catalogs/bundle"),
  saveBundle: (value: unknown) =>
    api.put<QuotationCatalogBundle>("/quotation-catalogs/bundle", value),
  createCollection: (body: unknown) =>
    api.post<QuotationCatalogCollectionDto>(
      "/quotation-catalogs/collections",
      body
    ),
  updateCollection: (id: string, body: unknown) =>
    api.put<QuotationCatalogCollectionDto>(
      `/quotation-catalogs/collections/${id}`,
      body
    ),
  removeCollection: (id: string) =>
    api.delete<{ id: string }>(`/quotation-catalogs/collections/${id}`),
  duplicateCollection: (id: string) =>
    api.post<QuotationCatalogCollectionDto>(
      `/quotation-catalogs/collections/${id}/duplicate`,
      {}
    ),
  uploadCollectionImage: async (collectionId: string, file: File) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("image", file);
    const res = await fetch(
      `${base}/quotation-catalogs/collections/${collectionId}/image`,
      {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      }
    );
    const text = await res.text();
    const payload = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(
        payload?.error?.message || payload?.message || "Banner upload failed"
      );
    }
    return payload.data as {
      url: string;
      collection?: QuotationCatalogCollectionDto;
    };
  },
  get: (id: string) =>
    api.get<Record<string, unknown>>(`/quotation-catalogs/${id}`),
  create: (body: unknown) =>
    api.post<Record<string, unknown>>("/quotation-catalogs", body),
  update: (id: string, body: unknown) =>
    api.put<Record<string, unknown>>(`/quotation-catalogs/${id}`, body),
  remove: (id: string) =>
    api.delete<{ id: string; deletedItems?: number; catalogName?: string }>(
      `/quotation-catalogs/${id}`
    ),
  duplicate: (id: string, body?: { collectionId?: string | null }) =>
    api.post<Record<string, unknown>>(
      `/quotation-catalogs/${id}/duplicate`,
      body || {}
    ),
  createCategory: (body: unknown) =>
    api.post<Record<string, unknown>>("/quotation-catalogs/categories", body),
  updateCategory: (id: string, body: unknown) =>
    api.put<Record<string, unknown>>(
      `/quotation-catalogs/categories/${id}`,
      body
    ),
  removeCategory: (id: string) =>
    api.delete<{ id: string }>(`/quotation-catalogs/categories/${id}`),
  uploadCategoryImage: async (
    categoryId: string,
    file: File,
    subCategory?: string
  ) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("image", file);
    if (subCategory) form.append("subCategory", subCategory);
    const res = await fetch(
      `${base}/quotation-catalogs/categories/${categoryId}/image`,
      {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      }
    );
    const text = await res.text();
    const payload = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(
        payload?.error?.message || payload?.message || "Image upload failed"
      );
    }
    return payload.data as Record<string, unknown>;
  },
  deleteCategoryImage: (categoryId: string, subCategory?: string) =>
    api.delete<Record<string, unknown>>(
      `/quotation-catalogs/categories/${categoryId}/image${
        subCategory ? `?subCategory=${encodeURIComponent(subCategory)}` : ""
      }`
    ),
  createUom: (body: unknown) =>
    api.post<Record<string, unknown>>("/quotation-catalogs/uoms", body),
  updateUom: (id: string, body: unknown) =>
    api.put<Record<string, unknown>>(`/quotation-catalogs/uoms/${id}`, body),
  removeUom: (id: string) =>
    api.delete<{ id: string }>(`/quotation-catalogs/uoms/${id}`),
  saveItem: (catalogId: string, body: unknown) =>
    api.post<Record<string, unknown>>(
      `/quotation-catalogs/${catalogId}/items`,
      body
    ),
  updateItem: (catalogId: string, itemId: string, body: unknown) =>
    api.put<Record<string, unknown>>(
      `/quotation-catalogs/${catalogId}/items/${itemId}`,
      { ...(body as Record<string, unknown>), id: itemId }
    ),
  deleteItem: (catalogId: string, itemId: string) =>
    api.delete<{ id: string }>(
      `/quotation-catalogs/${catalogId}/items/${itemId}`
    ),
  duplicateItem: (catalogId: string, itemId: string) =>
    api.post<Record<string, unknown>>(
      `/quotation-catalogs/${catalogId}/items/${itemId}/duplicate`,
      {}
    ),
  uploadItemImage: async (catalogId: string, file: File) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("image", file);
    const res = await fetch(`${base}/quotation-catalogs/${catalogId}/image`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const payload = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(
        payload?.error?.message || payload?.message || "Image upload failed"
      );
    }
    return payload.data as { url: string };
  },
};

export type QuotationTemplateDto = {
  id: string;
  name: string;
  font: string;
  colours: string[];
  isDefault?: boolean;
  watermarkUrl?: string | null;
  layout?: unknown[];
};

export type QuotationTemplateDetailDto = QuotationTemplateDto & {
  watermarkUrl: string | null;
  layout: unknown[];
};

export type QuotationSettingsBundle = {
  templates: QuotationTemplateDto[];
  config: Record<string, unknown>;
  modular: Record<string, unknown>;
  approval: Record<string, unknown>;
};

export const quotationSettingsApi = {
  getBundle: () =>
    api.get<QuotationSettingsBundle>("/quotation-settings/bundle"),
  saveProfile: (body: {
    config?: Record<string, unknown>;
    modular?: Record<string, unknown>;
    approval?: Record<string, unknown>;
  }) => api.put<QuotationSettingsBundle>("/quotation-settings/bundle", body),
  createTemplate: (body: {
    name: string;
    font?: string;
    colours?: string[];
    isDefault?: boolean;
  }) =>
    api.post<QuotationTemplateDto>("/quotation-settings/templates", body),
  updateTemplate: (
    id: string,
    body: {
      name?: string;
      font?: string;
      colours?: string[];
      isDefault?: boolean;
    }
  ) =>
    api.put<QuotationTemplateDto>(`/quotation-settings/templates/${id}`, body),
  setDefaultTemplate: (id: string) =>
    api.put<QuotationTemplateDto>(
      `/quotation-settings/templates/${id}/default`,
      {}
    ),
  deleteTemplate: (id: string) =>
    api.delete<{ id: string; message?: string }>(
      `/quotation-settings/templates/${id}`
    ),
  getTemplate: (id: string) =>
    api.get<QuotationTemplateDetailDto>(`/quotation-settings/templates/${id}`),
  updateTemplateDesign: (
    id: string,
    body: {
      name?: string;
      font?: string;
      colours?: string[];
      layout?: unknown[];
      watermarkUrl?: string | null;
    }
  ) =>
    api.put<QuotationTemplateDetailDto>(
      `/quotation-settings/templates/${id}/design`,
      body
    ),
  uploadWatermark: async (id: string, file: File) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("watermark", file);
    const res = await fetch(
      `${base}/quotation-settings/templates/${id}/watermark`,
      {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      }
    );
    const text = await res.text();
    const payload = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(payload?.error?.message || payload?.message || "Upload failed");
    }
    return payload.data as QuotationTemplateDetailDto;
  },
  removeWatermark: (id: string) =>
    api.delete<QuotationTemplateDetailDto>(
      `/quotation-settings/templates/${id}/watermark`
    ),
  uploadAsset: async (id: string, file: File) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(
      `${base}/quotation-settings/templates/${id}/assets`,
      {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      }
    );
    const text = await res.text();
    const payload = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(
        payload?.error?.message || payload?.message || "Image upload failed"
      );
    }
    return payload.data as { url: string };
  },
};

export type VendorChatPersonDto = {
  id: string;
  name: string;
  roleLabel?: string | null;
};

export type VendorChatAttachmentDto = {
  id: string;
  fileName: string;
  mimeType?: string | null;
  size?: number | null;
  fileUrl: string;
};

export type VendorChatRelatedLead = {
  id: string;
  clientName: string;
  phone?: string | null;
  clientAddress?: string | null;
};

export type VendorChatRelatedCustomer = {
  id: string;
  name: string;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
};

export type VendorChatMessageDto = {
  id: string;
  threadUserId: string;
  senderId: string;
  body: string;
  createdAt: string;
  editedAt?: string | null;
  leadId?: string | null;
  customerId?: string | null;
  locationLat?: number | null;
  locationLng?: number | null;
  locationName?: string | null;
  locationAddress?: string | null;
  lead?: VendorChatRelatedLead | null;
  customer?: VendorChatRelatedCustomer | null;
  sender?: { id: string; name: string; roleLabel?: string | null } | null;
  attachments?: VendorChatAttachmentDto[];
  mentions?: Array<{
    userId: string;
    user?: { id: string; name: string; roleLabel?: string | null } | null;
  }>;
  replyToId?: string | null;
  replyTo?: {
    id: string;
    body?: string | null;
    senderId?: string;
    sender?: { id: string; name: string } | null;
    attachments?: Array<{ id: string; fileName: string }>;
    locationLat?: number | null;
    locationLng?: number | null;
    locationName?: string | null;
  } | null;
};

export type VendorChatTeam =
  | "vendor"
  | "procurement"
  | "sales"
  | "design"
  | "hr"
  | "other";

export type VendorChatThreadDto = {
  id: string;
  name: string;
  roleLabel?: string | null;
  vendorName?: string | null;
  vendorType?: string | null;
  team?: VendorChatTeam | string | null;
  lastMessage?: string | null;
  lastSenderId?: string | null;
  lastAt?: string | null;
  lastSeenAt?: string | null;
};

export type VendorChatSendBody = {
  body: string;
  threadUserId?: string;
  mentionIds?: string[];
  files?: File[];
  replyToId?: string | null;
  leadId?: string | null;
  customerId?: string | null;
  locationLat?: number | null;
  locationLng?: number | null;
  locationName?: string | null;
  locationAddress?: string | null;
};

export const vendorChatApi = {
  threads: () =>
    api.get<{ items: VendorChatThreadDto[]; teams?: string[] }>("/vendor-chat/threads"),
  directory: (threadUserId?: string) =>
    api.get<{ items: VendorChatPersonDto[] }>(
      "/vendor-chat/directory",
      threadUserId ? { threadUserId } : undefined
    ),
  mine: () =>
    api.get<{ threadUserId: string; items: VendorChatMessageDto[] }>("/vendor-chat/me"),
  list: (threadUserId: string) =>
    api.get<{ threadUserId: string; items: VendorChatMessageDto[] }>(
      `/vendor-chat/${threadUserId}`
    ),
  send: async (body: VendorChatSendBody) => {
    const files = body.files || [];
    const context = {
      leadId: body.leadId || null,
      customerId: body.customerId || null,
      locationLat: body.locationLat ?? null,
      locationLng: body.locationLng ?? null,
      locationName: body.locationName || null,
      locationAddress: body.locationAddress || null,
    };
    if (!files.length) {
      return api.post<VendorChatMessageDto>("/vendor-chat", {
        body: body.body,
        threadUserId: body.threadUserId,
        mentionIds: body.mentionIds || [],
        replyToId: body.replyToId || null,
        ...context,
      });
    }
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("body", body.body || "");
    if (body.threadUserId) form.append("threadUserId", body.threadUserId);
    form.append("mentionIds", JSON.stringify(body.mentionIds || []));
    if (body.replyToId) form.append("replyToId", body.replyToId);
    if (context.leadId) form.append("leadId", context.leadId);
    if (context.customerId) form.append("customerId", context.customerId);
    if (context.locationLat != null) form.append("locationLat", String(context.locationLat));
    if (context.locationLng != null) form.append("locationLng", String(context.locationLng));
    if (context.locationName) form.append("locationName", context.locationName);
    if (context.locationAddress) form.append("locationAddress", context.locationAddress);
    files.forEach((file) => form.append("file", file));
    const res = await fetch(`${base}/vendor-chat`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(json?.error?.message || json?.message || "Could not send message");
    }
    return json.data as VendorChatMessageDto;
  },
  edit: (id: string, body: { body: string; mentionIds?: string[] }) =>
    api.patch<VendorChatMessageDto>(`/vendor-chat/messages/${id}`, body),
};

export type WarehouseKind = "COMPANY" | "PROJECT";
export type InventoryGoodsType =
  | "RAW_MATERIAL"
  | "FINISHED_GOOD"
  | "CONSUMABLE"
  | "SERVICE";
export type StockInKind = "PURCHASE" | "DELIVERY" | "EXPENSE";
export type StockInStatus = "DRAFT" | "CONFIRMED";

export type WarehouseDto = {
  id: string;
  name: string;
  kind: WarehouseKind;
  projectId?: string | null;
  project?: { id: string; name: string; status?: string } | null;
  archived: boolean;
  notes?: string;
  goodsValue?: number;
  lastStockIn?: string | null;
  lastStockOut?: string | null;
  stockOutQty?: number;
  createdAt: string;
  updatedAt: string;
};

export type InventoryItemDto = {
  id: string;
  name: string;
  description: string;
  aliases: string[];
  imageUrl?: string | null;
  category: string;
  goodsType: InventoryGoodsType;
  brand: string;
  primaryUom: string;
  itemCode: string;
  hsnSac: string;
  taxPercent: number;
  mrp: number;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
};

export type WarehouseStockDto = {
  id: string;
  warehouseId: string;
  itemId: string;
  quantity: number;
  lastPurchasedPrice: number;
  item: InventoryItemDto;
};

export type StockInLineDto = {
  id: string;
  stockInId: string;
  itemId?: string | null;
  item?: InventoryItemDto | null;
  itemName: string;
  hsnSac: string;
  category: string;
  quantity: number;
  uom: string;
  unitRate: number;
  gstPercent: number;
  price?: number;
  total?: number;
  sortOrder: number;
};

export type StockInDto = {
  id: string;
  warehouseId: string;
  warehouse?: { id: string; name: string; kind: WarehouseKind };
  kind: StockInKind;
  status: StockInStatus;
  receiptNumber: string;
  receiptDate: string;
  paymentMode: string;
  vendorId?: string | null;
  vendor?: { id: string; name: string } | null;
  defaultCategory: string;
  receiptFileUrl?: string | null;
  additionalCharges?: Array<{ name?: string; amount?: number }>;
  notes?: string;
  lines?: StockInLineDto[];
  totals?: {
    qty: number;
    itemsTotal: number;
    additionalCharges: number;
    grandTotal: number;
  };
  confirmedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type InventoryTxnDto = {
  id: string;
  warehouseId: string;
  warehouse?: { id: string; name: string; kind: WarehouseKind };
  itemId: string;
  item?: {
    id: string;
    name: string;
    category?: string;
    primaryUom?: string;
    itemCode?: string;
  };
  type: "IN" | "OUT";
  quantity: number;
  unitRate: number;
  gstPercent: number;
  amount: number;
  refType: string;
  refId?: string | null;
  notes: string;
  occurredAt: string;
};

async function inventoryUpload<T>(path: string, field: string, file: File) {
  const { tokenStorage } = await import("@/lib/auth");
  const base = (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
  ).replace(/\/$/, "");
  const token = tokenStorage.getAccessToken();
  const form = new FormData();
  form.append(field, file);
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(json?.error?.message || json?.message || "Upload failed");
  }
  return json.data as T;
}

export const inventoryApi = {
  warehouses: (query?: Record<string, string | number | undefined>) =>
    api.get<WarehouseDto[]>("/inventory/warehouses", query),
  warehouse: (id: string) => api.get<WarehouseDto>(`/inventory/warehouses/${id}`),
  createWarehouse: (body: Record<string, unknown>) =>
    api.post<WarehouseDto>("/inventory/warehouses", body),
  updateWarehouse: (id: string, body: Record<string, unknown>) =>
    api.put<WarehouseDto>(`/inventory/warehouses/${id}`, body),
  stock: (warehouseId: string, query?: Record<string, string | number | undefined>) =>
    api.get<WarehouseStockDto[]>(`/inventory/warehouses/${warehouseId}/stock`, query),
  analytics: (
    warehouseId: string,
    query?: Record<string, string | number | undefined>
  ) =>
    api.get<{
      warehouse: WarehouseDto;
      type: "IN" | "OUT";
      period: string;
      itemCount: number;
      goodsValue: number;
      stockInQty: number;
      stockInValue: number;
      stockOutQty: number;
      stockOutValue: number;
      totals: { amount: number; qty: number; count: number };
      byState: Array<{ label: string; amount: number; qty: number; count: number }>;
      byProject: Array<{ label: string; amount: number; qty: number; count: number }>;
      returnedToVendor: Array<{ label: string; amount: number; qty: number; count: number }>;
      recent: InventoryTxnDto[];
    }>(`/inventory/warehouses/${warehouseId}/analytics`, query),
  items: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<InventoryItemDto>>("/inventory/items", query),
  searchItems: (search: string) =>
    api.get<InventoryItemDto[]>("/inventory/items/search", { search, limit: 20 }),
  itemMeta: () =>
    api.get<{
      categories: string[];
      goodsTypes: InventoryGoodsType[];
      paymentModes: string[];
    }>("/inventory/items/meta"),
  createItem: (body: Record<string, unknown>) =>
    api.post<InventoryItemDto>("/inventory/items", body),
  updateItem: (id: string, body: Record<string, unknown>) =>
    api.put<InventoryItemDto>(`/inventory/items/${id}`, body),
  uploadItemImage: (id: string, file: File) =>
    inventoryUpload<InventoryItemDto>(`/inventory/items/${id}/image`, "image", file),
  stockIns: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<StockInDto>>("/inventory/stock-ins", query),
  createStockIn: (body: Record<string, unknown>) =>
    api.post<StockInDto>("/inventory/stock-ins", body),
  getStockIn: (id: string) => api.get<StockInDto>(`/inventory/stock-ins/${id}`),
  updateStockIn: (id: string, body: Record<string, unknown>) =>
    api.put<StockInDto>(`/inventory/stock-ins/${id}`, body),
  saveLines: (id: string, lines: Record<string, unknown>[]) =>
    api.put<StockInDto>(`/inventory/stock-ins/${id}/lines`, { lines }),
  confirmStockIn: (id: string) =>
    api.post<StockInDto>(`/inventory/stock-ins/${id}/confirm`),
  uploadReceipt: (id: string, file: File) =>
    inventoryUpload<StockInDto>(`/inventory/stock-ins/${id}/receipt`, "file", file),
  transactions: (query?: Record<string, string | number | undefined>) =>
    api.get<Paginated<InventoryTxnDto>>("/inventory/transactions", query),
  materialSearch: (q: string) =>
    api.get<
      Array<{
        id: string;
        quantity: number;
        lastPurchasedPrice: number;
        item: InventoryItemDto;
        warehouse: { id: string; name: string; kind: WarehouseKind };
      }>
    >("/inventory/material-search", { q }),
  deliveries: (status?: string) =>
    api.get<{
      items: InventoryInboxRow[];
      total: number;
      sum: number;
    }>("/inventory/inbox/deliveries", { status }),
  expenses: (status?: string) =>
    api.get<{
      items: InventoryInboxRow[];
      total: number;
      sum: number;
    }>("/inventory/inbox/expenses", { status }),
  setInboxStatus: (source: "DELIVERY" | "EXPENSE", sourceId: string, status: string) =>
    api.post(`/inventory/inbox/${source}/${sourceId}`, { status }),
};

export type InventoryInboxRow = {
  id: string;
  number?: string;
  name?: string;
  user?: string;
  expenseDate?: string;
  project: string;
  vendor: string;
  remark: string;
  amount: number;
  deliveredAt?: string;
  createdBy?: string;
  category?: string;
  attachmentUrl?: string | null;
  status: "PENDING" | "RECORDED" | "DISCARDED";
  source: "DELIVERY" | "EXPENSE";
};

export type TrainingPanel = "ALL" | "CRM" | "PROCUREMENT" | "VENDOR" | "HR" | "CASUAL";

export type TrainingVideoDto = {
  id: string;
  title: string;
  description?: string | null;
  panel: TrainingPanel | string;
  panelLabel?: string;
  roleKeys: string[];
  fileName: string;
  contentType: string;
  sizeBytes: number;
  durationSec?: number | null;
  isPublished: boolean;
  sortOrder: number;
  createdBy?: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
};

export const trainingApi = {
  meta: () =>
    api.get<{ panels: { id: string; label: string }[]; s3Configured: boolean }>(
      "/training/meta"
    ),
  list: () =>
    api.get<{
      panel: string;
      canManage: boolean;
      items: TrainingVideoDto[];
    }>("/training"),
  /** Multipart upload via API → S3 (avoids browser CORS on the bucket). */
  upload: async (
    fields: {
      title: string;
      description?: string;
      panel: string;
      roleKeys?: string[];
      isPublished?: boolean;
    },
    file: File,
    onProgress?: (pct: number) => void
  ) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("title", fields.title);
    if (fields.description) form.append("description", fields.description);
    form.append("panel", fields.panel);
    form.append("roleKeys", JSON.stringify(fields.roleKeys || []));
    form.append("isPublished", String(fields.isPublished !== false));
    form.append("video", file);

    return new Promise<TrainingVideoDto>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${base}/training/upload`);
      if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.upload.onprogress = (ev) => {
        if (!ev.lengthComputable) return;
        onProgress?.(Math.max(1, Math.round((ev.loaded / ev.total) * 100)));
      };
      xhr.onload = () => {
        let json: {
          success?: boolean;
          data?: TrainingVideoDto;
          error?: { message?: string };
          message?: string;
        } | null = null;
        try {
          json = xhr.responseText ? JSON.parse(xhr.responseText) : null;
        } catch {
          json = null;
        }
        if (xhr.status >= 200 && xhr.status < 300 && json?.data) {
          resolve(json.data);
          return;
        }
        reject(
          new Error(
            json?.error?.message ||
              json?.message ||
              `Upload failed (${xhr.status})`
          )
        );
      };
      xhr.onerror = () => reject(new Error("Upload failed — network error"));
      xhr.send(form);
    });
  },
  create: (body: Record<string, unknown>) =>
    api.post<TrainingVideoDto>("/training", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<TrainingVideoDto>(`/training/${id}`, body),
  remove: (id: string) => api.delete<{ id: string }>(`/training/${id}`),
  playbackUrl: (id: string) =>
    api.get<{
      id: string;
      title: string;
      contentType: string;
      url: string;
      expiresInSec: number;
    }>(`/training/${id}/playback-url`),
};

export type CatalogVideoDto = {
  id: string;
  title: string;
  description?: string | null;
  category: string;
  categoryLabel?: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  durationSec?: number | null;
  isPublished: boolean;
  sortOrder: number;
  createdBy?: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
};

export const catalogVideosApi = {
  meta: () =>
    api.get<{
      categories: { id: string; label: string }[];
      s3Configured: boolean;
      s3Prefix: string;
    }>("/catalog-videos/meta"),
  list: () =>
    api.get<{
      canManage: boolean;
      items: CatalogVideoDto[];
    }>("/catalog-videos"),
  /** Multipart upload via API → S3 under catalog-videos/ (avoids browser CORS). */
  upload: async (
    fields: {
      title: string;
      description?: string;
      category: string;
      isPublished?: boolean;
    },
    file: File,
    onProgress?: (pct: number) => void
  ) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("title", fields.title);
    if (fields.description) form.append("description", fields.description);
    form.append("category", fields.category);
    form.append("isPublished", String(fields.isPublished !== false));
    form.append("video", file);

    return new Promise<CatalogVideoDto>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${base}/catalog-videos/upload`);
      if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.upload.onprogress = (ev) => {
        if (!ev.lengthComputable) return;
        onProgress?.(Math.max(1, Math.round((ev.loaded / ev.total) * 100)));
      };
      xhr.onload = () => {
        let json: {
          success?: boolean;
          data?: CatalogVideoDto;
          error?: { message?: string };
          message?: string;
        } | null = null;
        try {
          json = xhr.responseText ? JSON.parse(xhr.responseText) : null;
        } catch {
          json = null;
        }
        if (xhr.status >= 200 && xhr.status < 300 && json?.data) {
          resolve(json.data);
          return;
        }
        reject(
          new Error(
            json?.error?.message ||
              json?.message ||
              `Upload failed (${xhr.status})`
          )
        );
      };
      xhr.onerror = () => reject(new Error("Upload failed — network error"));
      xhr.send(form);
    });
  },
  create: (body: Record<string, unknown>) =>
    api.post<CatalogVideoDto>("/catalog-videos", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<CatalogVideoDto>(`/catalog-videos/${id}`, body),
  remove: (id: string) => api.delete<{ id: string }>(`/catalog-videos/${id}`),
  playbackUrl: (id: string) =>
    api.get<{
      id: string;
      title: string;
      contentType: string;
      url: string;
      expiresInSec: number;
    }>(`/catalog-videos/${id}/playback-url`),
};

export type TrackerTaskStatus = "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "COMPLETED";
export type TrackerPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type TrackerTaskDto = {
  id: string;
  title: string;
  description?: string | null;
  status: TrackerTaskStatus;
  priority: TrackerPriority;
  teams: string[];
  progress: number;
  dueDate?: string | null;
  overdue?: boolean;
  projectId?: string | null;
  project?: { id: string; name: string; clientName?: string | null } | null;
  assignees: Array<{ id: string; name: string; avatarUrl?: string | null; email?: string | null }>;
  createdBy?: { id: string; name: string; avatarUrl?: string | null } | null;
  assignedBy?: { id: string; name: string; avatarUrl?: string | null } | null;
  attachments?: Array<{ name: string; url: string; size?: number }>;
  createdAt: string;
  updatedAt: string;
};

export type TrackerHistoryDto = {
  id: string;
  taskId?: string | null;
  taskTitle: string;
  action: string;
  message: string;
  changes?: Record<string, unknown> | null;
  decisionNote?: string | null;
  actor?: {
    id: string;
    name: string;
    role?: string;
    avatarUrl?: string | null;
  } | null;
  task?: {
    id: string;
    title: string;
    status: string;
    deleted?: boolean;
  } | null;
  createdAt: string;
};

export const taskTrackerApi = {
  meta: () =>
    api.get<{ statuses: string[]; priorities: string[]; teams: string[] }>(
      "/task-tracker/meta"
    ),
  list: (query?: Record<string, string | number | undefined>) =>
    api.get<{
      summary: {
        total: number;
        todo: number;
        inProgress: number;
        inReview: number;
        completed: number;
        overdue: number;
      };
      items: TrackerTaskDto[];
      meta: { statuses: string[]; priorities: string[]; teams: string[] };
    }>("/task-tracker", query),
  get: (id: string) => api.get<TrackerTaskDto>(`/task-tracker/${id}`),
  mine: () =>
    api.get<{ count: number; items: TrackerTaskDto[] }>("/task-tracker/mine"),
  boards: () =>
    api.get<{
      mine: { count: number; items: TrackerTaskDto[] };
      assigned: { count: number; items: TrackerTaskDto[] };
    }>("/task-tracker/boards"),
  create: (body: Record<string, unknown>) =>
    api.post<TrackerTaskDto>("/task-tracker", body),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<TrackerTaskDto>(`/task-tracker/${id}`, body),
  remove: (id: string) => api.delete<{ id: string }>(`/task-tracker/${id}`),
  history: (query?: Record<string, string | number | undefined>) =>
    api.get<{ canDecide: boolean; items: TrackerHistoryDto[] }>(
      "/task-tracker/history",
      query
    ),
  taskHistory: (id: string) =>
    api.get<{ canDecide: boolean; items: TrackerHistoryDto[] }>(
      `/task-tracker/${id}/history`
    ),
  addDecision: (historyId: string, decisionNote: string) =>
    api.post<TrackerHistoryDto>(`/task-tracker/history/${historyId}/decision`, {
      decisionNote,
    }),
};

export type SavedCatalogPdfDto = {
  id: string;
  title: string;
  description?: string | null;
  fileUrl: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  sourceLabel?: string | null;
  pageCount?: number | null;
  createdById?: string | null;
  createdBy?: { id: string; name: string; email?: string } | null;
  createdAt: string;
  updatedAt: string;
};

export const savedCatalogPdfsApi = {
  list: () => api.get<SavedCatalogPdfDto[]>("/saved-catalog-pdfs"),
  get: (id: string) => api.get<SavedCatalogPdfDto>(`/saved-catalog-pdfs/${id}`),
  update: (id: string, body: Record<string, unknown>) =>
    api.put<SavedCatalogPdfDto>(`/saved-catalog-pdfs/${id}`, body),
  remove: (id: string) =>
    api.delete<SavedCatalogPdfDto>(`/saved-catalog-pdfs/${id}`),
  /** Multipart upload of generated catalog PDF. */
  upload: async (
    fields: {
      title: string;
      description?: string;
      sourceLabel?: string;
      pageCount?: number;
    },
    file: Blob,
    filename = "catalog.pdf"
  ) => {
    const { tokenStorage } = await import("@/lib/auth");
    const base = (
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    ).replace(/\/$/, "");
    const token = tokenStorage.getAccessToken();
    const form = new FormData();
    form.append("title", fields.title);
    if (fields.description) form.append("description", fields.description);
    if (fields.sourceLabel) form.append("sourceLabel", fields.sourceLabel);
    if (fields.pageCount != null) form.append("pageCount", String(fields.pageCount));
    form.append(
      "pdf",
      file instanceof File
        ? file
        : new File([file], filename, { type: "application/pdf" }),
      filename
    );

    const res = await fetch(`${base}/saved-catalog-pdfs/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(
        json?.error?.message || json?.message || "Failed to save catalog PDF"
      );
    }
    return json.data as SavedCatalogPdfDto;
  },
};
