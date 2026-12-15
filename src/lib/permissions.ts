import type { AuthUser } from "./auth";

export type PermissionItem = {
  key: string;
  label: string;
  hint: string;
};

export type PermissionGroup = {
  id: string;
  label: string;
  description: string;
  permissions: PermissionItem[];
};

export const BASE_ROLE_OPTIONS = [
  { value: "SUPER_ADMIN", label: "Super Admin" },
  { value: "ADMIN", label: "Admin" },
  { value: "MANAGER", label: "Manager" },
  { value: "SALES", label: "Sales" },
  { value: "DESIGNER", label: "Designer" },
  { value: "SITE", label: "Site" },
  { value: "ACCOUNTS", label: "Accounts" },
  { value: "HR", label: "HR" },
  { value: "STAFF", label: "Staff" },
];

export type AccessRoleDto = {
  id: string;
  key: string;
  label: string;
  description?: string | null;
  isGlobal: boolean;
  isSystem: boolean;
  baseRole: string;
  permissions: string[];
  userCount?: number;
};

const IMPLIES: Record<string, string[]> = {
  "sales.full": [
    "sales.manage",
    "sales.view",
    "leads.manage",
    "customers.view",
    "customers.manage",
    "messages.send",
    "messages.view.all",
    "messages.whatsapp.all",
    "calls.make",
    "calls.view",
    "chat.box",
    "calendar.view",
  ],
  "finance.full": [
    "finance.manage",
    "payments.manage",
    "purchaseorders.manage",
    "vendor.payments",
    "procurement.manage",
  ],
  "reports.full": ["reports.store"],
  /** Do not imply Chat Box / Ads campaign tab — grant those keys explicitly on the role. */
  "sales.manage": [
    "sales.view",
    "customers.manage",
    "messages.whatsapp.leads",
    "messages.whatsapp.projects",
  ],
  "leads.manage": [
    "customers.view",
    "messages.whatsapp.leads",
    "messages.whatsapp.projects",
  ],
  "messages.view.all": ["messages.whatsapp.all"],
  "messages.whatsapp.all": [
    "messages.whatsapp.leads",
    "messages.whatsapp.projects",
    "messages.whatsapp.campaigns",
    "messages.whatsapp.vendors",
  ],
  "customers.manage": ["customers.view"],
  "projects.manage": ["projects.view"],
  "quotations.manage": ["quotations.create", "quotations.approve"],
  /** website.manage is separate so Super Admin can grant Web & App without full settings. */
  "settings.manage": ["settings.view", "integrations.manage"],
  "users.manage": ["users.view", "roles.manage"],
  "workorders.manage": ["workorders.update", "warranty.manage", "issues.manage"],
  "purchaseorders.manage": ["procurement.manage", "vendors.manage"],
  "documents.manage": ["documents.view"],
  // Manage Design = both sidebar options. Tab keys stay independent otherwise.
  "design.manage": ["design.view", "design.designing", "design.elevation"],
  "training.manage": ["training.view"],
  "tasks.manage": ["tasks.view"],
  "hr.manage": ["hr.view"],
  "hr.portal": ["hr.view", "hr.manage"],
  "stores.manage": ["stores.view"],
  "inventory.manage": ["inventory.view"],
  "vendor.chat.all": ["chat.box"],
};

const expandOne = (key: string, acc: Set<string>) => {
  if (!key || acc.has(key)) return;
  acc.add(key);
  for (const child of IMPLIES[key] || []) expandOne(child, acc);
};

export const expandPermissions = (permissions: string[] = []) => {
  const acc = new Set<string>();
  for (const key of permissions) expandOne(key, acc);
  return [...acc];
};

export const getUserPermissions = (user: AuthUser | null | undefined): string[] => {
  if (!user) return [];
  if (user.role === "SUPER_ADMIN") return ["*"];
  const raw = user.accessRole?.permissions ?? [];
  return expandPermissions(raw);
};

export const hasPermission = (
  user: AuthUser | null | undefined,
  key: string
): boolean => {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN") return true;
  return getUserPermissions(user).includes(key);
};

export const hasAnyPermission = (
  user: AuthUser | null | undefined,
  keys: string[]
): boolean => {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN") return true;
  if (!keys.length) return true;
  const perms = new Set(getUserPermissions(user));
  return keys.some((key) => perms.has(key));
};

export const WHATSAPP_VIEW_PERMISSIONS = {
  lead: "messages.whatsapp.leads",
  project: "messages.whatsapp.projects",
  campaign: "messages.whatsapp.campaigns",
  vendor: "messages.whatsapp.vendors",
} as const;

export const WHATSAPP_ALL_TABS_PERMISSION = "messages.whatsapp.all";

export type WhatsAppViewMode = keyof typeof WHATSAPP_VIEW_PERMISSIONS;

