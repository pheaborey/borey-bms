import { sql } from "drizzle-orm";
import { pgTable, text, integer, real, boolean, timestamp, serial, primaryKey, unique, uniqueIndex, index } from "drizzle-orm/pg-core";

export const stores = pgTable("stores", {
  id: text("id").primaryKey(),
  name: text("name").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => stores.id),
  username: text("username").notNull(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull(),
  email: text("email"),
  role: text("role").notNull(), // admin, manager, cashier, staff
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  unique("users_store_username").on(t.storeId, t.username),
]);

export const rolePermissions = pgTable("role_permissions", {
  storeId: text("store_id").notNull().references(() => stores.id),
  role: text("role").notNull(),
  perm: text("perm").notNull(),
  canView: boolean("can_view").notNull().default(false),
  canWrite: boolean("can_write").notNull().default(false),
}, (t) => [primaryKey({ columns: [t.storeId, t.role, t.perm] })]);

export const employees = pgTable("employees", {
  id: serial("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => stores.id),
  code: text("code").notNull(),
  fullName: text("full_name").notNull(),
  phone: text("phone"),
  email: text("email"),
  department: text("department"),
  position: text("position"),
  salary: real("salary").notNull().default(0),
  hireDate: text("hire_date"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [unique("employees_store_code").on(t.storeId, t.code)]);

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => stores.id),
  code: text("code").notNull(),
  name: text("name").notNull(),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  company: text("company"),
  notes: text("notes"),
  passwordHash: text("password_hash"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  unique("customers_store_code").on(t.storeId, t.code),
  uniqueIndex("customers_store_account_email").on(t.storeId, sql`lower(${t.email})`).where(sql`${t.passwordHash} is not null and ${t.email} is not null`),
]);

export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => stores.id),
  code: text("code").notNull(),
  name: text("name").notNull(),
  phone: text("phone"),
  email: text("email"),
  address: text("address"),
  company: text("company"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [unique("suppliers_store_code").on(t.storeId, t.code)]);

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => stores.id),
  name: text("name").notNull(),
  description: text("description"),
}, (t) => [unique("categories_store_name").on(t.storeId, t.name)]);

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => stores.id),
  sku: text("sku").notNull(),
  name: text("name").notNull(),
  categoryId: integer("category_id"),
  cost: real("cost").notNull().default(0),
  price: real("price").notNull().default(0),
  stock: real("stock").notNull().default(0),
  unit: text("unit").notNull().default("pcs"),
  reorderLevel: real("reorder_level").notNull().default(5),
  description: text("description"),
  imageData: text("image_data"), // base64
  imageMime: text("image_mime"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [unique("products_store_sku").on(t.storeId, t.sku)]);

export const stockMoves = pgTable("stock_moves", {
  id: serial("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => stores.id),
  productId: integer("product_id").notNull(),
  kind: text("kind").notNull(),
  qty: real("qty").notNull(),
  balanceAfter: real("balance_after").notNull(),
  ref: text("ref"),
  note: text("note"),
  userId: integer("user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("idx_moves_store_product").on(t.storeId, t.productId)]);

export const purchaseOrders = pgTable("purchase_orders", {
  id: serial("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => stores.id),
  number: text("number").notNull(),
  supplierId: integer("supplier_id").notNull(),
  status: text("status").notNull(),
  orderDate: text("order_date").notNull(),
  notes: text("notes"),
  total: real("total").notNull().default(0),
  userId: integer("user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [unique("po_store_number").on(t.storeId, t.number)]);

export const purchaseItems = pgTable("purchase_items", {
  id: serial("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => stores.id),
  poId: integer("po_id").notNull(),
  productId: integer("product_id").notNull(),
  qty: real("qty").notNull(),
  cost: real("cost").notNull(),
  lineTotal: real("line_total").notNull(),
});

export const sales = pgTable("sales", {
  id: serial("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => stores.id),
  number: text("number").notNull(),
  customerId: integer("customer_id"),
  status: text("status").notNull(),
  fulfillmentStatus: text("fulfillment_status").notNull().default("not_applicable"),
  stockDeducted: boolean("stock_deducted").notNull().default(false),
  saleDate: text("sale_date").notNull(),
  subtotal: real("subtotal").notNull(),
  discount: real("discount").notNull().default(0),
  taxRate: real("tax_rate").notNull().default(0),
  tax: real("tax").notNull().default(0),
  total: real("total").notNull(),
  paid: real("paid").notNull().default(0),
  changeDue: real("change_due").notNull().default(0),
  paymentMethod: text("payment_method").notNull(),
  notes: text("notes"),
  userId: integer("user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [unique("sales_store_number").on(t.storeId, t.number), index("idx_sales_store_date").on(t.storeId, t.saleDate)]);

export const saleItems = pgTable("sale_items", {
  id: serial("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => stores.id),
  saleId: integer("sale_id").notNull(),
  productId: integer("product_id").notNull(),
  name: text("name").notNull(),
  qty: real("qty").notNull(),
  price: real("price").notNull(),
  cost: real("cost").notNull(),
  lineTotal: real("line_total").notNull(),
});

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => stores.id),
  category: text("category").notNull(),
  amount: real("amount").notNull(),
  expenseDate: text("expense_date").notNull(),
  note: text("note"),
  userId: integer("user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const attendance = pgTable("attendance", {
  id: serial("id").primaryKey(),
  storeId: text("store_id").notNull().references(() => stores.id),
  employeeId: integer("employee_id").notNull(),
  workDate: text("work_date").notNull(),
  checkIn: text("check_in"),
  checkOut: text("check_out"),
  status: text("status").notNull(),
  note: text("note"),
}, (t) => [unique("att_store_emp_date").on(t.storeId, t.employeeId, t.workDate)]);

export const settings = pgTable("settings", {
  storeId: text("store_id").notNull().references(() => stores.id),
  key: text("key").notNull(),
  value: text("value").notNull(),
}, (t) => [primaryKey({ columns: [t.storeId, t.key] })]);
