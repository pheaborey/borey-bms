export const PERMS: Record<string, { view: string[]; write: string[] }> = {
  dashboard: { view: ["admin", "manager", "cashier", "staff"], write: ["admin", "manager", "cashier", "staff"] },
  users: { view: ["admin"], write: ["admin"] },
  employees: { view: ["admin", "manager"], write: ["admin", "manager"] },
  customers: { view: ["admin", "manager", "cashier"], write: ["admin", "manager", "cashier"] },
  suppliers: { view: ["admin", "manager"], write: ["admin", "manager"] },
  products: { view: ["admin", "manager", "staff"], write: ["admin", "manager"] },
  categories: { view: ["admin", "manager"], write: ["admin", "manager"] },
  stock: { view: ["admin", "manager", "staff"], write: ["admin", "manager"] },
  purchases: { view: ["admin", "manager"], write: ["admin", "manager"] },
  sales: { view: ["admin", "manager", "cashier"], write: ["admin", "manager"] },
  pos: { view: ["admin", "manager", "cashier"], write: ["admin", "manager", "cashier"] },
  expenses: { view: ["admin", "manager"], write: ["admin", "manager"] },
  reports: { view: ["admin", "manager"], write: ["admin", "manager"] },
  invoices: { view: ["admin", "manager", "cashier"], write: ["admin", "manager", "cashier"] },
  attendance: { view: ["admin", "manager", "staff"], write: ["admin", "manager", "staff"] },
  attendance_adjust: { view: ["admin"], write: ["admin"] },
  settings: { view: ["admin"], write: ["admin"] },
  permissions: { view: ["admin"], write: ["admin"] },
  stores: { view: ["admin"], write: ["admin"] },
  backups: { view: ["admin"], write: ["admin"] },
};

export const NAV = [
  { group: "overview", items: [{ key: "dashboard", href: "/dashboard", icon: "dashboard" }] },
  { group: "people", items: [
    { key: "users", href: "/users", icon: "users" },
    { key: "employees", href: "/employees", icon: "employees" },
    { key: "customers", href: "/customers", icon: "customers" },
    { key: "suppliers", href: "/suppliers", icon: "suppliers" },
  ]},
  { group: "catalog", items: [
    { key: "products", href: "/products", icon: "products" },
    { key: "categories", href: "/categories", icon: "categories" },
    { key: "stock", href: "/stock", icon: "stock" },
  ]},
  { group: "trade", items: [
    { key: "purchases", href: "/purchases", icon: "purchases" },
    { key: "sales", href: "/sales", icon: "sales" },
    { key: "pos", href: "/pos", icon: "pos" },
    { key: "invoices", href: "/invoices", icon: "invoices" },
  ]},
  { group: "finance", items: [
    { key: "expenses", href: "/expenses", icon: "expenses" },
    { key: "reports", href: "/reports", icon: "reports" },
  ]},
  { group: "floor", items: [{ key: "attendance", href: "/attendance", icon: "attendance" }] },
  { group: "system", items: [
    { key: "stores", href: "/stores", icon: "stores" },
    { key: "backups", href: "/backups", icon: "backups" },
    { key: "settings", href: "/settings", icon: "settings" },
    { key: "permissions", href: "/permissions", icon: "permissions" },
  ]},
] as const;

export const CURRENCIES: Record<string, { symbol: string; position: "prefix"|"suffix"; decimals: number }> = {
  USD: { symbol: "$", position: "prefix", decimals: 2 },
  EUR: { symbol: "€", position: "prefix", decimals: 2 },
  VND: { symbol: "₫", position: "suffix", decimals: 0 },
  KHR: { symbol: "KHR", position: "suffix", decimals: 0 },
};

export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "km", label: "ភាសាខ្មែរ" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "fr", label: "Français" },
] as const;