/** Manager and Store Manager: Lead + Project WhatsApp only. */
export const isManagerWhatsAppUser = (user: AuthUser | null | undefined) => {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN" || user.role === "ADMIN") return false;
  if (user.role === "MANAGER") return true;
  if (user.accessRole?.key === "MANAGER" || user.accessRole?.key === "STORE_MANAGER") {
    return true;
  }
  if (user.accessRole?.baseRole === "MANAGER") return true;
  const label = String(user.accessRole?.label || "");
  return /^manager$/i.test(label) || /^store\s*manager$/i.test(label);
};

export const canAccessWhatsAppView = (
  user: AuthUser | null | undefined,
  viewMode: WhatsAppViewMode | "archive"
): boolean => {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN") return true;
  // Manager / Store Manager: no Campaign, Vendor, or Archive.
  if (isManagerWhatsAppUser(user)) {
    return viewMode === "lead" || viewMode === "project";
  }
  if (viewMode === "archive") {
    return (["lead", "project", "campaign", "vendor"] as WhatsAppViewMode[]).some(
      (mode) => canAccessWhatsAppView(user, mode)
    );
  }
  /** Sales role: Lead WhatsApp only — no Project / Campaign / Vendor tabs. */
  if (user.role === "SALES" || user.accessRole?.key === "SALES" || user.accessRole?.baseRole === "SALES") {
    return viewMode === "lead";
  }
  // Design Team: WhatsApp → Leads + Projects only
  if (isDesignTeamUser(user)) {
    return viewMode === "lead" || viewMode === "project";
  }
  // Procurement panel: WhatsApp → Projects + Vendor only
  if (isProcurementPanelUser(user)) {
    return viewMode === "project" || viewMode === "vendor";
  }
  if (
    hasAnyPermission(user, [
      WHATSAPP_ALL_TABS_PERMISSION,
      "messages.view.all",
      "sales.full",
    ])
  ) {
    return true;
  }
  const specific = [
    WHATSAPP_ALL_TABS_PERMISSION,
    ...Object.values(WHATSAPP_VIEW_PERMISSIONS),
  ];
  if (hasAnyPermission(user, specific)) {
    return hasPermission(user, WHATSAPP_VIEW_PERMISSIONS[viewMode]);
  }
  if (viewMode === "vendor") return false;
  return hasAnyPermission(user, [
    "messages.send",
    "sales.manage",
    "sales.view",
    "leads.manage",
  ]);
};

export const allowedWhatsAppViews = (
  user: AuthUser | null | undefined
): WhatsAppViewMode[] => {
  if (
    user?.role === "SALES" ||
    user?.accessRole?.key === "SALES" ||
    user?.accessRole?.baseRole === "SALES"
  ) {
    return ["lead"];
  }
  if (isDesignTeamUser(user)) return ["lead", "project"];
  if (isManagerWhatsAppUser(user) || isStoreManagerUser(user)) return ["lead", "project"];
  if (isProcurementPanelUser(user)) return ["project", "vendor"];
  return (["lead", "project", "campaign", "vendor"] as WhatsAppViewMode[]).filter(
    (mode) => canAccessWhatsAppView(user, mode)
  );
};

export const canAccessAllStores = (user: AuthUser | null | undefined): boolean => {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN" || user.role === "ADMIN") return true;
  if (user.accessRole?.isGlobal) return true;
  return hasAnyPermission(user, [
    "sales.full",
    "stores.manage",
    "users.manage",
    "reports.full",
  ]);
};

/** Route prefix → any one of these permissions grants access */
export const ROUTE_PERMISSIONS: Array<{ prefix: string; permissions: string[] }> = [
  {
    prefix: "/",
    permissions: [
      "reports.full",
      "reports.store",
      "sales.view",
      "sales.manage",
      "sales.full",
      "procurement.manage",
      "procurement.requests",
      "purchaseorders.manage",
      "vendors.manage",
    ],
  },
  { prefix: "/stores", permissions: ["stores.manage", "stores.view", "sales.full", "reports.full", "users.manage"] },
  {
    prefix: "/inventory",
    permissions: [
      "inventory.manage",
      "inventory.view",
      "stores.manage",
      "stores.view",
      "procurement.manage",
      "purchaseorders.manage",
      "users.manage",
    ],
  },
  { prefix: "/sales", permissions: ["sales.full", "sales.manage", "sales.view", "leads.manage", "quotations.create", "quotations.manage"] },
  {
    prefix: "/ads",
    permissions: ["ads.manage"],
  },
  { prefix: "/communication", permissions: ["sales.full", "sales.manage", "sales.view", "leads.manage", "messages.send", "messages.view.all", "messages.whatsapp.leads", "messages.whatsapp.projects", "messages.whatsapp.campaigns", "messages.whatsapp.vendors", "calls.make", "calls.view", "users.manage", "chat.box", "procurement.manage", "vendors.manage"] },
  { prefix: "/chat-box", permissions: ["chat.box", "vendor.chat.all"] },
  { prefix: "/quotations", permissions: ["quotations.manage", "quotations.create", "sales.full", "sales.manage", "sales.view"] },
  { prefix: "/customers", permissions: ["customers.manage", "customers.view", "sales.full", "sales.manage", "sales.view"] },
  {
    prefix: "/design/designing",
    permissions: [
      "design.designing",
      "design.manage",
      "vendor.portal",
      "franchisee.portal",
    ],
  },
  {
    prefix: "/design/elevation-collection",
    permissions: [
      "design.elevation",
      "design.manage",
      "vendor.portal",
      "franchisee.portal",
    ],
  },
  {
    prefix: "/design/elevation",
    permissions: [
      "design.elevation",
      "design.manage",
      "vendor.portal",
      "franchisee.portal",
    ],
  },
  {
    prefix: "/design/catalog-pdf",
    permissions: [
      "design.manage",
      "design.designing",
      "design.elevation",
      "vendor.portal",
      "franchisee.portal",
    ],
  },
  {
    prefix: "/design/saved-catalog-pdf",
    permissions: [
      "design.manage",
      "design.designing",
      "design.elevation",
      "design.view",
      "vendor.portal",
      "franchisee.portal",
    ],
  },
  {
    prefix: "/design",
    permissions: [
      "design.manage",
      "design.designing",
      "design.elevation",
      "vendor.portal",
      "franchisee.portal",
    ],
  },
  { prefix: "/projects", permissions: ["projects.manage", "projects.view", "design.manage", "site.manage", "sales.full", "sales.view", "franchisee.portal", "vendor.portal", "procurement.manage", "purchaseorders.manage"] },
  { prefix: "/project-tasks", permissions: ["projects.manage", "projects.view", "design.manage", "site.manage", "sales.full", "sales.view", "franchisee.portal", "vendor.portal", "procurement.manage", "purchaseorders.manage"] },
  { prefix: "/work-orders", permissions: ["workorders.manage", "workorders.update", "site.manage", "projects.view"] },
  { prefix: "/purchase-orders", permissions: ["purchaseorders.manage", "finance.full", "finance.manage", "procurement.manage"] },
  {
    prefix: "/operations/procurement/requests",
    permissions: [
      "purchaseorders.manage",
      "finance.full",
      "finance.manage",
      "site.manage",
      "vendor.portal",
      "franchisee.portal",
      "procurement.manage",
      "procurement.requests",
      "vendors.manage",
    ],
  },
  {
    prefix: "/operations",
    permissions: [
      "purchaseorders.manage",
      "finance.full",
      "finance.manage",
      "site.manage",
      "vendor.portal",
      "franchisee.portal",
      "procurement.manage",
      "procurement.requests",
      "vendors.manage",
    ],
  },
  { prefix: "/payments", permissions: ["payments.manage", "finance.full", "finance.manage", "sales.full", "sales.manage", "sales.view"] },
  { prefix: "/accounting", permissions: ["payments.manage", "finance.full", "finance.manage"] },
  { prefix: "/franchisee-payments", permissions: ["payments.manage", "finance.full", "finance.manage", "vendor.payments"] },
  { prefix: "/vendor-payments", permissions: ["vendor.payments", "finance.full"] },
  { prefix: "/warranty-desk", permissions: ["warranty.manage", "workorders.manage"] },
  { prefix: "/customer-issues", permissions: ["issues.manage", "workorders.manage"] },
  { prefix: "/documents", permissions: ["documents.view", "documents.manage"] },
  { prefix: "/hr", permissions: ["hr.manage", "hr.view", "hr.portal"] },
  { prefix: "/casual", permissions: ["casual.portal", "casual.manage", "users.manage"] },
  { prefix: "/casual-staff", permissions: ["casual.manage", "users.manage"] },
  { prefix: "/calendar", permissions: ["calendar.view"] },
  { prefix: "/users", permissions: ["users.manage", "users.view", "roles.manage"] },
  { prefix: "/franchisees", permissions: ["users.manage", "users.view", "procurement.manage"] },
  { prefix: "/settings/modular-catalog", permissions: ["settings.manage", "settings.view", "quotations.manage", "quotations.create", "procurement.manage", "purchaseorders.manage"] },
  { prefix: "/settings/quotations", permissions: ["settings.manage", "settings.view", "quotations.manage", "quotations.create"] },
  { prefix: "/settings/website", permissions: ["website.manage", "settings.manage"] },
  { prefix: "/settings/integrations", permissions: ["settings.manage", "settings.view", "integrations.manage"] },
  { prefix: "/settings/general", permissions: ["settings.manage", "settings.view"] },
  { prefix: "/settings/projects", permissions: ["settings.manage", "settings.view", "projects.manage"] },
  { prefix: "/settings/team", permissions: ["settings.manage", "settings.view", "users.manage"] },
  { prefix: "/settings", permissions: ["settings.manage", "settings.view", "website.manage", "integrations.manage"] },
  /** Empty = any authenticated CRM user (videos still filtered by panel/role on API). */
  { prefix: "/training", permissions: [] },
  /** Role/panel walkthroughs — any authenticated user. */
  { prefix: "/tutorial", permissions: [] },
  /** Empty = any authenticated CRM user (published catalog videos). */
  { prefix: "/catalog-videos", permissions: [] },
  {
    prefix: "/task-tracker",
    permissions: [
      "tasks.view",
      "tasks.manage",
      "projects.view",
      "projects.manage",
      "sales.view",
      "sales.manage",
      "sales.full",
      "users.manage",
      "procurement.manage",
    ],
  },
];

export const canAccessRoute = (
  user: AuthUser | null | undefined,
  pathname: string
): boolean => {
  if (!user) return false;
  const path = pathname.split("?")[0] || "/";
  if (path === "/forbidden" || path === "/profile") return true;
  const vendorPanelOnly = ["/dlp-payment", "/chat"];
  const vendorPanelOk =
    path === "/" ||
    path === "/projects" ||
    (path.startsWith("/projects/") && path !== "/projects/new") ||
    path === "/project-tasks" ||
    path.startsWith("/project-tasks/") ||
    path === "/payments" ||
    path.startsWith("/payments/") ||
    path === "/profile" ||
    path === "/customer-issues" ||
    path.startsWith("/customer-issues/") ||
    path === "/documents" ||
    path.startsWith("/documents/") ||
    path.startsWith("/design") ||
    path.startsWith("/operations/procurement") ||
    vendorPanelOnly.some((p) => path === p || path.startsWith(`${p}/`));
  if (isHrPanelUser(user)) {
    return (
      path === "/" ||
      path === "/profile" ||
      path === "/training" ||
      path.startsWith("/training/") ||
      path === "/tutorial" ||
      path.startsWith("/tutorial/") ||
      path === "/catalog-videos" ||
      path.startsWith("/catalog-videos/") ||
      path === "/hr" ||
      path.startsWith("/hr/")
    );
  }
  if (isCasualPanelUser(user)) {
    return (
      path === "/" ||
      path === "/profile" ||
      path === "/training" ||
      path.startsWith("/training/") ||
      path === "/tutorial" ||
      path.startsWith("/tutorial/") ||
      path === "/catalog-videos" ||
      path.startsWith("/catalog-videos/") ||
      path === "/casual" ||
      path.startsWith("/casual/")
    );
  }
  if (isVendorPanelUser(user)) {
    return (
      vendorPanelOk ||
      path === "/training" ||
      path.startsWith("/training/") ||
      path === "/tutorial" ||
      path.startsWith("/tutorial/") ||
      path === "/catalog-videos" ||
      path.startsWith("/catalog-videos/")
    );
  }
  if (vendorPanelOnly.some((p) => path === p || path.startsWith(`${p}/`))) {
    return false;
  }
  if (path === "/franchisee" || path.startsWith("/franchisee/")) return false;
  if (
    isManagerWhatsAppUser(user) &&
    (path === "/design/designing" ||
      path.startsWith("/design/designing/") ||
      path === "/design/elevation-collection" ||
      path.startsWith("/design/elevation-collection/") ||
      path === "/design/catalog-pdf" ||
      path.startsWith("/design/catalog-pdf/"))
  ) {
    return false;
  }
  if (
    isManagerWhatsAppUser(user) &&
    (path === "/accounting" || path.startsWith("/accounting/"))
  ) {
    return true;
  }
  if (
    isManagerWhatsAppUser(user) &&
    (path === "/operations/procurement" ||
      path.startsWith("/operations/procurement/") ||
      path === "/operations/vendors" ||
      path.startsWith("/operations/vendors/") ||
      path === "/users" ||
      path.startsWith("/users/") ||
      path === "/franchisees" ||
      path.startsWith("/franchisees/") ||
      path === "/casual-staff" ||
      path.startsWith("/casual-staff/") ||
      path === "/settings" ||
      path === "/vendor-payments" ||
      path.startsWith("/vendor-payments/") ||
      path === "/documents" ||
      path.startsWith("/documents/"))
  ) {
    return false;
  }
  if (user.role === "SUPER_ADMIN") return true;
  const match =
    ROUTE_PERMISSIONS.filter(
      (entry) =>
        entry.prefix === path ||
        (entry.prefix !== "/" && path.startsWith(`${entry.prefix}/`)) ||
        (entry.prefix === "/" && path === "/")
    ).sort((a, b) => b.prefix.length - a.prefix.length)[0] ??
    ROUTE_PERMISSIONS.find((entry) => entry.prefix === "/");

  if (!match || !match.permissions.length) return true;
  return hasAnyPermission(user, match.permissions);
};

export type NavPermissionItem = {
  name: string;
  path?: string;
  permissions?: string[];
  subItems?: NavPermissionItem[];
};

export type NavPermissionGroup = {
  name: string;
  path?: string;
  permissions?: string[];
  subItems?: NavPermissionItem[];
};

/** Ops nav only — do not include finance.* or Accounting unlocks Procurement/Vendors. */
const OPERATIONS_PERMISSIONS = [
  "purchaseorders.manage",
  "site.manage",
  "procurement.manage",
  "vendors.manage",
];

/** Requests-only access (Design Team) — does not unlock RFQ / orders / vendors. */
const PROCUREMENT_REQUESTS_PERMISSIONS = [
  "procurement.manage",
  "procurement.requests",
  "purchaseorders.manage",
];

export const NAV_ITEMS: NavPermissionGroup[] = [
  {
    name: "Dashboard",
    path: "/",
    permissions: [
      "reports.full",
      "reports.store",
      "sales.view",
      "sales.manage",
      "sales.full",
      "procurement.manage",
      "procurement.requests",
      "purchaseorders.manage",
      "vendors.manage",
    ],
  },
  {
    name: "Stores",
    permissions: ["stores.manage", "stores.view", "sales.full", "reports.full", "users.manage"],
    subItems: [
      { name: "All Stores", path: "/stores", permissions: ["stores.manage", "stores.view", "sales.full", "reports.full", "users.manage"] },
      { name: "Add Store", path: "/stores/new", permissions: ["stores.manage"] },
    ],
  },
  {
    name: "Inventory",
    path: "/inventory",
    permissions: [
      "inventory.manage",
      "inventory.view",
      "stores.manage",
      "stores.view",
      "procurement.manage",
      "purchaseorders.manage",
      "users.manage",
    ],
  },
  {
    name: "Sales",
    permissions: [
      "sales.full",
      "sales.manage",
      "sales.view",
      "leads.manage",
      "quotations.create",
      "quotations.manage",
      "payments.manage",
      "finance.full",
      "finance.manage",
    ],
    subItems: [
      { name: "Leads", path: "/sales/leads", permissions: ["sales.full", "sales.manage", "sales.view", "leads.manage"] },
      { name: "Add Lead", path: "/sales/leads/new", permissions: ["sales.full", "sales.manage", "leads.manage"] },
      { name: "Deals", path: "/sales/deals", permissions: ["sales.full", "sales.manage", "sales.view"] },
      { name: "Create Quotation", path: "/quotations?create=1", permissions: ["quotations.create", "quotations.manage", "sales.full", "sales.manage"] },
      {
        name: "Payments",
        path: "/payments",
        permissions: [
          "payments.manage",
          "finance.full",
          "finance.manage",
          "sales.full",
          "sales.manage",
          "sales.view",
          "leads.manage",
        ],
      },
    ],
  },
  {
    name: "Ads",
    permissions: ["ads.manage"],
    subItems: [
      {
        name: "Meta Ads",
        permissions: ["ads.manage"],
        subItems: [
          {
            name: "Overview",
            path: "/ads/meta",
            permissions: ["ads.manage"],
          },
          {
            name: "Campaigns",
            path: "/ads/meta/campaigns",
            permissions: ["ads.manage"],
          },
          {
            name: "Ad Sets",
            path: "/ads/meta/adsets",
            permissions: ["ads.manage"],
          },
          {
            name: "Ads & Creatives",
            path: "/ads/meta/ads",
            permissions: ["ads.manage"],
          },
          {
            name: "Leads",
            path: "/ads/meta/leads",
            permissions: ["ads.manage"],
          },
          {
            name: "Analytics",
            path: "/ads/meta/insights",
            permissions: ["ads.manage"],
          },
          {
            name: "Connection",
            path: "/ads/meta/connection",
            permissions: ["ads.manage"],
          },
        ],
      },
    ],
  },
  {
    name: "Communication",
    permissions: ["sales.full", "sales.manage", "sales.view", "leads.manage", "messages.send", "messages.view.all", "messages.whatsapp.leads", "messages.whatsapp.projects", "messages.whatsapp.campaigns", "messages.whatsapp.vendors", "calls.make", "calls.view", "users.manage", "chat.box", "procurement.manage", "vendors.manage"],
    subItems: [
      {
        name: "WhatsApp",
        path: "/communication/whatsapp",
        permissions: ["sales.full", "sales.manage", "sales.view", "leads.manage", "messages.send", "messages.view.all", "messages.whatsapp.leads", "messages.whatsapp.projects", "messages.whatsapp.campaigns", "messages.whatsapp.vendors", "procurement.manage", "vendors.manage"],
      },
      {
        name: "Telephony",
        path: "/communication/telephony",
        permissions: ["sales.full", "sales.manage", "sales.view", "leads.manage", "calls.make", "calls.view"],
      },
    ],
  },
  {
    name: "Chat Box",
    path: "/chat-box",
    permissions: ["chat.box", "vendor.chat.all"],
  },
  {
    name: "Quotations",
    path: "/quotations",
    permissions: ["quotations.manage", "quotations.create", "sales.full", "sales.manage", "sales.view"],
  },
  {
    name: "Design",
    permissions: ["design.manage", "design.designing", "design.elevation"],
    subItems: [
      {
        name: "Designing",
        path: "/design/designing",
        permissions: ["design.designing", "design.manage"],
      },
      {
        name: "Elevation",
        path: "/design/elevation",
        permissions: ["design.elevation", "design.manage"],
      },
      {
        name: "Elevation Collection",
        path: "/design/elevation-collection",
        permissions: ["design.elevation", "design.manage"],
      },
      {
        name: "Catalog PDF Editor",
        path: "/design/catalog-pdf",
        permissions: ["design.manage", "design.designing", "design.elevation"],
      },
      {
        name: "Saved Catalog PDF",
        path: "/design/saved-catalog-pdf",
        permissions: [
          "design.manage",
          "design.designing",
          "design.elevation",
          "design.view",
        ],
      },
    ],
  },
  {
    name: "Projects",
    path: "/projects",
    permissions: [
      "projects.manage",
      "projects.view",
      "design.manage",
      "site.manage",
      "sales.full",
      "sales.view",
      "procurement.manage",
      "purchaseorders.manage",
    ],
  },
  {
    name: "Payments",
    path: "/payments",
    permissions: [
      "payments.manage",
      "finance.full",
      "finance.manage",
      "sales.full",
      "sales.manage",
      "sales.view",
      "leads.manage",
    ],
  },
  {
    name: "Accounting",
    permissions: ["payments.manage", "finance.full", "finance.manage"],
    subItems: [
      {
        name: "Invoice",
        path: "/accounting/invoices",
        permissions: ["payments.manage", "finance.full", "finance.manage"],
      },
    ],
  },
  {
    name: "Vendor Payment",
    path: "/vendor-payments",
    permissions: ["vendor.payments", "finance.full"],
  },
  {
    name: "Warranty Desk",
    path: "/warranty-desk",
    permissions: ["warranty.manage", "workorders.manage"],
  },
  {
    name: "Customer Issue",
    path: "/customer-issues",
    permissions: ["issues.manage", "workorders.manage"],
  },
  {
    name: "Documents",
    path: "/documents",
    permissions: ["documents.view", "documents.manage"],
  },
  {
    name: "Task Tracker",
    path: "/task-tracker",
    permissions: ["tasks.view", "tasks.manage", "users.manage"],
  },
  {
    name: "Catalog Video",
    path: "/catalog-videos",
    permissions: ["catalog.videos.view", "catalog.videos.manage"],
  },
  {
    name: "HR",
    path: "/hr",
    permissions: ["hr.manage", "hr.view", "hr.portal"],
  },
  {
    name: "Calendar",
    path: "/calendar",
    permissions: ["calendar.view"],
  },
  {
    name: "Admin",
    permissions: [
      "users.manage",
      "users.view",
      "settings.manage",
      "settings.view",
      "roles.manage",
      "training.manage",
      "training.view",
    ],
    subItems: [
      { name: "Users", path: "/users", permissions: ["users.manage", "users.view", "roles.manage"] },
      { name: "Vendor Panel", path: "/franchisees", permissions: ["users.manage", "users.view", "procurement.manage"] },
      { name: "HR Panel", path: "/users", permissions: ["users.manage", "users.view"] },
      { name: "HR Audits", path: "/users/hr-audits", permissions: ["users.manage", "users.view", "hr.manage"] },
      { name: "Casual Staff Panel", path: "/casual-staff", permissions: ["casual.manage", "users.manage", "users.view"] },
      {
        name: "Training",
        path: "/training",
        permissions: ["training.manage", "training.view", "users.manage", "settings.manage"],
      },
      { name: "Settings", path: "/settings", permissions: ["settings.manage", "settings.view"] },
    ],
  },
  {
    name: "Web & App",
    /** Sales / quotations alone must not unlock this menu — grant website.manage in Roles. */
    permissions: ["website.manage"],
    subItems: [
      {
        name: "Customer",
        path: "/customers",
        permissions: ["website.manage"],
      },
      {
        name: "Catalogue",
        path: "/settings/quotations/catalogs",
        permissions: ["website.manage"],
      },
      {
        name: "Home Banner",
        path: "/settings/website/hero",
        permissions: ["website.manage"],
      },
      {
        name: "Testimonials",
        path: "/settings/website/testimonials",
        permissions: ["website.manage"],
      },
    ],
  },
];

export const OPERATIONS_NAV_ITEMS: NavPermissionGroup[] = [
  {
    name: "Procurement",
    permissions: PROCUREMENT_REQUESTS_PERMISSIONS,
    subItems: [
      {
        name: "Requests",
        path: "/operations/procurement/requests",
        permissions: PROCUREMENT_REQUESTS_PERMISSIONS,
      },
      {
        name: "RFQ",
        path: "/operations/procurement/rfq",
        permissions: OPERATIONS_PERMISSIONS,
      },
      {
        name: "Orders",
        path: "/operations/procurement/orders",
        permissions: OPERATIONS_PERMISSIONS,
      },
      {
        name: "Catalog Order",
        path: "/operations/procurement/modular-catalog",
        permissions: OPERATIONS_PERMISSIONS,
      },
      {
        name: "Acceptances",
        path: "/operations/procurement/acceptances",
        permissions: OPERATIONS_PERMISSIONS,
      },
    ],
  },
  {
    name: "Vendors",
    permissions: OPERATIONS_PERMISSIONS,
    subItems: [
      {
        name: "My Vendors",
        path: "/operations/vendors",
        permissions: OPERATIONS_PERMISSIONS,
      },
    ],
  },
];

export const OTHER_NAV_ITEMS: NavPermissionGroup[] = [
  {
    name: "Integrations",
    path: "/settings/integrations",
    permissions: ["settings.manage", "settings.view", "integrations.manage"],
  },
];

const VENDOR_PANEL_PERMS = [
  "franchisee.portal",
  "vendor.portal",
  "projects.view",
  "projects.manage",
  "design.manage",
  "purchaseorders.manage",
];

export const VENDOR_NAV_ITEMS: NavPermissionGroup[] = [
  { name: "Dashboard", path: "/", permissions: VENDOR_PANEL_PERMS },
  { name: "Projects", path: "/projects", permissions: VENDOR_PANEL_PERMS },
  {
    name: "Procurement",
    permissions: VENDOR_PANEL_PERMS,
    subItems: [
      { name: "Requests", path: "/operations/procurement/requests", permissions: VENDOR_PANEL_PERMS },
      { name: "Orders", path: "/operations/procurement/orders", permissions: VENDOR_PANEL_PERMS },
    ],
  },
  { name: "Payments", path: "/payments", permissions: ["payments.manage", "franchisee.portal", "vendor.portal"] },
  { name: "DLP Payment", path: "/dlp-payment", permissions: VENDOR_PANEL_PERMS },
  { name: "Chat Box", path: "/chat", permissions: VENDOR_PANEL_PERMS },
  { name: "Customer Issue", path: "/customer-issues", permissions: VENDOR_PANEL_PERMS },
  { name: "Documents", path: "/documents", permissions: ["documents.manage", "franchisee.portal", "vendor.portal"] },
  { name: "Profile Settings", path: "/profile", permissions: VENDOR_PANEL_PERMS },
];

export const FRANCHISEE_NAV_ITEMS = VENDOR_NAV_ITEMS;

const HR_PANEL_PERMS = ["hr.portal", "hr.manage", "hr.view"];

const CASUAL_PANEL_PERMS = ["casual.portal", "casual.manage"];

export const CASUAL_NAV_ITEMS: NavPermissionGroup[] = [
  { name: "Home", path: "/", permissions: CASUAL_PANEL_PERMS },
  { name: "My Tasks", path: "/casual/tasks", permissions: CASUAL_PANEL_PERMS },
  { name: "My Updates", path: "/casual/updates", permissions: CASUAL_PANEL_PERMS },
  { name: "Training", path: "/training", permissions: [] },
  { name: "Catalog Video", path: "/catalog-videos", permissions: [] },
  { name: "Profile", path: "/casual/profile", permissions: CASUAL_PANEL_PERMS },
];

export const HR_NAV_ITEMS: NavPermissionGroup[] = [
  { name: "Dashboard", path: "/", permissions: HR_PANEL_PERMS },
  { name: "Employees", path: "/hr/employees", permissions: HR_PANEL_PERMS },
  { name: "Attendance", path: "/hr/attendance", permissions: HR_PANEL_PERMS },
  { name: "Check-in Requests", path: "/hr/check-in-requests", permissions: HR_PANEL_PERMS },
  { name: "Leave Requests", path: "/hr/leaves", permissions: HR_PANEL_PERMS },
  {
    name: "Payroll",
    path: "/hr/payroll/slips",
    permissions: HR_PANEL_PERMS,
    subItems: [
      { name: "Salary Slips", path: "/hr/payroll/slips", permissions: HR_PANEL_PERMS },
    ],
  },
  { name: "Performance", path: "/hr/performance", permissions: HR_PANEL_PERMS },
  { name: "HR Policies", path: "/hr/policies", permissions: HR_PANEL_PERMS },
  { name: "Documents", path: "/hr/documents", permissions: HR_PANEL_PERMS },
  { name: "Training", path: "/training", permissions: [] },
  { name: "Catalog Video", path: "/catalog-videos", permissions: [] },
  { name: "Reports", path: "/hr/reports", permissions: HR_PANEL_PERMS },
  { name: "Settings", path: "/hr/settings", permissions: HR_PANEL_PERMS },
];

const MANAGER_DESIGN_PATHS = new Set([
  "/design/elevation",
  "/design/saved-catalog-pdf",
]);

const filterNavNode = (
  item: NavPermissionItem,
  user: AuthUser | null | undefined
): NavPermissionItem | null => {
  if (item.subItems?.length) {
    let subItems = item.subItems
      .map((sub) => filterNavNode(sub, user))
      .filter(Boolean) as NavPermissionItem[];
    if (isManagerWhatsAppUser(user) && item.name === "Design") {
      subItems = subItems.filter((sub) =>
        MANAGER_DESIGN_PATHS.has(String(sub.path || ""))
      );
    }
    if (!subItems.length) return null;
    return { ...item, subItems };
  }
  if (item.permissions?.length && !hasAnyPermission(user, item.permissions)) {
    return null;
  }
  return item;
};

export const filterNavItems = (
  items: NavPermissionGroup[],
  user: AuthUser | null | undefined
): NavPermissionGroup[] => {
  let filtered = items
    .map((item) => filterNavNode(item, user))
    .filter(Boolean) as NavPermissionGroup[];
  if (!isManagerWhatsAppUser(user)) return filtered;
  filtered = filtered.filter(
    (item) =>
      !["Procurement", "Vendors", "Admin", "Vendor Payment", "Documents"].includes(
        item.name
      )
  );
  const ensureItem = (name: string, afterName?: string) => {
    if (filtered.some((item) => item.name === name)) return;
    const source = items.find((item) => item.name === name);
    if (!source) return;
    const entry = {
      ...source,
      subItems: source.subItems ? [...source.subItems] : undefined,
    };
    const afterIndex = afterName
      ? filtered.findIndex((item) => item.name === afterName)
      : -1;
    if (afterIndex >= 0) filtered.splice(afterIndex + 1, 0, entry);
    else filtered.push(entry);
  };
  ensureItem("Accounting", "Payments");
  ensureItem("Catalog Video", "Customer Issue");
  return filtered;
};

export const isFranchiseeUser = (user: AuthUser | null | undefined) => {
  if (!user) return false;
  if (user.accessRole?.key === "VENDOR") return false;
  if (user.accessRole?.key === "FRANCHISEE") return true;
  if (/franchisee/i.test(String(user.roleLabel || ""))) return true;
  return (
    hasPermission(user, "franchisee.portal") &&
    !hasAnyPermission(user, ["sales.full", "sales.manage", "users.manage"])
  );
};

export const isVendorUser = (user: AuthUser | null | undefined) => {
  if (!user) return false;
  if (isFranchiseeUser(user)) return false;
  if (user.accessRole?.key === "VENDOR") return true;
  if (/^vendor$/i.test(String(user.accessRole?.label || ""))) return true;
  return (
    hasPermission(user, "vendor.portal") &&
    !hasAnyPermission(user, ["sales.full", "sales.manage", "users.manage"])
  );
};

export const isVendorPanelUser = (user: AuthUser | null | undefined) =>
  isFranchiseeUser(user) || isVendorUser(user);

export const isHrPanelUser = (user: AuthUser | null | undefined) => {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN" || user.role === "ADMIN") return false;
  if (user.accessRole?.key === "HR_PANEL") return true;
  if (user.accessRole?.key === "HR") return true;
  if (user.role === "HR") return true;
  return (
    hasPermission(user, "hr.portal") &&
    !hasAnyPermission(user, ["sales.full", "sales.manage", "users.manage"])
  );
};

export const isCasualPanelUser = (user: AuthUser | null | undefined) => {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN" || user.role === "ADMIN") return false;
  if (isHrPanelUser(user) || isVendorPanelUser(user)) return false;
  if (user.accessRole?.key === "CASUAL_STAFF") return true;
  return (
    hasPermission(user, "casual.portal") &&
    !hasAnyPermission(user, ["sales.full", "sales.manage", "users.manage"])
  );
};

export const isDesignTeamUser = (user: AuthUser | null | undefined) => {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN" || user.role === "ADMIN") return false;
  if (user.accessRole?.key === "DESIGN_TEAM") return true;
  return /^design\s*team$/i.test(String(user.accessRole?.label || ""));
};

export const isStoreManagerUser = (user: AuthUser | null | undefined) => {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN" || user.role === "ADMIN") return false;
  if (user.accessRole?.key === "STORE_MANAGER") return true;
  return /^store\s*manager$/i.test(String(user.accessRole?.label || ""));
};

export const isProcurementPanelUser = (user: AuthUser | null | undefined) => {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN" || user.role === "ADMIN") return false;
  if (isVendorPanelUser(user) || isHrPanelUser(user) || isCasualPanelUser(user)) {
    return false;
  }
  if (isDesignTeamUser(user)) return false;
  if (user.accessRole?.key === "PROCUREMENT") return true;
  if (/procurement/i.test(String(user.accessRole?.label || ""))) return true;
  const hasProcurement = hasAnyPermission(user, [
    "procurement.manage",
    "purchaseorders.manage",
  ]);
  const hasSales = hasAnyPermission(user, [
    "sales.full",
    "sales.manage",
    "leads.manage",
  ]);
  return hasProcurement && !hasSales;
};

export const isIsolatedShellUser = (user: AuthUser | null | undefined) =>
  isVendorPanelUser(user) || isHrPanelUser(user) || isCasualPanelUser(user);

/** Sales can use Payments for funds only — no expense / disbursement figures. */
export const isSalesPaymentsRestricted = (user: AuthUser | null | undefined) => {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN" || user.role === "ADMIN") return false;
  if (
    hasAnyPermission(user, ["payments.manage", "finance.full", "finance.manage"])
  ) {
    return false;
  }
  return hasAnyPermission(user, [
    "sales.full",
    "sales.manage",
    "sales.view",
    "leads.manage",
  ]);
};

