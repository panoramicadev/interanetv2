import { sql, relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  pgEnum,
  timestamp,
  varchar,
  text,
  numeric,
  date,
  integer,
  boolean,
  unique,
  uniqueIndex,
  primaryKey,
  pgSchema,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ==================================================================================
// CONSTANTES COMPARTIDAS - CMMS
// ==================================================================================

// Estados válidos de Órdenes de Trabajo (OT)
export const ESTADOS_OT = {
  REGISTRADO: 'registrado',        // OT creada, pendiente de asignación
  PROGRAMADA: 'programada',         // OT programada para fecha futura
  EN_REPARACION: 'en_reparacion',  // OT en ejecución
  PAUSADA: 'pausada',               // OT pausada por falta de material/aprobación
  RESUELTO: 'resuelto',             // OT resuelta, pendiente de cierre administrativo
  CERRADO: 'cerrado',               // OT cerrada administrativamente
} as const;

export type EstadoOT = typeof ESTADOS_OT[keyof typeof ESTADOS_OT];

// Estados válidos de Equipos Críticos
export const ESTADOS_EQUIPO = {
  OPERATIVO: 'operativo',                 // Equipo funcionando normalmente
  EN_MANTENCION: 'en_mantencion',        // Equipo en mantención programada
  DETENIDO: 'detenido',                   // Equipo detenido temporalmente
  FUERA_DE_SERVICIO: 'fuera_de_servicio', // Equipo fuera de servicio
} as const;

export type EstadoEquipo = typeof ESTADOS_EQUIPO[keyof typeof ESTADOS_EQUIPO];

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table 
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique().notNull(),
  password: varchar("password"), // For email/password auth
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").default("user"), // admin, supervisor, encargado_area, salesperson, client, tecnico_obra, reception, jefe_planta, mantencion
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Sales transactions table
export const salesTransactions = pgTable("sales_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // Core transaction fields from CSV
  nudo: varchar("nudo").notNull(), // Transaction number
  feemdo: date("feemdo").notNull(), // Transaction date
  koprct: varchar("koprct"), // Product SKU
  nokoen: text("nokoen"), // Client name
  noruen: varchar("noruen"), // Segment
  nokoprct: text("nokoprct"), // Product name
  nokofu: varchar("nokofu"), // Salesperson
  caprad2: numeric("caprad2", { precision: 10, scale: 2 }), // Secondary units (actual quantity sold)

  // Additional fields from CSV for complete data storage  
  idmaeedo: numeric("idmaeedo", { precision: 10, scale: 2 }), // ERP identifier (can have duplicates)
  tido: varchar("tido"),
  endo: varchar("endo"),
  suendo: varchar("suendo"),
  sudo: varchar("sudo"),
  feulvedo: date("feulvedo"),
  kofudo: varchar("kofudo"),
  modo: varchar("modo"),
  timodo: varchar("timodo"),
  tamodo: numeric("tamodo", { precision: 10, scale: 2 }),
  caprad: numeric("caprad", { precision: 10, scale: 2 }),
  caprex: numeric("caprex", { precision: 10, scale: 2 }),
  vanedo: numeric("vanedo", { precision: 15, scale: 2 }),
  vaivdo: numeric("vaivdo", { precision: 15, scale: 2 }),
  vabrdo: numeric("vabrdo", { precision: 15, scale: 2 }),
  lilg: varchar("lilg"),
  nulido: varchar("nulido"),
  sulido: varchar("sulido"),
  luvtlido: integer("luvtlido"),
  bosulido: varchar("bosulido"),
  kofulido: varchar("kofulido"),
  prct: varchar("prct"),
  tict: varchar("tict"),
  tipr: varchar("tipr"),
  nusepr: varchar("nusepr"),
  udtrpr: numeric("udtrpr", { precision: 10, scale: 2 }),
  rludpr: numeric("rludpr", { precision: 10, scale: 2 }),
  caprco1: numeric("caprco1", { precision: 10, scale: 2 }),
  caprad1: numeric("caprad1", { precision: 10, scale: 2 }),
  caprex1: numeric("caprex1", { precision: 10, scale: 2 }),
  caprnc1: numeric("caprnc1", { precision: 10, scale: 2 }),
  ud01pr: varchar("ud01pr"),
  caprco2: numeric("caprco2", { precision: 10, scale: 2 }),
  caprex2: numeric("caprex2", { precision: 10, scale: 2 }),
  caprnc2: numeric("caprnc2", { precision: 10, scale: 2 }),
  ud02pr: varchar("ud02pr"),
  ppprne: numeric("ppprne", { precision: 15, scale: 2 }),
  ppprbr: numeric("ppprbr", { precision: 15, scale: 2 }),
  vaneli: numeric("vaneli", { precision: 15, scale: 2 }),
  vabrli: numeric("vabrli", { precision: 15, scale: 2 }),
  feemli: date("feemli"),
  feerli: date("feerli"),
  ppprpm: numeric("ppprpm", { precision: 15, scale: 2 }),
  ppprpmifrs: numeric("ppprpmifrs", { precision: 15, scale: 2 }),
  logistica: numeric("logistica", { precision: 10, scale: 2 }),
  eslido: varchar("eslido"),
  ppprnere1: numeric("ppprnere1", { precision: 15, scale: 2 }),
  ppprnere2: numeric("ppprnere2", { precision: 15, scale: 2 }),
  idmaeddo: numeric("idmaeddo", { precision: 15, scale: 2 }),
  fmpr: varchar("fmpr"),
  mrpr: varchar("mrpr"),
  zona: varchar("zona"),
  ruen: varchar("ruen"),
  recaprre: numeric("recaprre", { precision: 15, scale: 2 }),
  pfpr: varchar("pfpr"),
  hfpr: varchar("hfpr"),
  monto: numeric("monto", { precision: 15, scale: 2 }),
  ocdo: varchar("ocdo"),
  nofmpr: varchar("nofmpr"),
  nopfpr: varchar("nopfpr"),
  nohfpr: varchar("nohfpr"),
  devol1: numeric("devol1", { precision: 10, scale: 2 }),
  devol2: numeric("devol2", { precision: 10, scale: 2 }),
  stockfis: numeric("stockfis", { precision: 10, scale: 2 }),
  listacost: varchar("listacost"),
  liscosmod: numeric("liscosmod", { precision: 10, scale: 2 }),

  // Missing name fields from CSV export
  nokozo: varchar("nokozo"), // Zone name
  nosudo: varchar("nosudo"), // Document branch name  
  nokofudo: varchar("nokofudo"), // Document employee name
  nobosuli: varchar("nobosuli"), // Warehouse branch name
  nomrpr: varchar("nomrpr"), // Name field

  // ETL control fields
  dataSource: varchar("data_source", { length: 20 }).default('csv'), // 'csv' | 'etl_sql_server'
  lastEtlSync: timestamp("last_etl_sync"), // Last ETL synchronization timestamp

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
  role: true,
});

// Manual schema for CSV import - ALL COLUMNS from CSV file (79 fields)
export const insertSalesTransactionSchema = z.object({
  // Core required fields
  nudo: z.string(),
  feemdo: z.string(),
  tido: z.string().optional().nullable(), // CRITICAL: Document type for NCV logic

  // ALL CSV columns as strings (numeric fields processed by Drizzle)
  idmaeedo: z.string().optional().nullable(), // Transaction ID
  endo: z.string().optional().nullable(),
  suendo: z.string().optional().nullable(),
  sudo: z.string().optional().nullable(),
  feulvedo: z.string().optional().nullable(), // Date fields
  kofudo: z.string().optional().nullable(),
  modo: z.string().optional().nullable(),
  timodo: z.string().optional().nullable(),
  tamodo: z.string().optional().nullable(),
  caprad: z.string().optional().nullable(),
  caprex: z.string().optional().nullable(),
  vanedo: z.string().optional().nullable(),
  vaivdo: z.string().optional().nullable(),
  vabrdo: z.string().optional().nullable(),
  lilg: z.string().optional().nullable(),
  nulido: z.string().optional().nullable(),
  sulido: z.string().optional().nullable(),
  luvtlido: z.number().optional().nullable(), // Integer field
  bosulido: z.string().optional().nullable(),
  kofulido: z.string().optional().nullable(),
  prct: z.string().optional().nullable(),
  tict: z.string().optional().nullable(),
  tipr: z.string().optional().nullable(),
  nusepr: z.string().optional().nullable(),
  koprct: z.string().optional().nullable(),
  udtrpr: z.string().optional().nullable(),
  rludpr: z.string().optional().nullable(),
  caprco1: z.string().optional().nullable(),
  caprad1: z.string().optional().nullable(),
  caprex1: z.string().optional().nullable(),
  caprnc1: z.string().optional().nullable(),
  ud01pr: z.string().optional().nullable(),
  caprco2: z.string().optional().nullable(),
  caprad2: z.string().optional().nullable(),
  caprex2: z.string().optional().nullable(),
  caprnc2: z.string().optional().nullable(),
  ud02pr: z.string().optional().nullable(),
  ppprne: z.string().optional().nullable(),
  ppprbr: z.string().optional().nullable(),
  vaneli: z.string().optional().nullable(),
  vabrli: z.string().optional().nullable(),
  feemli: z.string().optional().nullable(), // Date field
  feerli: z.string().optional().nullable(), // Date field
  ppprpm: z.string().optional().nullable(),
  ppprpmifrs: z.string().optional().nullable(),
  logistica: z.string().optional().nullable(),
  eslido: z.string().optional().nullable(),
  ppprnere1: z.string().optional().nullable(),
  ppprnere2: z.string().optional().nullable(),
  idmaeddo: z.string().optional().nullable(),
  fmpr: z.string().optional().nullable(),
  mrpr: z.string().optional().nullable(),
  zona: z.string().optional().nullable(),
  ruen: z.string().optional().nullable(),
  recaprre: z.string().optional().nullable(),
  pfpr: z.string().optional().nullable(),
  hfpr: z.string().optional().nullable(),
  monto: z.string().optional().nullable(),
  ocdo: z.string().optional().nullable(),
  nokoprct: z.string().optional().nullable(),
  nokozo: z.string().optional().nullable(),
  nosudo: z.string().optional().nullable(),
  nokofu: z.string().optional().nullable(),
  nokofudo: z.string().optional().nullable(),
  nobosuli: z.string().optional().nullable(),
  nokoen: z.string().optional().nullable(),
  noruen: z.string().optional().nullable(),
  nomrpr: z.string().optional().nullable(),
  nofmpr: z.string().optional().nullable(),
  nopfpr: z.string().optional().nullable(),
  nohfpr: z.string().optional().nullable(),
  devol1: z.string().optional().nullable(),
  devol2: z.string().optional().nullable(),
  stockfis: z.string().optional().nullable(),
  listacost: z.string().optional().nullable(),
  liscosmod: z.string().optional().nullable(),
});

export type UpsertUser = typeof users.$inferInsert;
export type InsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect & {
  // Additional fields for salesperson users
  salespersonName?: string;
  username?: string;
  isActive?: boolean;
  supervisorId?: string;
  assignedSegment?: string;
};

// Products table - Simplified KOPR-based structure with only necessary fields
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  kopr: varchar("kopr").notNull().unique(), // KOPR - Product Code (Primary Key)
  name: text("name").notNull(), // NOKOPR - Product Name
  ud02pr: varchar("ud02pr"), // UD02PR - Secondary unit presentation (Galón/Balde/Litro)
  priceProduct: numeric("price_product", { precision: 15, scale: 2 }), // Precio normal
  priceOffer: numeric("price_offer", { precision: 15, scale: 2 }), // Precio de oferta
  showInStore: boolean("show_in_store").default(false), // Mostrar en tienda

  // eCommerce fields
  slug: varchar("slug"), // SEO-friendly URL slug
  ecomActive: boolean("ecom_active").default(false), // Show in eCommerce store
  ecomPrice: numeric("ecom_price", { precision: 15, scale: 2 }), // eCommerce-specific price
  category: varchar("category"), // Product category for eCommerce
  tags: text("tags").array(), // Product tags for filtering/search
  images: jsonb("images").default(sql`'[]'::jsonb`), // Product images: [{id, url, alt, primary, sort}]
  seoTitle: varchar("seo_title"), // SEO title for product page
  seoDescription: text("seo_description"), // SEO description for product page
  ogImageUrl: varchar("og_image_url"), // Open Graph image URL

  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Partial unique index for slug to avoid truncation prompt
  uniqueSlugIndex: uniqueIndex('products_slug_unique').on(table.slug).where(sql`${table.slug} is not null`)
}));

// Warehouses table - Master data for warehouses
export const warehouses = pgTable("warehouses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  kobo: varchar("kobo").notNull().unique(), // KOBO - Warehouse Code
  kosu: varchar("kosu").notNull(), // KOSU - Branch Code
  name: varchar("name").notNull(), // Warehouse Name
  branchName: varchar("branch_name"), // Branch Name
  location: text("location"), // Physical location
  schedule: text("schedule"), // Opening hours
  phone: varchar("phone"), // Contact phone
  active: boolean("active").default(true),
  isManual: boolean("is_manual").default(false), // Flag for warehouses created manually in intranet vs ERP sync
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueWarehouseBranch: unique("unique_warehouse_branch").on(table.kobo, table.kosu),
}));

// Product stock table - Stock by warehouse and branch based on CSV structure
export const productStock = pgTable("product_stock", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  kopr: varchar("kopr").notNull(), // FK to products.kopr
  productSku: varchar("product_sku").notNull(), // FK to products.sku (compatibility)
  kosu: varchar("kosu").notNull(), // KOSU - Branch Code from CSV
  kobo: varchar("kobo").notNull(), // KOBO - Warehouse Code from CSV
  datosubic: text("datosubic"), // DATOSUBIC - Warehouse Location from CSV
  branchCode: varchar("branch_code").notNull(), // KOSU from CSV (compatibility)
  warehouseCode: varchar("warehouse_code").notNull(), // KOBO from CSV (compatibility)
  warehouseLocation: text("warehouse_location"), // DATOSUBIC from CSV (compatibility)

  // Physical stock
  physicalStock1: numeric("physical_stock1", { precision: 15, scale: 4 }), // STFI1
  physicalStock2: numeric("physical_stock2", { precision: 15, scale: 4 }), // STFI2

  // Available stock for sales  
  availableStock1: numeric("available_stock1", { precision: 15, scale: 4 }), // STDV1
  availableStock2: numeric("available_stock2", { precision: 15, scale: 4 }), // STDV2

  // Committed stock
  committedStock1: numeric("committed_stock1", { precision: 15, scale: 4 }), // STOCNV1
  committedStock2: numeric("committed_stock2", { precision: 15, scale: 4 }), // STOCNV2

  // Committed stock alternative
  committedStock1Alt: numeric("committed_stock1_alt", { precision: 15, scale: 4 }), // STDV1C
  committedStock2Alt: numeric("committed_stock2_alt", { precision: 15, scale: 4 }), // STDV2C

  // Additional stock fields
  committedStockAlt1: numeric("committed_stock_alt1", { precision: 15, scale: 4 }), // STOCNV1C
  committedStockAlt2: numeric("committed_stock_alt2", { precision: 15, scale: 4 }), // STOCNV2C

  // Receipts and dispatches without invoice
  receiptNoInvoice1: numeric("receipt_no_invoice1", { precision: 15, scale: 4 }), // RECENOFAC1
  receiptNoInvoice2: numeric("receipt_no_invoice2", { precision: 15, scale: 4 }), // RECENOFAC2
  dispatchNoInvoice1: numeric("dispatch_no_invoice1", { precision: 15, scale: 4 }), // DESPNOFAC1
  dispatchNoInvoice2: numeric("dispatch_no_invoice2", { precision: 15, scale: 4 }), // DESPNOFAC2

  // Additional CSV fields from stock CSV
  fmpr: varchar("fmpr"), // FMPR - Family code
  pfpr: varchar("pfpr"), // PFPR - Price list code
  hfpr: varchar("hfpr"), // HFPR - Price list hierarchy
  rupr: varchar("rupr"), // RUPR - Route code
  mrpr: varchar("mrpr"), // MRPR - Brand code

  // RLUD - Unit Relation from CSV (varies by location)
  rlud: numeric("rlud", { precision: 10, scale: 2 }), // RLUD - Unit Relation from CSV

  lastUpdated: timestamp("last_updated").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  // Constraint único compuesto para upsert operations using KOPR
  uniqueProductStockLocation: unique("unique_product_stock_location").on(table.kopr, table.kosu, table.kobo),
  // Compatibility constraint for existing systems
  uniqueProductStockLocationCompat: unique("unique_product_stock_location_compat").on(table.productSku, table.branchCode, table.warehouseCode),
}));

// Product price history table - Track price changes
export const productPriceHistory = pgTable("product_price_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productSku: varchar("product_sku").notNull(), // FK to products.sku
  oldPrice: numeric("old_price", { precision: 15, scale: 2 }),
  newPrice: numeric("new_price", { precision: 15, scale: 2 }).notNull(),
  changedBy: varchar("changed_by"), // User ID who made the change
  changeReason: text("change_reason"),
  effectiveDate: timestamp("effective_date").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Inventory Products table - Complete inventory snapshot synced from ERP
// Changed from catalog (one product = one row) to inventory (product x sucursal x bodega = one row)
export const inventoryProducts = pgTable("inventory_products", {
  sku: varchar("sku").notNull(), // KOPR - Product code from ERP
  sucursal: varchar("sucursal").notNull(), // KOSU - Branch/Sucursal code
  bodega: varchar("bodega").notNull(), // KOBO - Warehouse code
  nombre: text("nombre").notNull(), // NOKOPR - Product name
  nombreBodega: varchar("nombre_bodega"), // NOKOBO - Warehouse name
  unidad1: varchar("unidad1"), // UD01PR - Primary unit
  unidad2: varchar("unidad2"), // UD02PR - Secondary unit
  categoria: varchar("categoria"), // Product category/family
  stock1: numeric("stock1", { precision: 15, scale: 2 }).default("0"), // STFI1 - Stock in primary unit
  stock2: numeric("stock2", { precision: 15, scale: 2 }).default("0"), // STFI2 - Stock in secondary unit
  // Stock comprometido en notas de venta pendientes: está físicamente en la
  // bodega pero ya tiene dueño. Disponible para vender = stock − comprometido.
  comprometido1: numeric("comprometido1", { precision: 15, scale: 2 }).default("0"), // STOCNV1
  comprometido2: numeric("comprometido2", { precision: 15, scale: 2 }).default("0"), // STOCNV2
  precioMedio: numeric("precio_medio", { precision: 15, scale: 2 }), // PM - Precio Medio from ERP
  valorInventario: numeric("valor_inventario", { precision: 15, scale: 2 }), // Calculated: stock2 × precioMedio
  activo: boolean("activo").default(true), // Product is active in inventory
  ultimaSincronizacion: timestamp("ultima_sincronizacion"), // Last time synced from ERP
  sincronizadoPor: varchar("sincronizado_por"), // User ID who triggered sync
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Composite primary key: one product in one warehouse at one branch = unique row
  pk: primaryKey({ columns: [table.sku, table.sucursal, table.bodega] }),
}));

// Inventory Sync Log table - Audit trail for catalog synchronizations
export const inventorySyncLog = pgTable("inventory_sync_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(), // User who triggered the sync
  userEmail: varchar("user_email"), // Email of user for reference
  status: varchar("status").notNull(), // 'success', 'error', 'partial'
  productsNew: integer("products_new").default(0), // New products added
  productsUpdated: integer("products_updated").default(0), // Products updated
  productsDeactivated: integer("products_deactivated").default(0), // Products marked inactive
  totalProcessed: integer("total_processed").default(0), // Total products processed
  duration: integer("duration"), // Sync duration in milliseconds
  errorMessage: text("error_message"), // Error details if failed
  summary: jsonb("summary"), // Detailed summary of changes
  startedAt: timestamp("started_at").notNull(), // When sync started
  completedAt: timestamp("completed_at"), // When sync completed
  createdAt: timestamp("created_at").defaultNow(),
});

// Sales ETL Sync Log table
export const salesEtlSyncLog = pgTable("sales_etl_sync_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(), // User who triggered the sync
  userEmail: varchar("user_email"), // Email of user for reference
  status: varchar("status").notNull(), // 'success', 'error', 'partial'
  syncMode: varchar("sync_mode").notNull(), // 'incremental' | 'full'
  startDate: date("start_date"), // Start date filter
  endDate: date("end_date"), // End date filter
  recordsNew: integer("records_new").default(0), // New records inserted
  recordsUpdated: integer("records_updated").default(0), // Records updated
  totalProcessed: integer("total_processed").default(0), // Total records processed
  duration: integer("duration"), // Sync duration in milliseconds
  errorMessage: text("error_message"), // Error details if failed
  summary: jsonb("summary"), // Detailed summary of changes
  startedAt: timestamp("started_at").notNull(), // When sync started
  completedAt: timestamp("completed_at"), // When sync completed
  createdAt: timestamp("created_at").defaultNow(),
});

// Clients table - Complete structure from CSV import
export const clients = pgTable("clients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),

  // Core identification fields
  idmaeen: numeric("idmaeen", { precision: 15, scale: 5 }), // ID Master Entity
  koen: varchar("koen").unique(), // Client code (unique identifier)
  nokoen: text("nokoen").notNull(), // Client name (relates to sales_transactions)
  rten: varchar("rten"), // RUT/Tax ID

  // Entity and branch information
  tien: varchar("tien"), // Entity type
  suen: varchar("suen"), // Branch code
  tiposuc: varchar("tiposuc"), // Branch type

  // Business and industry information
  sien: text("sien"), // Industry sector
  gien: text("gien"), // Business type/description

  // Location information
  paen: varchar("paen"), // Country
  cien: varchar("cien"), // City code
  cmen: varchar("cmen"), // City name
  dien: text("dien"), // Address
  zoen: varchar("zoen"), // Zone
  comuna: varchar("comuna"), // Comuna
  provincia: varchar("provincia"), // Province
  departame: varchar("departame"), // Department
  distrito: varchar("distrito"), // District
  codubigeo: varchar("codubigeo"), // Ubigeo code
  urbaniz: varchar("urbaniz"), // Urbanization
  cpostal: varchar("cpostal"), // Postal code

  // Contact information
  foen: varchar("foen"), // Phone
  faen: varchar("faen"), // Fax
  email: text("email"), // Email
  emailcomer: text("emailcomer"), // Commercial email
  cnen: varchar("cnen"), // Contact number
  cnen2: varchar("cnen2"), // Contact number 2

  // Crédito — espejo de dbo.MAEEN. TODAS son CUPOS AUTORIZADOS por instrumento
  // de pago, no saldos: acá no hay ni un peso de deuda. La deuda se calcula
  // desde ventas.fact_ventas. La línea de crédito es crto. Ver shared/credito.ts.
  crsd: numeric("crsd", { precision: 15, scale: 2 }), // Cupo sin documentar (cta. cte.)
  crch: numeric("crch", { precision: 15, scale: 2 }), // Cupo en cheques
  crlt: numeric("crlt", { precision: 15, scale: 2 }), // Cupo en letras (0 en toda la base: no se usan)
  crpa: numeric("crpa", { precision: 15, scale: 2 }), // Cupo en pagarés
  crto: numeric("crto", { precision: 15, scale: 2 }), // ← LÍNEA DE CRÉDITO: cupo total autorizado
  cren: numeric("cren", { precision: 15, scale: 2 }), // Viene vacía desde el ERP; no usar
  fevecren: varchar("fevecren"), // Credit expiry date
  feultr: varchar("feultr"), // Last transaction date
  nuvecr: numeric("nuvecr", { precision: 15, scale: 2 }), // Credit times
  dccr: numeric("dccr", { precision: 15, scale: 2 }), // Credit days
  incr: numeric("incr", { precision: 15, scale: 2 }), // Credit interest
  popicr: numeric("popicr", { precision: 15, scale: 2 }), // Credit percentage
  koplcr: varchar("koplcr"), // Credit place

  // Sales and pricing
  kofuen: varchar("kofuen"), // Sales rep code
  assignedSalespersonUserId: varchar("assigned_salesperson_user_id"), // FK to users.id (assigned salesperson)
  userId: varchar("user_id"), // FK to users.id (client user for ecommerce access)
  lcen: varchar("lcen"), // Price list
  lven: varchar("lven"), // Sale list
  prefen: varchar("prefen"), // Preference
  porprefen: numeric("porprefen", { precision: 15, scale: 2 }), // Preference percentage

  // Accounting information
  contab: varchar("contab"), // Accounting account
  subauxi: varchar("subauxi"), // Sub auxiliary
  contabvta: varchar("contabvta"), // Sales account
  subauxivta: varchar("subauxivta"), // Sales sub auxiliary
  codcc: varchar("codcc"), // Cost center
  nutransmi: varchar("nutransmi"), // Transmission number

  // Route and collection
  ruen: varchar("ruen"), // Route
  cpen: text("cpen"), // Condición de pago (CONTADO, CREDITO 30 DIAS, CHEQUE, etc.)
  cobrador: varchar("cobrador"), // Collector
  diacobra: numeric("diacobra", { precision: 15, scale: 2 }), // Collection day

  // Route days (delivery schedule)
  rutalun: integer("rutalun"), // Monday route
  rutamar: integer("rutamar"), // Tuesday route
  rutamie: integer("rutamie"), // Wednesday route
  rutajue: integer("rutajue"), // Thursday route
  rutavie: integer("rutavie"), // Friday route
  rutasab: integer("rutasab"), // Saturday route
  rutadom: integer("rutadom"), // Sunday route

  // Status and configuration fields
  bloqueado: integer("bloqueado"), // Blocked flag
  actien: integer("actien"), // Active entity
  habilita: varchar("habilita"), // Enable flag
  bloqencom: integer("bloqencom"), // Commerce block
  blovenex: integer("blovenex"), // External sale block

  // Business configuration
  dimoper: numeric("dimoper", { precision: 15, scale: 2 }), // Operation day
  tipoen: varchar("tipoen"), // Entity type
  tamaen: varchar("tamaen"), // Entity size
  claveen: varchar("claveen"), // Entity key
  acteco: varchar("acteco"), // Economic activity
  cattrib: varchar("cattrib"), // Attribute category

  // Tax and legal information
  agretiva: integer("agretiva"), // IVA retention agent
  agretiibb: integer("agretiibb"), // IIBB retention agent
  agretgan: integer("agretgan"), // Earnings retention agent
  agperiva: integer("agperiva"), // IVA perception agent
  agperiibb: integer("agperiibb"), // IIBB perception agent
  catlegret: varchar("catlegret"), // Legal retention category
  catlegmer: varchar("catlegmer"), // Commercial legal category
  imptoret: numeric("imptoret", { precision: 15, scale: 2 }), // Retention tax
  tiporuc: varchar("tiporuc"), // RUC type
  podetrac: integer("podetrac"), // DETRAC percentage

  // Protests and financial risk
  proteacum: numeric("proteacum", { precision: 15, scale: 2 }), // Accumulated protest
  protevige: numeric("protevige", { precision: 15, scale: 2 }), // Current protest
  diasvenci: numeric("diasvenci", { precision: 15, scale: 2 }), // Expiry days

  // Special features and validation
  nvvpidepie: integer("nvvpidepie"), // Request foot note
  recepelect: integer("recepelect"), // Electronic reception
  nvvobli: integer("nvvobli"), // Mandatory NVV
  occobli: integer("occobli"), // Mandatory OCC
  extenxml: varchar("extenxml"), // XML extension

  // Additional business fields
  codconve: varchar("codconve"), // Agreement code
  notraedeud: varchar("notraedeud"), // No debt transfer
  nokoenamp: text("nokoenamp"), // Extended client name
  transpoen: varchar("transpoen"), // Transport
  oben: text("oben"), // Observations
  diprve: numeric("diprve", { precision: 15, scale: 2 }), // Previous day
  valivenpag: numeric("valivenpag", { precision: 15, scale: 2 }), // Valid sale payment
  tipocontr: varchar("tipocontr"), // Contract type
  ferefauto: varchar("ferefauto"), // Auto reference date
  cuentabco: varchar("cuentabco"), // Bank account
  pickupWarehouseId: varchar("pickup_warehouse_id"), // Manually assigned pickup warehouse

  // Pending and alternative clients
  koendpen: varchar("koendpen"), // Pending client
  suendpen: varchar("suendpen"), // Pending branch
  koenal: varchar("koenal"), // Alternative client
  kofuweb: varchar("kofuweb"), // Web sales rep

  // Sequence and control
  secuecom: integer("secuecom"), // Commercial sequence
  secueven: integer("secueven"), // Sales sequence
  avisadpven: integer("avisadpven"), // Sales advice

  // Linked entities
  entiliga: varchar("entiliga"), // Linked entity
  porceliga: numeric("porceliga", { precision: 15, scale: 2 }), // Link percentage

  // GPS and location
  gpslat: numeric("gpslat", { precision: 15, scale: 8 }), // GPS latitude
  gpslon: numeric("gpslon", { precision: 15, scale: 8 }), // GPS longitude

  // Dates
  fecreen: varchar("fecreen"), // Creation date
  femoen: varchar("femoen"), // Movement date
  feemdo: varchar("feemdo"), // Document date

  // Document and signature
  firma: varchar("firma"), // Signature
  nodocum: varchar("nodocum"), // Document number

  // Account and currency
  moctaen: varchar("moctaen"), // Account currency
  ctasdelaen: varchar("ctasdelaen"), // Entity accounts

  // Personal information (for individuals)
  nacionen: varchar("nacionen"), // Nationality
  dirparen: text("dirparen"), // Parent address
  fecnacen: varchar("fecnacen"), // Birth date
  estciven: varchar("estciven"), // Civil status
  profecen: varchar("profecen"), // Profession
  conyugen: varchar("conyugen"), // Spouse
  rutconen: varchar("rutconen"), // Contact RUT
  rutsocen: varchar("rutsocen"), // Partner RUT
  sexoen: varchar("sexoen"), // Gender
  relacien: varchar("relacien"), // Relationship

  // Annexes and additional data
  anexen1: varchar("anexen1"), // Annex 1
  anexen2: varchar("anexen2"), // Annex 2
  anexen3: varchar("anexen3"), // Annex 3
  anexen4: varchar("anexen4"), // Annex 4

  // Time fields
  dten: varchar("dten"), // Entity day
  uren: varchar("uren"), // Entity hour

  // Collection economic activity
  actecobco: varchar("actecobco"), // Collection economic activity

  // Outstanding balances
  deudaven: numeric("deudaven", { precision: 15, scale: 2 }), // Due debt
  chvnocan: numeric("chvnocan", { precision: 15, scale: 2 }), // Uncanceled checks
  ltvnocan: numeric("ltvnocan", { precision: 15, scale: 2 }), // Uncanceled letters
  pagnocan: numeric("pagnocan", { precision: 15, scale: 2 }), // Uncanceled payments
  anticipos: numeric("anticipos", { precision: 15, scale: 2 }), // Advances

  // CRM fields
  purchasingContactName: text("purchasing_contact_name"), // Nombre del encargado de compras

  // Branch hierarchy (sucursales)
  parentClientId: varchar("parent_client_id"), // FK auto-ref → clients.id (empresa matriz)
  branchLabel: varchar("branch_label"), // Etiqueta de sucursal ("Santiago Centro", "Valparaíso", etc.)
  // Prefijo con el que la sucursal numera sus órdenes de compra ("009" en
  // "009-1129"). Es el único dato que separa a las ferreterías de una cadena
  // que factura con un solo RUT y un solo código de cliente (caso REDMAT),
  // donde ni el koen propio ni el vendedor alcanzan para distinguirlas.
  ocPrefix: varchar("oc_prefix"),
  branchDiscountPercent: numeric("branch_discount_percent", { precision: 5, scale: 2 }).notNull().default("0"), // Descuento global de sucursal (0-100%)

  // Beneficios comerciales
  freeShipping: boolean("free_shipping").notNull().default(false), // Envío gratis permanente para este cliente

  // Ediciones manuales de la ficha que sobreviven al ETL. El ETL de clientes
  // (etl-clients.ts) nunca escribe esta columna, así que los overrides
  // prevalecen sobre los valores de Softland al construir la ficha. Es el único
  // lugar donde la intranet puede pisar al ERP: creditLimit y priceList se
  // muestran marcados como manuales para que se note quién los fijó.
  fichaOverrides: jsonb("ficha_overrides"), // { clientName?, email?, phone?, address?, commune?, priceList?, creditLimit? }
}, (table) => ({
  // Indexes for performance
  clientCodeIdx: index("IDX_clients_koen").on(table.koen),
  clientNameIdx: index("IDX_clients_nokoen").on(table.nokoen),
  parentClientIdx: index("IDX_clients_parent").on(table.parentClientId),
}));

// Relations
export const warehousesRelations = relations(warehouses, ({ many }) => ({
  stock: many(productStock),
}));

export const productsRelations = relations(products, ({ many }) => ({
  stock: many(productStock),
  priceHistory: many(productPriceHistory),
}));

export const productStockRelations = relations(productStock, ({ one }) => ({
  product: one(products, {
    fields: [productStock.kopr],
    references: [products.kopr],
  }),
  warehouse: one(warehouses, {
    fields: [productStock.kobo, productStock.kosu],
    references: [warehouses.kobo, warehouses.kosu],
  }),
}));

export const productPriceHistoryRelations = relations(productPriceHistory, ({ one }) => ({
  product: one(products, {
    fields: [productPriceHistory.productSku],
    references: [products.kopr],
  }),
}));

// Client relations - Connect clients with sales transactions, salesperson and user
export const clientsRelations = relations(clients, ({ many, one }) => ({
  transactionsByName: many(salesTransactions),
  assignedSalesperson: one(users, {
    fields: [clients.assignedSalespersonUserId],
    references: [users.id],
  }),
  user: one(users, {
    fields: [clients.userId],
    references: [users.id],
  }),
}));

export const salesTransactionsClientRelations = relations(salesTransactions, ({ one }) => ({
  clientByName: one(clients, {
    fields: [salesTransactions.nokoen],
    references: [clients.nokoen],
  }),
}));

// Product types
export type Warehouse = typeof warehouses.$inferSelect;
export type InsertWarehouse = typeof warehouses.$inferInsert;
export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;
export type ProductStock = typeof productStock.$inferSelect;
export type InsertProductStock = typeof productStock.$inferInsert;
export type ProductPriceHistory = typeof productPriceHistory.$inferSelect;
export type InsertProductPriceHistory = typeof productPriceHistory.$inferInsert;

// Product schemas for validation
export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// eCommerce-specific schemas (defined first to avoid initialization order issues)
export const productImageSchema = z.object({
  id: z.string().min(1, "Image ID is required"),
  url: z.string().url("Invalid image URL"),
  alt: z.string().min(1, "Image alt text is required for accessibility"),
  primary: z.boolean().default(false),
  sort: z.number().int().min(0, "Sort order must be a non-negative integer").default(0),
});

// Base eCommerce product object schema (for extending/partial operations)
export const ecommerceProductObject = z.object({
  // Core product fields
  kopr: z.string().min(1, "Product code is required"),
  name: z.string().min(1, "Product name is required"),
  ud02pr: z.string().optional(),
  priceProduct: z.number().min(0, "Product price must be non-negative").optional(),
  priceOffer: z.number().min(0, "Offer price must be non-negative").optional(),

  // eCommerce fields - conditional validation based on ecomActive
  slug: z.string().min(1, "Slug is required").regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens"),
  ecomActive: z.boolean().default(false),
  ecomPrice: z.number().min(0, "eCommerce price must be non-negative").optional(),
  category: z.string().min(1, "Category is required for active eCommerce products").optional(),
  tags: z.array(z.string()).default([]),
  images: z.array(productImageSchema).default([]),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  ogImageUrl: z.string().url("Invalid Open Graph image URL").optional().or(z.literal("")),

  // Base fields
  showInStore: z.boolean().default(false),
  active: z.boolean().default(true),
});

// Enhanced eCommerce product schema with validation (for API validation)
export const ecommerceProductSchema = ecommerceProductObject
  .superRefine((data, ctx) => {
    // When ecommerce is active, enforce additional requirements
    if (data.ecomActive) {
      // Require at least one image with primary=true when active
      if (data.images.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "At least one image is required for active eCommerce products",
          path: ["images"]
        });
      } else {
        const hasPrimaryImage = data.images.some(img => img.primary);
        if (!hasPrimaryImage) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "At least one image must be marked as primary for active eCommerce products",
            path: ["images"]
          });
        }
      }

      // Require category when active
      if (!data.category || data.category.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Category is required for active eCommerce products",
          path: ["category"]
        });
      }

      // Require at least one pricing option
      if (!data.ecomPrice && !data.priceOffer && !data.priceProduct) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "At least one price (ecomPrice, priceOffer, or priceProduct) is required for active eCommerce products",
          path: ["ecomPrice"]
        });
      }
    }
  });

// Base object for creating eCommerce product with price calculation (extends base object)
const createEcommerceProductWithPriceObject = ecommerceProductObject.extend({
  // Additional field for price calculation
  displayPrice: z.number().optional(), // Will be calculated automatically
});

// Enhanced eCommerce product creation schema with price calculation
export const createEcommerceProductWithPriceSchema = createEcommerceProductWithPriceObject
  .superRefine((data, ctx) => {
    // When ecommerce is active, enforce additional requirements
    if (data.ecomActive) {
      // Require at least one image with primary=true when active
      if (data.images.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "At least one image is required for active eCommerce products",
          path: ["images"]
        });
      } else {
        const hasPrimaryImage = data.images.some(img => img.primary);
        if (!hasPrimaryImage) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "At least one image must be marked as primary for active eCommerce products",
            path: ["images"]
          });
        }
      }

      // Require category when active
      if (!data.category || data.category.trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Category is required for active eCommerce products",
          path: ["category"]
        });
      }

      // Require at least one pricing option
      if (!data.ecomPrice && !data.priceOffer && !data.priceProduct) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "At least one price (ecomPrice, priceOffer, or priceProduct) is required for active eCommerce products",
          path: ["ecomPrice"]
        });
      }
    }
  })
  .transform((data) => {
    // Calculate display price using proper precedence
    const displayPrice = data.ecomPrice ?? data.priceOffer ?? data.priceProduct;
    return {
      ...data,
      displayPrice
    };
  });

// Base object for updating eCommerce products (uses partial of base object)
const updateEcommerceProductObject = ecommerceProductObject.omit({ kopr: true }).partial();

// Enhanced update schema with validation
export const updateEcommerceProductSchema = updateEcommerceProductObject
  .superRefine((data, ctx) => {
    // Apply same validation rules as create schema when ecomActive is being set to true
    if (data.ecomActive === true) {
      // Validate images if provided
      if (data.images && data.images.length > 0) {
        const hasPrimaryImage = data.images.some(img => img.primary);
        if (!hasPrimaryImage) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "At least one image must be marked as primary when activating eCommerce",
            path: ["images"]
          });
        }
      }

      // Validate category if provided
      if (data.category !== undefined && (!data.category || data.category.trim() === "")) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Category is required when activating eCommerce",
          path: ["category"]
        });
      }
    }
  });

// Base object for eCommerce product filters (for extending/partial operations)
export const ecommerceProductFiltersObject = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  active: z.boolean().optional(),
  ecomActive: z.boolean().optional(),
  minPrice: z.number().min(0, "Minimum price must be non-negative").optional(),
  maxPrice: z.number().min(0, "Maximum price must be non-negative").optional(),
  tags: z.array(z.string().min(1, "Tag cannot be empty")).optional(),
  limit: z.number().int().min(1, "Limit must be at least 1").max(100, "Limit cannot exceed 100").default(20),
  offset: z.number().int().min(0, "Offset must be non-negative").default(0),
});

// Enhanced filters schema with validation
export const ecommerceProductFiltersSchema = ecommerceProductFiltersObject
  .superRefine((data, ctx) => {
    // Ensure maxPrice is greater than or equal to minPrice when both are provided
    if (data.minPrice !== undefined && data.maxPrice !== undefined && data.maxPrice < data.minPrice) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Maximum price must be greater than or equal to minimum price",
        path: ["maxPrice"]
      });
    }
  });

// CSV import schema for products and stock (KOPR-based)
export const csvProductStockImportSchema = z.object({
  // Product identification from CSV
  KOPR: z.string(), // Product Code (Primary)
  NOKOPR: z.string(), // Product Name
  UD01PR: z.string().optional(), // Unit 1
  UD02PR: z.string().optional(), // Unit 2

  // Location identification from CSV
  KOSU: z.string(), // Branch Code
  KOBO: z.string(), // Warehouse Code
  DATOSUBIC: z.string().optional(), // Warehouse Location

  // Stock fields from CSV (all as strings for parsing)
  STFI1: z.string().optional(), // Physical Stock 1
  STDV1: z.string().optional(), // Available Stock 1
  STOCNV1: z.string().optional(), // Committed Stock 1
  STDV1C: z.string().optional(), // Committed Stock 1 Alt
  STOCNV1C: z.string().optional(), // Committed Stock Alt 1
  RECENOFAC1: z.string().optional(), // Receipt No Invoice 1
  DESPNOFAC1: z.string().optional(), // Dispatch No Invoice 1

  STFI2: z.string().optional(), // Physical Stock 2
  STDV2: z.string().optional(), // Available Stock 2
  STOCNV2: z.string().optional(), // Committed Stock 2
  STDV2C: z.string().optional(), // Committed Stock 2 Alt
  STOCNV2C: z.string().optional(), // Committed Stock Alt 2
  RECENOFAC2: z.string().optional(), // Receipt No Invoice 2
  DESPNOFAC2: z.string().optional(), // Dispatch No Invoice 2

  // Additional fields from CSV
  RLUD: z.string().optional(), // Unit Relation
  FMPR: z.string().optional(), // Family code
  PFPR: z.string().optional(), // Price list code
  HFPR: z.string().optional(), // Price list hierarchy
  RUPR: z.string().optional(), // Route code
  MRPR: z.string().optional(), // Brand code
});

// Legacy CSV import schema for products (compatibility)
export const csvProductImportSchema = z.object({
  productId: z.string(),
  name: z.string(),
  description: z.string().optional(),
  category: z.string().optional(),
  pricePerUnit: z.string().optional(), // String because it comes from CSV
  taxCode: z.string().optional(),
  taxName: z.string().optional(),
  taxRate: z.string().optional(),
  weight: z.string().optional(),
  weightUnit: z.string().optional(),
  length: z.string().optional(),
  lengthUnit: z.string().optional(),
  width: z.string().optional(),
  widthUnit: z.string().optional(),
  height: z.string().optional(),
  heightUnit: z.string().optional(),
  volume: z.string().optional(),
  volumeUnit: z.string().optional(),
  minUnit: z.string().optional(),
  stepSize: z.string().optional(),
  packagingUnit: z.string().optional(),
  packagingUnitName: z.string().optional(), // Presentación del producto
  packagingPackageName: z.string().optional(),
  packagingPackageUnit: z.string().optional(),
  packagingAmountPerPackage: z.string().optional(),
  packagingBoxName: z.string().optional(),
  packagingBoxUnit: z.string().optional(),
  packagingAmountPerBox: z.string().optional(),
  packagingPalletName: z.string().optional(),
  packagingPalletUnit: z.string().optional(),
  packagingAmountPerPallet: z.string().optional(),
});

export const insertWarehouseSchema = createInsertSchema(warehouses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProductStockSchema = createInsertSchema(productStock).omit({
  id: true,
  createdAt: true,
  lastUpdated: true,
});

export const insertProductPriceHistorySchema = createInsertSchema(productPriceHistory).omit({
  id: true,
  createdAt: true,
});

export const insertInventoryProductSchema = createInsertSchema(inventoryProducts).omit({
  createdAt: true,
  updatedAt: true,
}).extend({
  // Transform numeric fields to strings
  stock1: z.union([z.string(), z.number()]).transform(val =>
    typeof val === 'number' ? val.toString() : val
  ).optional(),
  stock2: z.union([z.string(), z.number()]).transform(val =>
    typeof val === 'number' ? val.toString() : val
  ).optional(),
  comprometido1: z.union([z.string(), z.number()]).transform(val =>
    typeof val === 'number' ? val.toString() : val
  ).optional(),
  comprometido2: z.union([z.string(), z.number()]).transform(val =>
    typeof val === 'number' ? val.toString() : val
  ).optional(),
  precioMedio: z.union([z.string(), z.number(), z.null()]).transform(val =>
    val === null || val === undefined ? null : (typeof val === 'number' ? val.toString() : val)
  ).nullable().optional(),
  valorInventario: z.union([z.string(), z.number(), z.null()]).transform(val =>
    val === null || val === undefined ? null : (typeof val === 'number' ? val.toString() : val)
  ).nullable().optional(),
});

export const insertInventorySyncLogSchema = createInsertSchema(inventorySyncLog).omit({
  id: true,
  createdAt: true,
});

// Type exports for CSV import
export type CsvProductStockImport = z.infer<typeof csvProductStockImportSchema>;
export type CsvProductImport = z.infer<typeof csvProductImportSchema>;
export type InsertWarehouseInput = z.infer<typeof insertWarehouseSchema>;
export type InsertProductStockInput = z.infer<typeof insertProductStockSchema>;
export type InsertProductPriceHistoryInput = z.infer<typeof insertProductPriceHistorySchema>;

// Inventory types
export type InventoryProduct = typeof inventoryProducts.$inferSelect;
export type InsertInventoryProduct = z.infer<typeof insertInventoryProductSchema>;
export type InventorySyncLog = typeof inventorySyncLog.$inferSelect;
export type InsertInventorySyncLog = z.infer<typeof insertInventorySyncLogSchema>;

// Slug validation schema for separate validation endpoint
export const validateSlugSchema = z.object({
  slug: z.string()
    .min(1, "Slug is required")
    .max(100, "Slug cannot exceed 100 characters")
    .regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens")
    .regex(/^[a-z0-9].*[a-z0-9]$|^[a-z0-9]$/, "Slug cannot start or end with hyphens")
    .refine(val => !val.includes("--"), "Slug cannot contain consecutive hyphens"),
  excludeKopr: z.string().optional(),
});

// Toggle active status schema
export const toggleEcommerceActiveSchema = z.object({
  ecomActive: z.boolean(),
});

// eCommerce type exports
export type UpdateEcommerceProduct = z.infer<typeof updateEcommerceProductSchema>;
export type EcommerceProductFilters = z.infer<typeof ecommerceProductFiltersSchema>;
export type ValidateSlugInput = z.infer<typeof validateSlugSchema>;
export type ToggleEcommerceActiveInput = z.infer<typeof toggleEcommerceActiveSchema>;

// Client types and schemas
export type Client = typeof clients.$inferSelect;
export type InsertClient = typeof clients.$inferInsert;

// Client schemas for validation
export const insertClientSchema = createInsertSchema(clients).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// CSV import schema for clients (all fields as optional strings for flexible parsing)
export const csvClientImportSchema = z.object({
  // Core CSV headers from client import file
  IDMAEEN: z.string().optional(),
  KOEN: z.string().optional(),
  TIEN: z.string().optional(),
  RTEN: z.string().optional(),
  SUEN: z.string().optional(),
  TIPOSUC: z.string().optional(),
  NOKOEN: z.string().optional(),
  SIEN: z.string().optional(),
  GIEN: z.string().optional(),
  PAEN: z.string().optional(),
  CIEN: z.string().optional(),
  CMEN: z.string().optional(),
  DIEN: z.string().optional(),
  ZOEN: z.string().optional(),
  FOEN: z.string().optional(),
  FAEN: z.string().optional(),
  CNEN: z.string().optional(),
  KOFUEN: z.string().optional(),
  LCEN: z.string().optional(),
  LVEN: z.string().optional(),
  CRSD: z.string().optional(), // Credit balance
  CRCH: z.string().optional(), // Credit checks
  CRLT: z.string().optional(), // Credit limit
  CRPA: z.string().optional(), // Credit paid
  CRTO: z.string().optional(), // Credit total
  CREN: z.string().optional(), // Available credit
  FEVECREN: z.string().optional(), // Credit expiry
  FEULTR: z.string().optional(), // Last transaction
  NUVECR: z.string().optional(),
  DCCR: z.string().optional(),
  INCR: z.string().optional(),
  POPICR: z.string().optional(),
  KOPLCR: z.string().optional(),
  CONTAB: z.string().optional(),
  SUBAUXI: z.string().optional(),
  CONTABVTA: z.string().optional(),
  SUBAUXIVTA: z.string().optional(),
  CODCC: z.string().optional(),
  NUTRANSMI: z.string().optional(),
  RUEN: z.string().optional(),
  CPEN: z.string().optional(),
  OBEN: z.string().optional(),
  DIPRVE: z.string().optional(),
  EMAIL: z.string().optional(),
  CNEN2: z.string().optional(),
  COBRADOR: z.string().optional(),
  PROTEACUM: z.string().optional(),
  PROTEVIGE: z.string().optional(),
  CPOSTAL: z.string().optional(),
  HABILITA: z.string().optional(),
  CODCONVE: z.string().optional(),
  NOTRAEDEUD: z.string().optional(),
  NOKOENAMP: z.string().optional(),
  BLOQUEADO: z.string().optional(),
  DIMOPER: z.string().optional(),
  PREFEN: z.string().optional(),
  BLOQENCOM: z.string().optional(),
  TIPOEN: z.string().optional(),
  ACTIEN: z.string().optional(),
  TAMAEN: z.string().optional(),
  PORPREFEN: z.string().optional(),
  CLAVEEN: z.string().optional(),
  NVVPIDEPIE: z.string().optional(),
  RECEPELECT: z.string().optional(),
  ACTECO: z.string().optional(),
  DIASVENCI: z.string().optional(),
  CATTRIB: z.string().optional(),
  AGRETIVA: z.string().optional(),
  AGRETIIBB: z.string().optional(),
  AGRETGAN: z.string().optional(),
  AGPERIVA: z.string().optional(),
  AGPERIIBB: z.string().optional(),
  TRANSPOEN: z.string().optional(),
  FECREEN: z.string().optional(),
  FIRMA: z.string().optional(),
  MOCTAEN: z.string().optional(),
  CTASDELAEN: z.string().optional(),
  NACIONEN: z.string().optional(),
  DIRPAREN: z.string().optional(),
  FECNACEN: z.string().optional(),
  ESTCIVEN: z.string().optional(),
  PROFECEN: z.string().optional(),
  CONYUGEN: z.string().optional(),
  RUTCONEN: z.string().optional(),
  RUTSOCEN: z.string().optional(),
  SEXOEN: z.string().optional(),
  RELACIEN: z.string().optional(),
  ANEXEN1: z.string().optional(),
  ANEXEN2: z.string().optional(),
  ANEXEN3: z.string().optional(),
  ANEXEN4: z.string().optional(),
  OCCOBLI: z.string().optional(),
  VALIVENPAG: z.string().optional(),
  EMAILCOMER: z.string().optional(),
  TIPOCONTR: z.string().optional(),
  FEREFAUTO: z.string().optional(),
  DIACOBRA: z.string().optional(),
  CUENTABCO: z.string().optional(),
  KOENDPEN: z.string().optional(),
  SUENDPEN: z.string().optional(),
  RUTALUN: z.string().optional(),
  RUTAMAR: z.string().optional(),
  RUTAMIE: z.string().optional(),
  RUTAJUE: z.string().optional(),
  RUTAVIE: z.string().optional(),
  RUTASAB: z.string().optional(),
  RUTADOM: z.string().optional(),
  CATLEGRET: z.string().optional(),
  IMPTORET: z.string().optional(),
  ENTILIGA: z.string().optional(),
  PORCELIGA: z.string().optional(),
  ACTECOBCO: z.string().optional(),
  NVVOBLI: z.string().optional(),
  SECUECOM: z.string().optional(),
  SECUEVEN: z.string().optional(),
  AVISADPVEN: z.string().optional(),
  EXTENXML: z.string().optional(),
  KOENAL: z.string().optional(),
  KOFUWEB: z.string().optional(),
  CATLEGMER: z.string().optional(),
  GPSLAT: z.string().optional(),
  GPSLON: z.string().optional(),
  URBANIZ: z.string().optional(),
  PROVINCIA: z.string().optional(),
  DEPARTAME: z.string().optional(),
  DISTRITO: z.string().optional(),
  CODUBIGEO: z.string().optional(),
  TIPORUC: z.string().optional(),
  PODETRAC: z.string().optional(),
  DTEN: z.string().optional(),
  UREN: z.string().optional(),
  BLOVENEX: z.string().optional(),
  FEMOEN: z.string().optional(),
  FEEMDO: z.string().optional(),
  COMUNA: z.string().optional(),
  NODOCUM: z.string().optional(),
  DEUDAVEN: z.string().optional(),
  CHVNOCAN: z.string().optional(),
  LTVNOCAN: z.string().optional(),
  PAGNOCAN: z.string().optional(),
  ANTICIPOS: z.string().optional(),
});

// Sistema de usuarios vendedores
export const salespeopleUsers = pgTable("salespeople_users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  salespersonName: varchar("salesperson_name").notNull().unique(), // Nombre del vendedor de las ventas
  username: varchar("username").unique(), // Usuario para login (primera letra + apellido)
  email: varchar("email").unique(),
  password: varchar("password"), // Hash de la contraseña
  isActive: boolean("is_active").default(true),
  role: varchar("role").default("salesperson"), // "admin" | "supervisor" | "encargado_area" | "salesperson" | "tecnico_obra" | "client" | "reception" | "jefe_planta" | "mantencion"
  supervisorId: varchar("supervisor_id"), // Supervisor al que reporta el usuario. Opcional y para cualquier rol salvo admin y client (desde sep-2026; antes solo vendedores)
  assignedSegment: varchar("assigned_segment"), // Segmento asignado al supervisor (solo para role="supervisor")
  clientRut: varchar("client_rut"), // RUT del cliente asociado (solo para role="client")
  clientId: varchar("client_id"), // FK directa a clients.id para vinculación confiable eCommerce↔SAP

  // Sub-usuarios de un cliente del Market (compradores).
  // El titular (usuario creado con "Activar Market") puede crear compradores si
  // la intranet le habilitó canCreateSubUsers. Cada comprador es otro registro
  // role='client' con parentUserId = id del titular y el MISMO clientId, así
  // hereda ficha, lista de precios, crédito y convenios sin duplicar nada.
  // Sus pedidos NO se envían a Panorámica hasta que el titular los aprueba.
  parentUserId: varchar("parent_user_id"), // id del titular (solo para compradores)
  canCreateSubUsers: boolean("can_create_sub_users").default(false), // solo para titulares

  // Campos para catálogo público
  publicSlug: varchar("public_slug").unique(), // URL amigable (ej: "pablo-soto")
  profileImageUrl: varchar("profile_image_url"), // Foto de perfil del vendedor
  publicPhone: varchar("public_phone"), // Teléfono de contacto público
  publicEmail: varchar("public_email"), // Email de contacto público
  bio: text("bio"), // Descripción/biografía del vendedor
  catalogEnabled: boolean("catalog_enabled").default(false), // Si el catálogo público está habilitado

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  publicSlugIdx: index("IDX_salespeople_public_slug").on(table.publicSlug),
  parentUserIdx: index("IDX_salespeople_parent_user").on(table.parentUserId),
}));

export type SalespersonUser = typeof salespeopleUsers.$inferSelect;
export type InsertSalespersonUser = typeof salespeopleUsers.$inferInsert;

// Overrides de permisos por rol (sistema de Roles y Permisos).
// Solo se guardan los roles editados desde la UI; un rol sin filas usa
// los defaults de shared/permissions.ts. El rol admin nunca se persiste
// (siempre tiene acceso total).
export const rolePermissions = pgTable("role_permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  role: varchar("role").notNull(),
  permissionKey: varchar("permission_key").notNull(),
  allowed: boolean("allowed").notNull().default(true),
  updatedBy: varchar("updated_by"), // id del admin que guardó el cambio
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueRolePermission: uniqueIndex("UQ_role_permissions_role_key").on(table.role, table.permissionKey),
}));

export type RolePermission = typeof rolePermissions.$inferSelect;
export type InsertRolePermission = typeof rolePermissions.$inferInsert;

// Overrides de permisos por USUARIO (encima del rol). Se indexa por email
// en minúsculas porque un mismo usuario puede existir en users y en
// salespeople_users con ids distintos; el email es la identidad estable
// que comparten (es la credencial de login). Sin fila = rige el rol.
export const userPermissions = pgTable("user_permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userEmail: varchar("user_email").notNull(),
  permissionKey: varchar("permission_key").notNull(),
  allowed: boolean("allowed").notNull().default(true),
  updatedBy: varchar("updated_by"),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueUserPermission: uniqueIndex("UQ_user_permissions_email_key").on(table.userEmail, table.permissionKey),
}));

export type UserPermission = typeof userPermissions.$inferSelect;
export type InsertUserPermission = typeof userPermissions.$inferInsert;

// ─── Comisiones de vendedores (módulo de Recursos Humanos) ───
// Porcentaje de comisión por vendedor. El vendedor se identifica por su
// nombre (salespeople_users.salesperson_name ⇄ fact_ventas.nokofu), que es
// la llave estable de las ventas. Sin fila = usa el % por defecto del módulo.
export const commissionSettings = pgTable("commission_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  salespersonName: varchar("salesperson_name").notNull(),
  commissionPct: numeric("commission_pct", { precision: 6, scale: 3 }).notNull().default("0"),
  updatedBy: varchar("updated_by"),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueSalesperson: uniqueIndex("UQ_commission_settings_salesperson").on(table.salespersonName),
}));

export type CommissionSetting = typeof commissionSettings.$inferSelect;
export type InsertCommissionSetting = typeof commissionSettings.$inferInsert;

// Exclusiones para el cálculo de comisión: un cliente completo o una venta
// (documento) individual quedan fuera de la base imponible del vendedor.
// exclusion_type = 'client' → value = nokoen (nombre del cliente)
// exclusion_type = 'document' → value = idmaeedo (id del documento/factura)
export const commissionExclusions = pgTable("commission_exclusions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  salespersonName: varchar("salesperson_name").notNull(),
  exclusionType: varchar("exclusion_type").notNull(), // 'client' | 'document'
  value: varchar("value").notNull(),
  note: varchar("note"),
  createdBy: varchar("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  salespersonIdx: index("IDX_commission_excl_salesperson").on(table.salespersonName),
  uniqueExclusion: uniqueIndex("UQ_commission_excl_person_type_value").on(
    table.salespersonName, table.exclusionType, table.value,
  ),
}));

export type CommissionExclusion = typeof commissionExclusions.$inferSelect;
export type InsertCommissionExclusion = typeof commissionExclusions.$inferInsert;

// Overrides del % de comisión a nivel de cliente o de venta (documento).
// Reemplazan al esquema de exclusiones: en lugar de "contar / no contar", cada
// cliente (o venta) puede llevar su propio % de comisión. Sin fila = hereda el
// % por defecto del vendedor (commission_settings). Poner 0 equivale a excluir.
// override_type = 'client'   → value = nokoen (nombre del cliente)
// override_type = 'document' → value = idmaeedo (id del documento/factura)
// override_type = 'cadena'   → value = casa matriz ("REDMAT SPA"): % que cobra
//                              el dueño de la cuenta sobre lo que OTROS
//                              vendedores le venden a esa cadena
//                              (ver server/commissions.ts, CADENA_NOMBRES_CTE).
// Prioridad al calcular una línea: documento > cliente > % del vendedor.
export const commissionOverrides = pgTable("commission_overrides", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  salespersonName: varchar("salesperson_name").notNull(),
  overrideType: varchar("override_type").notNull(), // 'client' | 'document'
  value: varchar("value").notNull(),
  commissionPct: numeric("commission_pct", { precision: 6, scale: 3 }).notNull().default("0"),
  updatedBy: varchar("updated_by"),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  salespersonIdx: index("IDX_commission_ovr_salesperson").on(table.salespersonName),
  uniqueOverride: uniqueIndex("UQ_commission_ovr_person_type_value").on(
    table.salespersonName, table.overrideType, table.value,
  ),
}));

export type CommissionOverride = typeof commissionOverrides.$inferSelect;
export type InsertCommissionOverride = typeof commissionOverrides.$inferInsert;

// Tasa de regularización de flete. El 4% es solo el valor por defecto: cada
// cliente puede tener la suya (el costo de despacho depende del destino, no
// del vendedor, por eso la tasa NO se guarda por vendedor) y una venta
// puntual puede llevar una tasa distinta a la de su cliente.
// scope = 'client'   → value = nokoen (nombre del cliente)
// scope = 'document' → value = idmaeedo (id del documento)
// Prioridad al calcular un documento: documento > cliente > 4% por defecto.
export const commissionFleteRates = pgTable("commission_flete_rates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  scope: varchar("scope").notNull(), // 'client' | 'document'
  value: varchar("value").notNull(),
  fletePct: numeric("flete_pct", { precision: 6, scale: 3 }).notNull().default("4"),
  updatedBy: varchar("updated_by"),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueFleteRate: uniqueIndex("UQ_commission_flete_scope_value").on(table.scope, table.value),
}));

export type CommissionFleteRate = typeof commissionFleteRates.$inferSelect;
export type InsertCommissionFleteRate = typeof commissionFleteRates.$inferInsert;

// Tabla de unión: asignación de usuarios a múltiples sucursales (relación muchos-a-muchos)
export const userBranchAssignments = pgTable("user_branch_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),     // FK → salespeople_users.id
  clientId: varchar("client_id").notNull(),  // FK → clients.id (branch client record)
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userIdx: index("IDX_uba_user").on(table.userId),
  clientIdx: index("IDX_uba_client").on(table.clientId),
  uniqueAssignment: uniqueIndex("UQ_uba_user_client").on(table.userId, table.clientId),
}));

export type UserBranchAssignment = typeof userBranchAssignments.$inferSelect;
export type InsertUserBranchAssignment = typeof userBranchAssignments.$inferInsert;

// Relaciones para usuarios vendedores
export const salespeopleUsersRelations = relations(salespeopleUsers, ({ one, many }) => ({
  supervisor: one(salespeopleUsers, {
    fields: [salespeopleUsers.supervisorId],
    references: [salespeopleUsers.id],
    relationName: "supervisor"
  }),
  managedSalespeople: many(salespeopleUsers, {
    relationName: "supervisor"
  }),
}));

// Esquemas de validación para usuarios vendedores
export const insertSalespersonUserSchema = createInsertSchema(salespeopleUsers, {
  salespersonName: z.string().min(1, "Nombre del usuario es requerido"),
  username: z.string().min(2, "Usuario debe tener al menos 2 caracteres").optional().or(z.literal("")),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres").optional().or(z.literal("")),
  role: z.enum(["admin", "supervisor", "encargado_area", "salesperson", "tecnico_obra", "client", "reception", "laboratorio", "area_materia_prima", "area_colores", "area_aplicacion", "area_envase", "area_etiqueta", "area_produccion", "area_logistica", "produccion", "logistica_bodega", "planificacion", "bodega_materias_primas", "prevencion_riesgos", "jefe_planta", "mantencion", "recursos_humanos", "marketing"]).default("salesperson"),
  supervisorId: z.string().optional().nullable(),
  assignedSegment: z.string().optional().nullable(),
  clientRut: z.string().optional().nullable(),
  clientId: z.string().optional().nullable(),
  publicSlug: z.string().regex(/^[a-z0-9-]+$/, "Slug debe contener solo letras minúsculas, números y guiones").optional().nullable(),
  profileImageUrl: z.string().url("URL de imagen inválida").optional().or(z.literal("")).nullable(),
  publicPhone: z.string().optional().nullable(),
  publicEmail: z.string().email("Email inválido").optional().or(z.literal("")).nullable(),
  bio: z.string().max(500, "Biografía máximo 500 caracteres").optional().nullable(),
  catalogEnabled: z.boolean().optional().default(false),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSalespersonUserInput = z.infer<typeof insertSalespersonUserSchema>;

// Schema para cotizaciones públicas (sin autenticación)
export const publicQuoteRequestSchema = z.object({
  visitorName: z.string().min(1, "Nombre es requerido"),
  visitorEmail: z.string().email("Email inválido"),
  visitorPhone: z.string().optional(),
  visitorCompany: z.string().optional(),
  message: z.string().optional(),
  items: z.array(z.object({
    productId: z.string(),
    productName: z.string(),
    sku: z.string().optional(),
    quantity: z.number().positive("Cantidad debe ser mayor a 0"),
    unitPrice: z.number().min(0),
  })).min(1, "Debe seleccionar al menos un producto"),
});

export type PublicQuoteRequest = z.infer<typeof publicQuoteRequestSchema>;

// Goals/Metas table for managing sales targets
export const goals = pgTable("goals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: varchar("type").notNull(), // 'global', 'segment', 'salesperson'
  target: varchar("target"), // segment name or salesperson name (null for global)
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  period: varchar("period").notNull(), // 'YYYY-MM' format for monthly goals
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type Goal = typeof goals.$inferSelect;
export type InsertGoal = typeof goals.$inferInsert;
export const insertGoalSchema = createInsertSchema(goals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  amount: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
});
export type InsertSalesTransaction = z.infer<typeof insertSalesTransactionSchema>;
export type SalesTransaction = typeof salesTransactions.$inferSelect;

// Tasks system - Panel de Tareas
export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"), // Added description field
  type: varchar("type").notNull(), // 'texto', 'formulario', 'visita'
  status: varchar("status").default("pendiente"), // 'pendiente', 'en_progreso', 'completada'
  progress: integer("progress").default(0), // 0-100
  priority: varchar("priority").default("medium"), // 'low', 'medium', 'high'
  dueDate: timestamp("due_date"), // nullable, changed to timestamp for datetime support
  createdByUserId: varchar("created_by_user_id").notNull(), // FK to users.id
  assignedToUserId: varchar("assigned_to_user_id"), // FK to users.id (nullable)
  clienteId: varchar("cliente_id"), // FK opcional a clientes (código koen)
  clienteNombre: text("cliente_nombre"), // Nombre del cliente asociado (opcional)
  segmento: varchar("segmento"), // 'ferreterias', 'construccion', 'digital', 'marketing'
  groupId: varchar("group_id"), // FK to task_groups.id (nullable)
  payload: jsonb("payload"), // Type-specific data
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Indexes for performance
  assignedToUserIdIdx: index("IDX_tasks_assigned_to_user_id").on(table.assignedToUserId),
  statusIdx: index("IDX_tasks_status").on(table.status),
  typeIdx: index("IDX_tasks_type").on(table.type),
  dueDateIdx: index("IDX_tasks_due_date").on(table.dueDate),
  clienteIdIdx: index("IDX_tasks_cliente_id").on(table.clienteId),
  segmentoIdx: index("IDX_tasks_segmento").on(table.segmento),
  groupIdIdx: index("IDX_tasks_group_id").on(table.groupId),
}));

export const taskAssignments = pgTable("task_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull(), // FK to tasks.id
  assigneeType: varchar("assignee_type").notNull(), // "supervisor" | "salesperson"
  assigneeId: varchar("assignee_id").notNull(), // userId
  status: varchar("status").default("pending"), // pending, in_progress, completed, declined
  readAt: timestamp("read_at"), // nullable
  completedAt: timestamp("completed_at"), // nullable
  notes: text("notes"), // nullable
  evidenceImages: text("evidence_images").array(), // Array of image URLs for evidence
  createdAt: timestamp("created_at").defaultNow(),
});

export type TaskAssignment = typeof taskAssignments.$inferSelect;
export type InsertTaskAssignment = typeof taskAssignments.$inferInsert;

// Relations
export const tasksRelations = relations(tasks, ({ many, one }) => ({
  assignments: many(taskAssignments),
  createdBy: one(users, {
    fields: [tasks.createdByUserId],
    references: [users.id],
  }),
  assignedTo: one(users, {
    fields: [tasks.assignedToUserId],
    references: [users.id],
  }),
}));

export const taskAssignmentsRelations = relations(taskAssignments, ({ one, many }) => ({
  task: one(tasks, {
    fields: [taskAssignments.taskId],
    references: [tasks.id],
  }),
  comments: many(taskComments),
}));

// Task Comments - Sistema de comentarios en hilo
export const taskComments = pgTable("task_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  assignmentId: varchar("assignment_id").notNull(), // FK to task_assignments.id
  authorId: varchar("author_id").notNull(), // FK to users.id
  authorName: text("author_name").notNull(), // Cached author name for display
  content: text("content").notNull(),
  // Mensaje de voz: el audio queda en el storage y `content` guarda su
  // transcripción, así la bitácora se lee y se busca igual que el texto (y el
  // asistente IA lo entiende). Si la transcripción falla, content lleva un
  // marcador y el audio se escucha igual.
  audioUrl: varchar("audio_url"),
  audioDurationMs: integer("audio_duration_ms"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  assignmentIdIdx: index("IDX_task_comments_assignment_id").on(table.assignmentId),
  createdAtIdx: index("IDX_task_comments_created_at").on(table.createdAt),
}));

export type TaskComment = typeof taskComments.$inferSelect;
export type InsertTaskComment = typeof taskComments.$inferInsert;

export const taskCommentsRelations = relations(taskComments, ({ one }) => ({
  assignment: one(taskAssignments, {
    fields: [taskComments.assignmentId],
    references: [taskAssignments.id],
  }),
  author: one(users, {
    fields: [taskComments.authorId],
    references: [users.id],
  }),
}));

export const insertTaskCommentSchema = createInsertSchema(taskComments, {
  content: z.string().min(1, "El comentario no puede estar vacío"),
}).omit({ id: true, createdAt: true });

// Task Groups - Grupos de tareas por usuario y segmento
export const taskGroups = pgTable("task_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  segmento: varchar("segmento").notNull(), // 'ferreterias', 'construccion', 'digital', 'marketing'
  userId: varchar("user_id").notNull(), // FK to users.id
  color: varchar("color").default("blue"),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userSegmentoIdx: index("IDX_task_groups_user_segmento").on(table.userId, table.segmento),
}));

export type TaskGroup = typeof taskGroups.$inferSelect;
export type InsertTaskGroup = typeof taskGroups.$inferInsert;

export const insertTaskGroupSchema = createInsertSchema(taskGroups, {
  name: z.string().min(1, "Nombre del grupo es requerido"),
  segmento: z.string().min(1, "Segmento es requerido"),
  color: z.string().optional(),
}).omit({ id: true, createdAt: true, userId: true });

// Payload schemas for different task types with enhanced validation
export const textoTaskPayloadSchema = z.object({
  description: z.string().optional(),
  notes: z.string().optional(),
}).optional();

export const formularioTaskPayloadSchema = z.object({
  formKey: z.literal("compras_potenciales"),
  clientId: z.string().optional(),
  clientName: z.string().min(1, "Nombre del cliente es requerido"),
  montoEstimado: z.number().positive("El monto debe ser mayor a 0"),
  semanaISO: z.string().regex(/^\d{4}-W\d{2}$/, "Formato debe ser YYYY-Www (ej: 2025-W37)"), // YYYY-Www format validation
  notas: z.string().optional(),
});

const formularioTaskPayloadOptionalSchema = formularioTaskPayloadSchema.optional();

export const visitaTaskPayloadSchema = z.object({
  locationName: z.string().min(1, "Nombre de la ubicación es requerido"),
  address: z.string().optional(),
  lat: z.number().min(-90).max(90, "Latitud debe estar entre -90 y 90").optional(),
  lng: z.number().min(-180).max(180, "Longitud debe estar entre -180 y 180").optional(),
  scheduledAt: z.string().refine((date) => {
    if (!date) return true;
    // Accept datetime-local format (YYYY-MM-DDTHH:mm) or full ISO format (YYYY-MM-DDTHH:mm:ss.sssZ)
    const datetimeLocalRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
    const isoDatetimeRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
    return datetimeLocalRegex.test(date) || isoDatetimeRegex.test(date) || !isNaN(Date.parse(date));
  }, "Fecha debe ser formato válido (YYYY-MM-DDTHH:mm o ISO datetime)").optional(),
});

const visitaTaskPayloadOptionalSchema = visitaTaskPayloadSchema.optional();

// Task schema with discriminated union validation for security and type safety
const baseTaskSchema = z.object({
  title: z.string().min(1, "Título es requerido"),
  description: z.string().optional(),
  status: z.enum(["pendiente", "en_progreso", "completada"]).default("pendiente"),
  progress: z.number().min(0).max(100).default(0),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  dueDate: z.string().refine((date) => {
    if (!date) return true;
    // Accept datetime-local format (YYYY-MM-DDTHH:mm) or full ISO format (YYYY-MM-DDTHH:mm:ss.sssZ)
    const datetimeLocalRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
    const isoDatetimeRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
    return datetimeLocalRegex.test(date) || isoDatetimeRegex.test(date) || !isNaN(Date.parse(date));
  }, "Fecha debe ser formato válido (YYYY-MM-DDTHH:mm o ISO datetime)").optional().or(z.null()),
  assignedToUserId: z.string().optional().or(z.null()),
  clienteId: z.string().optional().or(z.null()), // Cliente asociado (opcional)
  clienteNombre: z.string().optional().or(z.null()), // Nombre del cliente (opcional)
});

// Discriminated union for strict type-based validation
export const insertTaskSchema = z.discriminatedUnion("type", [
  // Texto task - payload is optional
  baseTaskSchema.extend({
    type: z.literal("texto"),
    payload: textoTaskPayloadSchema,
  }),
  // Formulario task - requires specific payload
  baseTaskSchema.extend({
    type: z.literal("formulario"),
    payload: formularioTaskPayloadSchema, // Required for formulario type
  }),
  // Visita task - requires location payload
  baseTaskSchema.extend({
    type: z.literal("visita"),
    payload: visitaTaskPayloadSchema, // Required for visita type
  }),
]);

// SECURITY: Server-only schema that includes createdByUserId - NEVER expose this to frontend
export const serverInsertTaskSchema = baseTaskSchema.extend({
  createdByUserId: z.string().min(1, "Usuario creador es requerido"),
}).and(z.discriminatedUnion("type", [
  z.object({
    type: z.literal("texto"),
    payload: textoTaskPayloadSchema,
  }),
  z.object({
    type: z.literal("formulario"),
    payload: formularioTaskPayloadSchema,
  }),
  z.object({
    type: z.literal("visita"),
    payload: visitaTaskPayloadSchema,
  }),
]));

export const insertTaskAssignmentSchema = createInsertSchema(taskAssignments, {
  assigneeType: z.enum(["user", "segment"]),
  assigneeId: z.string().min(1, "Asignado es requerido"),
  status: z.enum(["pending", "in_progress", "completed", "declined"]).default("pending"),
}).omit({
  id: true,
  createdAt: true,
});

// TypeScript types - CRITICAL: Export all task-related types
export type Task = typeof tasks.$inferSelect;
export type InsertTask = typeof tasks.$inferInsert;
export type InsertTaskInput = z.infer<typeof insertTaskSchema>;
export type ServerInsertTaskInput = z.infer<typeof serverInsertTaskSchema>;
export type InsertTaskAssignmentInput = z.infer<typeof insertTaskAssignmentSchema>;
export type TextoTaskPayload = z.infer<typeof textoTaskPayloadSchema>;
export type FormularioTaskPayload = z.infer<typeof formularioTaskPayloadSchema>;
export type VisitaTaskPayload = z.infer<typeof visitaTaskPayloadSchema>;

// TaskPayload union type - CRITICAL export requested by architect
export type TaskPayload = TextoTaskPayload | FormularioTaskPayload | VisitaTaskPayload;

// Orders system - Tomador de Pedidos (Enhanced with Quote parity)
export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderNumber: varchar("order_number").notNull().unique(), // Auto-generated order number
  clientName: text("client_name").notNull(), // Client name (referencing clients.nokoen)
  clientId: varchar("client_id"), // Optional FK to clients.id for structured reference
  // Additional client fields for complete orders (parity with quotes)
  clientRut: varchar("client_rut"), // Client RUT for new clients
  clientEmail: varchar("client_email"), // Client email
  clientPhone: varchar("client_phone"), // Client phone
  clientAddress: text("client_address"), // Client address
  createdBy: varchar("created_by").notNull(), // FK to users.id - who created the order
  status: varchar("status").default("draft"), // draft, confirmed, processing, completed, cancelled
  priority: varchar("priority").default("medium"), // low, medium, high, urgent
  notes: text("notes"), // Additional notes about the order
  estimatedDeliveryDate: timestamp("estimated_delivery_date"), // Optional estimated delivery
  // Financial fields (parity with quotes)
  subtotal: numeric("subtotal", { precision: 15, scale: 2 }), // Subtotal before taxes
  discount: numeric("discount", { precision: 15, scale: 2 }).default("0"), // Discount amount
  taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).default("19"), // IVA rate (19% default)
  taxAmount: numeric("tax_amount", { precision: 15, scale: 2 }), // Calculated tax
  total: numeric("total", { precision: 15, scale: 2 }), // Final total
  totalAmount: numeric("total_amount", { precision: 15, scale: 2 }), // Legacy field for compatibility
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull(), // FK to orders.id
  type: varchar("type").notNull().default("standard"), // "standard" | "custom" (parity with quoteItems)
  // For standard products
  productCode: varchar("product_code"), // From price_list.codigo (enhanced)
  productName: text("product_name").notNull(), // Product name
  // For custom products (parity with quoteItems)
  customSku: varchar("custom_sku"), // Custom SKU
  costOfProduction: numeric("cost_of_production", { precision: 15, scale: 2 }), // Custom cost
  profitMargin: numeric("profit_margin", { precision: 5, scale: 2 }), // Custom profit %
  pricingMode: varchar("pricing_mode"), // "calculated" | "direct"
  // Common fields
  quantity: numeric("quantity", { precision: 10, scale: 2 }).notNull(),
  unitPrice: numeric("unit_price", { precision: 15, scale: 2 }).notNull(),
  totalPrice: numeric("total_price", { precision: 15, scale: 2 }).notNull(),
  notes: text("notes"), // Item-specific notes
  createdAt: timestamp("created_at").defaultNow(),
});

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;
export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = typeof orderItems.$inferInsert;

// Relations
export const ordersRelations = relations(orders, ({ many, one }) => ({
  items: many(orderItems),
  creator: one(users, {
    fields: [orders.createdBy],
    references: [users.id],
  }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
}));

// Enhanced schemas for validation (parity with quotes)
export const insertOrderSchema = createInsertSchema(orders, {
  clientName: z.string().min(1, "Nombre del cliente es requerido"),
  clientRut: z.string().optional(),
  clientEmail: z.string().email("Email inválido").optional().or(z.literal("")),
  clientPhone: z.string().optional(),
  clientAddress: z.string().optional(),
  status: z.enum(["draft", "confirmed", "processing", "completed", "cancelled"]).default("draft"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  notes: z.string().optional(),
  estimatedDeliveryDate: z.string().optional().or(z.null()),
}).omit({
  id: true,
  orderNumber: true, // Auto-generated
  createdAt: true,
  updatedAt: true,
  // Allow subtotal, taxAmount, total to be sent from frontend
});

export const insertOrderItemSchema = createInsertSchema(orderItems, {
  type: z.enum(["standard", "custom"]).default("standard"),
  productName: z.string().min(1, "Nombre del producto es requerido"),
  customSku: z.string().optional(),
  pricingMode: z.enum(["calculated", "direct"]).optional(),
  quantity: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
  unitPrice: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
  costOfProduction: z.union([z.string(), z.number()]).optional().transform((val) =>
    val === undefined || val === null ? undefined : (typeof val === 'string' ? val : val.toString())
  ),
  profitMargin: z.union([z.string(), z.number()]).optional().transform((val) =>
    val === undefined || val === null ? undefined : (typeof val === 'string' ? val : val.toString())
  ),
}).omit({
  id: true,
  createdAt: true,
  totalPrice: true, // Calculated
});

// Update schemas for PATCH operations
export const updateOrderSchema = insertOrderSchema.partial().omit({
  createdBy: true, // Cannot change creator
});

export const updateOrderItemSchema = insertOrderItemSchema.partial();

// Schema for adding individual items to existing orders
export const addOrderItemSchema = insertOrderItemSchema.extend({
  orderId: z.string().min(1, "ID del pedido es requerido"),
}).omit({
  totalPrice: true, // Calculated automatically
});

// Schema for updating individual items
export const updateOrderItemByIdSchema = updateOrderItemSchema.extend({
  id: z.string().min(1, "ID del item es requerido"),
});

// Schema for order totals recalculation
export const orderTotalsSchema = z.object({
  subtotal: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
  discount: z.union([z.string(), z.number()]).optional().transform((val) =>
    val === undefined || val === null ? "0" : (typeof val === 'string' ? val : val.toString())
  ),
  taxRate: z.union([z.string(), z.number()]).optional().transform((val) =>
    val === undefined || val === null ? "19" : (typeof val === 'string' ? val : val.toString())
  ),
  taxAmount: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
  total: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
});

// Types
export type InsertOrderInput = z.infer<typeof insertOrderSchema>;
export type InsertOrderItemInput = z.infer<typeof insertOrderItemSchema>;
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;
export type UpdateOrderItemInput = z.infer<typeof updateOrderItemSchema>;
export type AddOrderItemInput = z.infer<typeof addOrderItemSchema>;
export type UpdateOrderItemByIdInput = z.infer<typeof updateOrderItemByIdSchema>;
export type OrderTotalsInput = z.infer<typeof orderTotalsSchema>;

// Helper function to calculate order totals
export function calculateOrderTotals(
  items: { quantity: number; unitPrice: number }[],
  discountAmount: number = 0,
  taxRate: number = 19
): { subtotal: number; discount: number; taxAmount: number; total: number } {
  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const discountedAmount = subtotal - discountAmount;
  const taxAmount = discountedAmount * (taxRate / 100);
  const total = discountedAmount + taxAmount;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discount: Math.round(discountAmount * 100) / 100,
    taxAmount: Math.round(taxAmount * 100) / 100,
    total: Math.round(total * 100) / 100
  };
}


// Price List - Lista de Precios Comercial
export const priceList = pgTable("price_list", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  codigo: varchar("codigo").notNull().unique(), // Product code
  producto: text("producto").notNull(), // Product name
  unidad: varchar("unidad"), // Unit (1/4 de galón, etc.)
  lista: numeric("lista", { precision: 15, scale: 2 }), // List price
  desc10: numeric("desc10", { precision: 15, scale: 2 }), // 10% discount price
  desc10_5: numeric("desc10_5", { precision: 15, scale: 2 }), // 10%+5% discount price
  desc10_5_3: numeric("desc10_5_3", { precision: 15, scale: 2 }), // 10%+5%+3% discount price
  minimo: numeric("minimo", { precision: 15, scale: 2 }), // Minimum price
  canalDigital: numeric("canal_digital", { precision: 15, scale: 2 }), // Digital channel price
  esPersonalizado: varchar("es_personalizado").default("No"), // Is customized
  costoProduccion: numeric("costo_produccion", { precision: 15, scale: 2 }), // Production cost
  porcentajeUtilidad: numeric("porcentaje_utilidad", { precision: 10, scale: 2 }), // Profit percentage
  modoPrecio: varchar("modo_precio"), // Price mode
  cantidadProducto: numeric("cantidad_producto", { precision: 15, scale: 4 }), // Product quantity
  unidadMedida: varchar("unidad_medida"), // Unit of measure (m², lt, kg, etc.)
  consumoEstimado: numeric("consumo_estimado", { precision: 15, scale: 4 }), // Estimated consumption
  rendimiento: numeric("rendimiento", { precision: 15, scale: 4 }), // Yield/Performance
  costoUnidadMedida: numeric("costo_unidad_medida", { precision: 15, scale: 2 }), // Cost per unit of measure
  offerPrice: numeric("offer_price", { precision: 15, scale: 2 }), // Promotional/offer price (NULL = no offer)
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Segment Average Prices - Precios promedio por segmento (Ferretería/Construcción)
export const segmentAveragePrices = pgTable("segment_average_prices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  segmentCode: varchar("segment_code").notNull(), // 'FERRETERIAS' | 'CONSTRUCCION'
  codigo: varchar("codigo").notNull(), // Product code (KOPR)
  producto: text("producto"), // Product name context
  precioPromedio: numeric("precio_promedio", { precision: 15, scale: 2 }).notNull(),
  unidad: varchar("unidad"), // Unit context
  lastUpdated: timestamp("last_updated").defaultNow(),
  updatedBy: varchar("updated_by"),
}, (table) => ({
  uniqueSegmentProduct: unique("unique_segment_product").on(table.segmentCode, table.codigo),
}));

export type SegmentAveragePrice = typeof segmentAveragePrices.$inferSelect;
export type InsertSegmentAveragePrice = typeof segmentAveragePrices.$inferInsert;

// Product Content table - stores rich product information for the AI and product detail pages
export const productContent = pgTable("product_content", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  codigo: varchar("codigo").unique(), // KOPR, matches price_list.codigo (null for family-level entries)
  productFamily: varchar("product_family"), // Family name for shared technical sheets (inheritable)
  // Core content
  descripcion: text("descripcion"), // Long description of the product
  usos: text("usos"), // Applications and uses
  presentacion: text("presentacion"), // Available presentations/packaging
  rendimiento: text("rendimiento_texto"), // Theoretical yield
  // Technical application
  preparacionSuperficie: text("preparacion_superficie"), // Surface preparation
  modoAplicacion: text("modo_aplicacion"), // Application method
  tiempoSecado: text("tiempo_secado"), // Drying time
  dilucion: text("dilucion"), // Dilution instructions
  capas: text("capas"), // Number of coats
  // Safety & compliance
  observaciones: text("observaciones"), // Safety observations
  breveResena: text("breve_resena"), // Brief product description for catalog display
  // Multimedia
  youtubeUrl: varchar("youtube_url"), // YouTube video URL
  imagenDestacada: varchar("imagen_destacada"), // Featured image URL
  // File attachments (stored as JSON array: [{name, url, type, uploadedAt}])
  fichasTecnicas: jsonb("fichas_tecnicas").default([]), // Technical data sheets
  hojasSeguridad: jsonb("hojas_seguridad").default([]), // Safety data sheets
  fotosPromocionales: jsonb("fotos_promocionales").default([]), // Promotional images: [{name, url, uploadedAt}]
  preguntasFrecuentes: jsonb("preguntas_frecuentes").default([]), // FAQ: [{pregunta, respuesta}]
  // Metadata
  updatedBy: varchar("updated_by"),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export type ProductContent = typeof productContent.$inferSelect;
export type InsertProductContent = typeof productContent.$inferInsert;

// Product Questions table - tracks questions the AI couldn't fully resolve, per product
export const productQuestions = pgTable("product_questions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  codigo: varchar("codigo").notNull(), // Product code (KOPR)
  pregunta: text("pregunta").notNull(), // The question asked
  contexto: text("contexto"), // Context/extra details from the AI about why it lacked the answer
  resuelta: boolean("resuelta").default(false), // Whether admin has filled in the missing info
  resueltaAt: timestamp("resuelta_at"), // When it was resolved
  resueltaPor: varchar("resuelta_por"), // Who resolved it
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  codigoIdx: index("product_questions_codigo_idx").on(table.codigo),
}));

export type ProductQuestion = typeof productQuestions.$inferSelect;
export type InsertProductQuestion = typeof productQuestions.$inferInsert;



// Helper function for flexible value transformation
const flexibleTransform = (val: any): string | undefined => {
  // Handle null, undefined, empty strings, and common null representations
  if (val === undefined || val === null || val === '' ||
    (typeof val === 'string' && ['N/A', 'NULL', 'null', '-', '--', 'n/a'].includes(val.trim().toLowerCase()))) {
    return undefined;
  }

  // Convert to string and trim
  const stringVal = String(val).trim();

  // Return undefined for empty string after trim
  return stringVal === '' ? undefined : stringVal;
};

// Price List schemas with robust validation
export const insertPriceListSchema = createInsertSchema(priceList, {
  codigo: z.string().min(1, "Código es requerido"),
  producto: z.string().min(1, "Producto es requerido"),
  unidad: z.any().optional().transform(flexibleTransform),

  // Numeric fields with flexible parsing
  lista: z.any().optional().transform(flexibleTransform),
  desc10: z.any().optional().transform(flexibleTransform),
  desc10_5: z.any().optional().transform(flexibleTransform),
  desc10_5_3: z.any().optional().transform(flexibleTransform),
  minimo: z.any().optional().transform(flexibleTransform),
  canalDigital: z.any().optional().transform(flexibleTransform),

  // Special fields
  esPersonalizado: z.any().optional().transform((val) => {
    if (val === undefined || val === null || val === '') return "No";
    const stringVal = String(val).toLowerCase().trim();
    return ['si', 'sí', 'yes', 'true', '1'].includes(stringVal) ? "Si" : "No";
  }),

  // Cost and utility fields - more flexible
  costoProduccion: z.any().optional().transform(flexibleTransform),
  porcentajeUtilidad: z.any().optional().transform(flexibleTransform),
  modoPrecio: z.any().optional().transform(flexibleTransform),
  cantidadProducto: z.any().optional().transform(flexibleTransform),
  unidadMedida: z.any().optional().transform(flexibleTransform),
  consumoEstimado: z.any().optional().transform(flexibleTransform),
  rendimiento: z.any().optional().transform(flexibleTransform),
  costoUnidadMedida: z.any().optional().transform(flexibleTransform),
  offerPrice: z.any().optional().transform(flexibleTransform),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Validation schema for CSV import with detailed error reporting
export const csvPriceListRowSchema = z.object({
  codigo: z.string().min(1, "Código es requerido"),
  producto: z.string().min(1, "Producto es requerido"),
  unidad: z.string().optional(),
  lista: z.string().optional(),
  desc10: z.string().optional(),
  desc10_5: z.string().optional(),
  desc10_5_3: z.string().optional(),
  minimo: z.string().optional(),
  canalDigital: z.string().optional(),
  esPersonalizado: z.string().optional(),
  costoProduccion: z.string().optional(),
  porcentajeUtilidad: z.string().optional(),
  modoPrecio: z.string().optional(),
  cantidadProducto: z.string().optional(),
  unidadMedida: z.string().optional(),
  consumoEstimado: z.string().optional(),
  rendimiento: z.string().optional(),
  costoUnidadMedida: z.string().optional(),
}).passthrough(); // Allow extra fields that will be ignored

// Types
export type PriceList = typeof priceList.$inferSelect;
export type InsertPriceList = typeof priceList.$inferInsert;
export type InsertPriceListInput = z.infer<typeof insertPriceListSchema>;

// Price List Mix - Lista de Precios Mix (simplified, only SKU + price, rest from price_list JOIN)
export const priceListMix = pgTable("price_list_mix", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  codigo: varchar("codigo").notNull().unique(), // SKU - references price_list.codigo
  precio: numeric("precio", { precision: 15, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type PriceListMix = typeof priceListMix.$inferSelect;
export type InsertPriceListMix = typeof priceListMix.$inferInsert;

export const insertPriceListMixSchema = createInsertSchema(priceListMix, {
  codigo: z.string().min(1, "Código es requerido"),
  precio: z.any().optional().transform(flexibleTransform),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Price List Offers - Lista de Precios Ofertas
// Una fila = una oferta para un SKU. offer_type distingue ofertas regulares
// (precio absoluto) de ofertas de pallet (cantidad + % descuento o precio fijo total).
// Un mismo SKU puede tener una oferta regular Y una oferta pallet a la vez,
// por eso el unique es compuesto (codigo, offer_type).
// Para offer_type='pallet': debe haber unitsPerPallet + EXACTAMENTE UNO de:
//   - discountPct (descuento % sobre el precio de lista, calcula unidad y total)
//   - palletPrice (precio total fijo del pallet completo, calcula precio unitario)
export const priceListOffers = pgTable("price_list_offers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  codigo: varchar("codigo").notNull(),
  offerType: varchar("offer_type").notNull().default("regular"), // 'regular' | 'pallet'
  precio: numeric("precio", { precision: 15, scale: 2 }), // sólo para offer_type='regular'
  unitsPerPallet: integer("units_per_pallet"), // sólo para offer_type='pallet'
  discountPct: numeric("discount_pct", { precision: 5, scale: 2 }), // pallet, modo %: 0..100
  palletPrice: numeric("pallet_price", { precision: 15, scale: 2 }), // pallet, modo precio fijo: total del pallet en $
  paused: boolean("paused").default(false),
  allClients: boolean("all_clients").notNull().default(true), // true = aplica a todos; false = solo los listados en price_list_offer_clients
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueCodigoType: unique("price_list_offers_codigo_type_unique").on(table.codigo, table.offerType),
}));

export type PriceListOffers = typeof priceListOffers.$inferSelect;
export type InsertPriceListOffers = typeof priceListOffers.$inferInsert;

export const insertPriceListOffersSchema = createInsertSchema(priceListOffers, {
  codigo: z.string().min(1, "Código es requerido"),
  offerType: z.enum(["regular", "pallet"]).default("regular"),
  precio: z.any().optional().transform(flexibleTransform),
  unitsPerPallet: z.coerce.number().int().positive().optional().nullable(),
  discountPct: z.coerce.number().min(0).max(100).optional().nullable(),
  palletPrice: z.coerce.number().positive().optional().nullable(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Clientes específicos a los que aplica una oferta (cuando all_clients=false)
export const priceListOfferClients = pgTable("price_list_offer_clients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  offerId: varchar("offer_id").notNull().references(() => priceListOffers.id, { onDelete: "cascade" }),
  clientId: varchar("client_id").notNull().references(() => clients.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  uniqueOfferClient: unique().on(table.offerId, table.clientId),
}));

export type PriceListOfferClient = typeof priceListOfferClients.$inferSelect;
export type InsertPriceListOfferClient = typeof priceListOfferClients.$inferInsert;

// Custom Price Lists - Multiple price lists (LP02, LP03, LP04...) that can be assigned to clients
export const customPriceLists = pgTable("custom_price_lists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: varchar("code").notNull().unique(), // LP02, LP03, LP04, etc.
  name: varchar("name").notNull(), // "Lista Mix", "Lista VIP", etc.
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type CustomPriceList = typeof customPriceLists.$inferSelect;
export type InsertCustomPriceList = typeof customPriceLists.$inferInsert;

// Custom Price List Items - SKU + price per list
export const customPriceListItems = pgTable("custom_price_list_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  listCode: varchar("list_code").notNull(), // References custom_price_lists.code
  codigo: varchar("codigo").notNull(), // SKU - references price_list.codigo
  precio: numeric("precio", { precision: 15, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueListSku: unique().on(table.listCode, table.codigo),
}));

export type CustomPriceListItem = typeof customPriceListItems.$inferSelect;
export type InsertCustomPriceListItem = typeof customPriceListItems.$inferInsert;

export const insertCustomPriceListItemSchema = createInsertSchema(customPriceListItems, {
  listCode: z.string().min(1, "Código de lista es requerido"),
  codigo: z.string().min(1, "Código es requerido"),
  precio: z.any().optional().transform(flexibleTransform),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Quotes system - Constructor de Presupuesto
export const quotes = pgTable("quotes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  quoteNumber: varchar("quote_number").notNull().unique(), // Auto-generated quote number
  clientName: text("client_name").notNull(), // Client name
  clientId: varchar("client_id"), // Optional FK to clients.id
  // Obra a la que se cotiza. En Construcción una constructora pide por proyecto,
  // no "para la empresa": sin esto, tres cotizaciones del mismo cliente no se
  // podían distinguir. El nombre se guarda al lado del id para que la cotización
  // siga diciendo a qué obra era aunque la obra después se borre.
  obraId: varchar("obra_id"), // Optional FK to obras.id
  obraNombre: text("obra_nombre"),
  clientRut: varchar("client_rut"), // Client RUT for new clients
  clientEmail: varchar("client_email"), // Client email
  clientPhone: varchar("client_phone"), // Client phone
  clientAddress: text("client_address"), // Client address
  createdBy: varchar("created_by").notNull(), // FK to users.id
  status: varchar("status").default("draft"), // draft, sent, accepted, rejected, converted
  validUntil: timestamp("valid_until"), // Quote expiration
  subtotal: numeric("subtotal", { precision: 15, scale: 2 }), // Subtotal before taxes
  discount: numeric("discount", { precision: 15, scale: 2 }).default("0"), // Discount amount
  taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).default("19"), // IVA rate (19% default)
  taxAmount: numeric("tax_amount", { precision: 15, scale: 2 }), // Calculated tax
  total: numeric("total", { precision: 15, scale: 2 }), // Final total
  paymentCondition: varchar("payment_condition"), // Payment condition: transferencia, boton_pago, credito_30, credito_45, credito_60
  notes: text("notes"), // Additional notes
  // Metadata de envío a finanzas + recepción
  sentToFinanceAt: timestamp("sent_to_finance_at"), // Timestamp del envío de la cotización a finanzas
  ocNumber: varchar("oc_number"), // N° de orden de compra del cliente
  segment: varchar("segment"), // Segmento (MCT, FERRETERIAS, etc)
  paymentMethod: varchar("payment_method"), // Método de pago efectivo (Transferencia, Cheque, etc)
  scope: text("scope"), // Alcances/condiciones detalladas
  assignedSalespersonId: varchar("assigned_salesperson_id"), // Vendedor a cuyo nombre se envía
  // Recepción: tracking de ingreso al ERP
  erpEntered: boolean("erp_entered").default(false).notNull(),
  erpEnteredAt: timestamp("erp_entered_at"),
  erpEnteredById: varchar("erp_entered_by_id"),
  erpNotes: text("erp_notes"),
  // La nota de venta con que recepción ingresó el pedido a Random. Con la obra
  // de la cotización, es lo que deja vincular el documento a su obra sin adivinar.
  erpNvvNumber: varchar("erp_nvv_number", { length: 30 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const quoteItems = pgTable("quote_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  quoteId: varchar("quote_id").notNull(), // FK to quotes.id
  type: varchar("type").notNull(), // "standard" | "custom"
  // For standard products
  productCode: varchar("product_code"), // From price_list.codigo
  productName: text("product_name").notNull(), // Product name
  productUnit: varchar("product_unit"), // Unit from price list (e.g., UN, KG, LT)
  // For custom products
  customSku: varchar("custom_sku"), // Custom SKU
  costOfProduction: numeric("cost_of_production", { precision: 15, scale: 2 }), // Custom cost
  profitMargin: numeric("profit_margin", { precision: 5, scale: 2 }), // Custom profit %
  pricingMode: varchar("pricing_mode"), // "calculated" | "direct"
  // Common fields
  quantity: numeric("quantity", { precision: 10, scale: 2 }).notNull(),
  unitPrice: numeric("unit_price", { precision: 15, scale: 2 }).notNull(),
  totalPrice: numeric("total_price", { precision: 15, scale: 2 }).notNull(),
  notes: text("notes"), // Item-specific notes
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations for quotes
export const quotesRelations = relations(quotes, ({ many, one }) => ({
  items: many(quoteItems),
  creator: one(users, {
    fields: [quotes.createdBy],
    references: [users.id],
  }),
}));

export const quoteItemsRelations = relations(quoteItems, ({ one }) => ({
  quote: one(quotes, {
    fields: [quoteItems.quoteId],
    references: [quotes.id],
  }),
}));

// Quote schemas
export const insertQuoteSchema = createInsertSchema(quotes, {
  clientName: z.string().min(1, "Nombre del cliente es requerido"),
  clientRut: z.string().optional(),
  // El email no es obligatorio y uno mal escrito no impide guardar: el
  // tomador de pedidos avisa al vendedor y la cotización se guarda igual.
  clientEmail: z.string().trim().nullish(),
  clientPhone: z.string().optional(),
  clientAddress: z.string().optional(),
  status: z.enum(["draft", "sent", "accepted", "rejected", "converted"]).default("draft"),
  validUntil: z.string().optional().or(z.null()),
  paymentCondition: z.string().optional(),
  notes: z.string().optional(),
}).omit({
  id: true,
  quoteNumber: true, // Auto-generated
  createdAt: true,
  updatedAt: true,
  // Allow subtotal, taxAmount, total to be sent from frontend
});

export const insertQuoteItemSchema = createInsertSchema(quoteItems, {
  type: z.enum(["standard", "custom"]),
  productName: z.string().min(1, "Nombre del producto es requerido"),
  customSku: z.string().optional(),
  pricingMode: z.enum(["calculated", "direct"]).optional(),
  quantity: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
  unitPrice: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
  costOfProduction: z.union([z.string(), z.number()]).optional().transform((val) =>
    val === undefined || val === null ? undefined : (typeof val === 'string' ? val : val.toString())
  ),
  profitMargin: z.union([z.string(), z.number()]).optional().transform((val) =>
    val === undefined || val === null ? undefined : (typeof val === 'string' ? val : val.toString())
  ),
}).omit({
  id: true,
  createdAt: true,
  totalPrice: true, // Calculated
});

// Update schemas for Quote CRUD operations (enhance existing for consistency)
export const updateQuoteSchema = insertQuoteSchema.partial().omit({
  createdBy: true, // Cannot change creator
});

export const updateQuoteItemSchema = insertQuoteItemSchema.partial();

// Schema for adding individual items to existing quotes
export const addQuoteItemSchema = insertQuoteItemSchema.extend({
  quoteId: z.string().min(1, "ID de la cotización es requerido"),
});

// Schema for updating individual quote items
export const updateQuoteItemByIdSchema = updateQuoteItemSchema.extend({
  id: z.string().min(1, "ID del item es requerido"),
});

// Additional Quote types for consistency
export type UpdateQuoteInput = z.infer<typeof updateQuoteSchema>;
export type UpdateQuoteItemInput = z.infer<typeof updateQuoteItemSchema>;
export type AddQuoteItemInput = z.infer<typeof addQuoteItemSchema>;
export type UpdateQuoteItemByIdInput = z.infer<typeof updateQuoteItemByIdSchema>;

// Types
export type Quote = typeof quotes.$inferSelect;
export type InsertQuote = typeof quotes.$inferInsert;
export type QuoteItem = typeof quoteItems.$inferSelect;
export type InsertQuoteItem = typeof quoteItems.$inferInsert;
export type InsertQuoteInput = z.infer<typeof insertQuoteSchema>;
export type InsertQuoteItemInput = z.infer<typeof insertQuoteItemSchema>;

// eCommerce Categories - Categorías para organizar productos en la tienda
export const ecommerceCategories = pgTable("ecommerce_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombre: varchar("nombre").notNull().unique(), // Category name
  descripcion: text("descripcion"), // Category description
  activa: boolean("activa").default(true), // Is category active
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// eCommerce Product Groups - Grupos de productos para manejar variaciones
export const ecommerceProductGroups = pgTable("ecommerce_product_groups", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombre: varchar("nombre").notNull(), // Nombre del grupo (ej: "Anticorrosivo Estructural Galón")
  descripcion: text("descripcion"), // Descripción del grupo
  imagenPrincipal: varchar("imagen_principal"), // Imagen principal del grupo
  categoria: varchar("categoria"), // Categoría del grupo
  activo: boolean("activo").default(true), // Si el grupo aparece en la tienda
  orden: integer("orden").default(0), // Orden de visualización
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// eCommerce Products - Vinculación de productos de priceList con configuración ecommerce
export const ecommerceProducts = pgTable("ecommerce_products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  priceListId: varchar("price_list_id").notNull(), // FK to priceList.id
  groupId: varchar("group_id"), // FK to ecommerceProductGroups.id (null si no está agrupado)
  activo: boolean("activo").default(false), // Si aparece en la tienda
  categoria: varchar("categoria"), // Categoría asignada
  descripcion: text("descripcion"), // Descripción para la tienda
  imagenUrl: varchar("imagen_url"), // URL de imagen del producto
  precioEcommerce: numeric("precio_ecommerce", { precision: 15, scale: 2 }), // Precio específico para ecommerce
  variantLabel: varchar("variant_label"), // Etiqueta de variación (ej: "Color: Rojo")
  isMainVariant: boolean("is_main_variant").default(false), // Si es la variante principal del grupo
  orden: integer("orden").default(0), // Orden de visualización
  productFamily: varchar("product_family"), // Familia de producto sin color (ej: "ANTICORROSIVO ESTRUCTURAL")
  color: varchar("color"), // Color del producto (ej: "BLANCO", "GRIS")
  variantParentSku: varchar("variant_parent_sku"), // SKU padre del CSV (variant_parentSku) para agrupar variantes
  variantGenericDisplayName: varchar("variant_generic_display_name"), // Nombre genérico del grupo (variant_genericDisplayName)
  variantIndex: integer("variant_index").default(0), // Índice de la variante (variant_index del CSV)
  minUnit: integer("min_unit").default(1), // Cantidad mínima de pedido (constraints_minUnit del CSV)
  stepSize: integer("step_size").default(1), // Tamaño de salto de cantidad (constraints_stepSize del CSV)
  formatUnit: varchar("format_unit"), // Unidad de formato (packaging_unitName del CSV)
  tags: text("tags").default("[]"), // JSON array of tag names: ["Mejor Precio", "Rápida Rotación", "Pocas Unidades"]

  // Dimensions and Weight
  weight: numeric("weight", { precision: 10, scale: 2 }),
  weightUnit: varchar("weight_unit"),
  length: numeric("length", { precision: 10, scale: 2 }),
  lengthUnit: varchar("length_unit"),
  width: numeric("width", { precision: 10, scale: 2 }),
  widthUnit: varchar("width_unit"),
  height: numeric("height", { precision: 10, scale: 2 }),
  heightUnit: varchar("height_unit"),
  volume: numeric("volume", { precision: 10, scale: 2 }),
  volumeUnit: varchar("volume_unit"),

  // Packaging details
  packagingPackageName: varchar("packaging_package_name"),
  packagingPackageUnit: varchar("packaging_package_unit"),
  packagingAmountPerPackage: integer("packaging_amount_per_package"),
  packagingBoxName: varchar("packaging_box_name"),
  packagingBoxUnit: varchar("packaging_box_unit"),
  packagingAmountPerBox: integer("packaging_amount_per_box"),
  packagingPalletName: varchar("packaging_pallet_name"),
  packagingPalletUnit: varchar("packaging_pallet_unit"),
  packagingAmountPerPallet: integer("packaging_amount_per_pallet"),

  // ── Venta por pallet (configuración comercial, editable en admin) ──
  // packagingAmountPerPallet (arriba) = unidades por pallet, viene de SAP/Softland
  // pero también es editable manualmente desde el admin para overrides.
  palletEnabled: boolean("pallet_enabled").default(false), // Habilitar botón "Pallet completo" en tienda
  palletDiscountPct: numeric("pallet_discount_pct", { precision: 5, scale: 2 }), // 0..100; descuento aplicado al precio unitario al comprar pallet completo. REEMPLAZA cualquier oferta activa (no se suman).

  slug: varchar("slug"), // Slug único legible para URL pública /p/:slug (ej: "esmalte-copper-blanco-a3f2")
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Constraint único para un producto por priceList
  uniquePriceListProduct: unique("unique_price_list_product").on(table.priceListId),
}));

// ================================
// SHOPIFY-STYLE PRODUCT VARIANTS
// ================================

// Shopify Products - Producto principal (agrupa variantes)
export const shopifyProducts = pgTable("shopify_products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  parentSku: varchar("parent_sku").unique(), // SKU padre del CSV (variant_parentSku) - usado para agrupar variantes
  title: varchar("title").notNull(), // Nombre del producto (ej: "Esmalte al Agua Copper")
  description: text("description"), // Descripción detallada
  vendor: varchar("vendor").default("Pinturas Panoramica"), // Marca/Proveedor
  productType: varchar("product_type"), // Tipo de producto (ej: "Esmalte", "Pasta", "Textura")
  tags: text("tags").array(), // Tags para búsqueda/filtrado
  status: varchar("status").default("draft"), // draft, active, archived
  category: varchar("category"), // Categoría para navegación

  // SEO
  seoTitle: varchar("seo_title"),
  seoDescription: text("seo_description"),
  handle: varchar("handle").unique(), // URL slug (ej: "esmalte-agua-copper")

  // Images (JSON array of image objects)
  images: jsonb("images").default(sql`'[]'::jsonb`).$type<{
    id: string;
    url: string;
    alt: string;
    position: number;
  }[]>(),

  // Ordering
  sortOrder: integer("sort_order").default(0),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Shopify Product Options - Opciones del producto (Color, Formato, Tamaño)
export const shopifyProductOptions = pgTable("shopify_product_options", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => shopifyProducts.id, { onDelete: "cascade" }),
  name: varchar("name").notNull(), // Nombre de la opción (ej: "Color", "Formato")
  position: integer("position").default(1), // Orden de la opción (1, 2, 3)
  values: text("values").array().notNull(), // Valores posibles (ej: ["Blanco", "Negro", "Gris"])
  createdAt: timestamp("created_at").defaultNow(),
});

// Shopify Product Variants - Variantes individuales del producto
export const shopifyProductVariants = pgTable("shopify_product_variants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull().references(() => shopifyProducts.id, { onDelete: "cascade" }),

  // Identificación
  sku: varchar("sku").notNull().unique(), // Código único (ej: "PCA960CAFEMO2")
  barcode: varchar("barcode"), // Código de barras opcional

  // Opciones de la variante (máximo 3 opciones como Shopify)
  option1: varchar("option1"), // Valor de opción 1 (ej: "Blanco")
  option2: varchar("option2"), // Valor de opción 2 (ej: "Galón")
  option3: varchar("option3"), // Valor de opción 3

  // Precios
  price: numeric("price", { precision: 15, scale: 2 }).notNull(), // Precio de venta
  compareAtPrice: numeric("compare_at_price", { precision: 15, scale: 2 }), // Precio tachado (antes)
  costPrice: numeric("cost_price", { precision: 15, scale: 2 }), // Costo para reportes

  // Inventario
  inventoryQuantity: integer("inventory_quantity").default(0),
  inventoryPolicy: varchar("inventory_policy").default("deny"), // deny, continue

  // Peso y dimensiones para envío
  weight: numeric("weight", { precision: 10, scale: 2 }),
  weightUnit: varchar("weight_unit").default("kg"),

  // Imagen específica de la variante
  imageUrl: varchar("image_url"),

  // Packaging info from CSV
  packagingUnit: varchar("packaging_unit"), // GL, BD4, 1/4, etc.
  packagingUnitName: varchar("packaging_unit_name"), // "Galón", "Balde 4 Galones", etc.
  amountPerPackage: integer("amount_per_package"),

  // Estado
  available: boolean("available").default(true),
  position: integer("position").default(1), // Orden de la variante

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  productVariantIndex: index("shopify_product_variant_idx").on(table.productId),
  skuIndex: index("shopify_variant_sku_idx").on(table.sku),
}));

// Schemas for Shopify Products
export const insertShopifyProductSchema = createInsertSchema(shopifyProducts, {
  title: z.string().min(1, "Título del producto es requerido"),
  description: z.string().optional(),
  vendor: z.string().optional(),
  productType: z.string().optional(),
  tags: z.array(z.string()).optional(),
  status: z.enum(["draft", "active", "archived"]).optional(),
  category: z.string().optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  handle: z.string().optional(),
  sortOrder: z.number().optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateShopifyProductSchema = insertShopifyProductSchema.partial();

// Schemas for Shopify Product Options
export const insertShopifyProductOptionSchema = createInsertSchema(shopifyProductOptions, {
  productId: z.string().min(1, "ID de producto es requerido"),
  name: z.string().min(1, "Nombre de opción es requerido"),
  position: z.number().optional(),
  values: z.array(z.string()).min(1, "Debe tener al menos un valor"),
}).omit({
  id: true,
  createdAt: true,
});

// Schemas for Shopify Product Variants
export const insertShopifyProductVariantSchema = createInsertSchema(shopifyProductVariants, {
  productId: z.string().min(1, "ID de producto es requerido"),
  sku: z.string().min(1, "SKU es requerido"),
  barcode: z.string().optional(),
  option1: z.string().optional(),
  option2: z.string().optional(),
  option3: z.string().optional(),
  price: z.number().min(0, "Precio debe ser positivo"),
  compareAtPrice: z.number().optional(),
  costPrice: z.number().optional(),
  inventoryQuantity: z.number().optional(),
  inventoryPolicy: z.enum(["deny", "continue"]).optional(),
  weight: z.number().optional(),
  weightUnit: z.string().optional(),
  imageUrl: z.string().url("URL de imagen inválida").optional().or(z.literal("")),
  packagingUnit: z.string().optional(),
  packagingUnitName: z.string().optional(),
  amountPerPackage: z.number().optional(),
  available: z.boolean().optional(),
  position: z.number().optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateShopifyProductVariantSchema = insertShopifyProductVariantSchema.partial();

// Types for Shopify-style products
export type ShopifyProduct = typeof shopifyProducts.$inferSelect;
export type InsertShopifyProduct = typeof shopifyProducts.$inferInsert;
export type ShopifyProductOption = typeof shopifyProductOptions.$inferSelect;
export type InsertShopifyProductOption = typeof shopifyProductOptions.$inferInsert;
export type ShopifyProductVariant = typeof shopifyProductVariants.$inferSelect;
export type InsertShopifyProductVariant = typeof shopifyProductVariants.$inferInsert;

export type InsertShopifyProductInput = z.infer<typeof insertShopifyProductSchema>;
export type UpdateShopifyProductInput = z.infer<typeof updateShopifyProductSchema>;
export type InsertShopifyProductOptionInput = z.infer<typeof insertShopifyProductOptionSchema>;
export type InsertShopifyProductVariantInput = z.infer<typeof insertShopifyProductVariantSchema>;
export type UpdateShopifyProductVariantInput = z.infer<typeof updateShopifyProductVariantSchema>;

// Extended type with variants included
export interface ShopifyProductWithVariants extends ShopifyProduct {
  options: ShopifyProductOption[];
  variants: ShopifyProductVariant[];
}

// Schemas for eCommerce Categories
export const insertEcommerceCategorySchema = createInsertSchema(ecommerceCategories, {
  nombre: z.string().min(1, "Nombre de categoría es requerido"),
  descripcion: z.string().optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Schemas for eCommerce Product Groups
export const insertEcommerceProductGroupSchema = createInsertSchema(ecommerceProductGroups, {
  nombre: z.string().min(1, "Nombre del grupo es requerido"),
  descripcion: z.string().optional(),
  imagenPrincipal: z.string().optional(),
  categoria: z.string().optional(),
  activo: z.boolean().optional(),
  orden: z.number().optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateEcommerceProductGroupSchema = insertEcommerceProductGroupSchema.partial();

// Schemas for eCommerce Products  
export const insertEcommerceProductSchema = createInsertSchema(ecommerceProducts, {
  priceListId: z.string().min(1, "ID de producto de lista de precios es requerido"),
  groupId: z.string().optional(),
  categoria: z.string().optional(),
  descripcion: z.string().optional(),
  imagenUrl: z.string().url("URL de imagen inválida").optional().or(z.literal("")),
  variantLabel: z.string().optional(),
  isMainVariant: z.boolean().optional(),
  productFamily: z.string().optional(),
  color: z.string().optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type EcommerceCategory = typeof ecommerceCategories.$inferSelect;
export type InsertEcommerceCategory = typeof ecommerceCategories.$inferInsert;
export type InsertEcommerceCategoryInput = z.infer<typeof insertEcommerceCategorySchema>;

export type EcommerceProductGroup = typeof ecommerceProductGroups.$inferSelect;
export type InsertEcommerceProductGroup = typeof ecommerceProductGroups.$inferInsert;
export type InsertEcommerceProductGroupInput = z.infer<typeof insertEcommerceProductGroupSchema>;
export type UpdateEcommerceProductGroupInput = z.infer<typeof updateEcommerceProductGroupSchema>;

export type EcommerceProduct = typeof ecommerceProducts.$inferSelect;
export type InsertEcommerceProduct = typeof ecommerceProducts.$inferInsert;
export type InsertEcommerceProductInput = z.infer<typeof insertEcommerceProductSchema>;

// Store Configuration - Configuración general de la tienda
export const storeConfig = pgTable("store_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  siteName: varchar("site_name").default("Pinturas Panoramica"),
  logoUrl: varchar("logo_url"), // URL del logo principal
  faviconUrl: varchar("favicon_url"), // Favicon
  primaryColor: varchar("primary_color").default("#FF6B35"), // Color naranja principal
  secondaryColor: varchar("secondary_color").default("#2C3E50"), // Color secundario
  headerSearchPlaceholder: varchar("header_search_placeholder").default("Buscar productos..."),
  contactInfo: jsonb("contact_info").$type<{
    phone?: string;
    email?: string;
    address?: string;
    whatsapp?: string;
  }>(), // Información de contacto
  socialMedia: jsonb("social_media").$type<{
    facebook?: string;
    instagram?: string;
    twitter?: string;
  }>(), // Redes sociales
  seoSettings: jsonb("seo_settings").$type<{
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string[];
  }>(), // Configuración SEO
  adSettings: jsonb("ad_settings").$type<{
    desktopFrequency?: number;
    mobileFrequency?: number;
    desktopHeight?: number;
    mobileHeight?: number;
  }>(), // Configuración de frecuencia y altura de banners publicitarios
  trackingSettings: jsonb("tracking_settings").$type<{
    enabled?: boolean;
    googleTagId?: string; // G-XXXXXXXX (GA4)
    googleAdsId?: string; // AW-XXXXXXXX
    googleAdsConversions?: {
      viewItem?: string; // label para view_item
      addToCart?: string;
      beginCheckout?: string;
      purchase?: string;
    };
    metaPixelId?: string; // Facebook / Meta Pixel ID
  }>(), // Códigos de tracking para catálogo público (solo admin)
  checkoutSettings: jsonb("checkout_settings").$type<{
    shippingDiscountPercentage?: number;
    shippingDiscountMinAmount?: number; // Monto mínimo (neto) para aplicar el descuento de envío
  }>(), // Configuraciones del checkout y envíos
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Store Banners - Banners administrables para la tienda
export const storeBanners = pgTable("store_banners", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  titulo: varchar("titulo").notNull(), // Ej: "OFERTA DEL MES"
  subtitulo: varchar("subtitulo"), // Ej: "STAIN"
  descripcion: text("descripcion"), // Ej: "IMPERMEANTE DE MADERA"
  imagenDesktop: varchar("imagen_desktop").notNull(), // Imagen para escritorio
  imagenMobile: varchar("imagen_mobile"), // Imagen específica para móvil
  colorFondo: varchar("color_fondo").default("#FF6B35"), // Color de fondo del banner
  colorTexto: varchar("color_texto").default("#FFFFFF"), // Color del texto
  linkUrl: varchar("link_url"), // URL de destino del banner
  orden: integer("orden").default(0), // Orden de visualización
  activo: boolean("activo").default(true), // Si el banner está activo
  tipoVisualizacion: varchar("tipo_visualizacion").default("hero"), // hero, secundario, lateral
  fechaInicio: timestamp("fecha_inicio"), // Fecha de inicio (opcional)
  fechaFin: timestamp("fecha_fin"), // Fecha de fin (opcional)
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Product Images - Múltiples imágenes por producto
export const productImages = pgTable("product_images", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ecommerceProductId: varchar("ecommerce_product_id").notNull(), // FK to ecommerceProducts.id
  imageUrl: varchar("image_url").notNull(), // URL de la imagen
  altText: varchar("alt_text"), // Texto alternativo
  orden: integer("orden").default(0), // Orden de visualización (0 = principal, 1 = segunda, etc.)
  tipoImagen: varchar("tipo_imagen").default("producto"), // producto, detalle, ambiente, etc.
  activa: boolean("activa").default(true), // Si la imagen está activa
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Índice para búsquedas rápidas por producto
  productImageIndex: index("product_image_idx").on(table.ecommerceProductId, table.orden),
}));

// Store Categories - Categorías específicas para la navegación de la tienda
export const storeNavigation = pgTable("store_navigation", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombre: varchar("nombre").notNull(), // Nombre del menú
  slug: varchar("slug").notNull().unique(), // URL amigable
  icono: varchar("icono"), // Ícono opcional
  descripcion: text("descripcion"), // Descripción
  parentId: varchar("parent_id"), // Para submenús
  orden: integer("orden").default(0), // Orden en el menú
  activo: boolean("activo").default(true), // Si aparece en navegación
  linkExterno: varchar("link_externo"), // Para enlaces externos
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ================================
// ECOMMERCE COUPONS TABLE
// ================================
export const ecommerceCoupons = pgTable("ecommerce_coupons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: varchar("code").notNull().unique(),
  description: varchar("description"),
  discountType: varchar("discount_type").notNull().$type<'percentage' | 'fixed' | 'free_shipping'>(),
  discountValue: numeric("discount_value", { precision: 10, scale: 2 }).notNull().default('0'),
  appliesTo: varchar("applies_to").notNull().default('cart').$type<'cart' | 'product'>(),
  productSku: varchar("product_sku"),
  minOrderAmount: numeric("min_order_amount", { precision: 10, scale: 2 }).default('0'),
  maxUses: integer("max_uses"),
  timesUsed: integer("times_used").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertEcommerceCouponSchema = createInsertSchema(ecommerceCoupons, {
  code: z.string().min(1, "Código del cupón es requerido"),
  description: z.string().optional().nullable(),
  discountType: z.enum(['percentage', 'fixed', 'free_shipping']),
  discountValue: z.union([z.number().min(0), z.string()]),
  appliesTo: z.enum(['cart', 'product']),
  productSku: z.string().optional().nullable(),
  minOrderAmount: z.union([z.number().min(0), z.string()]).optional().nullable(),
  maxUses: z.number().int().positive().optional().nullable(),
  isActive: z.boolean().optional(),
  expiresAt: z.any().optional().nullable(),
}).omit({ id: true, createdAt: true, updatedAt: true, timesUsed: true });

export const updateEcommerceCouponSchema = insertEcommerceCouponSchema.partial();

export type EcommerceCoupon = typeof ecommerceCoupons.$inferSelect;
export type InsertEcommerceCoupon = z.infer<typeof insertEcommerceCouponSchema>;
export type UpdateEcommerceCoupon = z.infer<typeof updateEcommerceCouponSchema>;

// Schemas for Store Config
export const insertStoreConfigSchema = createInsertSchema(storeConfig, {
  siteName: z.string().min(1, "Nombre del sitio es requerido"),
  logoUrl: z.string().url("URL del logo inválida").optional().or(z.literal("")),
  faviconUrl: z.string().url("URL del favicon inválida").optional().or(z.literal("")),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Schemas for Store Banners
export const insertStoreBannerSchema = createInsertSchema(storeBanners, {
  titulo: z.string().min(1, "Título del banner es requerido"),
  imagenDesktop: z.string().url("URL de imagen de escritorio inválida"),
  imagenMobile: z.string().url("URL de imagen móvil inválida").optional().or(z.literal("")),
  linkUrl: z.string().url("URL de destino inválida").optional().or(z.literal("")),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Schemas for Product Images
export const insertProductImageSchema = createInsertSchema(productImages, {
  ecommerceProductId: z.string().min(1, "ID de producto es requerido"),
  imageUrl: z.string().url("URL de imagen inválida"),
  altText: z.string().optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Schemas for Store Navigation
export const insertStoreNavigationSchema = createInsertSchema(storeNavigation, {
  nombre: z.string().min(1, "Nombre del menú es requerido"),
  slug: z.string().min(1, "Slug es requerido"),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type StoreConfig = typeof storeConfig.$inferSelect;
export type InsertStoreConfig = typeof storeConfig.$inferInsert;
export type StoreBanner = typeof storeBanners.$inferSelect;
export type InsertStoreBanner = typeof storeBanners.$inferInsert;
export type ProductImage = typeof productImages.$inferSelect;
export type InsertProductImage = typeof productImages.$inferInsert;
export type StoreNavigation = typeof storeNavigation.$inferSelect;
export type InsertStoreNavigation = typeof storeNavigation.$inferInsert;

export type InsertStoreConfigInput = z.infer<typeof insertStoreConfigSchema>;
export type InsertStoreBannerInput = z.infer<typeof insertStoreBannerSchema>;
export type InsertProductImageInput = z.infer<typeof insertProductImageSchema>;
export type InsertStoreNavigationInput = z.infer<typeof insertStoreNavigationSchema>;

// ================================
// CART DATA MODEL & TYPES
// ================================

// Cart item interface - represents a product with selections in the cart
export interface CartItem {
  // Product identification
  id: string; // Unique cart item ID (allows same product with different variations)
  productId: string; // Product ID from products table
  productCode: string; // KOPR code from products table
  productName: string; // Product name
  productSlug?: string; // For product page navigation

  // Product variations/selections
  selectedPackaging?: string; // E.g., "Galón", "Balde 4 Galones", "1/4"
  selectedColor?: string; // E.g., "BLANCO", "NEGRO", etc.
  selectedFinish?: string; // E.g., "Mate", "Satinado", etc.
  unit: string; // Base unit from ud02pr (GL, BD4, 1/4, etc.)

  // Pricing and quantity
  unitPrice: number; // Price per unit in CLP (effective price: offer or list-with-convenio)
  originalPrice?: number; // Original list price before offer/convenio (for strikethrough display)
  quantity: number; // Selected quantity (must follow validation rules)
  subtotal: number; // unitPrice * quantity (calculated)

  // Price-source metadata (for UI differentiation between offer vs convenio discount)
  isOffer?: boolean;      // True if unitPrice comes from a promotional offer (no convenio applied)
  convenioPct?: number;   // If >0, unitPrice has a branch "convenio" discount of this % applied

  // Coupon discount distribution (populated when cart-level coupons are applied)
  discountAmount?: number;           // Total discount amount distributed to this item
  unitPriceAfterDiscount?: number;   // Unit price after proportional discount
  subtotalAfterDiscount?: number;    // subtotal - discountAmount

  // Product information for display
  imageUrl?: string; // Primary product image
  category?: string; // Product category

  // Pallet purchase metadata (Opción B: línea normal con qty=N y unitPrice ya rebajado)
  // Cuando isPalletPurchase=true:
  //   - quantity = unidades por pallet (ej 144 galones)
  //   - unitPrice = listPrice × (1 − palletDiscountPct/100)  ← ya pre-rebajado
  //   - originalPrice = listPrice  ← para mostrar tachado
  // El descuento por pallet REEMPLAZA cualquier oferta activa (no se suman).
  isPalletPurchase?: boolean;     // True si la línea fue agregada vía botón "Pallet completo"
  palletDiscountPct?: number;     // 0..100; descuento aplicado (sólo para UI/badge)

  // Color personalizado ya cotizado (ver tabla custom_color_variants).
  // La línea entra al carrito desde el enlace del correo o desde los pendientes
  // del cliente logueado, nunca eligiendo una variante del catálogo público.
  // unitPrice es el precio que fijó el equipo comercial y no se recalcula.
  isCustomColor?: boolean;
  customColorToken?: string;   // Token de la variante; viaja al pedido para trazar el origen
  customColorCode?: string;    // Código del color pedido (ej "SW 7008")
  customColorBrand?: string;   // Marca de la carta de color (ej "Sherwin Williams")
  customColorHex?: string;     // Hex aproximado, para el swatch en la UI
  customColorNotes?: string;   // Notas que dejó el cliente al pedirlo

  // Metadata
  addedAt: string; // ISO timestamp when added to cart
  updatedAt: string; // ISO timestamp when last modified

  // Validation metadata
  minQuantity: number; // Minimum quantity based on unit type
  quantityStep: number; // Step increment (1 for BD, 4 for GL, 6 for 1/4)
}

// Cart state interface
export interface CartState {
  items: CartItem[];

  // Calculated totals
  subtotal: number; // Sum of all item subtotals
  taxAmount: number; // IVA (19% in Chile)
  discountAmount: number; // Total discount amount
  total: number; // Final total (subtotal + tax - discount)

  // Cart metrics
  itemCount: number; // Total number of different items
  unitCount: number; // Total number of units (sum of all quantities)

  // Applied discounts/coupons
  appliedCoupons: Array<{
    code: string;
    discount: number; // Discount value (percentage number or CLP amount; 0 for free_shipping)
    type: 'percentage' | 'fixed' | 'free_shipping'; // Discount type
    description?: string;
    appliesTo?: 'cart' | 'product'; // Optional for backward compat
    productSku?: string; // Only when appliesTo === 'product'
  }>;

  // Metadata
  lastUpdated: string; // ISO timestamp
  sessionId?: string; // For guest cart tracking
  version: string; // Schema version for future migrations
}

// Cart action types
export type CartAction =
  | { type: 'ADD_ITEM'; payload: Omit<CartItem, 'id' | 'subtotal' | 'addedAt' | 'updatedAt'> }
  | { type: 'REMOVE_ITEM'; payload: { id: string } }
  | { type: 'UPDATE_QUANTITY'; payload: { id: string; quantity: number } }
  | { type: 'UPDATE_ITEM'; payload: { id: string; updates: Partial<CartItem> } }
  | { type: 'CLEAR_CART' }
  | { type: 'APPLY_COUPON'; payload: { code: string; discount: number; type: 'percentage' | 'fixed' | 'free_shipping'; description?: string; appliesTo?: 'cart' | 'product'; productSku?: string } }
  | { type: 'REMOVE_COUPON'; payload: { code: string } }
  | { type: 'LOAD_CART'; payload: CartState }
  | { type: 'CALCULATE_TOTALS' };

// Quantity validation rules based on unit types
export interface QuantityRules {
  unit: string; // Unit identifier (GL, BD4, BD5, 1/4, etc.)
  minQuantity: number; // Minimum order quantity
  stepQuantity: number; // Increment step (1, 4, 6, etc.)
  displayName: string; // Human readable unit name
  description: string; // Help text for quantity rules
}

// Cart configuration constants
export const CART_CONFIG = {
  TAX_RATE: 0.19, // Chilean IVA rate (19%)
  CURRENCY: 'CLP',
  CURRENCY_SYMBOL: '$',
  MAX_ITEMS: 50, // Maximum number of different items in cart
  MAX_QUANTITY_PER_ITEM: 99999,

  // Quantity rules by unit type (venta por bulto). Con VENTA_POR_UNIDAD activo
  // (shared/venta-por-unidad.ts) no se aplican: todo se vende desde 1 y de a 1.
  QUANTITY_RULES: {
    // Baldes - individual units
    BD4: { minQuantity: 1, stepQuantity: 1, displayName: 'Balde 4 Galones', description: 'Mínimo 1 unidad' },
    BD5: { minQuantity: 1, stepQuantity: 1, displayName: 'Balde 5 Galones', description: 'Mínimo 1 unidad' },

    // Galones - multiples of 4
    GL: { minQuantity: 4, stepQuantity: 4, displayName: 'Galón', description: 'Mínimo 4 galones' },
    GAL: { minQuantity: 4, stepQuantity: 4, displayName: 'Galón', description: 'Mínimo 4 galones' },

    // Cuartos - multiples of 6
    '1/4': { minQuantity: 6, stepQuantity: 6, displayName: '1/4 Galón', description: 'Mínimo 6 unidades' },
    'CUARTO': { minQuantity: 6, stepQuantity: 6, displayName: '1/4 Galón', description: 'Mínimo 6 unidades' },

    // Default for other units
    DEFAULT: { minQuantity: 1, stepQuantity: 1, displayName: 'Unidad', description: 'Mínimo 1 unidad' }
  } as const
} as const;

// Helper functions for cart calculations
export interface CartCalculations {
  calculateItemSubtotal: (unitPrice: number, quantity: number) => number;
  calculateCartSubtotal: (items: CartItem[]) => number;
  calculateTax: (subtotal: number, taxRate?: number) => number;
  calculateDiscount: (subtotal: number, coupons: CartState['appliedCoupons']) => number;
  calculateTotal: (subtotal: number, taxAmount: number, discountAmount: number) => number;
  validateQuantity: (quantity: number, unit: string) => { isValid: boolean; validQuantity: number; minQuantity: number; stepQuantity: number };
  generateCartItemId: (productId: string, variations?: Record<string, string>) => string;
}

// Zod schemas for cart validation
export const cartItemSchema = z.object({
  id: z.string(),
  productId: z.string(),
  productCode: z.string(),
  productName: z.string(),
  productSlug: z.string().optional(),
  selectedPackaging: z.string().optional(),
  selectedColor: z.string().optional(),
  selectedFinish: z.string().optional(),
  unit: z.string(),
  unitPrice: z.number().min(0),
  originalPrice: z.number().min(0).optional(),
  quantity: z.number().int().min(1),
  subtotal: z.number().min(0),
  isOffer: z.boolean().optional(),
  convenioPct: z.number().min(0).max(100).optional(),
  discountAmount: z.number().min(0).optional(),
  unitPriceAfterDiscount: z.number().min(0).optional(),
  subtotalAfterDiscount: z.number().min(0).optional(),
  imageUrl: z.string().optional(),
  category: z.string().optional(),
  isPalletPurchase: z.boolean().optional(),
  palletDiscountPct: z.number().min(0).max(100).optional(),
  // Color personalizado — sin estos campos acá, zod los descarta al releer el
  // carrito desde localStorage y la línea pierde el swatch, el código y el token.
  isCustomColor: z.boolean().optional(),
  customColorToken: z.string().optional(),
  customColorCode: z.string().optional(),
  customColorBrand: z.string().optional(),
  customColorHex: z.string().optional(),
  customColorNotes: z.string().optional(),
  addedAt: z.string(),
  updatedAt: z.string(),
  minQuantity: z.number().int().min(1),
  quantityStep: z.number().int().min(1),
});

export const cartStateSchema = z.object({
  items: z.array(cartItemSchema),
  subtotal: z.number().min(0),
  taxAmount: z.number().min(0),
  discountAmount: z.number().min(0),
  total: z.number().min(0),
  itemCount: z.number().int().min(0),
  unitCount: z.number().int().min(0),
  appliedCoupons: z.array(z.object({
    code: z.string(),
    discount: z.number().min(0),
    type: z.enum(['percentage', 'fixed', 'free_shipping']),
    description: z.string().optional(),
    appliesTo: z.enum(['cart', 'product']).optional(),
    productSku: z.string().optional(),
  })),
  lastUpdated: z.string(),
  sessionId: z.string().optional(),
  version: z.string().default('1.0.0'),
});

// Export cart types for TypeScript inference
export type CartItemType = z.infer<typeof cartItemSchema>;
export type CartStateType = z.infer<typeof cartStateSchema>;

// ==============================================
// ⚠️ DEPRECATED: NVV (Notas de Ventas Pendientes) Table
// ==============================================
// 
// ⛔ DO NOT USE - This table and associated schemas are DEPRECATED as of December 2025
// 
// The NVV system now uses ETL-based data from the following tables:
//   - nvv.fact_nvv (main NVV data from ETL - USE THIS)
//   - nvv.stg_* (staging tables for ETL)
//   - nvv.nvv_sync_log (ETL execution logs)
//   - nvv.nvv_sync_changes (change tracking)
//
// This legacy table was used for manual CSV imports but has been replaced by
// automated ETL from SQL Server (MAEEDDO, MAEDDDO, etc. tables).
//
// The following are kept for backward compatibility but should NOT be used:
//   - nvvPendingSales table
//   - insertNvvPendingSalesSchema
//   - nvvCsvImportSchema
//   - nvvImportResultSchema
//
// See: server/etl-nvv.ts for the current ETL implementation
// See: server/storage.ts getNvvDashboardData() for current data access pattern
// ==============================================

/**
 * @deprecated Use nvv.fact_nvv from ETL instead. This table is no longer actively used.
 * Kept for backward compatibility only. Do not add new code that references this table.
 */
export const nvvPendingSales = pgTable("nvv_pending_sales", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // ALL NVV CSV COLUMNS WITH EXACT NAMES - For easy linking with other systems
  IDMAEEDO: numeric("IDMAEEDO", { precision: 15, scale: 2 }),
  TIDO: varchar("TIDO"),
  NUDO: varchar("NUDO"),
  ENDO: varchar("ENDO"),
  SUENDO: varchar("SUENDO"),
  SUDO: varchar("SUDO"),
  FEEMDO: date("FEEMDO"),
  FEER: date("FEER"),
  MODO: varchar("MODO"),
  TIMODO: varchar("TIMODO"),
  TIDEVE: varchar("TIDEVE"),
  TIDEVEFE: date("TIDEVEFE"),
  TIDEVEHO: varchar("TIDEVEHO"),
  PPPRNE: numeric("PPPRNE", { precision: 15, scale: 2 }),
  TAMOPPPR: numeric("TAMOPPPR", { precision: 15, scale: 2 }),
  VANELI: numeric("VANELI", { precision: 15, scale: 2 }),
  FEEMLI: date("FEEMLI"),
  KOFULIDO: varchar("KOFULIDO"), // Vendedor
  LILG: varchar("LILG"),
  PRCT: varchar("PRCT"),
  NULIDO: varchar("NULIDO"),
  FEERLI: date("FEERLI"), // Fecha compromiso - CAMPO PRINCIPAL
  SULIDO: varchar("SULIDO"),
  BOSULIDO: varchar("BOSULIDO"),
  LUVTLIDO: integer("LUVTLIDO"),
  KOPRCT: varchar("KOPRCT"), // Código producto/SKU
  UD01PR: varchar("UD01PR"),
  NOKOZO: varchar("NOKOZO"),
  IDMAEDDO: numeric("IDMAEDDO", { precision: 15, scale: 2 }),
  NUSEPR: varchar("NUSEPR"),
  CAPRCO1: numeric("CAPRCO1", { precision: 10, scale: 2 }),
  CAPRAD1: numeric("CAPRAD1", { precision: 10, scale: 2 }),
  CAPREX1: numeric("CAPREX1", { precision: 10, scale: 2 }),
  UD02PR: varchar("UD02PR"),
  CAPRCO2: numeric("CAPRCO2", { precision: 10, scale: 2 }), // Cantidad confirmada
  CAPRAD2: numeric("CAPRAD2", { precision: 10, scale: 2 }),
  CAPREX2: numeric("CAPREX2", { precision: 10, scale: 2 }), // Cantidad requerida
  OCDO: varchar("OCDO"),
  OBDO: varchar("OBDO"),
  NOKOEN: varchar("NOKOEN"), // Nombre cliente
  ZOEN: varchar("ZOEN"),
  DIEN: varchar("DIEN"),
  COMUNA: varchar("COMUNA"), // Comuna
  TIPR: varchar("TIPR"),
  NOKOPR: text("NOKOPR"), // Nombre producto
  PFPR: varchar("PFPR"),
  FMPR: varchar("FMPR"),
  RUPR: varchar("RUPR"),
  MRPR: varchar("MRPR"),
  STFI1: numeric("STFI1", { precision: 10, scale: 2 }),
  STFI2: numeric("STFI2", { precision: 10, scale: 2 }),
  PRRG: varchar("PRRG"),
  KOPRTE: varchar("KOPRTE"),
  ENDOFI: varchar("ENDOFI"),
  UBICACION: varchar("UBICACION"),
  OBSERVA: text("OBSERVA"), // Observaciones

  // Calculated fields as requested
  cantidadPendiente: numeric("cantidad_pendiente", { precision: 10, scale: 2 }), // CAPRCO2 - CAPREX2
  totalPendiente: numeric("total_pendiente", { precision: 15, scale: 2 }), // PPPRNE * cantidadPendiente

  // System fields for tracking
  importedAt: timestamp("imported_at").defaultNow(),
  importBatch: varchar("import_batch"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Indexes for performance on key fields
  nudoIdx: index("nvv_pending_sales_nudo_idx").on(table.NUDO),
  nokoenIdx: index("nvv_pending_sales_nokoen_idx").on(table.NOKOEN),
  koprctIdx: index("nvv_pending_sales_koprct_idx").on(table.KOPRCT),
  feerliIdx: index("nvv_pending_sales_feerli_idx").on(table.FEERLI),
  kofulidoIdx: index("nvv_pending_sales_kofulido_idx").on(table.KOFULIDO),
  importBatchIdx: index("nvv_pending_sales_import_batch_idx").on(table.importBatch),
}));

// ==============================================
// NVV (Nivel de Venta y Variación) Schemas
// ==============================================

// NVV Summary KPIs
export const nvvSummarySchema = z.object({
  totalSales: z.number(),
  salesVarianceVsTarget: z.number().nullable(), // Percentage variance vs goal
  salesVarianceVsPrevious: z.number().nullable(), // Percentage variance vs previous period
  totalUnits: z.number(),
  averageTicket: z.number(),
  period: z.string(),
  periodLabel: z.string(),
});

// NVV Trend data points
export const nvvTrendPointSchema = z.object({
  period: z.string(), // Date string or period identifier
  periodLabel: z.string(), // Human readable period label
  sales: z.number(),
  units: z.number(),
  target: z.number().nullable(), // Goal for this period if available
});

// NVV Breakdown items (by segment or salesperson)
export const nvvBreakdownItemSchema = z.object({
  name: z.string(), // Segment name or salesperson name
  type: z.enum(['segment', 'salesperson']),
  sales: z.number(),
  units: z.number(),
  target: z.number().nullable(),
  varianceVsTarget: z.number().nullable(), // Percentage variance vs target
  varianceVsPrevious: z.number().nullable(), // Percentage variance vs previous period
  previousSales: z.number().nullable(),
});

// Export NVV types for TypeScript inference
export type NVVSummary = z.infer<typeof nvvSummarySchema>;
export type NVVTrendPoint = z.infer<typeof nvvTrendPointSchema>;
export type NVVBreakdownItem = z.infer<typeof nvvBreakdownItemSchema>;

// ==============================================
// ⚠️ DEPRECATED: NVV Pending Sales Schemas
// ==============================================
// These schemas were used for CSV import which is now replaced by ETL.
// See deprecation notice above nvvPendingSales table for details.

/**
 * @deprecated CSV import has been replaced by automated ETL from SQL Server.
 * Do not use for new development.
 */
export const insertNvvPendingSalesSchema = createInsertSchema(nvvPendingSales).omit({
  id: true,
  importedAt: true,
  createdAt: true,
  updatedAt: true,
});

/**
 * @deprecated CSV import has been replaced by automated ETL from SQL Server.
 * Do not use for new development.
 */
export const nvvCsvImportSchema = z.object({
  // Core required fields
  documentNumber: z.string().min(1, "Número de documento requerido"),
  clientName: z.string().min(1, "Nombre del cliente requerido"),
  productName: z.string().min(1, "Nombre del producto requerido"),
  quantity: z.number().positive("Cantidad debe ser positiva"),
  totalAmount: z.number().positive("Monto total debe ser positivo"),

  // Optional fields with defaults
  documentType: z.string().optional(),
  clientCode: z.string().optional(),
  productCode: z.string().optional(),
  salesperson: z.string().optional(),
  segment: z.string().optional(),
  unitPrice: z.number().optional(),
  currency: z.string().default("CLP"),
  commitmentDate: z.date().optional(),
  expectedDeliveryDate: z.date().optional(),
  orderDate: z.date().optional(),
  status: z.enum(["pending", "confirmed", "delivered", "cancelled"]).default("pending"),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
  warehouse: z.string().optional(),
  region: z.string().optional(),
  commune: z.string().optional(),
  notes: z.string().optional(),
});

/**
 * @deprecated CSV import has been replaced by automated ETL from SQL Server.
 * Do not use for new development.
 */
export const nvvImportResultSchema = z.object({
  success: z.boolean(),
  totalRows: z.number(),
  successfulImports: z.number(),
  errors: z.array(z.object({
    row: z.number(),
    field: z.string().optional(),
    message: z.string(),
    data: z.record(z.any()).optional(),
  })),
  importBatch: z.string(),
});

// Comuna-Region mapping table for intelligent geographic analysis
export const comunaRegionMapping = pgTable("comuna_region_mapping", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  comuna: varchar("comuna").notNull(), // Comuna name as it appears in original data
  region: varchar("region").notNull(), // Official region name
  comunaNormalized: varchar("comuna_normalized").notNull(), // Normalized for matching
  regionNormalized: varchar("region_normalized").notNull(), // Normalized region name
  isActive: boolean("is_active").default(true), // For soft deletes/deactivation
  matchingStrategy: varchar("matching_strategy").default("exact"), // exact, partial, manual
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Index for fast lookup by normalized comuna
  comunaNormalizedIdx: index("IDX_comuna_normalized").on(table.comunaNormalized),
  // Index for queries by region
  regionIdx: index("IDX_region").on(table.region),
  // Unique constraint to prevent duplicates
  uniqueComunaRegion: unique("unique_comuna_region").on(table.comunaNormalized),
}));

// Insert schema for comuna-region mapping
export const insertComunaRegionMappingSchema = createInsertSchema(comunaRegionMapping).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// ⚠️ DEPRECATED: Export NVV Pending Sales types (use nvv.fact_nvv from ETL instead)
/** @deprecated Use ETL data from nvv.fact_nvv instead */
export type NvvPendingSales = typeof nvvPendingSales.$inferSelect;
/** @deprecated Use ETL data from nvv.fact_nvv instead */
export type InsertNvvPendingSales = z.infer<typeof insertNvvPendingSalesSchema>;
/** @deprecated CSV import replaced by ETL */
export type NvvCsvImport = z.infer<typeof nvvCsvImportSchema>;
/** @deprecated CSV import replaced by ETL */
export type NvvImportResult = z.infer<typeof nvvImportResultSchema>;

// Export Comuna-Region Mapping types
export type ComunaRegionMapping = typeof comunaRegionMapping.$inferSelect;
export type InsertComunaRegionMapping = z.infer<typeof insertComunaRegionMappingSchema>;

// ==============================================
// File Uploads Registry
// ==============================================

// Track all CSV file uploads for data import history and image ZIP imports
export const fileUploads = pgTable("file_uploads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fileType: varchar("file_type").notNull(), // 'sales', 'products', 'nvv', 'prices', 'image_zip', etc.
  fileName: varchar("file_name").notNull(), // Original filename
  uploadedBy: varchar("uploaded_by").notNull(), // User ID who uploaded the file
  uploadedAt: timestamp("uploaded_at").defaultNow(), // When file was uploaded
  recordsImported: integer("records_imported").default(0), // How many records were imported
  recordsErrors: integer("records_errors").default(0), // How many records failed
  status: varchar("status").default("pending"), // 'pending', 'processing', 'success', 'partial', 'error', 'cancelled'
  errorMessage: text("error_message"), // Error details if import failed
  fileSize: integer("file_size"), // File size in bytes
  // Extended fields for image ZIP import tracking
  totalFiles: integer("total_files").default(0), // Total files in ZIP to process
  processedFiles: integer("processed_files").default(0), // Files processed so far
  successfulFiles: integer("successful_files").default(0), // Files successfully uploaded
  failedFiles: integer("failed_files").default(0), // Files that failed
  progressData: jsonb("progress_data"), // JSON for detailed progress tracking
  resultData: jsonb("result_data"), // JSON for detailed results (matched/unmatched products, errors)
  isCompleted: boolean("is_completed").default(false), // Whether job is done (success/error/partial)
  completedAt: timestamp("completed_at"), // When job finished
  createdAt: timestamp("created_at").defaultNow(),
});

// Insert schema for file uploads
export const insertFileUploadSchema = createInsertSchema(fileUploads).omit({
  id: true,
  createdAt: true,
});

// Export File Upload types
export type FileUpload = typeof fileUploads.$inferSelect;
export type InsertFileUpload = z.infer<typeof insertFileUploadSchema>;

// ==============================================
// OBRAS (PROJECTS/WORKS) SYSTEM
// ==============================================

// Obras table - Projects/Works assigned to clients
// Un cliente (constructora) puede tener VARIAS obras; los campos de control de
// avance replican la planilla de temporada que llevaba Construcción en Excel
// (viviendas, tinetas proyectadas/pedidas/entregadas). Ver pestaña "Obras" del
// Panel de Trabajo (client/src/pages/control-obras.tsx).
export const obras = pgTable("obras", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clienteId: varchar("cliente_id").notNull(), // FK to clients.id
  nombre: text("nombre").notNull(), // Proyecto / comité (columna "Proyecto" de la planilla)
  direccion: text("direccion"), // Dirección de la obra (opcional)
  ciudad: text("ciudad"), // Ciudad/localidad de la obra (columna "Ciudad" de la planilla)
  programa: varchar("programa", { length: 30 }), // Programa habitacional: DS-19, DS-49…
  temporada: varchar("temporada", { length: 20 }), // Ej: "2026-2027"
  descripcion: text("descripcion"), // Descripción opcional
  estado: varchar("estado").notNull().default("activa"), // 'activa', 'completada', 'cancelada'
  // Casas o edificios. Cambia el vocabulario de toda la obra (viviendas vs
  // departamentos) y es lo primero que se elige al crearla: un edificio además
  // tiene torres, y sus tipos de unidad son departamentos.
  tipoObra: varchar("tipo_obra", { length: 20 }).notNull().default("casas"), // 'casas' | 'edificios'
  torres: integer("torres").notNull().default(0), // Solo edificios: torres del proyecto
  // Etapa constructiva (Fundaciones, Obra gruesa, Terminaciones…). NO reemplaza
  // a `estado`, que es el ciclo de vida del registro: una obra en terminaciones
  // sigue estando activa. El catálogo editable vive en `obra_etapas`; acá se
  // guarda el nombre, para que editar el catálogo no reescriba obras viejas.
  etapa: varchar("etapa", { length: 60 }),
  // --- Control de avance (todo se ingresa a mano) ---
  viviendas: integer("viviendas").notNull().default(0), // Total de viviendas del proyecto
  tinetasPorVivienda: numeric("tinetas_por_vivienda", { precision: 5, scale: 2 }).notNull().default("1.5"),
  tinetasProyectadas: integer("tinetas_proyectadas").notNull().default(0), // Sugerida = viviendas × ratio, editable
  viviendasPintadas: integer("viviendas_pintadas").notNull().default(0),
  // Consumo REAL informado por la obra. El teórico (pintadas × tinetas por vivienda)
  // se calcula; la diferencia entre ambos es el "Teórico vs Real" de la planilla.
  tinetasUtilizadasReal: numeric("tinetas_utilizadas_real", { precision: 10, scale: 2 }).notNull().default("0"),
  tinetasPedidas: integer("tinetas_pedidas").notNull().default(0),
  tinetasEntregadas: integer("tinetas_entregadas").notNull().default(0),
  fechaInicio: date("fecha_inicio"), // Fecha de inicio opcional
  fechaEstimadaFin: date("fecha_estimada_fin"), // Fecha estimada de fin
  // --- A quién pertenece la obra ---
  // Se estampan SOLOS al crearla, con quien la crea y su supervisor de ese
  // momento: antes había que vincularla a mano y, cuando se hacía dos veces, la
  // obra sumaba dos veces en los totales del supervisor. No son editables desde
  // la UI; para cambiarlas hay que reasignar al vendedor.
  vendedorId: varchar("vendedor_id"), // FK a salespeople_users.id
  supervisorId: varchar("supervisor_id"), // FK a salespeople_users.id
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Insert schema for obras.
// vendedorId/supervisorId quedan fuera: los pone el servidor con quien crea la
// obra, no viajan en el body (si no, cualquiera podría colgarle una obra a otro).
export const insertObraSchema = createInsertSchema(obras).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  vendedorId: true,
  supervisorId: true,
});

// Export Obra types
export type Obra = typeof obras.$inferSelect;
export type InsertObra = z.infer<typeof insertObraSchema>;

// Tipos de vivienda de una obra — el desglose del total.
//
// Casi ningún proyecto es homogéneo: hay 375 viviendas pero repartidas en un
// par de modelos ("Alerce", "Maule", las de discapacidad), y en los edificios lo
// mismo con los tipos de departamento (2D, 3D). Cada tipo tiene su metraje y por
// lo tanto rinde distinto, así que el desglose es la base para calcular consumo
// por modelo. Los m² quedaron fuera del alta por ahora (se decidió partir solo
// con las cantidades), pero la columna ya está para cuando entre el rendimiento
// por metro cuadrado.
export const obraTiposVivienda = pgTable("obra_tipos_vivienda", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  obraId: varchar("obra_id").notNull(), // FK to obras.id
  nombre: text("nombre").notNull(), // "Tipo A", "Alerce", "2 dormitorios"…
  cantidad: integer("cantidad").notNull().default(0), // Viviendas/departamentos de ese tipo
  metrosCuadrados: numeric("metros_cuadrados", { precision: 8, scale: 2 }), // Superficie a pintar, cuando se sepa
  orden: integer("orden").notNull().default(0), // Orden de captura en el formulario
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertObraTipoViviendaSchema = createInsertSchema(obraTiposVivienda).omit({
  id: true,
  createdAt: true,
});

export type ObraTipoVivienda = typeof obraTiposVivienda.$inferSelect;
export type InsertObraTipoVivienda = z.infer<typeof insertObraTipoViviendaSchema>;

// Los tipos de vivienda se guardan y se editan siempre junto con su obra (son
// filas de un mismo formulario), así que viajan dentro del payload en vez de
// tener su propio CRUD.
export const obraTiposViviendaPayloadSchema = z.array(
  z.object({
    nombre: z.string().trim().min(1),
    cantidad: z.coerce.number().int().min(0).default(0),
    metrosCuadrados: z.union([z.string(), z.number()]).nullable().optional(),
  }),
);

// Bitácora de una obra — lo que pasa en terreno y no es un número.
//
// Es UNA POR OBRA, no una del cliente: una constructora con cinco proyectos
// tiene cinco historias distintas ("en Los Robles el maestro pintó dos manos",
// "en Alerce está parado por lluvia"), y mezclarlas hacía la nota inútil. La
// escribe quien visita la obra, así que el vendedor tiene que poder anotar.
//
// Solo texto y quién lo escribió: el nombre del autor se guarda junto al id
// porque la nota tiene que seguir diciendo quién la escribió aunque después esa
// persona salga del sistema.
export const obraBitacora = pgTable("obra_bitacora", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  obraId: varchar("obra_id").notNull(), // FK to obras.id
  texto: text("texto").notNull(),
  autorId: varchar("autor_id"), // FK a users.id / salespeople_users.id
  autorNombre: text("autor_nombre"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  obraIdx: index("IDX_obra_bitacora_obra").on(table.obraId),
  createdIdx: index("IDX_obra_bitacora_created").on(table.createdAt),
}));

export const insertObraBitacoraSchema = createInsertSchema(obraBitacora)
  .omit({ id: true, createdAt: true, autorId: true, autorNombre: true })
  .extend({ texto: z.string().trim().min(1, "La nota está vacía").max(2000) });

export type ObraBitacora = typeof obraBitacora.$inferSelect;
export type InsertObraBitacora = z.infer<typeof insertObraBitacoraSchema>;

// Catálogo de etapas constructivas, editable desde el propio selector de la
// obra. Arranca con las tres que usa Construcción (fundaciones, obra gruesa,
// terminaciones) y crece cuando aparece una que no estaba; solo admin y
// supervisor pueden sumar etapas, porque quedan disponibles para todas las obras.
export const obraEtapas = pgTable("obra_etapas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombre: text("nombre").notNull().unique(),
  orden: integer("orden").notNull().default(0),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertObraEtapaSchema = createInsertSchema(obraEtapas)
  .omit({ id: true, createdAt: true })
  .extend({ nombre: z.string().trim().min(2, "El nombre de la etapa es muy corto").max(60) });

export type ObraEtapa = typeof obraEtapas.$inferSelect;
export type InsertObraEtapa = z.infer<typeof insertObraEtapaSchema>;

// La tabla `obras` solo guarda el id del cliente, pero la UI siempre muestra el
// nombre de la constructora (la cartera se arma agrupando obras por cliente).
// El listado lo resuelve con un join contra `clients`. Los tipos de vivienda
// vienen en el mismo fetch: el formulario los edita junto con la obra.
export type ObraConCliente = Obra & {
  clienteNombre: string | null;
  clienteComuna: string | null;
  tiposVivienda: ObraTipoVivienda[];
};

// Productos comprometidos en una obra — detalle POR PRODUCTO del despacho.
// Es un desglose que acompaña al control de tinetas de la obra (que sigue siendo
// la planilla): acá se ve, por SKU, cuánto se proyectó, se pidió, se entregó y se
// usó. Sirve para las obras donde además de la tineta de fachada van sellador,
// diluyente, esmalte de rejas, etc. Los totales de la obra NO se derivan de esta
// tabla; son controles independientes que se muestran lado a lado.
export const obraProductos = pgTable("obra_productos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  obraId: varchar("obra_id").notNull(), // FK to obras.id
  // SKU del catálogo cuando el producto se eligió del buscador; queda en NULL si
  // se cargó a mano (producto que todavía no está en el maestro).
  kopr: varchar("kopr", { length: 60 }),
  nombre: text("nombre").notNull(), // Nombre mostrado (del catálogo o escrito a mano)
  color: varchar("color", { length: 80 }), // Color/tono, cuando aplica
  // Formato en que se pide el producto, de una lista cerrada de cuatro:
  // tineta_4gl | tineta_5gl | galon | litro (ver client/src/components/obras/unidades.ts).
  // Antes era texto libre copiado del ERP y no distinguía la tineta de 4 de la
  // de 5, que es justo lo que cambia el consumo por vivienda.
  unidad: varchar("unidad", { length: 20 }).notNull().default("tineta_4gl"),
  cantidadProyectada: numeric("cantidad_proyectada", { precision: 12, scale: 2 }).notNull().default("0"),
  cantidadPedida: numeric("cantidad_pedida", { precision: 12, scale: 2 }).notNull().default("0"),
  cantidadEntregada: numeric("cantidad_entregada", { precision: 12, scale: 2 }).notNull().default("0"),
  // Desde los documentos asociados (ver server/obras-cantidades.ts): lo
  // facturado, y lo comprometido en notas de venta/guías que aún no se factura.
  cantidadFacturada: numeric("cantidad_facturada", { precision: 12, scale: 2 }).notNull().default("0"),
  cantidadNvv: numeric("cantidad_nvv", { precision: 12, scale: 2 }).notNull().default("0"),
  cantidadUtilizada: numeric("cantidad_utilizada", { precision: 12, scale: 2 }).notNull().default("0"),
  // Rendimiento declarado del producto: cuántas unidades se van por vivienda
  // (1,5 tinetas por casa, por ejemplo). Es un dato de entrada, igual que en la
  // planilla: no se deriva de proyectada/viviendas.
  rendimientoPorVivienda: numeric("rendimiento_por_vivienda", { precision: 8, scale: 2 }).notNull().default("0"),
  // Viviendas pintadas CON ESTE producto. Cada SKU avanza a su ritmo (el
  // sellador va antes que el esmalte de rejas), así que el avance no puede
  // seguir siendo un solo número de la obra.
  viviendasPintadas: integer("viviendas_pintadas").notNull().default(0),
  // Tipo de vivienda al que aplica, cuando el producto solo va en un modelo.
  // NULL = aplica a toda la obra.
  tipoViviendaId: varchar("tipo_vivienda_id"), // FK to obra_tipos_vivienda.id
  // Pedidas y Entregadas las escribe el sistema a partir de los documentos
  // asociados a la obra (ver server/obras-cantidades.ts); en pantalla quedan
  // de solo lectura.
  desdeDocumentos: boolean("desde_documentos").notNull().default(false),
  // Entró solo, desde un documento, sin estar proyectado: hay que cargarle la
  // proyección. Se apaga al hacerlo.
  revisar: boolean("revisar").notNull().default(false),
  notas: text("notas"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

export const insertObraProductoSchema = createInsertSchema(obraProductos).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

/**
 * Qué le compró de verdad la obra a Panorámica.
 *
 * Las ventas viven en los espejos del ERP (ventas.fact_ventas, nvv.fact_nvv y
 * gdv.fact_gdv), que la sincronización reescribe entera cada vez: no se les
 * puede colgar un campo "obra" porque se perdería en la próxima pasada. Por eso
 * el vínculo vive acá: se anota "este documento es de esta obra" y eso sobrevive.
 *
 * Se vincula el DOCUMENTO completo (su `idmaeedo`, la cabecera), no la línea:
 * así es como lo piensa quien lo carga ("esta factura es de la 365"), y las
 * cantidades por producto se sacan después leyendo sus líneas.
 *
 * Los tres orígenes se llevan SEPARADOS y no se suman entre sí: una nota de
 * venta que después se factura sería la misma compra contada dos veces.
 *
 * Ojo con el cliente: no siempre es la constructora. En muchas obras el material
 * lo compra el contratista, así que el documento puede venir de otro RUT y el
 * buscador no se limita al de la obra.
 */
export const obraVentas = pgTable("obra_ventas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  obraId: varchar("obra_id").notNull(), // FK to obras.id
  // De qué espejo del ERP sale el documento. Define dónde ir a buscar sus líneas.
  origen: varchar("origen", { length: 20 }).notNull(), // 'facturado' | 'nvv' | 'gdv'
  tido: varchar("tido", { length: 10 }), // Lo que dice el documento: FCV, NCV, NVV, GDV
  // La llave real del documento en el ERP. `nudo` (el número visible) se repite
  // entre tipos y sucursales, así que no sirve para casar.
  idmaeedo: varchar("idmaeedo", { length: 30 }).notNull(),
  nudo: varchar("nudo", { length: 30 }), // Número visible, para mostrarlo
  // Foto de los datos al momento de asociar: deja mostrar la lista sin volver al
  // ERP, y sigue diciendo qué se asoció aunque el documento cambie después.
  clienteRut: varchar("cliente_rut", { length: 30 }),
  clienteNombre: text("cliente_nombre"),
  fechaEmision: date("fecha_emision"),
  montoDocumento: numeric("monto_documento", { precision: 18, scale: 2 }),
  notas: text("notas"),
  // Por qué regla se vinculó solo (ver server/obras-ventas-auto.ts). NULL = lo
  // asoció una persona.
  regla: varchar("regla", { length: 30 }),
  // Desasociar NO borra la fila: la marca inactiva y deja quién y cuándo. Volver
  // a asociar el mismo documento reactiva esta misma fila (ver el índice único).
  activo: boolean("activo").notNull().default(true),
  asociadoPorId: varchar("asociado_por_id"),
  asociadoPorNombre: text("asociado_por_nombre"),
  desasociadoPorId: varchar("desasociado_por_id"),
  desasociadoPorNombre: text("desasociado_por_nombre"),
  desasociadoEn: timestamp("desasociado_en", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  obraIdx: index("IDX_obra_ventas_obra").on(table.obraId),
  // Un mismo documento no puede quedar asociado dos veces a la misma obra.
  docUnico: uniqueIndex("UQ_obra_ventas_doc").on(table.obraId, table.origen, table.idmaeedo),
}));

export const insertObraVentaSchema = createInsertSchema(obraVentas).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type ObraVenta = typeof obraVentas.$inferSelect;
export type InsertObraVenta = z.infer<typeof insertObraVentaSchema>;

export type ObraProducto = typeof obraProductos.$inferSelect;
export type InsertObraProducto = z.infer<typeof insertObraProductoSchema>;

// Movimientos de un producto de obra — el historial detrás de los totales.
// Cada pedido, entrega o consumo que se carga desde la obra queda como una fila
// acá y además suma en la columna correspondiente de `obra_productos`, que sigue
// siendo el acumulado que se lee de un vistazo. Es el germen de las hojas
// "Pedidos" y "Avances" de la planilla, que hasta ahora solo existían como un
// número por obra.
export const obraProductoMovimientos = pgTable("obra_producto_movimientos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  obraProductoId: varchar("obra_producto_id").notNull(), // FK to obra_productos.id
  tipo: varchar("tipo", { length: 20 }).notNull(), // pedido | entrega | consumo
  cantidad: numeric("cantidad", { precision: 12, scale: 2 }).notNull(),
  fecha: date("fecha"), // Fecha del movimiento (la del documento, no la de carga)
  nota: text("nota"),
  creadoPor: varchar("creado_por"), // users.id de quien lo cargó
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const insertObraProductoMovimientoSchema = createInsertSchema(obraProductoMovimientos)
  .omit({ id: true, createdAt: true, creadoPor: true })
  .extend({
    tipo: z.enum(["pedido", "entrega", "consumo"]),
    // La cantidad llega como string desde el cliente (numeric de Postgres);
    // 0 no tiene sentido como movimiento, y negativo es una corrección.
    cantidad: z.union([z.string(), z.number()]).refine(
      (v) => Number(v) !== 0 && Number.isFinite(Number(v)),
      "La cantidad del movimiento no puede ser 0",
    ),
  });

export type ObraProductoMovimiento = typeof obraProductoMovimientos.$inferSelect;
export type InsertObraProductoMovimiento = z.infer<typeof insertObraProductoMovimientoSchema>;

// Una fila del buscador de catálogo del panel de productos: el SKU con su color
// ya resuelto (ver storage.buscarCatalogoObra).
export interface CatalogoObraItem {
  sku: string;
  nombre: string;
  color: string | null;
  hex: string | null;
  familia: string | null;
  /** Unidad de medida tal como viene del maestro ("TINETA 5 GL", "GALON"). */
  unidad: string | null;
  /**
   * De qué maestro salió el SKU. En obra se usan productos especiales que solo
   * existen en bodega, así que el buscador lo muestra para distinguirlos de los
   * del catálogo comercial.
   */
  origen?: 'precios' | 'erp' | 'inventario';
}

// ==============================================
// VISITAS TÉCNICAS SYSTEM
// ==============================================

// Visitas técnicas table - Main table for technical visits
export const visitasTecnicas = pgTable("visitas_tecnicas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // Información básica de la visita
  obraId: varchar("obra_id"), // FK to obras.id (opcional)
  nombreObra: text("nombre_obra").notNull(),
  direccionObra: text("direccion_obra").notNull(),
  tecnicoId: varchar("tecnico_id").notNull(), // FK to users.id
  vendedorId: varchar("vendedor_id"), // FK to users.id
  clienteId: varchar("cliente_id"), // FK to clients.id (opcional si se usa clienteManual)
  clienteManual: text("cliente_manual"), // Cliente manual si no está en la lista

  // Recepcionista
  recepcionistaNombre: text("recepcionista_nombre"),
  recepcionistaCargo: text("recepcionista_cargo"),

  // Estados de la visita
  estado: varchar("estado").notNull().default("borrador"), // 'borrador', 'completada'

  // Evaluación técnica general
  aplicacionGeneral: varchar("aplicacion_general"), // 'correcta', 'deficiente'
  tipoSuperficie: text("tipo_superficie"),
  ambiente: varchar("ambiente"), // 'interior', 'exterior'
  condicionesClimaticas: text("condiciones_climaticas"),
  dilucion: text("dilucion"),
  observacionesGenerales: text("observaciones_generales"),

  // Comentarios generales
  comentarios: text("comentarios"),

  // Firmas de recepción
  firmaTecnicoNombre: text("firma_tecnico_nombre"),
  firmaTecnicoData: text("firma_tecnico_data"), // Base64 de la firma
  firmaRecepcionistaData: text("firma_recepcionista_data"), // Base64 de la firma
  fechaFirma: timestamp("fecha_firma"),

  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Contactos de visita table - Specific contacts for each visit
export const contactosVisita = pgTable("contactos_visita", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitaId: varchar("visita_id").notNull(), // FK to visitasTecnicas.id

  // Contratista
  contratistaNombre: varchar("contratista_nombre"),
  contratistaTelefono: varchar("contratista_telefono"),
  contratistaEmail: varchar("contratista_email"),

  // Administrador de obra
  administradorNombre: varchar("administrador_nombre"),
  administradorTelefono: varchar("administrador_telefono"),
  administradorEmail: varchar("administrador_email"),

  // Supervisor/Capataz
  supervisorNombre: varchar("supervisor_nombre"),
  supervisorTelefono: varchar("supervisor_telefono"),
  supervisorEmail: varchar("supervisor_email"),

  // Campo contacto general (legacy)
  contactoGeneral: text("contacto_general"),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Productos evaluados table - Products evaluated in each visit
export const productosEvaluados = pgTable("productos_evaluados", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitaId: varchar("visita_id").notNull(), // FK to visitasTecnicas.id
  productoId: varchar("producto_id"), // FK to products.id (opcional)
  productoManual: text("producto_manual"), // Producto manual si no está en catálogo

  // Información del producto en la obra
  formato: varchar("formato"),
  color: varchar("color"),
  lote: varchar("lote"),
  fechaLlegada: date("fecha_llegada"),
  metrosCuadradosAplicados: numeric("metros_cuadrados_aplicados", { precision: 10, scale: 2 }),
  porcentajeAvance: numeric("porcentaje_avance", { precision: 5, scale: 2 }),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Evaluaciones técnicas table - Technical evaluations for each product
export const evaluacionesTecnicas = pgTable("evaluaciones_tecnicas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productoEvaluadoId: varchar("producto_evaluado_id").notNull(), // FK to productosEvaluados.id

  // Evaluación técnica específica por producto
  aplicacion: varchar("aplicacion"), // 'correcta', 'deficiente'
  tipoSuperficie: text("tipo_superficie"),
  ambiente: varchar("ambiente"), // 'interior', 'exterior'
  condicionesClimaticas: text("condiciones_climaticas"),
  dilucion: text("dilucion"),
  observacionesTecnicas: text("observaciones_tecnicas"),
  preparacionSuperficie: text("preparacion_superficie"),
  rendimiento: text("rendimiento"),
  adherencia: text("adherencia"),
  anomalias: text("anomalias"),
  accionesRecomendadas: text("acciones_recomendadas"),
  imagenesUrls: jsonb("imagenes_urls").default(sql`'[]'::jsonb`), // Array de URLs de imágenes

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Reclamos table - Claims associated with visits
export const reclamos = pgTable("reclamos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitaId: varchar("visita_id").notNull(), // FK to visitasTecnicas.id

  // Información del reclamo
  descripcion: text("descripcion").notNull(),
  loteInvolucrado: varchar("lote_involucrado"),
  sectorAfectado: text("sector_afectado"),
  observacionTecnica: text("observacion_tecnica"),
  requiereAnalisisLaboratorio: boolean("requiere_analisis_laboratorio").default(false),
  estado: varchar("estado").default("pendiente"), // 'pendiente', 'en_proceso', 'resuelto'
  notasResolucion: text("notas_resolucion"),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Firmas digitales table - Digital signatures captured in visits
export const firmasDigitales = pgTable("firmas_digitales", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitaId: varchar("visita_id").notNull(), // FK to visitasTecnicas.id

  // Tipos de firma
  tipoFirma: varchar("tipo_firma").notNull(), // 'contratista', 'constructor', 'tecnico'
  nombreFirmante: varchar("nombre_firmante"),
  cargoFirmante: varchar("cargo_firmante"),

  // Datos de la firma (base64)
  datosBase64: text("datos_base64").notNull(),

  createdAt: timestamp("created_at").defaultNow(),
});

// Evidencias table - Images and evidence files
export const evidencias = pgTable("evidencias", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  visitaId: varchar("visita_id"), // FK to visitasTecnicas.id (opcional)
  productoEvaluadoId: varchar("producto_evaluado_id"), // FK to productosEvaluados.id (opcional)
  reclamoId: varchar("reclamo_id"), // FK to reclamos.id (opcional)

  // Información del archivo
  tipoEvidencia: varchar("tipo_evidencia").notNull(), // 'producto', 'reclamo', 'general'
  nombreArchivo: varchar("nombre_archivo").notNull(),
  urlArchivo: text("url_archivo").notNull(),
  tipoArchivo: varchar("tipo_archivo"), // 'image/jpeg', 'image/png', etc.
  tamanio: integer("tamanio"), // Size in bytes
  descripcion: text("descripcion"),

  createdAt: timestamp("created_at").defaultNow(),
});

// Relations for visitas técnicas system
export const visitasTecnicasRelations = relations(visitasTecnicas, ({ one, many }) => ({
  tecnico: one(users, {
    fields: [visitasTecnicas.tecnicoId],
    references: [users.id],
  }),
  vendedor: one(users, {
    fields: [visitasTecnicas.vendedorId],
    references: [users.id],
  }),
  cliente: one(clients, {
    fields: [visitasTecnicas.clienteId],
    references: [clients.id],
  }),
  contactos: one(contactosVisita, {
    fields: [visitasTecnicas.id],
    references: [contactosVisita.visitaId],
  }),
  productosEvaluados: many(productosEvaluados),
  reclamos: many(reclamos),
  firmas: many(firmasDigitales),
  evidencias: many(evidencias),
}));

export const contactosVisitaRelations = relations(contactosVisita, ({ one }) => ({
  visita: one(visitasTecnicas, {
    fields: [contactosVisita.visitaId],
    references: [visitasTecnicas.id],
  }),
}));

export const productosEvaluadosRelations = relations(productosEvaluados, ({ one, many }) => ({
  visita: one(visitasTecnicas, {
    fields: [productosEvaluados.visitaId],
    references: [visitasTecnicas.id],
  }),
  producto: one(products, {
    fields: [productosEvaluados.productoId],
    references: [products.id],
  }),
  evaluacionTecnica: one(evaluacionesTecnicas, {
    fields: [productosEvaluados.id],
    references: [evaluacionesTecnicas.productoEvaluadoId],
  }),
  evidencias: many(evidencias),
}));

export const evaluacionesTecnicasRelations = relations(evaluacionesTecnicas, ({ one }) => ({
  productoEvaluado: one(productosEvaluados, {
    fields: [evaluacionesTecnicas.productoEvaluadoId],
    references: [productosEvaluados.id],
  }),
}));

export const reclamosRelations = relations(reclamos, ({ one, many }) => ({
  visita: one(visitasTecnicas, {
    fields: [reclamos.visitaId],
    references: [visitasTecnicas.id],
  }),
  evidencias: many(evidencias),
}));

export const firmasDigitalesRelations = relations(firmasDigitales, ({ one }) => ({
  visita: one(visitasTecnicas, {
    fields: [firmasDigitales.visitaId],
    references: [visitasTecnicas.id],
  }),
}));

export const evidenciasRelations = relations(evidencias, ({ one }) => ({
  visita: one(visitasTecnicas, {
    fields: [evidencias.visitaId],
    references: [visitasTecnicas.id],
  }),
  productoEvaluado: one(productosEvaluados, {
    fields: [evidencias.productoEvaluadoId],
    references: [productosEvaluados.id],
  }),
  reclamo: one(reclamos, {
    fields: [evidencias.reclamoId],
    references: [reclamos.id],
  }),
}));

// Insert schemas for visitas técnicas system
export const insertVisitaTecnicaSchema = createInsertSchema(visitasTecnicas).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertContactoVisitaSchema = createInsertSchema(contactosVisita).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProductoEvaluadoSchema = createInsertSchema(productosEvaluados).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEvaluacionTecnicaSchema = createInsertSchema(evaluacionesTecnicas).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertReclamoSchema = createInsertSchema(reclamos).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertFirmaDigitalSchema = createInsertSchema(firmasDigitales).omit({
  id: true,
  createdAt: true,
});

export const insertEvidenciaSchema = createInsertSchema(evidencias).omit({
  id: true,
  createdAt: true,
});

// Export types for visitas técnicas system
export type VisitaTecnica = typeof visitasTecnicas.$inferSelect;
export type InsertVisitaTecnica = z.infer<typeof insertVisitaTecnicaSchema>;

export type ContactoVisita = typeof contactosVisita.$inferSelect;
export type InsertContactoVisita = z.infer<typeof insertContactoVisitaSchema>;

export type ProductoEvaluado = typeof productosEvaluados.$inferSelect;
export type InsertProductoEvaluado = z.infer<typeof insertProductoEvaluadoSchema>;

export type EvaluacionTecnica = typeof evaluacionesTecnicas.$inferSelect;
export type InsertEvaluacionTecnica = z.infer<typeof insertEvaluacionTecnicaSchema>;

export type Reclamo = typeof reclamos.$inferSelect;
export type InsertReclamo = z.infer<typeof insertReclamoSchema>;

export type FirmaDigital = typeof firmasDigitales.$inferSelect;
export type InsertFirmaDigital = z.infer<typeof insertFirmaDigitalSchema>;

export type Evidencia = typeof evidencias.$inferSelect;
export type InsertEvidencia = z.infer<typeof insertEvidenciaSchema>;

// =============================================================================
// TINTOMETRÍA SYSTEM TABLES
// =============================================================================

// 1. Pigmentos table
export const pigments = pgTable("pigments", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  pigmentoCode: text("pigmento_code").unique().notNull(),
  nombre: text("nombre").notNull(),
  compatibleBase: text("compatible_base").notNull(), // "Agua" / "Solvente"
  costoKgClp: numeric("costo_kg_clp", { precision: 15, scale: 2 }).notNull(),
  proveedor: text("proveedor"),
  notas: text("notas"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// 2. Bases table
export const bases = pgTable("bases", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  baseId: text("base_id").unique().notNull(),
  tipoBase: text("tipo_base").notNull(), // "Agua" / "Solvente"
  colorBase: text("color_base").notNull(), // "Blanco" / "Incoloro"
  costoKgClp: numeric("costo_kg_clp", { precision: 15, scale: 2 }).notNull(),
  notas: text("notas"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// 3. Envases table
export const envases = pgTable("envases", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  envaseId: text("envase_id").unique().notNull(),
  material: text("material").notNull(), // "Plástico" / "Metálico"
  capacidad: text("capacidad").notNull(), // "BD", "BD5", "1/4", "GL", "BD4"
  kgPorEnvase: numeric("kg_por_envase", { precision: 10, scale: 3 }).notNull(),
  costoEnvaseClp: numeric("costo_envase_clp", { precision: 15, scale: 2 }).notNull(),
  notas: text("notas"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// 4. Colores table
export const colores = pgTable("colores", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  colorId: text("color_id").unique().notNull(),
  nombreColor: text("nombre_color").notNull(),
  baseId: text("base_id").notNull().references(() => bases.baseId),
  observaciones: text("observaciones"),
  notas: text("notas"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// 5. Recetas table
export const recetas = pgTable("recetas", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  colorId: text("color_id").notNull().references(() => colores.colorId),
  pigmentoCode: text("pigmento_code").notNull().references(() => pigments.pigmentoCode),
  fraccionPeso: numeric("fraccion_peso", { precision: 10, scale: 6 }).notNull(), // proporción sobre 1 kg final
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// 6. Parámetros table
export const parametros = pgTable("parametros", {
  id: integer("id").primaryKey().generatedByDefaultAsIdentity(),
  parametro: text("parametro").unique().notNull(),
  valor: numeric("valor", { precision: 15, scale: 6 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations for tintometría system
export const tintometriaRelations = relations(colores, ({ one, many }) => ({
  base: one(bases, {
    fields: [colores.baseId],
    references: [bases.baseId],
  }),
  recetas: many(recetas),
}));

export const recetasRelations = relations(recetas, ({ one }) => ({
  color: one(colores, {
    fields: [recetas.colorId],
    references: [colores.colorId],
  }),
  pigmento: one(pigments, {
    fields: [recetas.pigmentoCode],
    references: [pigments.pigmentoCode],
  }),
}));

// Insert schemas for tintometría system
export const insertPigmentSchema = createInsertSchema(pigments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  costoKgClp: z.number().positive("El costo por kg debe ser mayor a 0"),
  compatibleBase: z.enum(["Agua", "Solvente"]),
});

export const insertBaseSchema = createInsertSchema(bases).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  costoKgClp: z.number().positive("El costo por kg debe ser mayor a 0"),
  tipoBase: z.enum(["Agua", "Solvente"]),
  colorBase: z.enum(["Blanco", "Incoloro"]),
});

export const insertEnvaseSchema = createInsertSchema(envases).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  kgPorEnvase: z.number().positive("El peso por envase debe ser mayor a 0"),
  costoEnvaseClp: z.number().positive("El costo del envase debe ser mayor a 0"),
  material: z.enum(["Plástico", "Metálico"]),
  capacidad: z.enum(["BD", "BD5", "1/4", "GL", "BD4"]),
});

export const insertColorSchema = createInsertSchema(colores).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertRecetaSchema = createInsertSchema(recetas).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  fraccionPeso: z.number().positive("La fracción de peso debe ser mayor a 0").max(1, "La fracción de peso no puede ser mayor a 1"),
});

export const insertParametroSchema = createInsertSchema(parametros).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Export types for tintometría system
export type Pigment = typeof pigments.$inferSelect;
export type InsertPigment = z.infer<typeof insertPigmentSchema>;

export type Base = typeof bases.$inferSelect;
export type InsertBase = z.infer<typeof insertBaseSchema>;

export type Envase = typeof envases.$inferSelect;
export type InsertEnvase = z.infer<typeof insertEnvaseSchema>;

export type Color = typeof colores.$inferSelect;
export type InsertColor = z.infer<typeof insertColorSchema>;

export type Receta = typeof recetas.$inferSelect;
export type InsertReceta = z.infer<typeof insertRecetaSchema>;

export type Parametro = typeof parametros.$inferSelect;
export type InsertParametro = z.infer<typeof insertParametroSchema>;

// =============================================================================
// CARTA DE COLORES Y LIBRO DE FÓRMULAS (sep-2026)
// -----------------------------------------------------------------------------
// Distinto de las tablas de arriba: aquellas calculan COSTOS con la fracción de
// peso de cada pigmento por kilo. Estas guardan lo que el operador sirve en la
// máquina: el color de una cartilla (Panorámica, Sherwin-Williams…) y, por
// línea de producto y base, las dosis de cada colorante por formato.
// Migración 090. Las crea ensureTintometriaTablas (server/migrations.ts) al
// arrancar, y ahí mismo se carga la pantonera (server/data/tintometria-pantonera.ts).
// =============================================================================

export const tintoColores = pgTable("tinto_colores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // PANORAMICA | SW | la que traiga una fórmula de laboratorio (RAL, NCS…)
  cartilla: varchar("cartilla", { length: 40 }).notNull(),
  codigo: varchar("codigo", { length: 40 }).notNull(), // "001-4", "OW-3-2", "SW6561"
  nombre: text("nombre"), // "Poetic Purple"; la cartilla SW del libro no trae nombres
  // Referencial: sirve para mostrar el color, no para igualarlo.
  hex: varchar("hex", { length: 7 }),
  grupo: varchar("grupo", { length: 20 }), // carátula: "001", "OW-3"
  orden: integer("orden"),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  cartillaCodigo: uniqueIndex("UQ_tinto_colores_cartilla_codigo").on(table.cartilla, table.codigo),
}));

export const tintoFormulas = pgTable("tinto_formulas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  colorId: varchar("color_id").notNull(),
  linea: varchar("linea", { length: 120 }).notNull(), // "ESMATE AL AGUA COPPER 960", tal cual el libro
  base: varchar("base", { length: 40 }).notNull(), // BLANCA | MEDIA | INCOLORA | FUERTE…
  // El libro a veces trae dos fórmulas distintas para el mismo color y base: se
  // guardan las dos, numeradas, con una alerta para que laboratorio decida.
  variante: integer("variante").notNull().default(1),
  origen: varchar("origen", { length: 20 }).notNull().default("libro"), // libro | laboratorio
  version: varchar("version", { length: 60 }), // "OCTUBRE 2026"
  items: jsonb("items").notNull().default(sql`'[]'::jsonb`), // ItemFormula[] (shared/tintometria.ts)
  observaciones: text("observaciones"),
  alerta: text("alerta"),
  // Para las fórmulas que responde laboratorio a pedido de un vendedor.
  clienteId: varchar("cliente_id"),
  obra: text("obra"),
  solicitudId: varchar("solicitud_id"),
  creadoPorId: varchar("creado_por_id"),
  creadoPorNombre: text("creado_por_nombre"),
  // Una importación nueva del libro apaga las fórmulas que ya no vienen.
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  colorIdx: index("IDX_tinto_formulas_color").on(table.colorId),
  libroUnico: uniqueIndex("UQ_tinto_formulas_libro")
    .on(table.colorId, table.linea, table.base, table.variante)
    .where(sql`origen = 'libro'`),
}));

export type TintoColor = typeof tintoColores.$inferSelect;
export type TintoFormula = typeof tintoFormulas.$inferSelect;

// ── Libro de fórmulas por producto (oct-2026) ────────────────────────────────
// Cada producto (Esmalte al agua Copper…) tiene su libro tintométrico en Excel,
// con una hoja por cartilla. Vive aparte de la pantonera: el libro no crea
// colores en la carta. Subir otra versión del mismo producto deja la anterior
// apagada (activo = false), no la borra.
export const tintoLibros = pgTable("tinto_libros", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  producto: text("producto").notNull(), // "Esmalte al agua Copper", como lo escribe quien sube
  linea: varchar("linea", { length: 120 }), // la LINEA de la ficha del Excel, tal cual
  version: varchar("version", { length: 60 }),
  archivo: text("archivo"),
  formulas: integer("formulas").notNull().default(0),
  creadoPorId: varchar("creado_por_id"),
  creadoPorNombre: text("creado_por_nombre"),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  productoIdx: index("IDX_tinto_libros_producto").on(table.producto),
}));

export const tintoLibroFormulas = pgTable("tinto_libro_formulas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  libroId: varchar("libro_id").notNull(),
  hoja: text("hoja"),
  cartilla: varchar("cartilla", { length: 40 }).notNull(), // PANORAMICA | SW | LINEA | …
  codigo: varchar("codigo", { length: 60 }).notNull(), // "001-4", "SW6561", "SUR MAGICO"
  base: varchar("base", { length: 40 }).notNull(),
  variante: integer("variante").notNull().default(1),
  items: jsonb("items").notNull().default(sql`'[]'::jsonb`), // ItemFormula[] (shared/tintometria.ts)
  alerta: text("alerta"),
  orden: integer("orden"), // el orden de la fila en el Excel
}, (table) => ({
  libroIdx: index("IDX_tinto_libro_formulas_libro").on(table.libroId),
}));

export type TintoLibro = typeof tintoLibros.$inferSelect;
export type TintoLibroFormula = typeof tintoLibroFormulas.$inferSelect;

// ── Solicitudes a laboratorio (sep-2026) ─────────────────────────────────────
// Un vendedor le pide a laboratorio la fórmula y/o el precio de un color para un
// cliente, con los mismos datos de la planilla "Solicitud de fórmula
// tintométrica" que circulaba por correo. Laboratorio responde en el panel: la
// fórmula queda en la carta (origen "laboratorio", ligada al cliente y la obra)
// y el precio, en la solicitud. Todo lo que se hablen queda en el hilo.
export const tintoSolicitudes = pgTable("tinto_solicitudes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  numero: integer("numero").generatedByDefaultAsIdentity(),
  tipo: varchar("tipo", { length: 20 }).notNull(), // formula | precio | formula_precio
  estado: varchar("estado", { length: 20 }).notNull().default("enviada"), // enviada | en_desarrollo | por_costear | respondida | rechazada

  // Antecedentes del solicitante
  clienteId: varchar("cliente_id"),
  clienteNombre: text("cliente_nombre").notNull(),
  ciudad: varchar("ciudad", { length: 120 }),
  obra: text("obra"),

  // Antecedentes del color
  colorId: varchar("color_id"), // si se eligió de la carta
  colorCodigo: varchar("color_codigo", { length: 60 }).notNull(), // "SW 7019"
  colorNombre: text("color_nombre"),
  cartilla: varchar("cartilla", { length: 60 }), // PANORAMICA | SW | "RAL", "NCS"…
  linea: text("linea").notNull(), // línea a desarrollar: "Textu EIFS G-25"
  base: text("base"), // "Base oscura"
  formato: text("formato"), // "4 galones"
  cantidad: text("cantidad"), // para cotizar: cuánto se estima vender
  // Si es por continuación de obra
  patron: text("patron"),
  lote: text("lote"),
  observaciones: text("observaciones"),
  adjuntos: jsonb("adjuntos").notNull().default(sql`'[]'::jsonb`), // [{ url, nombre }]

  // Costo en dos pasos (oct-2026): un químico de laboratorio carga la fórmula en
  // gramos (queda "por costear") y otro le pone el costo. La fórmula en gramos
  // es interna de laboratorio: quien pide recibe solo el costo.
  formulaGramos: jsonb("formula_gramos"), // { para, base, observaciones, items: [{ componente, gramos }] }
  formuladaPorId: varchar("formulada_por_id"),
  formuladaPorNombre: text("formulada_por_nombre"),
  formuladaAt: timestamp("formulada_at", { withTimezone: true }),

  // Respuesta de laboratorio
  formulaId: varchar("formula_id"),
  precio: numeric("precio", { precision: 15, scale: 2 }),
  precioUnidad: text("precio_unidad"), // "por galón", "por tineta"…
  respuesta: text("respuesta"), // observaciones de laboratorio o motivo del rechazo
  respondidaPorId: varchar("respondida_por_id"),
  respondidaPorNombre: text("respondida_por_nombre"),
  respondidaAt: timestamp("respondida_at", { withTimezone: true }),

  solicitanteId: varchar("solicitante_id"),
  solicitanteNombre: text("solicitante_nombre"),
  supervisorId: varchar("supervisor_id"),
  // Para marcar lo no leído de cada lado.
  vistaSolicitanteAt: timestamp("vista_solicitante_at", { withTimezone: true }),
  vistaLaboratorioAt: timestamp("vista_laboratorio_at", { withTimezone: true }),
  ultimoMovimientoAt: timestamp("ultimo_movimiento_at", { withTimezone: true }).defaultNow(),
  ultimoMovimientoDe: varchar("ultimo_movimiento_de", { length: 20 }), // solicitante | laboratorio

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  solicitanteIdx: index("IDX_tinto_solicitudes_solicitante").on(table.solicitanteId),
  estadoIdx: index("IDX_tinto_solicitudes_estado").on(table.estado),
}));

export const tintoSolicitudMensajes = pgTable("tinto_solicitud_mensajes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  solicitudId: varchar("solicitud_id").notNull(),
  autorId: varchar("autor_id"),
  autorNombre: text("autor_nombre"),
  lado: varchar("lado", { length: 20 }).notNull(), // solicitante | laboratorio
  texto: text("texto"),
  adjuntoUrl: text("adjunto_url"),
  adjuntoNombre: text("adjunto_nombre"),
  // Los cambios de estado también van al hilo, para leer la historia de corrido.
  evento: varchar("evento", { length: 30 }), // null = mensaje; creada | en_desarrollo | respondida | rechazada
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  solicitudIdx: index("IDX_tinto_solicitud_mensajes_solicitud").on(table.solicitudId),
}));

export const TIPOS_SOLICITUD_LABORATORIO = ["formula", "precio", "formula_precio"] as const;

// Lo que manda el vendedor. El estado, quién la pide y la respuesta los pone el
// servidor.
export const insertTintoSolicitudSchema = z.object({
  tipo: z.enum(TIPOS_SOLICITUD_LABORATORIO, { errorMap: () => ({ message: "Elige si necesitas fórmula, precio o las dos" }) }),
  clienteId: z.string().trim().optional().nullable(),
  clienteNombre: z.string({ required_error: "Indica el cliente" }).trim().min(1, "Indica el cliente"),
  ciudad: z.string().trim().max(120).optional().nullable(),
  obra: z.string().trim().optional().nullable(),
  colorId: z.string().trim().optional().nullable(),
  colorCodigo: z.string({ required_error: "Indica el código del color" }).trim().min(1, "Indica el código del color"),
  colorNombre: z.string().trim().optional().nullable(),
  cartilla: z.string().trim().max(60).optional().nullable(),
  linea: z.string({ required_error: "Indica la línea a desarrollar" }).trim().min(1, "Indica la línea a desarrollar"),
  base: z.string().trim().optional().nullable(),
  formato: z.string().trim().optional().nullable(),
  cantidad: z.string().trim().optional().nullable(),
  patron: z.string().trim().optional().nullable(),
  lote: z.string().trim().optional().nullable(),
  observaciones: z.string().trim().max(4000).optional().nullable(),
  adjuntos: z.array(z.object({ url: z.string().min(1), nombre: z.string().optional() })).max(10).optional(),
});

// La respuesta de laboratorio. La fórmula va por colorante con la dosis del
// formato que se desarrolló ("4 galones" → galones: 4).
export const responderTintoSolicitudSchema = z.object({
  galones: z.coerce.number().positive().max(1000).optional().nullable(),
  base: z.string().trim().max(40).optional().nullable(),
  items: z
    .array(z.object({ colorante: z.string().trim().min(1).max(10), dosis: z.string().trim().min(1).max(20) }))
    .max(8)
    .optional(),
  precio: z.coerce.number().min(0).optional().nullable(),
  precioUnidad: z.string().trim().max(60).optional().nullable(),
  respuesta: z.string().trim().max(4000).optional().nullable(),
});

// Primer paso de una solicitud de costo: la fórmula en gramos con que se costea.
export const formulaGramosSchema = z.object({
  para: z.string().trim().max(60).optional().nullable(), // para cuánto es la fórmula: "100 g", "1 galón"
  base: z.string().trim().max(60).optional().nullable(),
  items: z
    .array(z.object({ componente: z.string().trim().min(1).max(60), gramos: z.coerce.number().positive().max(1_000_000) }))
    .min(1, "Carga al menos un componente con sus gramos")
    .max(20),
  observaciones: z.string().trim().max(4000).optional().nullable(),
});
export type FormulaGramos = z.infer<typeof formulaGramosSchema>;

export type TintoSolicitud = typeof tintoSolicitudes.$inferSelect;
export type TintoSolicitudMensaje = typeof tintoSolicitudMensajes.$inferSelect;
export type InsertTintoSolicitud = z.infer<typeof insertTintoSolicitudSchema>;

// =============================================================================
// PALETA DE COLORES DEL CATÁLOGO
// -----------------------------------------------------------------------------
// Fuente de verdad del hex por nombre de color (ecommerce_products.color).
// La usan los swatches del Tomador de Pedidos / Constructor de Presupuesto.
// El match contra ep.color es case-insensitive (ver índice único en migración).
// =============================================================================
export const colorPalette = pgTable("color_palette", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombreColor: text("nombre_color").notNull(),
  hex: varchar("hex", { length: 32 }).notNull().default("#cbd5e1"),
  updatedBy: varchar("updated_by"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertColorPaletteSchema = createInsertSchema(colorPalette).omit({
  id: true,
  updatedAt: true,
}).extend({
  nombreColor: z.string().min(1, "El nombre del color es obligatorio"),
  hex: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Debe ser un hex válido, ej: #fd6301"),
});

export type ColorPalette = typeof colorPalette.$inferSelect;
export type InsertColorPalette = z.infer<typeof insertColorPaletteSchema>;

// Pedidos del eCommerce - Purchases made from ecommerce that need approval from salesperson
export const ecommerceOrders = pgTable("ecommerce_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clientId: varchar("client_id").notNull(), // FK to users.id (client user)
  clientName: text("client_name").notNull(), // Client name for display
  clientEmail: varchar("client_email"), // Client email
  clientPhone: varchar("client_phone"), // Client phone

  // Assigned salesperson and supervisor
  assignedSalespersonId: varchar("assigned_salesperson_id"), // FK to users.id (salesperson)
  assignedSalespersonName: varchar("assigned_salesperson_name"), // Salesperson name for display
  assignedSupervisorId: varchar("assigned_supervisor_id"), // FK to users.id (supervisor)

  // Order details (JSON for flexibility)
  items: jsonb("items").notNull(), // Array of {productId, productName, sku, quantity, unitPrice, totalPrice}
  subtotal: numeric("subtotal", { precision: 15, scale: 2 }).notNull(),
  tax: numeric("tax", { precision: 15, scale: 2 }).notNull(),
  total: numeric("total", { precision: 15, scale: 2 }).notNull(),

  // Quién armó el pedido. Normalmente es el propio titular (clientId), pero si lo
  // hizo un comprador (sub-usuario del cliente) acá queda su identidad: el pedido
  // sigue perteneciendo a la cuenta del titular para precios, crédito y panel.
  createdByUserId: varchar("created_by_user_id"),
  createdByName: varchar("created_by_name"),

  // Order status flow
  // pending_client → esperando la aprobación del titular (pedido armado por un comprador).
  // Recién cuando el titular aprueba entra al flujo normal (pending / approved).
  status: varchar("status").default("pending"), // pending_client, pending, approved, modified, rejected, sent
  notes: text("notes"), // Client notes or special instructions
  shippingAddress: text("shipping_address"), // Shipping/delivery address

  // Approval tracking
  approvedAt: timestamp("approved_at"),
  approvedById: varchar("approved_by_id"), // FK to users.id (who approved)
  modifiedAt: timestamp("modified_at"),
  modifiedById: varchar("modified_by_id"), // FK to users.id (who modified)

  // Ingreso (recepción marca el pedido como ingresado al ERP)
  ingresadoAt: timestamp("ingresado_at"),
  ingresadoById: varchar("ingresado_by_id"),
  ingresadoNotes: text("ingresado_notes"),

  // Descarte / rechazo del pedido (motivo + auditoría)
  rejectedAt: timestamp("rejected_at"),
  rejectedById: varchar("rejected_by_id"),
  rejectedReason: text("rejected_reason"),

  // Visto bueno del titular sobre un pedido armado por uno de sus compradores.
  // Es previo (y distinto) a la aprobación de Panorámica: recién cuando el titular
  // aprueba, el pedido sale de 'pending_client' y le llega al equipo comercial.
  clientApprovedAt: timestamp("client_approved_at"),
  clientApprovedById: varchar("client_approved_by_id"),
  clientRejectedAt: timestamp("client_rejected_at"),
  clientRejectedById: varchar("client_rejected_by_id"),
  clientRejectedReason: text("client_rejected_reason"),

  // Pedido sugerido: admin/supervisor envía pre-armado al cliente; cliente acepta/modifica/rechaza
  isSuggested: boolean("is_suggested").notNull().default(false),
  suggestedById: varchar("suggested_by_id"),
  suggestedByName: varchar("suggested_by_name"),
  suggestedAt: timestamp("suggested_at"),
  suggestedResponseAt: timestamp("suggested_response_at"),

  // Quote reference (if converted to quote)
  quoteId: varchar("quote_id"), // FK to quotes.id

  // Payment information
  paymentCondition: varchar("payment_condition"),
  paymentReceiptUrl: text("payment_receipt_url"),
  purchaseOrderPdfUrl: text("purchase_order_pdf_url"), // Optional OC PDF uploaded by client at checkout

  // Invoice PDFs uploaded by admin
  invoiceUrls: jsonb("invoice_urls").default(sql`'[]'::jsonb`), // Array of {url, name, uploadedAt}

  // Descuento de sucursal aplicado en este pedido (snapshot al momento de creación/recálculo).
  // Se persiste para que el panel pueda mostrarlo sin recalcular y para auditoría histórica.
  branchDiscountPercent: numeric("branch_discount_percent", { precision: 5, scale: 2 }).notNull().default("0"),
  priceListUsed: varchar("price_list_used"), // lcen aplicado (ej: LP01, LP02)

  // Seguimiento público (sin login): código opaco que el cliente usa para rastrear su pedido.
  trackingCode: varchar("tracking_code"),
  // Puente al ERP/TMS: se completa cuando el pedido se ingresa al ERP (idmaeedo = idErp del TMS).
  erpIdmaeedo: numeric("erp_idmaeedo", { precision: 20, scale: 0 }),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  clientIdIdx: index("IDX_ecommerce_orders_client_id").on(table.clientId),
  salespersonIdIdx: index("IDX_ecommerce_orders_salesperson_id").on(table.assignedSalespersonId),
  statusIdx: index("IDX_ecommerce_orders_status").on(table.status),
  trackingCodeIdx: uniqueIndex("UQ_ecommerce_orders_tracking_code").on(table.trackingCode),
}));

// Notificaciones - Sistema robusto de notificaciones internas
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // Destinatario (solo para notificaciones personales)
  userId: varchar("user_id"), // FK to users.id (solo para targetType='personal')

  // Tipo de notificación
  targetType: varchar("target_type").notNull().default('personal'), // 'personal', 'general', 'departamento'
  department: varchar("department"), // Para targetType='departamento': 'laboratorio', 'logistica', 'finanzas', 'ventas', 'produccion', 'planificacion', etc.

  // Contenido
  type: varchar("type").notNull(), // 'manual', 'stock_bajo', 'stock_critico', 'producto_agotado', 'ecommerce_order', 'task_assigned', etc.
  title: varchar("title").notNull(),
  message: text("message").notNull(),
  priority: varchar("priority").default("media"), // 'baja', 'media', 'alta', 'critica'

  // Referencias relacionadas
  relatedOrderId: varchar("related_order_id"), // FK to ecommerce_orders.id
  relatedQuoteId: varchar("related_quote_id"), // FK to quotes.id
  relatedTaskId: varchar("related_task_id"), // FK to tasks.id
  relatedReclamoId: varchar("related_reclamo_id"), // FK to reclamos_generales.id
  relatedInventoryProductId: varchar("related_inventory_product_id"), // FK to inventory_products.id
  relatedWarehouseId: varchar("related_warehouse_id"), // FK to warehouses.id

  // Estado (DEPRECATED - usar notification_reads en su lugar para seguimiento individual)
  read: boolean("read").default(false),
  readAt: timestamp("read_at"),

  // Archivado
  isArchived: boolean("is_archived").default(false),
  archivedAt: timestamp("archived_at"),

  // Expiración
  expiresAt: timestamp("expires_at"), // Fecha de expiración opcional

  // URL de acción
  actionUrl: varchar("action_url"),

  // Creador
  createdBy: varchar("created_by").notNull().default('system'), // FK to users.id (quien creó la notificación)
  createdByName: varchar("created_by_name"), // Nombre del creador

  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("IDX_notifications_user_id").on(table.userId),
  targetTypeIdx: index("IDX_notifications_target_type").on(table.targetType),
  departmentIdx: index("IDX_notifications_department").on(table.department),
  typeIdx: index("IDX_notifications_type").on(table.type),
  priorityIdx: index("IDX_notifications_priority").on(table.priority),
  readIdx: index("IDX_notifications_read").on(table.read),
  isArchivedIdx: index("IDX_notifications_is_archived").on(table.isArchived),
  createdByIdx: index("IDX_notifications_created_by").on(table.createdBy),
}));

// Configuración de notificaciones por email
export const emailNotificationSettings = pgTable("email_notification_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // Tipo de notificación
  notificationType: varchar("notification_type").notNull().unique(), // 'pedido_nuevo', 'reclamo_nuevo', 'cotizacion_convertida', 'stock_bajo', 'tarea_asignada', 'alerta_inactividad'

  // Configuración
  enabled: boolean("enabled").default(true),
  recipients: text("recipients"), // Lista de emails separados por coma
  ccRecipients: text("cc_recipients"), // Copia a estos emails

  // Descripción para el UI
  displayName: varchar("display_name").notNull(),
  description: text("description"),

  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type EmailNotificationSetting = typeof emailNotificationSettings.$inferSelect;
export type InsertEmailNotificationSetting = typeof emailNotificationSettings.$inferInsert;

// ==================================================================================
// SOLICITUD DE CRÉDITO
// ==================================================================================
//
// El vendedor pide crédito para un cliente y Finanzas resuelve. Antes esto era
// un formulario maqueta dentro de /facturas: al enviarlo hacía console.log y
// limpiaba los campos, así que la solicitud no llegaba a ninguna parte.
//
// La carpeta tributaria va como URL, no como binario: los archivos ya se suben
// por /api/upload (Supabase/Object Storage/local según el deploy) y acá se
// guarda dónde quedó, igual que el resto de los adjuntos del sistema.
export const solicitudesCredito = pgTable("solicitudes_credito", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // Qué se pide: crédito para un cliente nuevo o un aumento de la línea de uno
  // que ya compra (pedido del gerente comercial, sep-2026). Las solicitudes
  // anteriores a este campo son todas de cliente nuevo.
  tipo: varchar("tipo", { length: 20 }).notNull().default("nueva"), // nueva | aumento

  // A quién se le pide el crédito
  clienteId: varchar("cliente_id"), // FK a clients.id cuando el cliente ya existe
  razonSocial: text("razon_social").notNull(),
  rut: varchar("rut", { length: 20 }).notNull(),
  // Obligatorios en una solicitud nueva: los exige el formulario. En un aumento
  // salen de la ficha del cliente, que puede tenerlos incompletos, y Finanzas ya
  // lo conoce: por eso la columna acepta vacíos.
  direccion: text("direccion"),
  ciudad: varchar("ciudad", { length: 120 }),
  telefono: varchar("telefono", { length: 40 }),
  giro: text("giro"),
  // Son dos correos distintos y se usan para cosas distintas: a cobranza se le
  // mandan los estados de cuenta, al receptor DTE le llegan las facturas
  // electrónicas. Mezclados en un solo campo, la factura terminaba en la casilla
  // equivocada. El de cobranza es opcional; el DTE no, sin él no se factura.
  correo: varchar("correo", { length: 160 }),
  correoDte: varchar("correo_dte", { length: 160 }),

  // Socios y representante legal
  socio1Nombre: text("socio1_nombre"),
  socio1Direccion: text("socio1_direccion"),
  socio2Nombre: text("socio2_nombre"),
  socio2Direccion: text("socio2_direccion"),
  representanteNombre: text("representante_nombre"),
  representanteCedula: varchar("representante_cedula", { length: 20 }),

  // Bancos
  banco1: varchar("banco1", { length: 120 }),
  cuenta1: varchar("cuenta1", { length: 60 }),
  sucursal1: varchar("sucursal1", { length: 120 }),
  banco2: varchar("banco2", { length: 120 }),
  cuenta2: varchar("cuenta2", { length: 60 }),
  sucursal2: varchar("sucursal2", { length: 120 }),

  // Montos. En un aumento, lo solicitado y lo aprobado son la línea TOTAL que
  // queda, no lo que se le suma a la actual.
  creditoSolicitado: numeric("credito_solicitado", { precision: 15, scale: 2 }).notNull(),
  creditoAprobado: numeric("credito_aprobado", { precision: 15, scale: 2 }),

  // Plazo de pago pedido, en días. Nullable porque las solicitudes anteriores a
  // este campo no lo tienen: se muestran sin plazo en vez de inventarles uno.
  diasSolicitados: integer("dias_solicitados"),
  // Plazo que Finanzas aprueba, que puede ser distinto del pedido. Solo se llena
  // al aprobar.
  diasAprobados: integer("dias_aprobados"),

  // Solo en un aumento: la línea y los días de crédito que el cliente tenía al
  // pedirlo, y por qué necesita más. Se guarda la foto del momento porque la
  // ficha cambia —justamente cuando se aprueba— y después no se sabría desde
  // dónde se subió. Línea null = el cliente no tenía línea.
  creditoActual: numeric("credito_actual", { precision: 15, scale: 2 }),
  diasActuales: integer("dias_actuales"),
  motivo: text("motivo"),

  // Carpeta tributaria (el adjunto que pide Finanzas para evaluar)
  carpetaTributariaUrl: text("carpeta_tributaria_url"),
  carpetaTributariaNombre: text("carpeta_tributaria_nombre"),

  // Flujo: la crea el vendedor y la resuelve Finanzas
  estado: varchar("estado", { length: 20 }).notNull().default("enviada"), // enviada | analizando | aprobada | rechazada
  observaciones: text("observaciones"),
  solicitanteId: varchar("solicitante_id"),
  solicitanteNombre: text("solicitante_nombre"),
  supervisorId: varchar("supervisor_id"), // el del vendedor al momento de enviarla
  resueltaPorId: varchar("resuelta_por_id"),
  resueltaPorNombre: text("resuelta_por_nombre"),
  resueltaAt: timestamp("resuelta_at", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  solicitanteIdx: index("IDX_solicitudes_credito_solicitante").on(table.solicitanteId),
  estadoIdx: index("IDX_solicitudes_credito_estado").on(table.estado),
  createdIdx: index("IDX_solicitudes_credito_created").on(table.createdAt),
}));

export const ESTADOS_SOLICITUD_CREDITO = ["enviada", "aprobada", "rechazada"] as const;
export type EstadoSolicitudCredito = (typeof ESTADOS_SOLICITUD_CREDITO)[number];

/** Plazos de pago que se ofrecen en el formulario. El tope es 60 días. */
export const DIAS_SOLICITUD_CREDITO = [30, 45, 60] as const;
export type DiasSolicitudCredito = (typeof DIAS_SOLICITUD_CREDITO)[number];

/** Crédito para un cliente nuevo, o aumento de la línea de uno que ya compra. */
export const TIPOS_SOLICITUD_CREDITO = ["nueva", "aumento"] as const;
export type TipoSolicitudCredito = (typeof TIPOS_SOLICITUD_CREDITO)[number];

// Lo que manda el vendedor, común a los dos tipos. Todo lo del flujo (estado,
// quién la envió, quién la resolvió) lo pone el servidor: son datos de
// auditoría, no del formulario.
const solicitudCreditoBaseSchema = createInsertSchema(solicitudesCredito)
  .omit({
    id: true,
    tipo: true,
    estado: true,
    creditoAprobado: true,
    diasAprobados: true,
    creditoActual: true,
    diasActuales: true,
    motivo: true,
    observaciones: true,
    solicitanteId: true,
    solicitanteNombre: true,
    supervisorId: true,
    resueltaPorId: true,
    resueltaPorNombre: true,
    resueltaAt: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    razonSocial: z.string().trim().min(1, "La razón social es obligatoria"),
    rut: z.string().trim().min(1, "El RUT es obligatorio"),
    correo: z
      .string()
      .trim()
      .email("Correo de cobranza inválido")
      .optional()
      .or(z.literal(""))
      .or(z.null()),
    creditoSolicitado: z.coerce.number().positive("El crédito solicitado tiene que ser mayor que cero"),
    diasSolicitados: z.coerce
      .number()
      .refine((v) => (DIAS_SOLICITUD_CREDITO as readonly number[]).includes(v), "Elige un plazo de pago válido"),
  });

// Cliente nuevo: los datos de la empresa los escribe el vendedor y sin ellos
// Finanzas no tiene a quién evaluar. Son las mismas reglas de siempre.
const solicitudCreditoNuevaSchema = solicitudCreditoBaseSchema.extend({
  tipo: z.literal("nueva"),
  direccion: z.string().trim().min(1, "La dirección es obligatoria"),
  ciudad: z.string().trim().min(1, "La ciudad es obligatoria"),
  telefono: z.string().trim().min(1, "El teléfono es obligatorio"),
  correoDte: z.string().trim().min(1, "El correo DTE es obligatorio").email("Correo DTE inválido"),
});

/** Un dato que viene de la ficha del cliente: puede faltar, y vacío se guarda como null. */
const datoDeFicha = z
  .string()
  .trim()
  .nullish()
  .transform((valor) => valor || null);

// Aumento de la línea de un cliente que ya compra. Finanzas ya lo conoce: los
// datos de contacto salen de su ficha, completos o no. Lo que no puede faltar
// es por qué se pide.
const solicitudCreditoAumentoSchema = solicitudCreditoBaseSchema.extend({
  tipo: z.literal("aumento"),
  direccion: datoDeFicha,
  ciudad: datoDeFicha,
  telefono: datoDeFicha,
  correoDte: z.string().trim().email("Correo DTE inválido").optional().or(z.literal("")).or(z.null()),
  creditoActual: z.coerce.number().min(0).nullish(),
  diasActuales: z.coerce.number().int().min(0).nullish(),
  motivo: z.string().trim().min(1, "El motivo del aumento es obligatorio").max(2000),
});

export const insertSolicitudCreditoSchema = z
  .preprocess(
    // Sin tipo es una solicitud nueva: así llegaban todas antes del aumento, y
    // así las sigue mandando una pestaña abierta con la versión anterior.
    (datos) =>
      datos && typeof datos === "object" && (datos as { tipo?: unknown }).tipo == null
        ? { ...datos, tipo: "nueva" }
        : datos,
    z.discriminatedUnion("tipo", [solicitudCreditoNuevaSchema, solicitudCreditoAumentoSchema]),
  )
  .superRefine((datos, ctx) => {
    // Un aumento tiene que subir la línea. Si el cliente no tenía línea (null
    // o 0), cualquier monto es subirla.
    const actual = datos.tipo === "aumento" ? datos.creditoActual ?? 0 : 0;
    if (actual > 0 && datos.creditoSolicitado <= actual) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["creditoSolicitado"],
        message: "La línea solicitada tiene que ser mayor que la actual",
      });
    }
  });

/**
 * Resolución de Finanzas: aprobar (con monto), rechazar (con motivo) o dejarla
 * "analizando" —un paso intermedio: la solicitud sigue pendiente y se resuelve
 * más adelante, pero el vendedor ve que ya la están mirando (pedido del
 * usuario, sep-2026)—.
 */
export const resolverSolicitudCreditoSchema = z.object({
  estado: z.enum(["analizando", "aprobada", "rechazada"]),
  creditoAprobado: z.coerce.number().min(0).optional().nullable(),
  diasAprobados: z.coerce.number().int().min(1).max(365).optional().nullable(),
  observaciones: z.string().trim().max(2000).optional().nullable(),
});

export type SolicitudCredito = typeof solicitudesCredito.$inferSelect;
export type InsertSolicitudCredito = z.infer<typeof insertSolicitudCreditoSchema>;

// ==================================================================================
// NUEVO CLIENTE
// ==================================================================================
//
// El vendedor pide el alta de un cliente y Administración lo crea en el ERP. La
// solicitud sale por correo a Franco con copia al supervisor del vendedor.
//
// Acá NO se crea el cliente: se registra la solicitud con todo lo que hace falta
// para crearlo bien a la primera. La mitad de estos datos (el receptor de
// documentos, si la factura necesita orden de compra o guía) hoy se piden por
// WhatsApp y se pierden; por eso son obligatorios en el formulario.
//
// Todos los clientes son facturadores electrónicos, así que los datos del
// receptor del documento no son opcionales para ningún segmento.
export const solicitudesNuevoCliente = pgTable("solicitudes_nuevo_cliente", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // Identificación del cliente a crear
  segmento: varchar("segmento", { length: 120 }).notNull(),
  rut: varchar("rut", { length: 20 }).notNull(),
  razonSocial: text("razon_social").notNull(),
  giro: text("giro").notNull(),
  telefonos: varchar("telefonos", { length: 120 }).notNull(),
  correoEmpresa: varchar("correo_empresa", { length: 160 }).notNull(),
  ciudad: varchar("ciudad", { length: 120 }).notNull(),
  comuna: varchar("comuna", { length: 120 }).notNull(),
  direccion: text("direccion").notNull(),

  // Vendedor a cargo y cómo arranca comercialmente
  vendedorId: varchar("vendedor_id"),
  vendedorNombre: text("vendedor_nombre").notNull(),
  condicionVenta: varchar("condicion_venta", { length: 80 }).notNull(),

  // Quién recibe la factura electrónica del lado del cliente
  receptorNombre: text("receptor_nombre").notNull(),
  receptorCorreo: varchar("receptor_correo", { length: 160 }).notNull(),
  receptorTelefono: varchar("receptor_telefono", { length: 60 }).notNull(),

  // Qué tiene que llevar el XML de la factura para que el cliente la acepte
  requiereOrdenCompra: boolean("requiere_orden_compra").notNull().default(true),
  requiereGuiaDespacho: boolean("requiere_guia_despacho").notNull().default(true),

  // Flujo: la envía el vendedor, Administración la procesa
  estado: varchar("estado", { length: 20 }).notNull().default("enviada"), // enviada | creado | rechazada
  observaciones: text("observaciones"),
  clienteId: varchar("cliente_id"), // FK a clients.id cuando ya quedó creado en el ERP
  solicitanteId: varchar("solicitante_id"),
  solicitanteNombre: text("solicitante_nombre"),
  supervisorId: varchar("supervisor_id"), // el del vendedor al momento de enviarla
  resueltaPorId: varchar("resuelta_por_id"),
  resueltaPorNombre: text("resuelta_por_nombre"),
  resueltaAt: timestamp("resuelta_at", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  solicitanteIdx: index("IDX_solicitudes_nuevo_cliente_solicitante").on(table.solicitanteId),
  estadoIdx: index("IDX_solicitudes_nuevo_cliente_estado").on(table.estado),
  createdIdx: index("IDX_solicitudes_nuevo_cliente_created").on(table.createdAt),
}));

export const ESTADOS_SOLICITUD_NUEVO_CLIENTE = ["enviada", "creado", "rechazada"] as const;
export type EstadoSolicitudNuevoCliente = (typeof ESTADOS_SOLICITUD_NUEVO_CLIENTE)[number];

/**
 * Condiciones de venta con las que puede partir un cliente nuevo.
 * Es una lista corta a propósito: el resto de las condiciones del ERP se
 * negocian después, no al momento del alta.
 */
export const CONDICIONES_VENTA_NUEVO_CLIENTE = [
  "CRÉDITO 30 DÍAS",
  "TRANSFERENCIA",
  "LINK DE PAGO (BANCO SANTANDER)",
] as const;

// Lo que manda el vendedor. Todo lo del flujo (estado, quién la envió, quién la
// resolvió) lo pone el servidor: son datos de auditoría, no del formulario.
export const insertSolicitudNuevoClienteSchema = createInsertSchema(solicitudesNuevoCliente)
  .omit({
    id: true,
    estado: true,
    observaciones: true,
    clienteId: true,
    solicitanteId: true,
    solicitanteNombre: true,
    supervisorId: true,
    resueltaPorId: true,
    resueltaPorNombre: true,
    resueltaAt: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    segmento: z.string().trim().min(1, "El segmento es obligatorio"),
    rut: z.string().trim().min(1, "El RUT es obligatorio"),
    razonSocial: z.string().trim().min(1, "La razón social es obligatoria"),
    giro: z.string().trim().min(1, "El giro es obligatorio"),
    telefonos: z.string().trim().min(1, "El teléfono es obligatorio"),
    correoEmpresa: z.string().trim().email("El correo de la empresa es inválido"),
    ciudad: z.string().trim().min(1, "La ciudad es obligatoria"),
    comuna: z.string().trim().min(1, "La comuna es obligatoria"),
    direccion: z.string().trim().min(1, "La dirección es obligatoria"),
    vendedorNombre: z.string().trim().min(1, "El vendedor es obligatorio"),
    condicionVenta: z.string().trim().min(1, "La condición de venta es obligatoria"),
    receptorNombre: z.string().trim().min(1, "El nombre de quien recibe los documentos es obligatorio"),
    receptorCorreo: z.string().trim().email("El correo de quien recibe los documentos es inválido"),
    receptorTelefono: z.string().trim().min(1, "El teléfono de quien recibe los documentos es obligatorio"),
    requiereOrdenCompra: z.coerce.boolean().default(true),
    requiereGuiaDespacho: z.coerce.boolean().default(true),
  });

/** Resolución de Administración: cliente creado (con su código) o rechazado (con motivo). */
export const resolverSolicitudNuevoClienteSchema = z.object({
  estado: z.enum(["creado", "rechazada"]),
  observaciones: z.string().trim().max(2000).optional().nullable(),
});

export type SolicitudNuevoCliente = typeof solicitudesNuevoCliente.$inferSelect;
export type InsertSolicitudNuevoCliente = z.infer<typeof insertSolicitudNuevoClienteSchema>;

// ==================================================================================
// SOLICITUD DE MUESTRA
// ==================================================================================
//
// El vendedor pide una muestra para un cliente que ya existe: producto del
// catálogo, un color o material de exhibición (oct-2026).
//
// Flujo: el supervisor de quien la pide la aprueba o la rechaza → queda "en
// curso": Franco (Administración) crea la NVV, y laboratorio y logística la
// preparan conversando en el hilo con el vendedor, el supervisor y Franco →
// Franco la cierra cuando la muestra se entregó.
export const solicitudesMuestra = pgTable("solicitudes_muestra", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  numero: integer("numero").generatedByDefaultAsIdentity(),
  tipo: varchar("tipo", { length: 20 }).notNull(), // producto | color | material
  estado: varchar("estado", { length: 20 }).notNull().default("pendiente"), // pendiente | en_curso | rechazada | cerrada

  // Siempre un cliente que ya existe en el maestro
  clienteId: varchar("cliente_id").notNull(),
  clienteNombre: text("cliente_nombre").notNull(),
  clienteRut: varchar("cliente_rut", { length: 20 }),
  obra: text("obra"), // en pantalla "Obra / Sucursal" (producto y color) o "Sucursal" (material), oct-2026

  // Qué se pide: [{ producto, sku, color, formato, cantidad }]. En Producto de Línea se elige
  // de la lista de precios (sku y formato vienen de ahí, sin color). El formato es el envase
  // ("1/4 de Galón, Galón"); en material de exhibición, la cantidad ("20 unidades").
  items: jsonb("items").notNull().default(sql`'[]'::jsonb`),
  motivo: text("motivo"),

  solicitanteId: varchar("solicitante_id"),
  solicitanteNombre: text("solicitante_nombre"),
  supervisorId: varchar("supervisor_id"), // el de quien la pide, al momento de enviarla

  // Aprobación del supervisor (o el motivo del rechazo)
  aprobadaPorId: varchar("aprobada_por_id"),
  aprobadaPorNombre: text("aprobada_por_nombre"),
  aprobadaAt: timestamp("aprobada_at", { withTimezone: true }),
  motivoRechazo: text("motivo_rechazo"),

  // Lo que hace Franco mientras está en curso
  nvvNumero: varchar("nvv_numero", { length: 40 }),
  nvvRegistradaPorNombre: text("nvv_registrada_por_nombre"),
  nvvRegistradaAt: timestamp("nvv_registrada_at", { withTimezone: true }),
  cerradaPorId: varchar("cerrada_por_id"),
  cerradaPorNombre: text("cerrada_por_nombre"),
  cerradaAt: timestamp("cerrada_at", { withTimezone: true }),

  // Laboratorio la deja lista para que el vendedor la retire (nov-2026): dónde
  // está y el día en que quedó lista (lo escribe quien la marca; por defecto, hoy).
  listaUbicacion: text("lista_ubicacion"),
  listaFecha: date("lista_fecha"),
  listaPorId: varchar("lista_por_id"),
  listaPorNombre: text("lista_por_nombre"),
  listaRegistradaAt: timestamp("lista_registrada_at", { withTimezone: true }),

  ultimoMovimientoAt: timestamp("ultimo_movimiento_at", { withTimezone: true }).defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  solicitanteIdx: index("IDX_solicitudes_muestra_solicitante").on(table.solicitanteId),
  supervisorIdx: index("IDX_solicitudes_muestra_supervisor").on(table.supervisorId),
  estadoIdx: index("IDX_solicitudes_muestra_estado").on(table.estado),
}));

// El hilo de cada muestra: mensajes y, como eventos, los cambios de estado.
export const solicitudMuestraMensajes = pgTable("solicitud_muestra_mensajes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  solicitudId: varchar("solicitud_id").notNull(),
  autorId: varchar("autor_id"),
  autorNombre: text("autor_nombre"),
  autorRol: varchar("autor_rol", { length: 40 }), // "Vendedor", "Supervisor", "Laboratorio"… para leer el hilo
  texto: text("texto"),
  adjuntoUrl: text("adjunto_url"),
  adjuntoNombre: text("adjunto_nombre"),
  evento: varchar("evento", { length: 30 }), // null = mensaje; creada | aprobada | rechazada | nvv | lista | cerrada
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  solicitudIdx: index("IDX_solicitud_muestra_mensajes_solicitud").on(table.solicitudId),
}));

export const TIPOS_SOLICITUD_MUESTRA = ["producto", "color", "material"] as const;
export const ESTADOS_SOLICITUD_MUESTRA = ["pendiente", "en_curso", "rechazada", "cerrada"] as const;

// Lo que manda el vendedor. Estado, quién la pide y su supervisor los pone el servidor.
export const insertSolicitudMuestraSchema = z.object({
  tipo: z.enum(TIPOS_SOLICITUD_MUESTRA, { errorMap: () => ({ message: "Elige qué tipo de muestra necesitas" }) }),
  clienteId: z.string({ required_error: "Elige el cliente de la lista" }).trim().min(1, "Elige el cliente de la lista"),
  clienteNombre: z.string().trim().min(1, "Elige el cliente de la lista"),
  clienteRut: z.string().trim().max(20).optional().nullable(),
  obra: z.string().trim().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        producto: z.string().trim().min(1, "Indica el producto de cada línea").max(300),
        // Producto de Línea: el código del producto elegido de la lista de precios.
        sku: z.string().trim().max(60).optional().nullable(),
        color: z.string().trim().max(120).optional().nullable(),
        formato: z.string().trim().min(1, "Indica el formato de cada línea").max(120),
        // Producto de Línea y Desarrollo: cuántas unidades (en material, la cantidad va en `formato`).
        cantidad: z.coerce.number().int("La cantidad va en unidades enteras").positive("La cantidad tiene que ser mayor que cero").max(9999).optional().nullable(),
      }),
    )
    .min(1, "Agrega al menos un producto")
    .max(15),
  motivo: z.string().trim().max(4000).optional().nullable(),
});

export type SolicitudMuestra = typeof solicitudesMuestra.$inferSelect;
export type SolicitudMuestraMensaje = typeof solicitudMuestraMensajes.$inferSelect;
export type InsertSolicitudMuestra = z.infer<typeof insertSolicitudMuestraSchema>;
export type ItemSolicitudMuestra = InsertSolicitudMuestra["items"][number];

// Suscripciones Web Push (PWA): una fila por dispositivo/navegador suscrito.
// El endpoint es único por dispositivo; si otro usuario inicia sesión en el
// mismo dispositivo, la suscripción se reasigna (upsert por endpoint).
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(), // FK to users.id
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
  lastUsedAt: timestamp("last_used_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("IDX_push_subscriptions_user_id").on(table.userId),
}));

export type PushSubscriptionRow = typeof pushSubscriptions.$inferSelect;
export type InsertPushSubscription = typeof pushSubscriptions.$inferInsert;

export const insertEmailNotificationSettingSchema = createInsertSchema(emailNotificationSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Configuración SMTP
export const smtpConfig = pgTable("smtp_config", {
  id: varchar("id").primaryKey().default("default"),
  host: varchar("host").notNull().default("smtp.gmail.com"),
  port: integer("port").notNull().default(587),
  email: varchar("email").notNull().default(""),
  password: varchar("password").notNull().default(""),
  fromName: varchar("from_name").default("Panoramica"),
  // OAuth fields for Gmail
  authMethod: varchar("auth_method").default("password"), // 'password' or 'oauth'
  oauthAccessToken: text("oauth_access_token"),
  oauthRefreshToken: text("oauth_refresh_token"),
  oauthTokenExpiry: timestamp("oauth_token_expiry"),
  oauthEmail: varchar("oauth_email"), // Email from OAuth
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type SmtpConfig = typeof smtpConfig.$inferSelect;
export type InsertSmtpConfig = typeof smtpConfig.$inferInsert;

// Historial de correos enviados
export const emailLogs = pgTable("email_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // Información del correo
  recipient: text("recipient").notNull(), // Destinatario(s)
  subject: varchar("subject").notNull(),
  notificationType: varchar("notification_type"), // Tipo de notificación que generó el correo

  // Estado del envío
  status: varchar("status").notNull().default("pending"), // 'pending', 'sent', 'failed'
  errorMessage: text("error_message"), // Si falló, descripción del error

  // Metadata
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  statusIdx: index("IDX_email_logs_status").on(table.status),
  notificationTypeIdx: index("IDX_email_logs_notification_type").on(table.notificationType),
  createdAtIdx: index("IDX_email_logs_created_at").on(table.createdAt),
}));

export type EmailLog = typeof emailLogs.$inferSelect;
export type InsertEmailLog = typeof emailLogs.$inferInsert;

export const insertEmailLogSchema = createInsertSchema(emailLogs).omit({
  id: true,
  createdAt: true,
});

// Configuración WhatsApp Business API
export const whatsappConfig = pgTable("whatsapp_config", {
  id: varchar("id").primaryKey().default("default"),
  phoneNumberId: varchar("phone_number_id"),
  businessAccountId: varchar("business_account_id"),
  accessToken: text("access_token"),
  webhookVerifyToken: varchar("webhook_verify_token"),
  connectionStatus: varchar("connection_status").default("unknown"), // 'connected', 'disconnected', 'error', 'unknown'
  lastConnectionTest: timestamp("last_connection_test"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type WhatsAppConfig = typeof whatsappConfig.$inferSelect;
export type InsertWhatsAppConfig = typeof whatsappConfig.$inferInsert;

// Tabla de seguimiento de lecturas de notificaciones
export const notificationReads = pgTable("notification_reads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  notificationId: varchar("notification_id").notNull(), // FK to notifications.id
  userId: varchar("user_id").notNull(), // FK to users.id (quien leyó)

  readAt: timestamp("read_at").defaultNow(),
}, (table) => ({
  notificationUserIdx: unique("notification_user_unique").on(table.notificationId, table.userId), // Un usuario solo puede leer una vez cada notificación
  notificationIdIdx: index("IDX_notification_reads_notification_id").on(table.notificationId),
  userIdIdx: index("IDX_notification_reads_user_id").on(table.userId),
}));

// Relations for ecommerce orders
export const ecommerceOrdersRelations = relations(ecommerceOrders, ({ one }) => ({
  client: one(users, {
    fields: [ecommerceOrders.clientId],
    references: [users.id],
  }),
  assignedSalesperson: one(users, {
    fields: [ecommerceOrders.assignedSalespersonId],
    references: [users.id],
  }),
  assignedSupervisor: one(users, {
    fields: [ecommerceOrders.assignedSupervisorId],
    references: [users.id],
  }),
}));

// Relations for notifications
export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  relatedOrder: one(ecommerceOrders, {
    fields: [notifications.relatedOrderId],
    references: [ecommerceOrders.id],
  }),
}));

// Types for ecommerce orders
export type EcommerceOrder = typeof ecommerceOrders.$inferSelect;
export type InsertEcommerceOrder = typeof ecommerceOrders.$inferInsert;

// Types for notifications
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;
export type NotificationRead = typeof notificationReads.$inferSelect;
export type InsertNotificationRead = typeof notificationReads.$inferInsert;

// Schemas for ecommerce orders
export const insertEcommerceOrderSchema = createInsertSchema(ecommerceOrders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  items: z.array(z.object({
    productId: z.string().optional(),
    productName: z.string(),
    sku: z.string().optional(),
    quantity: z.number().positive(),
    unitPrice: z.number().positive(),
    totalPrice: z.number().positive(),
  })),
  subtotal: z.number().nonnegative(),
  tax: z.number().nonnegative(),
  total: z.number().positive(),
  shippingAddress: z.string().optional().nullable(),
});

// Schemas for notifications
export const insertNotificationSchema = createInsertSchema(notifications, {
  targetType: z.enum(['personal', 'general', 'departamento']),
  department: z.enum(['laboratorio', 'logistica', 'finanzas', 'ventas', 'produccion', 'planificacion', 'bodega_materias_primas', 'area_produccion', 'area_logistica', 'area_aplicacion', 'area_materia_prima', 'area_colores', 'area_envase', 'area_etiqueta', 'reception']).optional().nullable(),
  type: z.string().min(1, "Tipo es requerido"),
  title: z.string().min(1, "Título es requerido"),
  message: z.string().min(1, "Mensaje es requerido"),
  priority: z.enum(['baja', 'media', 'alta', 'critica']).default('media'),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  read: true,
  readAt: true,
  isArchived: true,
  archivedAt: true,
});

export type InsertNotificationInput = z.infer<typeof insertNotificationSchema>;

export const insertNotificationReadSchema = createInsertSchema(notificationReads).omit({
  id: true,
  readAt: true,
});

export type InsertNotificationReadInput = z.infer<typeof insertNotificationReadSchema>;

// ============================================
// SISTEMA DE RECLAMOS GENERALES (separado de visitas técnicas)
// ============================================

// Tabla principal de reclamos generales
export const reclamosGenerales = pgTable("reclamos_generales", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // Número de trazabilidad (dic-2026): "NN/DD/MM/YY", NN es el correlativo del
  // AÑO de Chile (parte en 01 cada 1 de enero) y DD/MM/YY el día del alta:
  // "01/11/11/26", "02/17/11/26"... numero_dia guarda ese correlativo del año (el
  // nombre viene de la primera versión, diaria). Lo asigna el servidor al crear el
  // reclamo (storage.createReclamoGeneral); ensureReclamosNumeroTrazabilidad numera
  // los antiguos y crea el índice único por año "UQ_reclamos_gen_numero_anio".
  numeroDia: integer("numero_dia"),
  numeroFecha: date("numero_fecha"),
  numeroTrazabilidad: varchar("numero_trazabilidad"),

  // Información del cliente
  clientName: text("client_name").notNull(),
  clientRut: varchar("client_rut"),
  clientEmail: varchar("client_email"),
  clientPhone: varchar("client_phone"),
  clientAddress: text("client_address"),

  // Información del producto/servicio
  productName: text("product_name").notNull(),
  productSku: varchar("product_sku"),
  lote: varchar("lote"), // Lote del producto

  // Descripción del reclamo
  description: text("description").notNull(),
  gravedad: varchar("gravedad").notNull(), // baja, media, alta, critica
  motivo: varchar("motivo"), // Motivo del reclamo que sugiere área responsable

  // Flujo de trabajo
  estado: varchar("estado").default("registrado").notNull(), // registrado, en_revision_tecnica, en_area_responsable, en_laboratorio, en_produccion, resuelto, cerrado
  procede: boolean("procede"), // NULL = sin revisar, true = procede, false = no procede (decidido por técnico)

  // Áreas responsables
  areaAsignadaInicial: varchar("area_asignada_inicial"), // materia_prima, colores, aplicacion, envase, etiqueta - Sugerida al crear
  areaResponsableActual: varchar("area_responsable_actual"), // Área responsable actual (editable por técnico)
  categoriaResponsable: varchar("categoria_responsable"), // DEPRECATED: usar areaResponsableActual (mantener por compatibilidad)

  // Asignaciones
  vendedorId: varchar("vendedor_id").notNull(), // FK to users.id (quien registra)
  vendedorName: varchar("vendedor_name"), // Nombre del vendedor
  tecnicoId: varchar("tecnico_id"), // FK to users.id (técnico asignado)
  tecnicoName: varchar("tecnico_name"), // Nombre del técnico
  responsableAreaId: varchar("responsable_area_id"), // FK to users.id (responsable del área asignada)
  responsableAreaName: varchar("responsable_area_name"), // Nombre del responsable del área

  // Vendedor del cliente y su supervisor (dic-2026). Quien registra (vendedorId)
  // puede ser un técnico u otra persona; el vendedor asignado es obligatorio al
  // crear y el supervisor se toma del que tiene registrado (editable). Al cerrar
  // el reclamo se les avisa a los dos para que respondan la solución comercial.
  vendedorAsignadoId: varchar("vendedor_asignado_id"), // FK a salespeople_users.id
  vendedorAsignadoName: varchar("vendedor_asignado_name"),
  supervisorId: varchar("supervisor_id"), // FK a salespeople_users.id
  supervisorName: varchar("supervisor_name"),
  solucionComercial: text("solucion_comercial"),
  solucionComercialUsuarioId: varchar("solucion_comercial_usuario_id"),
  solucionComercialUsuarioName: varchar("solucion_comercial_usuario_name"),
  fechaSolucionComercial: timestamp("fecha_solucion_comercial"),

  // Derivaciones
  derivadoLaboratorio: boolean("derivado_laboratorio").default(false),
  derivadoProduccion: boolean("derivado_produccion").default(false),

  // Informes y notas
  informeLaboratorio: text("informe_laboratorio"), // DEPRECATED: usar resolucionDescripcion
  informeProduccion: text("informe_produccion"),
  informeTecnico: text("informe_tecnico"),
  notasInternas: text("notas_internas"),

  // Resolución del área responsable
  resolucionDescripcion: text("resolucion_descripcion"), // Descripción de la resolución (cualquier área)
  resolucionUsuarioId: varchar("resolucion_usuario_id"), // Usuario que subió la resolución
  resolucionUsuarioName: varchar("resolucion_usuario_name"), // Nombre del usuario que resolvió
  fechaResolucion: timestamp("fecha_resolucion"), // Fecha de la resolución

  // Fechas de seguimiento
  fechaRegistro: timestamp("fecha_registro").defaultNow(),
  fechaAsignacionTecnico: timestamp("fecha_asignacion_tecnico"),
  fechaEnvioLaboratorio: timestamp("fecha_envio_laboratorio"),
  fechaRespuestaLaboratorio: timestamp("fecha_respuesta_laboratorio"),
  fechaCierre: timestamp("fecha_cierre"),

  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  vendedorIdIdx: index("IDX_reclamos_gen_vendedor_id").on(table.vendedorId),
  tecnicoIdIdx: index("IDX_reclamos_gen_tecnico_id").on(table.tecnicoId),
  responsableAreaIdIdx: index("IDX_reclamos_gen_responsable_area_id").on(table.responsableAreaId),
  estadoIdx: index("IDX_reclamos_gen_estado").on(table.estado),
  gravedadIdx: index("IDX_reclamos_gen_gravedad").on(table.gravedad),
  numeroDiaUnico: uniqueIndex("UQ_reclamos_gen_numero_dia").on(table.numeroFecha, table.numeroDia),
}));

// Tabla de fotos de reclamos generales
export const reclamosGeneralesPhotos = pgTable("reclamos_generales_photos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reclamoId: varchar("reclamo_id").notNull(), // FK to reclamosGenerales.id
  photoUrl: text("photo_url").notNull(),
  description: text("description"),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
}, (table) => ({
  reclamoIdIdx: index("IDX_reclamos_gen_photos_reclamo_id").on(table.reclamoId),
}));

// Chat de cada reclamo: los involucrados conversan sobre el caso desde su ficha
// (oct-2026). Se guarda el nombre de quien escribe para no depender de un join.
export const reclamosGeneralesMensajes = pgTable("reclamos_generales_mensajes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reclamoId: varchar("reclamo_id").notNull(), // FK to reclamosGenerales.id
  userId: varchar("user_id").notNull(),
  userName: text("user_name").notNull(),
  userRole: varchar("user_role"),
  mensaje: text("mensaje").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  reclamoIdIdx: index("IDX_reclamos_gen_mensajes_reclamo_id").on(table.reclamoId),
}));

export type ReclamoGeneralMensaje = typeof reclamosGeneralesMensajes.$inferSelect;

// Hasta cuándo leyó cada persona la conversación de cada reclamo (nov-2026).
// Lo que otros escribieron después de `leidoHasta` es "no leído" para esa persona;
// sin fila, todo lo que escribieron otros cuenta como no leído.
export const reclamosMensajesLecturas = pgTable("reclamos_mensajes_lecturas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reclamoId: varchar("reclamo_id").notNull(),
  userId: varchar("user_id").notNull(),
  leidoHasta: timestamp("leido_hasta").notNull().defaultNow(),
}, (table) => ({
  reclamoUsuarioUnico: uniqueIndex("UQ_reclamos_mensajes_lecturas").on(table.reclamoId, table.userId),
}));

// Tabla de fotos de resolución del laboratorio
export const reclamosGeneralesResolucionPhotos = pgTable("reclamos_generales_resolucion_photos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reclamoId: varchar("reclamo_id").notNull(), // FK to reclamosGenerales.id
  photoUrl: text("photo_url").notNull(),
  description: text("description"),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
}, (table) => ({
  reclamoIdIdx: index("IDX_reclamos_gen_resolucion_photos_reclamo_id").on(table.reclamoId),
}));

// Tabla de historial de estados de reclamos generales
export const reclamosGeneralesHistorial = pgTable("reclamos_generales_historial", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reclamoId: varchar("reclamo_id").notNull(), // FK to reclamosGenerales.id
  estadoAnterior: varchar("estado_anterior"),
  estadoNuevo: varchar("estado_nuevo").notNull(),
  userId: varchar("user_id").notNull(), // FK to users.id (quien hizo el cambio)
  userName: varchar("user_name"), // Nombre del usuario
  notas: text("notas"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  reclamoIdIdx: index("IDX_reclamos_gen_hist_reclamo_id").on(table.reclamoId),
}));

// Relaciones para reclamos generales
export const reclamosGeneralesRelations = relations(reclamosGenerales, ({ one, many }) => ({
  vendedor: one(users, {
    fields: [reclamosGenerales.vendedorId],
    references: [users.id],
  }),
  tecnico: one(users, {
    fields: [reclamosGenerales.tecnicoId],
    references: [users.id],
  }),
  photos: many(reclamosGeneralesPhotos),
  resolucionPhotos: many(reclamosGeneralesResolucionPhotos),
  historial: many(reclamosGeneralesHistorial),
}));

export const reclamosGeneralesPhotosRelations = relations(reclamosGeneralesPhotos, ({ one }) => ({
  reclamo: one(reclamosGenerales, {
    fields: [reclamosGeneralesPhotos.reclamoId],
    references: [reclamosGenerales.id],
  }),
}));

export const reclamosGeneralesResolucionPhotosRelations = relations(reclamosGeneralesResolucionPhotos, ({ one }) => ({
  reclamo: one(reclamosGenerales, {
    fields: [reclamosGeneralesResolucionPhotos.reclamoId],
    references: [reclamosGenerales.id],
  }),
}));

export const reclamosGeneralesHistorialRelations = relations(reclamosGeneralesHistorial, ({ one }) => ({
  reclamo: one(reclamosGenerales, {
    fields: [reclamosGeneralesHistorial.reclamoId],
    references: [reclamosGenerales.id],
  }),
  user: one(users, {
    fields: [reclamosGeneralesHistorial.userId],
    references: [users.id],
  }),
}));

// Types para reclamos generales
export type ReclamoGeneral = typeof reclamosGenerales.$inferSelect;
export type InsertReclamoGeneral = typeof reclamosGenerales.$inferInsert;

export type ReclamoGeneralPhoto = typeof reclamosGeneralesPhotos.$inferSelect;
export type InsertReclamoGeneralPhoto = typeof reclamosGeneralesPhotos.$inferInsert;

export type ReclamoGeneralResolucionPhoto = typeof reclamosGeneralesResolucionPhotos.$inferSelect;
export type InsertReclamoGeneralResolucionPhoto = typeof reclamosGeneralesResolucionPhotos.$inferInsert;

export type ReclamoGeneralHistorial = typeof reclamosGeneralesHistorial.$inferSelect;
export type InsertReclamoGeneralHistorial = typeof reclamosGeneralesHistorial.$inferInsert;

// Schemas de validación para reclamos generales
export const insertReclamoGeneralSchema = createInsertSchema(reclamosGenerales).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  fechaRegistro: true,
  numeroDia: true,
  numeroFecha: true,
  numeroTrazabilidad: true,
}).extend({
  clientName: z.string().min(1, "El nombre del cliente es requerido"),
  productName: z.string().min(1, "El nombre del producto es requerido"),
  description: z.string().min(10, "La descripción debe tener al menos 10 caracteres"),
  // Solo Baja / Media / Alta (oct-2026): "crítica" salió y los reclamos que la tenían pasaron a alta.
  gravedad: z.enum(["baja", "media", "alta"]),
  estado: z.enum(["registrado", "en_revision_tecnica", "en_area_responsable", "en_laboratorio", "en_produccion", "resuelto", "cerrado"]).optional(),
  motivo: z.string().optional(),
  // Expanded to include all valid area values
  areaAsignadaInicial: z.enum(["produccion", "laboratorio", "logistica", "aplicacion", "envase", "etiqueta", "materia_prima", "colores", "cliente", "comercial"]).optional(),
});

export const insertReclamoGeneralPhotoSchema = createInsertSchema(reclamosGeneralesPhotos).omit({
  id: true,
  uploadedAt: true,
});

export const insertReclamoGeneralResolucionPhotoSchema = createInsertSchema(reclamosGeneralesResolucionPhotos).omit({
  id: true,
  uploadedAt: true,
});

export const insertReclamoGeneralHistorialSchema = createInsertSchema(reclamosGeneralesHistorial).omit({
  id: true,
  createdAt: true,
});

// ==================================================================================
// SISTEMA CMMS - COMPUTERIZED MAINTENANCE MANAGEMENT SYSTEM
// ==================================================================================

// ===== CATÁLOGO DE EQUIPOS CRÍTICOS =====
export const equiposCriticos = pgTable("equipos_criticos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  codigo: varchar("codigo", { length: 50 }).unique(), // Código único del equipo (auto-generated if not provided)
  nombre: varchar("nombre", { length: 255 }).notNull(),
  area: varchar("area").notNull(), // administracion, produccion, laboratorio, bodega_materias_primas, bodega_productos_terminados
  criticidad: varchar("criticidad").notNull().default("media"), // baja, media, alta, critica
  ubicacion: text("ubicacion"), // Ubicación específica del equipo
  descripcion: text("descripcion"), // Descripción del equipo

  // Jerarquía de equipos (equipo padre para componentes)
  equipoPadreId: varchar("equipo_padre_id"), // Referencia al equipo padre si es un componente

  // Información técnica
  fabricante: varchar("fabricante", { length: 100 }),
  modelo: varchar("modelo", { length: 100 }),
  numeroSerie: varchar("numero_serie", { length: 100 }),
  fechaInstalacion: date("fecha_instalacion"),
  potencia: varchar("potencia", { length: 50 }), // ej: "5.5 HP", "220V 3-phase"

  // Plan preventivo
  frecuenciaPreventivo: varchar("frecuencia_preventivo"), // semanal, mensual, trimestral, semestral, anual
  ultimoMantPreventivo: timestamp("ultimo_mant_preventivo"),
  proximoMantPreventivo: timestamp("proximo_mant_preventivo"),

  // Información adicional
  repuestosCriticos: text("repuestos_criticos"), // Lista de repuestos críticos
  arbolFallas: text("arbol_fallas"), // Árbol simple de fallas (texto)
  manualesUrl: text("manuales_url"), // URLs de manuales/PDFs separados por comas
  notas: text("notas"),

  // Estado
  estadoActual: varchar("estado_actual").default("operativo"), // operativo, en_mantencion, detenido, fuera_de_servicio

  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  codigoIdx: index("IDX_equipos_codigo").on(table.codigo),
  areaIdx: index("IDX_equipos_area").on(table.area),
  criticidadIdx: index("IDX_equipos_criticidad").on(table.criticidad),
}));

// ===== PROVEEDORES EXTERNOS =====
export const proveedoresMantencion = pgTable("proveedores_mantencion", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  contacto: varchar("contacto", { length: 255 }), // Nombre de contacto
  telefono: varchar("telefono", { length: 50 }),
  email: varchar("email", { length: 255 }),
  especialidad: text("especialidad"), // ej: "Electricidad Industrial", "Mecánica"
  evaluacion: numeric("evaluacion", { precision: 3, scale: 2 }), // 1.00 - 5.00
  costoPromedioHora: numeric("costo_promedio_hora", { precision: 15, scale: 2 }),
  notas: text("notas"),
  activo: boolean("activo").default(true),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// ===== PRESUPUESTO ANUAL DE MANTENCIÓN =====
export const presupuestoMantencion = pgTable("presupuesto_mantencion", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  anio: integer("anio").notNull(),
  mes: integer("mes").notNull(), // 1-12, o 0 para presupuesto anual global
  area: varchar("area"), // NULL para global, o área específica

  presupuestoAsignado: numeric("presupuesto_asignado", { precision: 15, scale: 2 }).notNull(),
  presupuestoEjecutado: numeric("presupuesto_ejecutado", { precision: 15, scale: 2 }).default(sql`0`),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  anioMesIdx: index("IDX_presupuesto_anio_mes").on(table.anio, table.mes),
  areaIdx: index("IDX_presupuesto_area").on(table.area),
}));

// ===== GASTOS DE MATERIALES =====
export const gastosMaterialesMantencion = pgTable("gastos_materiales_mantencion", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fecha: timestamp("fecha").notNull().defaultNow(),
  item: varchar("item", { length: 255 }).notNull(),
  descripcion: text("descripcion"),
  cantidad: numeric("cantidad", { precision: 10, scale: 2 }).notNull(),
  costoUnitario: numeric("costo_unitario", { precision: 15, scale: 2 }).notNull(),
  costoTotal: numeric("costo_total", { precision: 15, scale: 2 }).notNull(),

  area: varchar("area"), // Centro de costo/área
  otId: varchar("ot_id"), // FK opcional a solicitudes_mantencion
  proveedorId: varchar("proveedor_id"), // FK opcional a proveedores_mantencion
  adjuntoUrl: text("adjunto_url"), // URL de factura/foto

  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  fechaIdx: index("IDX_gastos_materiales_fecha").on(table.fecha),
  otIdIdx: index("IDX_gastos_materiales_ot_id").on(table.otId),
}));

// ===== MANTENCIONES PLANIFICADAS (Proyectos grandes futuros) =====
export const mantencionesPlanificadas = pgTable("mantenciones_planificadas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  equipoId: varchar("equipo_id"), // FK a equipos_criticos (puede ser NULL para mantenciones generales)
  equipoNombre: varchar("equipo_nombre", { length: 255 }).notNull(),

  titulo: varchar("titulo", { length: 255 }).notNull(), // ej: "Rectificación Eje Dispersora"
  descripcion: text("descripcion"),
  categoria: varchar("categoria").notNull(), // gran_mantenimiento, overhaul, rectificacion, reemplazo, mejora

  costoEstimado: numeric("costo_estimado", { precision: 15, scale: 2 }).notNull(),
  mes: integer("mes").notNull(), // 1-12
  anio: integer("anio").notNull(),
  area: varchar("area"), // NULL para global, o área específica

  estado: varchar("estado").default("planificado").notNull(), // planificado, aprobado, en_ejecucion, completado, cancelado

  prioridad: varchar("prioridad").default("media"), // baja, media, alta
  notas: text("notas"),

  // Vinculación a OT real cuando se ejecute
  otGeneradaId: varchar("ot_generada_id"), // FK a solicitudes_mantencion cuando se crea la OT

  creadoPorId: varchar("creado_por_id").notNull(),
  creadoPorName: varchar("creado_por_name"),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  anioMesIdx: index("IDX_mantenciones_planificadas_anio_mes").on(table.anio, table.mes),
  estadoIdx: index("IDX_mantenciones_planificadas_estado").on(table.estado),
  equipoIdIdx: index("IDX_mantenciones_planificadas_equipo_id").on(table.equipoId),
}));

// ===== PLANES PREVENTIVOS =====
export const planesPreventivos = pgTable("planes_preventivos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  equipoId: varchar("equipo_id"), // FK a equipos_criticos (OPCIONAL - puede ser null para tareas generales)
  equipoNombre: varchar("equipo_nombre", { length: 255 }), // Nombre del equipo para referencia rápida
  nombrePlan: varchar("nombre_plan", { length: 255 }).notNull(),
  descripcion: text("descripcion"),
  frecuencia: varchar("frecuencia").notNull(), // semanal, mensual, trimestral, semestral, anual

  ultimaEjecucion: date("ultima_ejecucion"),
  proximaEjecucion: date("proxima_ejecucion"),

  tareasPreventivas: text("tareas_preventivas"), // Checklist de tareas (texto o JSON)

  activo: boolean("activo").default(true),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  equipoIdIdx: index("IDX_planes_preventivos_equipo_id").on(table.equipoId),
  proximaEjecucionIdx: index("IDX_planes_preventivos_proxima_ejecucion").on(table.proximaEjecucion),
}));

// ===== ÓRDENES DE TRABAJO (OTs) - Tabla principal actualizada =====
export const solicitudesMantencion = pgTable("solicitudes_mantencion", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  numeroOT: varchar("numero_ot", { length: 50 }), // Número correlativo de OT (ej: "OT-2025-001")

  // Información del equipo/máquina
  equipoId: varchar("equipo_id"), // FK a equipos_criticos (opcional, puede ser equipo no catalogado)
  equipoNombre: text("equipo_nombre").notNull(), // Nombre del equipo o máquina
  equipoCodigo: varchar("equipo_codigo"), // Código interno del equipo
  area: varchar("area").notNull(), // administracion, produccion, laboratorio, bodega_materias_primas, bodega_productos_terminados
  ubicacion: text("ubicacion"), // Ubicación específica dentro del área

  // Descripción del problema
  descripcionProblema: text("descripcion_problema").notNull(),
  checklistTareas: text("checklist_tareas"), // Checklist de tareas a realizar (copiado de plan preventivo si aplica)
  prioridad: varchar("prioridad").notNull().default("media"), // baja, media, alta (para SLA)
  gravedad: varchar("gravedad").notNull(), // baja, media, alta, critica (impacto técnico)
  tipoMantencion: varchar("tipo_mantencion").default("correctivo"), // preventivo, correctivo

  // Flujo de trabajo CMMS: Registrado → Programada → En Reparación → Pausada → Resuelto → Cerrado
  estado: varchar("estado").default("registrado").notNull(), // registrado, programada, en_reparacion, pausada, resuelto, cerrado

  // Programación y pausas
  fechaProgramada: timestamp("fecha_programada"), // Fecha programada para atender la OT (si no es inmediata)
  fechaInicioTrabajo: timestamp("fecha_inicio_trabajo"), // Fecha en que se inició el trabajo
  motivoPausa: text("motivo_pausa"), // Motivo de pausa (ej: falta material, aprobación pendiente)
  fechaPausa: timestamp("fecha_pausa"), // Fecha en que se pausó la OT

  // Asignaciones
  solicitanteId: varchar("solicitante_id").notNull(), // FK to users.id (quien crea la solicitud)
  solicitanteName: varchar("solicitante_name"), // Nombre del solicitante

  // Asignación: técnico interno O proveedor externo
  tipoAsignacion: varchar("tipo_asignacion"), // tecnico_interno, proveedor_externo
  tecnicoAsignadoId: varchar("tecnico_asignado_id"), // FK to users.id (técnico interno)
  tecnicoAsignadoName: varchar("tecnico_asignado_name"),
  proveedorAsignadoId: varchar("proveedor_asignado_id"), // FK to proveedores_mantencion
  proveedorAsignadoName: varchar("proveedor_asignado_name"),

  // Resolución
  resolucionDescripcion: text("resolucion_descripcion"), // Descripción de la reparación realizada
  resolucionUsuarioId: varchar("resolucion_usuario_id"), // Usuario que resolvió
  resolucionUsuarioName: varchar("resolucion_usuario_name"),
  fechaResolucion: timestamp("fecha_resolucion"),

  // Información de costos y tiempos
  costoEstimado: numeric("costo_estimado", { precision: 15, scale: 2 }),
  costoReal: numeric("costo_real", { precision: 15, scale: 2 }),
  tiempoEstimado: integer("tiempo_estimado"), // Minutos estimados (legacy)
  tiempoReal: integer("tiempo_real"), // Minutos reales (legacy)
  tiempoEstimadoHoras: numeric("tiempo_estimado_horas", { precision: 5, scale: 2 }), // Horas estimadas
  tiempoRealHoras: numeric("tiempo_real_horas", { precision: 5, scale: 2 }), // Horas reales trabajadas
  costoManoObra: numeric("costo_mano_obra", { precision: 15, scale: 2 }),
  costoMateriales: numeric("costo_materiales", { precision: 15, scale: 2 }),
  repuestosUtilizados: text("repuestos_utilizados"), // Lista de repuestos
  notasCierre: text("notas_cierre"), // Notas al cerrar la OT

  // Fechas de seguimiento (para KPIs)
  fechaSolicitud: timestamp("fecha_solicitud").defaultNow(),
  fechaAsignacion: timestamp("fecha_asignacion"),
  fechaCierre: timestamp("fecha_cierre"), // Cuando se cierra administrativamente

  // Vinculación a plan preventivo
  planPreventivoId: varchar("plan_preventivo_id"), // FK a planes_preventivos (si es preventiva)

  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  solicitanteIdIdx: index("IDX_mantencion_solicitante_id").on(table.solicitanteId),
  tecnicoIdIdx: index("IDX_mantencion_tecnico_id").on(table.tecnicoAsignadoId),
  proveedorIdIdx: index("IDX_mantencion_proveedor_id").on(table.proveedorAsignadoId),
  estadoIdx: index("IDX_mantencion_estado").on(table.estado),
  prioridadIdx: index("IDX_mantencion_prioridad").on(table.prioridad),
  areaIdx: index("IDX_mantencion_area").on(table.area),
  equipoIdIdx: index("IDX_mantencion_equipo_id").on(table.equipoId),
}));

// Tabla de fotos de evidencia inicial
export const mantencionPhotos = pgTable("mantencion_photos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  mantencionId: varchar("mantencion_id").notNull(), // FK to solicitudesMantencion.id
  photoUrl: text("photo_url").notNull(),
  description: text("description"),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
}, (table) => ({
  mantencionIdIdx: index("IDX_mantencion_photos_mantencion_id").on(table.mantencionId),
}));

// Tabla de fotos de resolución
export const mantencionResolucionPhotos = pgTable("mantencion_resolucion_photos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  mantencionId: varchar("mantencion_id").notNull(), // FK to solicitudesMantencion.id
  photoUrl: text("photo_url").notNull(),
  description: text("description"),
  uploadedAt: timestamp("uploaded_at").defaultNow(),
}, (table) => ({
  mantencionIdIdx: index("IDX_mantencion_resolucion_photos_mantencion_id").on(table.mantencionId),
}));

// Tabla de historial de estados
export const mantencionHistorial = pgTable("mantencion_historial", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  mantencionId: varchar("mantencion_id").notNull(), // FK to solicitudesMantencion.id
  estadoAnterior: varchar("estado_anterior"),
  estadoNuevo: varchar("estado_nuevo").notNull(),
  userId: varchar("user_id").notNull(), // FK to users.id (quien hizo el cambio)
  userName: varchar("user_name"), // Nombre del usuario que hizo el cambio
  notas: text("notas"), // Notas adicionales sobre el cambio
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  mantencionIdIdx: index("IDX_mantencion_historial_mantencion_id").on(table.mantencionId),
}));

// ===== RELACIONES CMMS =====
export const equiposCriticosRelations = relations(equiposCriticos, ({ many }) => ({
  ots: many(solicitudesMantencion),
  planesPreventivos: many(planesPreventivos),
}));

export const proveedoresMantencionRelations = relations(proveedoresMantencion, ({ many }) => ({
  ots: many(solicitudesMantencion),
  gastosMateriales: many(gastosMaterialesMantencion),
}));

export const planesPreventivosRelations = relations(planesPreventivos, ({ one, many }) => ({
  equipo: one(equiposCriticos, {
    fields: [planesPreventivos.equipoId],
    references: [equiposCriticos.id],
  }),
  ots: many(solicitudesMantencion),
}));

export const mantencionesPlanificadasRelations = relations(mantencionesPlanificadas, ({ one }) => ({
  equipo: one(equiposCriticos, {
    fields: [mantencionesPlanificadas.equipoId],
    references: [equiposCriticos.id],
  }),
  otGenerada: one(solicitudesMantencion, {
    fields: [mantencionesPlanificadas.otGeneradaId],
    references: [solicitudesMantencion.id],
  }),
  creadoPor: one(users, {
    fields: [mantencionesPlanificadas.creadoPorId],
    references: [users.id],
  }),
}));

export const gastosMaterialesMantencionRelations = relations(gastosMaterialesMantencion, ({ one }) => ({
  ot: one(solicitudesMantencion, {
    fields: [gastosMaterialesMantencion.otId],
    references: [solicitudesMantencion.id],
  }),
  proveedor: one(proveedoresMantencion, {
    fields: [gastosMaterialesMantencion.proveedorId],
    references: [proveedoresMantencion.id],
  }),
}));

// Relaciones para solicitudes de mantención (OTs)
export const solicitudesMantencionRelations = relations(solicitudesMantencion, ({ one, many }) => ({
  solicitante: one(users, {
    fields: [solicitudesMantencion.solicitanteId],
    references: [users.id],
  }),
  tecnicoAsignado: one(users, {
    fields: [solicitudesMantencion.tecnicoAsignadoId],
    references: [users.id],
  }),
  proveedorAsignado: one(proveedoresMantencion, {
    fields: [solicitudesMantencion.proveedorAsignadoId],
    references: [proveedoresMantencion.id],
  }),
  equipo: one(equiposCriticos, {
    fields: [solicitudesMantencion.equipoId],
    references: [equiposCriticos.id],
  }),
  planPreventivo: one(planesPreventivos, {
    fields: [solicitudesMantencion.planPreventivoId],
    references: [planesPreventivos.id],
  }),
  photos: many(mantencionPhotos),
  resolucionPhotos: many(mantencionResolucionPhotos),
  historial: many(mantencionHistorial),
  gastosMateriales: many(gastosMaterialesMantencion),
}));

export const mantencionPhotosRelations = relations(mantencionPhotos, ({ one }) => ({
  mantencion: one(solicitudesMantencion, {
    fields: [mantencionPhotos.mantencionId],
    references: [solicitudesMantencion.id],
  }),
}));

export const mantencionResolucionPhotosRelations = relations(mantencionResolucionPhotos, ({ one }) => ({
  mantencion: one(solicitudesMantencion, {
    fields: [mantencionResolucionPhotos.mantencionId],
    references: [solicitudesMantencion.id],
  }),
}));

export const mantencionHistorialRelations = relations(mantencionHistorial, ({ one }) => ({
  mantencion: one(solicitudesMantencion, {
    fields: [mantencionHistorial.mantencionId],
    references: [solicitudesMantencion.id],
  }),
  user: one(users, {
    fields: [mantencionHistorial.userId],
    references: [users.id],
  }),
}));

// ===== TYPES CMMS =====
// Equipos Críticos
export type EquipoCritico = typeof equiposCriticos.$inferSelect;
export type InsertEquipoCritico = typeof equiposCriticos.$inferInsert;

// Proveedores
export type ProveedorMantencion = typeof proveedoresMantencion.$inferSelect;
export type InsertProveedorMantencion = typeof proveedoresMantencion.$inferInsert;

// Presupuesto
export type PresupuestoMantencion = typeof presupuestoMantencion.$inferSelect;
export type InsertPresupuestoMantencion = typeof presupuestoMantencion.$inferInsert;

// Gastos de Materiales
export type GastoMaterialMantencion = typeof gastosMaterialesMantencion.$inferSelect;
export type InsertGastoMaterialMantencion = typeof gastosMaterialesMantencion.$inferInsert;

// Planes Preventivos
export type PlanPreventivo = typeof planesPreventivos.$inferSelect;
export type InsertPlanPreventivo = typeof planesPreventivos.$inferInsert;

export type MantencionPlanificada = typeof mantencionesPlanificadas.$inferSelect;
export type InsertMantencionPlanificada = typeof mantencionesPlanificadas.$inferInsert;

// Órdenes de Trabajo
export type SolicitudMantencion = typeof solicitudesMantencion.$inferSelect;
export type InsertSolicitudMantencion = typeof solicitudesMantencion.$inferInsert;

// Fotos y Historial
export type MantencionPhoto = typeof mantencionPhotos.$inferSelect;
export type InsertMantencionPhoto = typeof mantencionPhotos.$inferInsert;

export type MantencionResolucionPhoto = typeof mantencionResolucionPhotos.$inferSelect;
export type InsertMantencionResolucionPhoto = typeof mantencionResolucionPhotos.$inferInsert;

export type MantencionHistorial = typeof mantencionHistorial.$inferSelect;
export type InsertMantencionHistorial = typeof mantencionHistorial.$inferInsert;

// ===== SCHEMAS DE VALIDACIÓN CMMS =====
// Equipos Críticos
export const insertEquipoCriticoSchema = createInsertSchema(equiposCriticos).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  codigo: z.string().optional(), // Optional - will be auto-generated if not provided
  nombre: z.string().min(1, "El nombre del equipo es requerido"),
  area: z.enum(["administracion", "produccion", "laboratorio", "bodega_materias_primas", "bodega_productos_terminados"]),
  ubicacion: z.union([z.string(), z.null()]).optional(),
  descripcion: z.union([z.string(), z.null()]).optional(),
  criticidad: z.enum(["baja", "media", "alta", "critica"]).default("media"),
  estadoActual: z.enum(["operativo", "en_mantencion", "detenido", "fuera_de_servicio"]).optional(),
  fabricante: z.union([z.string(), z.null()]).optional(),
  modelo: z.union([z.string(), z.null()]).optional(),
  numeroSerie: z.union([z.string(), z.null()]).optional(),
  fechaInstalacion: z.union([z.string(), z.null()]).optional(),
  equipoPadreId: z.union([z.string(), z.null()]).optional(),
  frecuenciaPreventivo: z.enum(["semanal", "mensual", "trimestral", "semestral", "anual"]).optional(),
});

// Proveedores
export const insertProveedorMantencionSchema = createInsertSchema(proveedoresMantencion).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  nombre: z.string().min(1, "El nombre del proveedor es requerido"),
  activo: z.boolean().default(true),
  // Convert empty strings to null for numeric fields
  evaluacion: z.union([z.string(), z.null()]).optional().transform(val =>
    val === "" || val === null || val === undefined ? null : val
  ),
  costoPromedioHora: z.union([z.string(), z.null()]).optional().transform(val =>
    val === "" || val === null || val === undefined ? null : val
  ),
});

// Presupuesto
export const insertPresupuestoMantencionSchema = createInsertSchema(presupuestoMantencion).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  anio: z.number().int().min(2020).max(2100),
  mes: z.number().int().min(0).max(12), // 0 = anual global
  presupuestoAsignado: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
  area: z.string().nullable().optional(),
});

// Gastos de Materiales
export const insertGastoMaterialMantencionSchema = createInsertSchema(gastosMaterialesMantencion).omit({
  id: true,
  createdAt: true,
}).extend({
  fecha: z.union([z.string(), z.date()])
    .transform((val) => typeof val === 'string' ? new Date(val) : val)
    .refine((date) => !isNaN(date.getTime()), {
      message: "Fecha inválida"
    }),
  item: z.string().min(1, "El ítem es requerido"),
  cantidad: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
  costoUnitario: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
  costoTotal: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
  otId: z.union([z.string(), z.null()]).optional(),
  proveedorId: z.union([z.string(), z.null()]).optional(),
  area: z.union([z.string(), z.null()]).optional(),
});

// Planes Preventivos
export const insertPlanPreventivoSchema = createInsertSchema(planesPreventivos).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  equipoId: z.union([z.string(), z.null()]).optional(), // Opcional - puede ser null para tareas generales
  equipoNombre: z.union([z.string(), z.null()]).optional(), // Opcional - se llena automáticamente si hay equipoId
  nombrePlan: z.string().min(1, "El nombre del plan es requerido"),
  descripcion: z.union([z.string(), z.null()]).optional(),
  frecuencia: z.enum(["semanal", "mensual", "trimestral", "semestral", "anual"]),
  tareasPreventivas: z.union([z.string(), z.null()]).optional(),
  activo: z.boolean().default(true),
  ultimaEjecucion: z.union([z.string(), z.date(), z.null()]).optional().transform((val) =>
    val && typeof val === 'string' ? new Date(val) : val as Date | null | undefined
  ),
  proximaEjecucion: z.union([z.string(), z.date(), z.null()]).optional().transform((val) =>
    val && typeof val === 'string' ? new Date(val) : val as Date | null | undefined
  ),
});

// Mantenciones Planificadas
export const insertMantencionPlanificadaSchema = createInsertSchema(mantencionesPlanificadas).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  otGeneradaId: true,
  creadoPorId: true,
  creadoPorName: true,
}).extend({
  equipoId: z.union([z.string(), z.null()]).optional(),
  equipoNombre: z.string().min(1, "El nombre del equipo es requerido"),
  titulo: z.string().min(1, "El título es requerido"),
  descripcion: z.union([z.string(), z.null()]).optional(),
  categoria: z.enum(["gran_mantenimiento", "overhaul", "rectificacion", "reemplazo", "mejora"]),
  costoEstimado: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
  mes: z.number().int().min(1).max(12),
  anio: z.number().int().min(2020).max(2100),
  area: z.union([z.string(), z.null()]).optional(),
  estado: z.enum(["planificado", "aprobado", "en_ejecucion", "completado", "cancelado"]).default("planificado"),
  prioridad: z.enum(["baja", "media", "alta"]).default("media").optional(),
  notas: z.union([z.string(), z.null()]).optional(),
});

// Órdenes de Trabajo (Solicitudes de Mantención)
export const insertSolicitudMantencionSchema = createInsertSchema(solicitudesMantencion).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  fechaSolicitud: true,
}).extend({
  equipoNombre: z.string().min(1, "El nombre del equipo es requerido"),
  area: z.enum(["administracion", "produccion", "laboratorio", "bodega_materias_primas", "bodega_productos_terminados"]),
  descripcionProblema: z.string().min(5, "La descripción debe tener al menos 5 caracteres"),
  prioridad: z.enum(["baja", "media", "alta"]).default("media"),
  gravedad: z.enum(["baja", "media", "alta", "critica"]),
  estado: z.enum(["pendiente", "en_curso", "finalizada", "cerrada"]).default("pendiente").optional(),
  tipoMantencion: z.enum(["preventivo", "correctivo"]).default("correctivo").optional(),
  tipoAsignacion: z.enum(["tecnico_interno", "proveedor_externo"]).optional(),
});

export const insertMantencionPhotoSchema = createInsertSchema(mantencionPhotos).omit({
  id: true,
  uploadedAt: true,
});

export const insertMantencionResolucionPhotoSchema = createInsertSchema(mantencionResolucionPhotos).omit({
  id: true,
  uploadedAt: true,
});

export const insertMantencionHistorialSchema = createInsertSchema(mantencionHistorial).omit({
  id: true,
  createdAt: true,
});

// ==================================================================================
// MARKETING MODULE
// ==================================================================================

// Tabla de presupuesto mensual de marketing
export const presupuestoMarketing = pgTable("presupuesto_marketing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  mes: integer("mes").notNull(), // 1-12
  anio: integer("anio").notNull(), // 2024, 2025, etc
  presupuestoTotal: numeric("presupuesto_total", { precision: 15, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  uniqueIndex("unique_mes_anio").on(table.mes, table.anio)
]);

// Tabla de solicitudes de marketing
export const solicitudesMarketing = pgTable("solicitudes_marketing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  titulo: varchar("titulo", { length: 255 }).notNull(),
  descripcion: text("descripcion").notNull(),
  monto: numeric("monto", { precision: 15, scale: 2 }), // Nullable - se ingresa al aprobar
  urlReferencia: text("url_referencia"), // URL de referencia (ingresada por supervisor)
  pdfPresupuesto: text("pdf_presupuesto"), // URL del PDF presupuestado (subido por admin)
  pasos: jsonb("pasos").$type<{ nombre: string; completado: boolean; orden: number }[]>().default(sql`'[]'::jsonb`), // Array de pasos/checklist
  notas: text("notas"), // Notas sobre la actividad de la solicitud
  urgencia: varchar("urgencia").notNull().default("baja"), // baja, media, alta (máximo 3 con urgencia "alta" por usuario)
  estado: varchar("estado").notNull().default("solicitado"), // solicitado, en_proceso, completado, rechazado
  supervisorId: varchar("supervisor_id").references(() => salespeopleUsers.id),
  supervisorName: varchar("supervisor_name"),
  solicitanteRol: varchar("solicitante_rol"), // rol de quien pide: supervisor, encargado_area, salesperson, admin
  // Área/segmento del que nace el pedido (ferreterias | construccion | digital).
  // El Panel de Trabajo se navega por área, así que la bandeja de Marketing se acota
  // con esto: en Construcción solo se ven las solicitudes de Construcción.
  segmento: varchar("segmento"),
  clienteId: varchar("cliente_id"), // cliente de origen cuando un vendedor pide en su nombre (opcional)
  clienteNombre: varchar("cliente_nombre"),
  fechaSolicitud: timestamp("fecha_solicitud").notNull().defaultNow(),
  fechaEntrega: date("fecha_entrega"), // Fecha esperada de entrega
  fechaCompletado: timestamp("fecha_completado"), // Fecha real de completado
  motivoRechazo: text("motivo_rechazo"), // Solo si estado = rechazado
  mes: integer("mes").notNull(), // Mes al que pertenece la solicitud
  anio: integer("anio").notNull(), // Año al que pertenece la solicitud
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const presupuestoMarketingRelations = relations(presupuestoMarketing, ({ many }) => ({
  solicitudes: many(solicitudesMarketing),
}));

export const solicitudesMarketingRelations = relations(solicitudesMarketing, ({ one }) => ({
  supervisor: one(salespeopleUsers, {
    fields: [solicitudesMarketing.supervisorId],
    references: [salespeopleUsers.id],
  }),
}));

// Types
export type PresupuestoMarketing = typeof presupuestoMarketing.$inferSelect;
export type InsertPresupuestoMarketing = typeof presupuestoMarketing.$inferInsert;

export type SolicitudMarketing = typeof solicitudesMarketing.$inferSelect;
export type InsertSolicitudMarketing = typeof solicitudesMarketing.$inferInsert;

// Schemas de validación
export const insertPresupuestoMarketingSchema = createInsertSchema(presupuestoMarketing).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  mes: z.number().min(1).max(12),
  anio: z.number().min(2020).max(2100),
  presupuestoTotal: z.string().or(z.number()).transform(val => typeof val === 'string' ? parseFloat(val) : val),
});

// Tabla de items de presupuesto de marketing (vista tipo Excel)
export const presupuestoMarketingItems = pgTable("presupuesto_marketing_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  anio: integer("anio").notNull(),
  concepto: varchar("concepto", { length: 255 }).notNull(),
  categoria: varchar("categoria", { length: 100 }),
  enero: numeric("enero", { precision: 15, scale: 2 }).default("0"),
  febrero: numeric("febrero", { precision: 15, scale: 2 }).default("0"),
  marzo: numeric("marzo", { precision: 15, scale: 2 }).default("0"),
  abril: numeric("abril", { precision: 15, scale: 2 }).default("0"),
  mayo: numeric("mayo", { precision: 15, scale: 2 }).default("0"),
  junio: numeric("junio", { precision: 15, scale: 2 }).default("0"),
  julio: numeric("julio", { precision: 15, scale: 2 }).default("0"),
  agosto: numeric("agosto", { precision: 15, scale: 2 }).default("0"),
  septiembre: numeric("septiembre", { precision: 15, scale: 2 }).default("0"),
  octubre: numeric("octubre", { precision: 15, scale: 2 }).default("0"),
  noviembre: numeric("noviembre", { precision: 15, scale: 2 }).default("0"),
  diciembre: numeric("diciembre", { precision: 15, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  anioIdx: index("IDX_presupuesto_marketing_items_anio").on(table.anio),
}));

export type PresupuestoMarketingItem = typeof presupuestoMarketingItems.$inferSelect;
export type InsertPresupuestoMarketingItem = typeof presupuestoMarketingItems.$inferInsert;

export const insertPresupuestoMarketingItemSchema = createInsertSchema(presupuestoMarketingItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  anio: z.number().min(2020).max(2100),
  concepto: z.string().min(1, "El concepto es requerido"),
  categoria: z.string().optional().nullable(),
  enero: z.string().or(z.number()).transform(val => String(val)).optional(),
  febrero: z.string().or(z.number()).transform(val => String(val)).optional(),
  marzo: z.string().or(z.number()).transform(val => String(val)).optional(),
  abril: z.string().or(z.number()).transform(val => String(val)).optional(),
  mayo: z.string().or(z.number()).transform(val => String(val)).optional(),
  junio: z.string().or(z.number()).transform(val => String(val)).optional(),
  julio: z.string().or(z.number()).transform(val => String(val)).optional(),
  agosto: z.string().or(z.number()).transform(val => String(val)).optional(),
  septiembre: z.string().or(z.number()).transform(val => String(val)).optional(),
  octubre: z.string().or(z.number()).transform(val => String(val)).optional(),
  noviembre: z.string().or(z.number()).transform(val => String(val)).optional(),
  diciembre: z.string().or(z.number()).transform(val => String(val)).optional(),
});

export const insertSolicitudMarketingSchema = createInsertSchema(solicitudesMarketing).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  fechaSolicitud: true,
}).extend({
  titulo: z.string().min(1, "El título es requerido"),
  descripcion: z.string().min(10, "La descripción debe tener al menos 10 caracteres"),
  monto: z.string().or(z.number()).transform(val => typeof val === 'string' ? parseFloat(val) : val).optional(),
  estado: z.enum(["solicitado", "en_proceso", "completado", "rechazado"]).optional(),
  mes: z.number().min(1).max(12),
  anio: z.number().min(2020).max(2100),
});

// Tabla de inventario de marketing
export const inventarioMarketing = pgTable("inventario_marketing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  descripcion: text("descripcion"),
  cantidad: integer("cantidad").notNull().default(0),
  unidad: varchar("unidad", { length: 50 }).notNull().default("unidades"), // unidades, paquetes, cajas, etc
  ubicacion: varchar("ubicacion", { length: 255 }), // bodega o ubicación física
  costoUnitario: numeric("costo_unitario", { precision: 15, scale: 2 }),
  proveedor: varchar("proveedor", { length: 255 }),
  estado: varchar("estado").notNull().default("disponible"), // disponible, agotado, por_llegar
  stockMinimo: integer("stock_minimo").default(0), // Alerta de stock bajo
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const inventarioMarketingMovimientos = pgTable("inventario_marketing_movimientos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  itemId: varchar("item_id").notNull(),
  tipo: varchar("tipo", { length: 50 }).notNull(), // 'entrada' (ingreso), 'salida' (retiro), 'devolucion' (devolución)
  cantidad: integer("cantidad").notNull(),
  usuarioId: varchar("usuario_id"),
  usuarioNombre: varchar("usuario_nombre"),
  clienteNombre: varchar("cliente_nombre", { length: 255 }), // cliente/destinatario asignado (retiro) o que devuelve (devolución)
  nota: text("nota"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Types
export type InventarioMarketing = typeof inventarioMarketing.$inferSelect;
export type InsertInventarioMarketing = typeof inventarioMarketing.$inferInsert;
export type InventarioMarketingMovimiento = typeof inventarioMarketingMovimientos.$inferSelect;
export type InsertInventarioMarketingMovimiento = typeof inventarioMarketingMovimientos.$inferInsert;

// Schema de validación
export const insertInventarioMarketingSchema = createInsertSchema(inventarioMarketing).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  nombre: z.string().min(1, "El nombre es requerido"),
  cantidad: z.number().min(0, "La cantidad no puede ser negativa"),
  unidad: z.string().min(1, "La unidad es requerida"),
  estado: z.enum(["disponible", "agotado", "por_llegar"]).default("disponible"),
  costoUnitario: z.string().or(z.number()).transform(val => typeof val === 'string' ? parseFloat(val) : val).optional(),
  stockMinimo: z.number().min(0).optional(),
});

export const insertInventarioMarketingMovimientoSchema = createInsertSchema(inventarioMarketingMovimientos).omit({
  id: true,
  createdAt: true,
}).extend({
  cantidad: z.number().min(1, "La cantidad debe ser mayor a 0"),
  tipo: z.enum(["entrada", "salida", "devolucion"]),
  clienteNombre: z.string().optional().nullable(),
});

// Tabla de tareas (unificada para marketing y general)
export const tareasMarketing = pgTable("tareas_marketing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  titulo: varchar("titulo", { length: 255 }).notNull(),
  descripcion: text("descripcion"),
  tipo: varchar("tipo", { length: 50 }).notNull().default("marketing"), // marketing, general
  estado: varchar("estado").notNull().default("pendiente"), // pendiente, en_proceso, completado
  prioridad: varchar("prioridad").notNull().default("media"), // baja, media, alta
  fechaLimite: date("fecha_limite"),
  solicitudId: varchar("solicitud_id").references(() => solicitudesMarketing.id, { onDelete: 'set null' }),
  asignadoAId: varchar("asignado_a_id").references(() => users.id, { onDelete: 'set null' }),
  asignadoANombre: varchar("asignado_a_nombre", { length: 255 }),
  creadoPorId: varchar("creado_por_id").references(() => users.id).notNull(),
  creadoPorNombre: varchar("creado_por_nombre", { length: 255 }),
  completadoEn: timestamp("completado_en"),
  mes: integer("mes").notNull(),
  anio: integer("anio").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  estadoIdx: index("IDX_tareas_marketing_estado").on(table.estado),
  asignadoIdx: index("IDX_tareas_marketing_asignado").on(table.asignadoAId),
  solicitudIdx: index("IDX_tareas_marketing_solicitud").on(table.solicitudId),
  mesAnioIdx: index("IDX_tareas_marketing_mes_anio").on(table.mes, table.anio),
  tipoIdx: index("IDX_tareas_marketing_tipo").on(table.tipo),
}));

// Relations for tareas marketing
export const tareasMarketingRelations = relations(tareasMarketing, ({ one }) => ({
  solicitud: one(solicitudesMarketing, {
    fields: [tareasMarketing.solicitudId],
    references: [solicitudesMarketing.id],
  }),
  asignadoA: one(users, {
    fields: [tareasMarketing.asignadoAId],
    references: [users.id],
  }),
  creadoPor: one(users, {
    fields: [tareasMarketing.creadoPorId],
    references: [users.id],
  }),
}));

// Types
export type TareaMarketing = typeof tareasMarketing.$inferSelect;
export type InsertTareaMarketing = typeof tareasMarketing.$inferInsert;

// Schema de validación
export const insertTareaMarketingSchema = createInsertSchema(tareasMarketing).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  completadoEn: true,
}).extend({
  titulo: z.string().min(1, "El título es requerido"),
  tipo: z.enum(["marketing", "general"]).default("marketing"),
  estado: z.enum(["pendiente", "en_proceso", "completado"]).default("pendiente"),
  prioridad: z.enum(["baja", "media", "alta"]).default("media"),
  mes: z.number().min(1).max(12),
  anio: z.number().min(2020).max(2100),
});

// Tabla de creatividades de marketing (Reels, Videos, etc)
export const creatividadesMarketing = pgTable("creatividades_marketing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  titulo: varchar("titulo", { length: 255 }).notNull(),
  descripcion: text("descripcion"),
  tipo: varchar("tipo", { length: 50 }).notNull().default("reel"), // reel, video, post, historia
  estado: varchar("estado").notNull().default("planificacion"), // planificacion, grabacion, edicion, completado, publicado
  plataforma: varchar("plataforma", { length: 100 }).notNull().default("instagram"), // instagram, tiktok, youtube, facebook, linkedin
  urlReferencia: text("url_referencia"), // URL del producto o campaña
  urlPublicacion: text("url_publicacion"), // URL donde se publicó
  fechaPublicacion: date("fecha_publicacion"),
  asignadoAId: varchar("asignado_a_id").references(() => users.id, { onDelete: 'set null' }),
  creadoPorId: varchar("creado_por_id").references(() => users.id).notNull(),
  mes: integer("mes").notNull(),
  anio: integer("anio").notNull(),
  // Approval flow
  estadoAprobacion: varchar("estado_aprobacion", { length: 50 }).default("pendiente"), // pendiente, aprobada, rechazada
  motivoRechazo: text("motivo_rechazo"),
  aprobadoPorId: varchar("aprobado_por_id").references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  estadoIdx: index("IDX_creatividades_marketing_estado").on(table.estado),
  tipoIdx: index("IDX_creatividades_marketing_tipo").on(table.tipo),
  mesAnioIdx: index("IDX_creatividades_marketing_mes_anio").on(table.mes, table.anio),
  fechaPublicacionIdx: index("IDX_creatividades_marketing_fecha").on(table.fechaPublicacion),
}));

export const creatividadesMarketingRelations = relations(creatividadesMarketing, ({ one }) => ({
  asignadoA: one(users, {
    fields: [creatividadesMarketing.asignadoAId],
    references: [users.id],
  }),
  creadoPor: one(users, {
    fields: [creatividadesMarketing.creadoPorId],
    references: [users.id],
  }),
}));

export type CreatividadMarketing = typeof creatividadesMarketing.$inferSelect;
export type InsertCreatividadMarketing = typeof creatividadesMarketing.$inferInsert;

export const insertCreatividadMarketingSchema = createInsertSchema(creatividadesMarketing).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  titulo: z.string().min(1, "El título es requerido"),
  tipo: z.enum(["reel", "video", "post", "historia"]).default("reel"),
  estado: z.enum(["planificacion", "grabacion", "edicion", "completado", "publicado"]).default("planificacion"),
  plataforma: z.enum(["instagram", "tiktok", "youtube", "facebook", "linkedin"]).default("instagram"),
  mes: z.number().min(1).max(12),
  anio: z.number().min(2020).max(2100),
  fechaPublicacion: z.string().or(z.date()).transform(val => {
    if (typeof val === 'string') {
      const match = val.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (match) {
        return `${match[1]}-${match[2]}-${match[3]}`;
      }
      if (val instanceof Date || !isNaN(Date.parse(val))) {
        const d = new Date(val);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }
      return val;
    }
    if (val instanceof Date) {
      return `${val.getFullYear()}-${String(val.getMonth() + 1).padStart(2, '0')}-${String(val.getDate()).padStart(2, '0')}`;
    }
    return val;
  }).optional().nullable(),
});

// Tabla de gastos de marketing
export const gastosMarketing = pgTable("gastos_marketing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  concepto: varchar("concepto", { length: 500 }).notNull(),
  descripcion: text("descripcion"),
  monto: numeric("monto", { precision: 15, scale: 2 }).notNull().default("0"),
  categoria: varchar("categoria", { length: 100 }), // DIGITAL, MEDIOS TRADICIONALES, etc.
  proveedor: varchar("proveedor", { length: 255 }),
  fecha: date("fecha"), // Fecha específica del gasto dentro del mes
  mes: integer("mes").notNull(),
  anio: integer("anio").notNull(),
  estado: varchar("estado", { length: 50 }).notNull().default("pendiente"), // pendiente, con_oc, facturado
  // Vínculo opcional a un ítem del presupuesto de marketing. Permite comparar
  // presupuestado vs. real por ítem. Si es null, el gasto se trata como un
  // ítem nuevo (sin presupuesto) en la vista comparativa del Presupuesto.
  presupuestoItemId: varchar("presupuesto_item_id").references(() => presupuestoMarketingItems.id, { onDelete: "set null" }),
  // Document URLs
  urlCotizacion: text("url_cotizacion"),
  urlOrdenCompra: text("url_orden_compra"),
  urlFactura: text("url_factura"),
  // Metadata
  numeroFactura: varchar("numero_factura", { length: 100 }),
  fechaFactura: date("fecha_factura"),
  // Comments
  comentarios: jsonb("comentarios").$type<{ autor: string; autorId: string; contenido: string; fecha: string }[]>().default(sql`'[]'::jsonb`),
  creadoPorId: varchar("creado_por_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  mesAnioIdx: index("IDX_gastos_marketing_mes_anio").on(table.mes, table.anio),
  estadoIdx: index("IDX_gastos_marketing_estado").on(table.estado),
  categoriaIdx: index("IDX_gastos_marketing_categoria").on(table.categoria),
  presupuestoItemIdx: index("IDX_gastos_marketing_presupuesto_item").on(table.presupuestoItemId),
}));

export type GastoMarketing = typeof gastosMarketing.$inferSelect;
export type InsertGastoMarketing = typeof gastosMarketing.$inferInsert;

// Tabla de proveedores de marketing
export const proveedoresMarketing = pgTable("proveedores_marketing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  contacto: varchar("contacto", { length: 255 }),
  email: varchar("email", { length: 255 }),
  telefono: varchar("telefono", { length: 100 }),
  rut: varchar("rut", { length: 50 }),
  rubro: varchar("rubro", { length: 255 }),
  notas: text("notas"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  nombreIdx: index("IDX_proveedores_marketing_nombre").on(table.nombre),
}));

export type ProveedorMarketing = typeof proveedoresMarketing.$inferSelect;
export type InsertProveedorMarketing = typeof proveedoresMarketing.$inferInsert;

// Tabla de guiones de marketing (scripts para creatividades aprobadas)
export const guionesMarketing = pgTable("guiones_marketing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  creatividadId: varchar("creatividad_id").notNull().references(() => creatividadesMarketing.id, { onDelete: 'cascade' }),
  actor: varchar("actor", { length: 255 }),
  locacion: varchar("locacion", { length: 255 }),
  insumos: text("insumos"),
  vestuario: text("vestuario"),
  guion: text("guion"),
  notas: text("notas"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  creatividadIdx: index("IDX_guiones_marketing_creatividad").on(table.creatividadId),
}));

export type GuionMarketing = typeof guionesMarketing.$inferSelect;
export type InsertGuionMarketing = typeof guionesMarketing.$inferInsert;

// ==================================================================================
// Redes Sociales (Marketing)
//
// Tres cosas distintas que hoy se manejaban por WhatsApp y carpetas sueltas:
// los guiones de los reels, los carruseles que se publican y los concursos
// (normalmente uno por mes). Las tres guardan sus archivos en `archivos`, con la
// misma forma, para que el adjuntar/descargar sea un solo componente en pantalla.
// ==================================================================================

/** Archivo adjunto: lo que devuelve `/api/upload` más el nombre original. */
type ArchivoAdjunto = { url: string; nombre: string; tipo?: string; subidoEn?: string };

// Guiones de Reel: el texto del guión y el documento adjunto.
export const guionesReelMarketing = pgTable("guiones_reel_marketing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  titulo: varchar("titulo", { length: 255 }).notNull(),
  descripcion: text("descripcion"),
  guion: text("guion"),
  plataforma: varchar("plataforma", { length: 50 }).notNull().default("instagram"), // instagram, tiktok, youtube, facebook
  estado: varchar("estado", { length: 50 }).notNull().default("borrador"), // borrador, aprobado, grabado, publicado
  fecha: date("fecha"),
  archivos: jsonb("archivos").$type<ArchivoAdjunto[]>().default(sql`'[]'::jsonb`),
  mes: integer("mes").notNull(),
  anio: integer("anio").notNull(),
  creadoPorId: varchar("creado_por_id").references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  mesAnioIdx: index("IDX_guiones_reel_marketing_mes_anio").on(table.mes, table.anio),
  estadoIdx: index("IDX_guiones_reel_marketing_estado").on(table.estado),
}));

export type GuionReelMarketing = typeof guionesReelMarketing.$inferSelect;
export type InsertGuionReelMarketing = typeof guionesReelMarketing.$inferInsert;

// Carruseles: las piezas que se arman para publicar, con sus imágenes adjuntas.
export const carruselesMarketing = pgTable("carruseles_marketing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  titulo: varchar("titulo", { length: 255 }).notNull(),
  descripcion: text("descripcion"),
  copy: text("copy"), // Texto que acompaña la publicación
  plataforma: varchar("plataforma", { length: 50 }).notNull().default("instagram"),
  estado: varchar("estado", { length: 50 }).notNull().default("borrador"), // borrador, aprobado, publicado
  urlPublicacion: text("url_publicacion"),
  fechaPublicacion: date("fecha_publicacion"),
  archivos: jsonb("archivos").$type<ArchivoAdjunto[]>().default(sql`'[]'::jsonb`),
  mes: integer("mes").notNull(),
  anio: integer("anio").notNull(),
  creadoPorId: varchar("creado_por_id").references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  mesAnioIdx: index("IDX_carruseles_marketing_mes_anio").on(table.mes, table.anio),
  estadoIdx: index("IDX_carruseles_marketing_estado").on(table.estado),
}));

export type CarruselMarketing = typeof carruselesMarketing.$inferSelect;
export type InsertCarruselMarketing = typeof carruselesMarketing.$inferInsert;

// Concursos: normalmente uno por mes, así que acá sí se desarrolla el detalle
// (mecánica, premio, fechas y ganador) además de las bases adjuntas.
export const concursosMarketing = pgTable("concursos_marketing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  titulo: varchar("titulo", { length: 255 }).notNull(),
  descripcion: text("descripcion"),
  mecanica: text("mecanica"), // Cómo se participa
  premio: text("premio"),
  bases: text("bases"), // Bases legales / condiciones
  plataforma: varchar("plataforma", { length: 50 }).notNull().default("instagram"),
  estado: varchar("estado", { length: 50 }).notNull().default("planificacion"), // planificacion, activo, finalizado
  fechaInicio: date("fecha_inicio"),
  fechaFin: date("fecha_fin"),
  ganador: varchar("ganador", { length: 255 }),
  participantes: integer("participantes"),
  urlPublicacion: text("url_publicacion"),
  archivos: jsonb("archivos").$type<ArchivoAdjunto[]>().default(sql`'[]'::jsonb`),
  mes: integer("mes").notNull(),
  anio: integer("anio").notNull(),
  creadoPorId: varchar("creado_por_id").references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  mesAnioIdx: index("IDX_concursos_marketing_mes_anio").on(table.mes, table.anio),
  estadoIdx: index("IDX_concursos_marketing_estado").on(table.estado),
}));

export type ConcursoMarketing = typeof concursosMarketing.$inferSelect;
export type InsertConcursoMarketing = typeof concursosMarketing.$inferInsert;

// ========================================
// SISTEMA DE GESTIÓN DE FONDOS
// ========================================

// Tabla de asignación de supervisores por segmento
export const segmentSupervisors = pgTable("segment_supervisors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  segmentCode: varchar("segment_code", { length: 100 }).notNull(), // Código/nombre del segmento (ej: PINTOR, CONSTRUCTOR)
  supervisorUserId: varchar("supervisor_user_id").notNull(), // FK a users.id
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  segmentIdx: index("IDX_segment_supervisors_segment").on(table.segmentCode),
  supervisorIdx: index("IDX_segment_supervisors_supervisor").on(table.supervisorUserId),
  uniqueSegmentSupervisor: unique("UQ_segment_supervisor").on(table.segmentCode, table.supervisorUserId),
}));

// Types para segment_supervisors
export type SegmentSupervisor = typeof segmentSupervisors.$inferSelect;
export type InsertSegmentSupervisor = typeof segmentSupervisors.$inferInsert;

export const insertSegmentSupervisorSchema = createInsertSchema(segmentSupervisors).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  segmentCode: z.string().min(1, "El segmento es requerido"),
  supervisorUserId: z.string().min(1, "El supervisor es requerido"),
});

// Historial de aprobaciones de fondos
export const fundApprovalHistory = pgTable("fund_approval_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fundAllocationId: varchar("fund_allocation_id").notNull(), // FK a fund_allocations
  paso: varchar("paso", { length: 50 }).notNull(), // 'supervisor' o 'rrhh'
  accion: varchar("accion", { length: 50 }).notNull(), // 'aprobado' o 'rechazado'
  actorId: varchar("actor_id").notNull(), // Usuario que realizó la acción
  comentario: text("comentario"),
  estadoAnterior: varchar("estado_anterior", { length: 50 }),
  estadoNuevo: varchar("estado_nuevo", { length: 50 }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  fundAllocationIdx: index("IDX_fund_approval_history_allocation").on(table.fundAllocationId),
  actorIdx: index("IDX_fund_approval_history_actor").on(table.actorId),
}));

// Types para fund_approval_history
export type FundApprovalHistory = typeof fundApprovalHistory.$inferSelect;
export type InsertFundApprovalHistory = typeof fundApprovalHistory.$inferInsert;

export const insertFundApprovalHistorySchema = createInsertSchema(fundApprovalHistory).omit({
  id: true,
  createdAt: true,
}).extend({
  fundAllocationId: z.string().min(1, "La asignación de fondo es requerida"),
  paso: z.enum(["supervisor", "rrhh"]),
  accion: z.enum(["aprobado", "rechazado"]),
  actorId: z.string().min(1, "El actor es requerido"),
});

// Tabla de asignaciones de fondos (Admin/RRHH asigna fondos a vendedores/supervisores)
export const fundAllocations = pgTable("fund_allocations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  assignedToId: varchar("assigned_to_id").notNull(), // Usuario beneficiario (vendedor/supervisor)
  assignedById: varchar("assigned_by_id").notNull(), // Usuario que asigna (admin/rrhh)
  nombre: varchar("nombre", { length: 255 }).notNull(), // Nombre descriptivo del fondo
  motivo: text("motivo"), // Motivo de la asignación
  montoInicial: numeric("monto_inicial", { precision: 15, scale: 2 }).notNull(), // Monto asignado
  centroCostos: varchar("centro_costos", { length: 255 }),
  fechaInicio: date("fecha_inicio"),
  fechaTermino: date("fecha_termino"),
  estado: varchar("estado", { length: 50 }).notNull().default("pendiente_aprobacion"), // pendiente_aprobacion, activo, cerrado, rechazado
  comprobanteUrl: varchar("comprobante_url", { length: 500 }), // URL del comprobante de transferencia (para aprobar)
  comprobantePreviewUrl: varchar("comprobante_preview_url", { length: 500 }), // URL de preview imagen (para PDFs)
  motivoRechazo: text("motivo_rechazo"), // Motivo del rechazo (si es rechazado)
  aprobadoPorId: varchar("aprobado_por_id"), // Usuario que aprobó/rechazó
  fechaAprobacion: timestamp("fecha_aprobacion"), // Fecha de aprobación/rechazo
  // Campos para flujo de aprobación multi-nivel
  segmentCode: varchar("segment_code", { length: 100 }), // Segmento del vendedor
  estadoAprobacion: varchar("estado_aprobacion", { length: 50 }).default("pendiente_rrhh"), // pendiente_supervisor (legacy), pendiente_rrhh, aprobado, rechazado
  supervisorAprobadorId: varchar("supervisor_aprobador_id"), // Supervisor que aprueba/rechaza (legacy)
  fechaAprobacionSupervisor: timestamp("fecha_aprobacion_supervisor"),
  comentarioSupervisor: text("comentario_supervisor"),
  rrhhAprobadorId: varchar("rrhh_aprobador_id"), // RRHH que aprueba/rechaza
  fechaAprobacionRrhh: timestamp("fecha_aprobacion_rrhh"),
  comentarioRrhh: text("comentario_rrhh"),
  recurringConfigId: varchar("recurring_config_id"), // FK a fund_recurring_configs (null = fondo manual)
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  assignedToIdx: index("IDX_fund_allocations_assigned_to").on(table.assignedToId),
  estadoIdx: index("IDX_fund_allocations_estado").on(table.estado),
  estadoAprobacionIdx: index("IDX_fund_allocations_estado_aprobacion").on(table.estadoAprobacion),
  segmentIdx: index("IDX_fund_allocations_segment").on(table.segmentCode),
  recurringConfigIdx: index("IDX_fund_allocations_recurring_config").on(table.recurringConfigId),
}));

// Configuraciones de fondos recurrentes mensuales
export const fundRecurringConfigs = pgTable("fund_recurring_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  assignedToId: varchar("assigned_to_id").notNull(),
  assignedById: varchar("assigned_by_id").notNull(),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  montoMensual: numeric("monto_mensual", { precision: 15, scale: 2 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  lastProcessedMonth: varchar("last_processed_month", { length: 7 }), // formato YYYY-MM
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  assignedToIdx: index("IDX_fund_recurring_assigned_to").on(table.assignedToId),
  isActiveIdx: index("IDX_fund_recurring_active").on(table.isActive),
}));

export type FundRecurringConfig = typeof fundRecurringConfigs.$inferSelect;
export type InsertFundRecurringConfig = typeof fundRecurringConfigs.$inferInsert;

export const insertFundRecurringConfigSchema = createInsertSchema(fundRecurringConfigs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastProcessedMonth: true,
}).extend({
  montoMensual: z.string().or(z.number()).transform(val => typeof val === 'string' ? parseFloat(val) : val),
  nombre: z.string().min(1, "El nombre es requerido"),
  assignedToId: z.string().min(1, "El beneficiario es requerido"),
  assignedById: z.string().min(1, "El usuario asignador es requerido"),
});

// Libro mayor de movimientos de fondos (trazabilidad completa)
export const fundMovements = pgTable("fund_movements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  allocationId: varchar("allocation_id").notNull(), // FK a fund_allocations
  tipoMovimiento: varchar("tipo_movimiento", { length: 50 }).notNull(), // asignacion, ajuste, gasto_pendiente, gasto_aprobado, gasto_rechazado, reintegro
  gastoId: varchar("gasto_id"), // FK a gastos_empresariales (opcional, solo para movimientos de gasto)
  monto: numeric("monto", { precision: 15, scale: 2 }).notNull(), // Positivo = abono, Negativo = cargo
  descripcion: text("descripcion"),
  creadoPorId: varchar("creado_por_id").notNull(), // Usuario que registra el movimiento
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  allocationIdx: index("IDX_fund_movements_allocation").on(table.allocationId),
  gastoIdx: index("IDX_fund_movements_gasto").on(table.gastoId),
  tipoIdx: index("IDX_fund_movements_tipo").on(table.tipoMovimiento),
}));

// Types para fondos
export type FundAllocation = typeof fundAllocations.$inferSelect;
export type InsertFundAllocation = typeof fundAllocations.$inferInsert;
export type FundMovement = typeof fundMovements.$inferSelect;
export type InsertFundMovement = typeof fundMovements.$inferInsert;

// Schemas de validación para fondos
export const insertFundAllocationSchema = createInsertSchema(fundAllocations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  fechaAprobacion: true,
  aprobadoPorId: true,
  fechaAprobacionSupervisor: true,
  supervisorAprobadorId: true,
  fechaAprobacionRrhh: true,
  rrhhAprobadorId: true,
}).extend({
  montoInicial: z.string().or(z.number()).transform(val => typeof val === 'string' ? parseFloat(val) : val),
  nombre: z.string().min(1, "El nombre del fondo es requerido"),
  assignedToId: z.string().min(1, "El beneficiario es requerido"),
  assignedById: z.string().min(1, "El usuario asignador es requerido"),
  fechaInicio: z.string().or(z.date()).optional().nullable().transform(val => val ? (typeof val === 'string' ? new Date(val) : val) : null),
  fechaTermino: z.string().or(z.date()).optional().nullable().transform(val => val ? (typeof val === 'string' ? new Date(val) : val) : null),
  estado: z.enum(["solicitud", "pendiente_aprobacion", "activo", "cerrado", "rechazado"]).default("solicitud"),
  segmentCode: z.string().optional().nullable(),
  estadoAprobacion: z.enum(["pendiente_supervisor", "pendiente_rrhh", "aprobado", "rechazado"]).default("pendiente_rrhh"),
  recurringConfigId: z.string().optional().nullable(),
});

// Schema para aprobación de supervisor
export const supervisorApproveFundSchema = z.object({
  allocationId: z.string().min(1, "El ID de la asignación es requerido"),
  supervisorId: z.string().min(1, "El ID del supervisor es requerido"),
  comentario: z.string().optional(),
});

// Schema para rechazo de supervisor
export const supervisorRejectFundSchema = z.object({
  allocationId: z.string().min(1, "El ID de la asignación es requerido"),
  supervisorId: z.string().min(1, "El ID del supervisor es requerido"),
  comentario: z.string().min(1, "El motivo del rechazo es requerido"),
});

// Schema para aprobación de RRHH
export const rrhhApproveFundSchema = z.object({
  allocationId: z.string().min(1, "El ID de la asignación es requerido"),
  rrhhId: z.string().min(1, "El ID del usuario RRHH es requerido"),
  comprobanteUrl: z.string().min(1, "El comprobante de transferencia es requerido"),
  comentario: z.string().optional(),
});

// Schema para rechazo de RRHH
export const rrhhRejectFundSchema = z.object({
  allocationId: z.string().min(1, "El ID de la asignación es requerido"),
  rrhhId: z.string().min(1, "El ID del usuario RRHH es requerido"),
  comentario: z.string().min(1, "El motivo del rechazo es requerido"),
});

// Schema para aprobar asignación de fondo
export const approveFundAllocationSchema = z.object({
  allocationId: z.string().min(1, "El ID de la asignación es requerido"),
  comprobanteUrl: z.string().min(1, "El comprobante de transferencia es requerido"),
  aprobadoPorId: z.string().min(1, "El usuario aprobador es requerido"),
});

// Schema para rechazar asignación de fondo
export const rejectFundAllocationSchema = z.object({
  allocationId: z.string().min(1, "El ID de la asignación es requerido"),
  motivoRechazo: z.string().min(1, "El motivo del rechazo es requerido"),
  rechazadoPorId: z.string().min(1, "El usuario que rechaza es requerido"),
});

// ===== HISTORIAL DE RECARGAS DE FONDOS (Enero 2026) =====
// Registra cada recarga o actualización de período de fondos aprobados
export const fundAllocationRechargeHistory = pgTable("fund_allocation_recharge_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fundAllocationId: varchar("fund_allocation_id").notNull(), // FK a fund_allocations
  eventType: varchar("event_type", { length: 50 }).notNull(), // 'recarga', 'actualizacion_periodo', 'ajuste_manual'
  performedById: varchar("performed_by_id").notNull(), // Usuario que realizó la acción
  performedByName: varchar("performed_by_name", { length: 255 }), // Nombre del usuario para referencia
  comentario: text("comentario"), // Comentario/motivo de la recarga
  // Valores antes del cambio
  prevMontoInicial: numeric("prev_monto_inicial", { precision: 15, scale: 2 }),
  prevSaldoDisponible: numeric("prev_saldo_disponible", { precision: 15, scale: 2 }),
  prevFechaInicio: date("prev_fecha_inicio"),
  prevFechaTermino: date("prev_fecha_termino"),
  // Valores después del cambio
  newMontoInicial: numeric("new_monto_inicial", { precision: 15, scale: 2 }),
  newSaldoDisponible: numeric("new_saldo_disponible", { precision: 15, scale: 2 }),
  newFechaInicio: date("new_fecha_inicio"),
  newFechaTermino: date("new_fecha_termino"),
  // Delta de recarga (monto recargado)
  deltaRecarga: numeric("delta_recarga", { precision: 15, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  fundAllocationIdx: index("IDX_fund_recharge_history_allocation").on(table.fundAllocationId),
  performedByIdx: index("IDX_fund_recharge_history_performer").on(table.performedById),
  createdAtIdx: index("IDX_fund_recharge_history_created").on(table.createdAt),
}));

// Types para historial de recargas
export type FundAllocationRechargeHistory = typeof fundAllocationRechargeHistory.$inferSelect;
export type InsertFundAllocationRechargeHistory = typeof fundAllocationRechargeHistory.$inferInsert;

// Schema para recargar fondo aprobado
export const rechargeFundAllocationSchema = z.object({
  allocationId: z.string().min(1, "El ID de la asignación es requerido"),
  performedById: z.string().min(1, "El ID del usuario es requerido"),
  rechargeMode: z.enum(["gastado", "personalizado"]).default("gastado"), // gastado = recarga automática de lo gastado
  rechargeAmount: z.number().optional(), // Solo si rechargeMode es 'personalizado'
  newFechaInicio: z.string().optional(),
  newFechaTermino: z.string().optional(),
  comentario: z.string().min(1, "El comentario es requerido"),
});

export const insertFundMovementSchema = createInsertSchema(fundMovements).omit({
  id: true,
  createdAt: true,
}).extend({
  monto: z.string().or(z.number()).transform(val => typeof val === 'string' ? parseFloat(val) : val),
  tipoMovimiento: z.enum(["asignacion", "ajuste", "gasto_pendiente", "gasto_aprobado", "gasto_rechazado", "reintegro"]),
});

// Tabla de gastos empresariales
export const gastosEmpresariales = pgTable("gastos_empresariales", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  monto: numeric("monto", { precision: 15, scale: 2 }).notNull(),
  descripcion: text("descripcion").notNull(),
  userId: varchar("user_id").notNull(), // Usuario que crea el gasto (vendedor)
  centroCostos: varchar("centro_costos", { length: 255 }),
  categoria: varchar("categoria", { length: 100 }).notNull(), // Combustibles, Colación, Gestión Ventas, etc.
  tipoGasto: varchar("tipo_gasto", { length: 100 }).notNull().default("Reembolso"), // Reembolso, Gasto Directo, etc.
  tipoDocumento: varchar("tipo_documento", { length: 100 }), // Boleta, Factura, Recibo, etc.
  proveedor: varchar("proveedor", { length: 255 }),
  rutProveedor: varchar("rut_proveedor", { length: 20 }),
  numeroDocumento: varchar("numero_documento", { length: 100 }),
  fechaEmision: date("fecha_emision"),
  archivoUrl: varchar("archivo_url", { length: 500 }), // URL del documento adjunto
  estado: varchar("estado", { length: 50 }).notNull().default("pendiente"), // pendiente, aprobado, rechazado
  supervisorId: varchar("supervisor_id"), // Supervisor que aprueba/rechaza (legacy)
  fechaAprobacion: timestamp("fecha_aprobacion"),
  comentarioRechazo: text("comentario_rechazo"),
  // Campos de aprobación de dos niveles para reembolsos (igual que fondos)
  estadoAprobacion: varchar("estado_aprobacion", { length: 50 }).default("pendiente_rrhh"), // pendiente_supervisor (legacy), pendiente_rrhh, aprobado, rechazado
  supervisorAprobadorId: varchar("supervisor_aprobador_id"),
  fechaAprobacionSupervisor: timestamp("fecha_aprobacion_supervisor"),
  comentarioSupervisor: text("comentario_supervisor"),
  rrhhAprobadorId: varchar("rrhh_aprobador_id"),
  fechaAprobacionRrhh: timestamp("fecha_aprobacion_rrhh"),
  comentarioRrhh: text("comentario_rrhh"),
  comprobanteUrl: varchar("comprobante_url", { length: 500 }), // Comprobante de transferencia para reembolso
  comprobantePreviewUrl: varchar("comprobante_preview_url", { length: 500 }), // URL de preview imagen (para PDFs)
  segmentCode: varchar("segment_code", { length: 50 }), // Segmento para determinar supervisor
  // Campos de integración con Gestión de Fondos
  fundingMode: varchar("funding_mode", { length: 50 }).default("reembolso"), // 'con_fondo' o 'reembolso'
  fundAllocationId: varchar("fund_allocation_id"), // FK a fund_allocations (solo si fundingMode='con_fondo')
  // Campos obligatorios de contexto del gasto (Enero 2026)
  ruta: text("ruta"), // Ruta donde se realizó el gasto
  clientes: text("clientes"), // Cliente(s) visitados
  ciudad: text("ciudad"), // Ciudad donde se realizó el gasto
  // Rendición v2 (migración 073)
  informeId: varchar("informe_id"), // FK a informes_rendicion (null = suelto)
  proyecto: varchar("proyecto", { length: 160 }), // Catálogo "proyecto"
  // Detalle del planificador de viajes: { origen, destino, km, peajes[], combustible }
  viajeDetalle: jsonb("viaje_detalle"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  fundAllocationIdx: index("IDX_gastos_fund_allocation").on(table.fundAllocationId),
  fundingModeIdx: index("IDX_gastos_funding_mode").on(table.fundingMode),
  estadoAprobacionIdx: index("IDX_gastos_estado_aprobacion").on(table.estadoAprobacion),
  segmentCodeIdx: index("IDX_gastos_segment_code").on(table.segmentCode),
  informeIdx: index("IDX_gastos_informe").on(table.informeId),
}));

// Types
export type GastoEmpresarial = typeof gastosEmpresariales.$inferSelect;
export type InsertGastoEmpresarial = typeof gastosEmpresariales.$inferInsert;

// Schema de validación
export const insertGastoEmpresarialSchema = createInsertSchema(gastosEmpresariales).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  fechaAprobacion: true,
  fechaAprobacionSupervisor: true,
  fechaAprobacionRrhh: true,
  supervisorAprobadorId: true,
  rrhhAprobadorId: true,
}).extend({
  monto: z.string().or(z.number()).transform(val => typeof val === 'string' ? parseFloat(val) : val),
  descripcion: z.string().min(1, "La descripción es requerida"),
  userId: z.string().min(1, "El usuario es requerido"),
  categoria: z.string().min(1, "La categoría es requerida"),
  tipoGasto: z.string().default("Reembolso").optional(),
  estado: z.enum(["pendiente", "aprobado", "rechazado"]).default("pendiente"),
  estadoAprobacion: z.enum(["pendiente_supervisor", "pendiente_rrhh", "aprobado", "rechazado"]).default("pendiente_rrhh"),
  fechaEmision: z.string().or(z.date()).transform(val => {
    if (typeof val === 'string') {
      const match = val.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (match) {
        return `${match[1]}-${match[2]}-${match[3]}`;
      }
      if (val instanceof Date || !isNaN(Date.parse(val))) {
        const d = new Date(val);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }
      return val;
    }
    if (val instanceof Date) {
      return `${val.getFullYear()}-${String(val.getMonth() + 1).padStart(2, '0')}-${String(val.getDate()).padStart(2, '0')}`;
    }
    return val;
  }).optional(),
  fundingMode: z.enum(["con_fondo", "reembolso"]).default("reembolso"),
  fundAllocationId: z.string().optional().nullable(),
  segmentCode: z.string().optional().nullable(),
  ruta: z.string().optional(),
  clientes: z.string().optional(),
  ciudad: z.string().optional(),
  informeId: z.string().optional().nullable(),
  proyecto: z.string().optional().nullable(),
  viajeDetalle: z.any().optional().nullable(),
});

// Schema para aprobación de supervisor de reembolso
export const approveReembolsoSupervisorSchema = z.object({
  gastoId: z.string().min(1, "El ID del gasto es requerido"),
  supervisorId: z.string().min(1, "El ID del supervisor es requerido"),
  comentario: z.string().optional(),
});

// Schema para rechazo de supervisor de reembolso
export const rejectReembolsoSupervisorSchema = z.object({
  gastoId: z.string().min(1, "El ID del gasto es requerido"),
  supervisorId: z.string().min(1, "El ID del supervisor es requerido"),
  motivoRechazo: z.string().min(1, "El motivo del rechazo es requerido"),
});

// Schema para aprobación de RRHH de reembolso
export const approveReembolsoRrhhSchema = z.object({
  gastoId: z.string().min(1, "El ID del gasto es requerido"),
  rrhhId: z.string().min(1, "El ID del usuario RRHH es requerido"),
  comprobanteUrl: z.string().min(1, "El comprobante de transferencia es requerido"),
  comentario: z.string().optional(),
});

// Schema para rechazo de RRHH de reembolso
export const rejectReembolsoRrhhSchema = z.object({
  gastoId: z.string().min(1, "El ID del gasto es requerido"),
  rrhhId: z.string().min(1, "El ID del usuario RRHH es requerido"),
  motivoRechazo: z.string().min(1, "El motivo del rechazo es requerido"),
});

// ===========================================================================
// RENDICIÓN DE GASTOS v2 — informes, catálogos e historial de estados
//
// Portado desde primerosresultados/rendicion-gastos y adaptado al modelo
// single-tenant de interanetv2: se EXTIENDE `gastos_empresariales` y
// `fund_allocations` (que ya tienen datos productivos) en vez de reemplazarlas.
//
// Convención de fechas: TIMESTAMPTZ + now() (ver migración 073). Las tablas
// viejas usan `timestamp` naive, que desfasa 4h contra la hora de Chile.
// ===========================================================================

/** Estados del informe de rendición: borrador → enviado → aprobado → pagado. */
export const ESTADOS_INFORME_RENDICION = [
  "borrador",
  "enviado",
  "aprobado",
  "rechazado",
  "pagado",
] as const;
export type EstadoInformeRendicion = typeof ESTADOS_INFORME_RENDICION[number];

/**
 * Informe de rendición: agrupa varios gastos del mismo colaborador para
 * enviarlos a aprobación de una sola vez. Un gasto pertenece a lo sumo a un
 * informe (`gastos_empresariales.informe_id`).
 */
export const informesRendicion = pgTable("informes_rendicion", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  titulo: varchar("titulo", { length: 200 }).notNull(),
  /** Periodo legible YYYY-MM, derivado de los gastos incluidos. */
  periodo: varchar("periodo", { length: 7 }).notNull(),
  /** Colaborador que rinde (dueño del informe). */
  userId: varchar("user_id").notNull(),
  creadoPorId: varchar("creado_por_id").notNull(),
  estado: varchar("estado", { length: 20 }).notNull().default("borrador"),
  observaciones: text("observaciones"),
  motivoRechazo: text("motivo_rechazo"),
  comentarioAprobacion: text("comentario_aprobacion"),
  aprobadorId: varchar("aprobador_id"),
  fechaEnvio: timestamp("fecha_envio", { withTimezone: true }),
  fechaAprobacion: timestamp("fecha_aprobacion", { withTimezone: true }),
  fechaPago: timestamp("fecha_pago", { withTimezone: true }),
  comprobantePagoUrl: varchar("comprobante_pago_url", { length: 500 }),
  segmentCode: varchar("segment_code", { length: 50 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  userIdx: index("IDX_informes_rendicion_user").on(table.userId),
  estadoIdx: index("IDX_informes_rendicion_estado").on(table.estado),
  periodoIdx: index("IDX_informes_rendicion_periodo").on(table.periodo),
  createdIdx: index("IDX_informes_rendicion_created").on(table.createdAt),
}));

export type InformeRendicion = typeof informesRendicion.$inferSelect;
export type InsertInformeRendicion = typeof informesRendicion.$inferInsert;

export const insertInformeRendicionSchema = createInsertSchema(informesRendicion).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  fechaEnvio: true,
  fechaAprobacion: true,
  fechaPago: true,
  aprobadorId: true,
}).extend({
  titulo: z.string().min(1, "El título es requerido"),
  userId: z.string().min(1, "El usuario es requerido"),
  creadoPorId: z.string().min(1, "El creador es requerido"),
  estado: z.enum(ESTADOS_INFORME_RENDICION).default("borrador"),
});

/** Payload para crear un informe a partir de gastos ya existentes. */
export const crearInformeRendicionSchema = z.object({
  titulo: z.string().min(1, "El título es requerido"),
  observaciones: z.string().optional(),
  gastoIds: z.array(z.string()).min(1, "Selecciona al menos un gasto"),
});

/** Payload para las transiciones que requieren comentario/motivo. */
export const transicionInformeSchema = z.object({
  comentario: z.string().optional(),
  motivoRechazo: z.string().optional(),
  comprobantePagoUrl: z.string().optional(),
});

// ---------------------------------------------------------------------------
// Catálogos configurables del módulo de gastos
// ---------------------------------------------------------------------------

/** Tipos de catálogo soportados. Una tabla polimórfica en vez de cuatro. */
export const TIPOS_CATALOGO_GASTO = [
  "categoria",
  "centro_costo",
  "proyecto",
  "tipo_documento",
] as const;
export type TipoCatalogoGasto = typeof TIPOS_CATALOGO_GASTO[number];

/**
 * Valores administrables de los selectores del formulario de gasto. Los gastos
 * siguen guardando el NOMBRE como texto (columnas `categoria`, `centro_costos`,
 * `tipo_documento`), así que activar/desactivar un ítem no rompe históricos.
 */
export const gastoCatalogos = pgTable("gasto_catalogos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tipo: varchar("tipo", { length: 30 }).notNull(),
  nombre: varchar("nombre", { length: 160 }).notNull(),
  codigo: varchar("codigo", { length: 60 }),
  /** Cuenta contable (solo aplica a categorías). */
  cuentaContable: varchar("cuenta_contable", { length: 60 }),
  /** Solo tipo_documento: obliga a informar el RUT del proveedor. */
  requiereRutProveedor: boolean("requiere_rut_proveedor").notNull().default(false),
  orden: integer("orden").notNull().default(0),
  activo: boolean("activo").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  tipoIdx: index("IDX_gasto_catalogos_tipo").on(table.tipo, table.orden),
  tipoNombreUq: uniqueIndex("UQ_gasto_catalogos_tipo_nombre").on(table.tipo, table.nombre),
}));

export type GastoCatalogo = typeof gastoCatalogos.$inferSelect;
export type InsertGastoCatalogo = typeof gastoCatalogos.$inferInsert;

export const insertGastoCatalogoSchema = createInsertSchema(gastoCatalogos).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  tipo: z.enum(TIPOS_CATALOGO_GASTO),
  nombre: z.string().min(1, "El nombre es requerido"),
  codigo: z.string().optional().nullable(),
  cuentaContable: z.string().optional().nullable(),
  requiereRutProveedor: z.boolean().default(false),
  orden: z.number().int().default(0),
  activo: z.boolean().default(true),
});

// ---------------------------------------------------------------------------
// Historial de estados unificado (gastos, informes y fondos)
// ---------------------------------------------------------------------------

export const ENTIDADES_HISTORIAL_GASTO = ["gasto", "informe", "fondo"] as const;
export type EntidadHistorialGasto = typeof ENTIDADES_HISTORIAL_GASTO[number];

/**
 * Append-only. Reemplaza el rastro disperso en columnas sueltas
 * (`fecha_aprobacion_supervisor`, `comentario_rrhh`, …) por un timeline único
 * que la UI puede renderizar igual para las tres entidades.
 */
export const historialEstadosGasto = pgTable("historial_estados_gasto", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  entidad: varchar("entidad", { length: 20 }).notNull(),
  entidadId: varchar("entidad_id").notNull(),
  estadoAnterior: varchar("estado_anterior", { length: 50 }),
  estadoNuevo: varchar("estado_nuevo", { length: 50 }).notNull(),
  actorId: varchar("actor_id"),
  actorNombre: varchar("actor_nombre", { length: 255 }),
  comentario: text("comentario"),
  metadata: jsonb("metadata").default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  entidadIdx: index("IDX_historial_estados_entidad").on(table.entidad, table.entidadId),
  createdIdx: index("IDX_historial_estados_created").on(table.createdAt),
}));

export type HistorialEstadoGasto = typeof historialEstadosGasto.$inferSelect;
export type InsertHistorialEstadoGasto = typeof historialEstadosGasto.$inferInsert;

// Tabla de promesas de compra semanales
export const promesasCompra = pgTable("promesas_compra", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vendedorId: varchar("vendedor_id").notNull(), // FK to users.id
  clienteId: varchar("cliente_id").notNull(), // Código del cliente (koen)
  clienteNombre: varchar("cliente_nombre", { length: 255 }).notNull(),
  clienteTipo: varchar("cliente_tipo", { length: 20 }).default("activo"), // "activo" o "potencial"
  montoPrometido: numeric("monto_prometido", { precision: 15, scale: 2 }).notNull(),
  ventasRealesManual: numeric("ventas_reales_manual", { precision: 15, scale: 2 }), // Ventas reales ingresadas manualmente por admin/supervisor
  // Mayor "vendido" (NVV+GDV) observado para la promesa: fact_nvv solo conserva líneas
  // abiertas, así que al facturarse la NVV el crédito desaparecería sin esta memoria.
  ventasRealesMax: numeric("ventas_reales_max", { precision: 15, scale: 2 }),
  semana: varchar("semana", { length: 10 }).notNull(), // Formato: YYYY-WW (ej: 2025-42)
  anio: integer("anio").notNull(),
  numeroSemana: integer("numero_semana").notNull(), // 1-52
  fechaInicio: date("fecha_inicio").notNull(), // Primer día de la semana
  fechaFin: date("fecha_fin").notNull(), // Último día de la semana
  observaciones: text("observaciones"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  vendedorIdx: index("IDX_promesas_compra_vendedor").on(table.vendedorId),
  semanaIdx: index("IDX_promesas_compra_semana").on(table.semana),
  clienteIdx: index("IDX_promesas_compra_cliente").on(table.clienteId),
}));

// Types
export type PromesaCompra = typeof promesasCompra.$inferSelect;
export type InsertPromesaCompra = typeof promesasCompra.$inferInsert;

// Schema de validación
export const insertPromesaCompraSchema = createInsertSchema(promesasCompra).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  montoPrometido: z.string().or(z.number()).transform(val => typeof val === 'string' ? parseFloat(val) : val),
  vendedorId: z.string().min(1, "El vendedor es requerido"),
  clienteId: z.string().min(1, "El cliente es requerido"),
  clienteNombre: z.string().min(1, "El nombre del cliente es requerido"),
  semana: z.string().regex(/^\d{4}-\d{2}$/, "Formato de semana inválido (debe ser YYYY-WW)"),
  anio: z.number().min(2020).max(2100),
  numeroSemana: z.number().min(1).max(53),
  fechaInicio: z.string().or(z.date()).transform(val =>
    typeof val === 'string' ? new Date(val) : val
  ),
  fechaFin: z.string().or(z.date()).transform(val =>
    typeof val === 'string' ? new Date(val) : val
  ),
});

// ==================================================================================
// RUTAS COMERCIALES — un supervisor asigna rutas a vendedores para visitar clientes
// (visitas comerciales para vender pinturas). clienteId = koen; clienteNombre = nokoen.
// ==================================================================================
export const rutasComerciales = pgTable("rutas_comerciales", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  vendedorId: varchar("vendedor_id").notNull(),        // FK a salespeople_users.id (vendedor principal — 1er asignado, compat)
  supervisorId: varchar("supervisor_id").notNull(),    // FK a salespeople_users.id (quién la creó/asigna)
  segmento: varchar("segmento"),                        // 'ferreterias' | 'construccion' | 'digital' | 'marketing'
  estado: varchar("estado").notNull().default("activa"), // 'activa' | 'pausada' | 'completada'
  fecha: timestamp("fecha"),                            // fecha planificada del recorrido (opcional)
  observaciones: text("observaciones"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  vendedorIdx: index("IDX_rutas_comerciales_vendedor").on(table.vendedorId),
  supervisorIdx: index("IDX_rutas_comerciales_supervisor").on(table.supervisorId),
}));

// Vendedores asignados a una ruta (N a N). vendedorId de rutas_comerciales sigue siendo el
// principal/compat; esta tabla guarda el set completo de vendedores que recorren la ruta.
export const rutaVendedores = pgTable("ruta_vendedores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  rutaId: varchar("ruta_id").notNull(),                // FK a rutas_comerciales.id
  vendedorId: varchar("vendedor_id").notNull(),        // FK a salespeople_users.id
  vendedorNombre: varchar("vendedor_nombre", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  rutaIdx: index("IDX_ruta_vendedores_ruta").on(table.rutaId),
  vendedorIdx: index("IDX_ruta_vendedores_vendedor").on(table.vendedorId),
}));

export type RutaVendedor = typeof rutaVendedores.$inferSelect;
export type InsertRutaVendedor = typeof rutaVendedores.$inferInsert;

export const rutaClientes = pgTable("ruta_clientes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  rutaId: varchar("ruta_id").notNull(),                // FK a rutas_comerciales.id
  clienteId: varchar("cliente_id").notNull(),          // koen del cliente
  clienteNombre: varchar("cliente_nombre", { length: 255 }).notNull(),
  orden: integer("orden").default(0),                  // orden de visita
  visitado: boolean("visitado").default(false),
  fechaVisita: timestamp("fecha_visita"),
  notas: text("notas"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  rutaIdx: index("IDX_ruta_clientes_ruta").on(table.rutaId),
  clienteIdx: index("IDX_ruta_clientes_cliente").on(table.clienteId),
}));

export type RutaComercial = typeof rutasComerciales.$inferSelect;
export type InsertRutaComercial = typeof rutasComerciales.$inferInsert;
export type RutaCliente = typeof rutaClientes.$inferSelect;
export type InsertRutaCliente = typeof rutaClientes.$inferInsert;

export const insertRutaComercialSchema = createInsertSchema(rutasComerciales, {
  nombre: z.string().min(1, "El nombre de la ruta es requerido"),
  vendedorId: z.string().min(1, "El vendedor es requerido"),
  estado: z.enum(["activa", "pausada", "completada"]).default("activa"),
  fecha: z.coerce.date().optional().nullable(),
}).omit({ id: true, createdAt: true, updatedAt: true, supervisorId: true });

export const insertRutaClienteSchema = createInsertSchema(rutaClientes, {
  clienteId: z.string().min(1, "El cliente es requerido"),
  clienteNombre: z.string().min(1, "El nombre del cliente es requerido"),
}).omit({ id: true, createdAt: true, rutaId: true });

// Histórico de visitas de una ruta a un cliente (se acumulan en el tiempo)
export const rutaVisitas = pgTable("ruta_visitas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  rutaId: varchar("ruta_id").notNull(),
  clienteId: varchar("cliente_id").notNull(),      // koen del cliente
  clienteNombre: varchar("cliente_nombre", { length: 255 }),
  fecha: timestamp("fecha").notNull(),             // fecha de la visita
  nota: text("nota"),
  registradoPor: varchar("registrado_por"),        // userId
  registradoPorNombre: varchar("registrado_por_nombre"),
  imagenUrl: text("imagen_url"),                   // foto de evidencia subida al completar la visita
  lat: numeric("lat", { precision: 10, scale: 7 }),// geolocalización capturada al completar
  lng: numeric("lng", { precision: 10, scale: 7 }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  clienteIdx: index("IDX_ruta_visitas_cliente").on(table.clienteId),
  rutaIdx: index("IDX_ruta_visitas_ruta").on(table.rutaId),
}));

export type RutaVisita = typeof rutaVisitas.$inferSelect;
export type InsertRutaVisita = typeof rutaVisitas.$inferInsert;

// ==================================================================================
// SUBTAREAS / ACTIVIDADES tipadas dentro de un seguimiento de cliente.
// Un seguimiento de cliente NO es una tarea que se completa, es un espacio de trabajo;
// las actividades (llamada/visita/cotización/cobranza…) sí son las acciones que se completan.
// ==================================================================================
export const taskActividades = pgTable("task_actividades", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull(),          // FK a tasks.id (el seguimiento-cliente)
  tipo: varchar("tipo").notNull(),               // 'llamada' | 'visita' | 'cotizacion' | 'cobranza' | 'correo' | 'otro'
  descripcion: text("descripcion"),
  fecha: timestamp("fecha"),                     // fecha agendada/objetivo de la actividad
  estado: varchar("estado").notNull().default("pendiente"), // 'pendiente' | 'completada'
  responsableId: varchar("responsable_id"),
  responsableNombre: varchar("responsable_nombre"),
  rutaId: varchar("ruta_id"),                    // si la actividad es una visita ligada a una ruta comercial
  rutaNombre: varchar("ruta_nombre"),
  createdBy: varchar("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  taskIdx: index("IDX_task_actividades_task").on(table.taskId),
}));

export type TaskActividad = typeof taskActividades.$inferSelect;
export type InsertTaskActividad = typeof taskActividades.$inferInsert;

// Tabla de hitos de marketing (calendario)
export const hitosMarketing = pgTable("hitos_marketing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  titulo: varchar("titulo", { length: 255 }).notNull(),
  descripcion: text("descripcion"),
  fecha: date("fecha").notNull(),
  tipo: varchar("tipo", { length: 50 }).notNull().default("general"), // general, campaña, evento, deadline
  color: varchar("color", { length: 20 }).default("#3b82f6"), // Color para visualización
  completado: boolean("completado").default(false),
  createdBy: varchar("created_by").notNull(), // Usuario que creó el hito
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  fechaIdx: index("IDX_hitos_marketing_fecha").on(table.fecha),
  tipoIdx: index("IDX_hitos_marketing_tipo").on(table.tipo),
}));

// Types
export type HitoMarketing = typeof hitosMarketing.$inferSelect;
export type InsertHitoMarketing = typeof hitosMarketing.$inferInsert;

// Schema de validación
export const insertHitoMarketingSchema = createInsertSchema(hitosMarketing).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  titulo: z.string().min(1, "El título es requerido"),
  fecha: z.string().or(z.date()).transform(val =>
    typeof val === 'string' ? new Date(val) : val
  ),
  tipo: z.enum(["general", "campaña", "evento", "deadline"]).default("general"),
  completado: z.boolean().default(false),
  createdBy: z.string().min(1, "El creador es requerido"),
});

// ==================================================================================
// PRECIOS DE COMPETENCIA
// ==================================================================================

// Tabla de competidores
export const competidores = pgTable("competidores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  descripcion: text("descripcion"),
  activo: boolean("activo").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  nombreIdx: index("IDX_competidores_nombre").on(table.nombre),
}));

// Tabla de productos a monitorear (productos propios para comparar precios)
// Cada producto tiene 4 formatos con sus respectivos precios de lista
export const productosMonitoreo = pgTable("productos_monitoreo", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombreProducto: varchar("nombre_producto", { length: 255 }).notNull(),
  precioListaGL: numeric("precio_lista_gl", { precision: 15, scale: 2 }),
  precioLista14: numeric("precio_lista_14", { precision: 15, scale: 2 }),
  precioListaBalde4: numeric("precio_lista_balde4", { precision: 15, scale: 2 }),
  precioListaBalde5: numeric("precio_lista_balde5", { precision: 15, scale: 2 }),
  activo: boolean("activo").default(true),
  createdBy: varchar("created_by").references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  nombreIdx: index("IDX_productos_monitoreo_nombre").on(table.nombreProducto),
}));

// Formatos disponibles para productos
export const formatoProductoEnum = pgEnum("formato_producto", ["GL", "14", "BALDE4", "BALDE5"]);

// Tabla de precios de competencia por producto y formato
export const preciosCompetencia = pgTable("precios_competencia", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productoMonitoreoId: varchar("producto_monitoreo_id").notNull().references(() => productosMonitoreo.id, { onDelete: 'cascade' }),
  competidorId: varchar("competidor_id").notNull().references(() => competidores.id, { onDelete: 'cascade' }),
  formato: varchar("formato", { length: 20 }).notNull().default("GL"),
  precioWeb: numeric("precio_web", { precision: 15, scale: 2 }),
  precioFerreteria: numeric("precio_ferreteria", { precision: 15, scale: 2 }),
  precioConstruccion: numeric("precio_construccion", { precision: 15, scale: 2 }),
  fechaRegistro: date("fecha_registro").defaultNow(),
  notas: text("notas"),
  urlReferencia: text("url_referencia"),
  createdBy: varchar("created_by").references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  productoIdx: index("IDX_precios_competencia_producto").on(table.productoMonitoreoId),
  competidorIdx: index("IDX_precios_competencia_competidor").on(table.competidorId),
  fechaIdx: index("IDX_precios_competencia_fecha").on(table.fechaRegistro),
  formatoIdx: index("IDX_precios_competencia_formato").on(table.formato),
}));

// Relations
export const competidoresRelations = relations(competidores, ({ many }) => ({
  precios: many(preciosCompetencia),
}));

export const productosMonitoreoRelations = relations(productosMonitoreo, ({ many }) => ({
  precios: many(preciosCompetencia),
}));

export const preciosCompetenciaRelations = relations(preciosCompetencia, ({ one }) => ({
  producto: one(productosMonitoreo, {
    fields: [preciosCompetencia.productoMonitoreoId],
    references: [productosMonitoreo.id],
  }),
  competidor: one(competidores, {
    fields: [preciosCompetencia.competidorId],
    references: [competidores.id],
  }),
  creador: one(users, {
    fields: [preciosCompetencia.createdBy],
    references: [users.id],
  }),
}));

// Types
export type Competidor = typeof competidores.$inferSelect;
export type InsertCompetidor = typeof competidores.$inferInsert;
export type ProductoMonitoreo = typeof productosMonitoreo.$inferSelect;
export type InsertProductoMonitoreo = typeof productosMonitoreo.$inferInsert;
export type PrecioCompetencia = typeof preciosCompetencia.$inferSelect;
export type InsertPrecioCompetencia = typeof preciosCompetencia.$inferInsert;

// Schemas de validación
export const insertCompetidorSchema = createInsertSchema(competidores).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  nombre: z.string().min(1, "El nombre es requerido"),
  activo: z.boolean().default(true),
});

export const insertProductoMonitoreoSchema = createInsertSchema(productosMonitoreo).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  nombreProducto: z.string().min(1, "El nombre del producto es requerido"),
  formato: z.string().optional(),
  precioLista: z.string().or(z.number()).optional().transform(val => val ? String(val) : null),
  activo: z.boolean().default(true),
});

export const insertPrecioCompetenciaSchema = createInsertSchema(preciosCompetencia).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  productoMonitoreoId: z.string().min(1, "El producto es requerido"),
  competidorId: z.string().min(1, "El competidor es requerido"),
  precioNormal: z.string().or(z.number()).optional().transform(val => val ? String(val) : null),
  precioOferta: z.string().or(z.number()).optional().transform(val => val ? String(val) : null),
  fechaRegistro: z.string().or(z.date()).optional().transform(val =>
    val ? (typeof val === 'string' ? new Date(val) : val) : new Date()
  ),
});

// ===== ESQUEMA VENTAS PARA TABLAS ETL =====
export const ventasSchema = pgSchema("ventas");

// ===== ESQUEMA GDV PARA GUÍAS DE DESPACHO =====
export const gdvSchema = pgSchema("gdv");

// ===== ESQUEMA NVV PARA NOTAS DE VENTA =====
export const nvvSchema = pgSchema("nvv");

// ===== TABLAS DE STAGING PARA IMPORTACIÓN DESDE SQL SERVER =====

// Staging: MAEEDO (Encabezado de documentos)
export const stgMaeedo = ventasSchema.table("stg_maeedo", {
  idmaeedo: numeric("idmaeedo", { precision: 20, scale: 0 }).primaryKey(),
  empresa: text("empresa"),
  tido: text("tido"),
  nudo: text("nudo"),
  endo: text("endo"),
  suendo: text("suendo"),
  endofi: text("endofi"),
  tigedo: text("tigedo"),
  sudo: text("sudo"),
  luvtdo: text("luvtdo"),
  feemdo: date("feemdo"),
  kofudo: text("kofudo"),
  esdo: text("esdo"),
  espgdo: text("espgdo"),
  suli: text("suli"),
  bosulido: text("bosulido"),
  feer: date("feer"),
  vanedo: numeric("vanedo", { precision: 18, scale: 4 }),
  vaivdo: numeric("vaivdo", { precision: 18, scale: 4 }),
  vabrdo: numeric("vabrdo", { precision: 18, scale: 4 }),
  vaabdo: numeric("vaabdo", { precision: 18, scale: 4 }), // Abonado (pagos/NCV aplicados). Saldo doc = vabrdo - vaabdo
  fe01vedo: date("fe01vedo"), // Primer vencimiento (cuota 1) — cartera/vencido
  lilg: text("lilg"),
  modo: text("modo"),
  timodo: text("timodo"),
  tamodo: numeric("tamodo", { precision: 18, scale: 4 }),
  ocdo: text("ocdo"),
});

// Staging: MAEDDO (Detalle de documentos)
export const stgMaeddo = ventasSchema.table("stg_maeddo", {
  idmaeddo: numeric("idmaeddo", { precision: 20, scale: 0 }).primaryKey(),
  idmaeedo: numeric("idmaeedo", { precision: 20, scale: 0 }).notNull(),
  koprct: text("koprct"),
  nokopr: text("nokopr"),
  udtrpr: text("udtrpr"),
  kofulido: text("kofulido"),
  caprco1: numeric("caprco1", { precision: 18, scale: 4 }),
  caprco2: numeric("caprco2", { precision: 18, scale: 4 }),
  preuni: numeric("preuni", { precision: 18, scale: 6 }),
  // Costo promedio ponderado del ERP al momento de la venta. Viene por UNIDAD 1
  // (el galón), no por unidad 2 — ver server/costo-linea.ts.
  ppprpm: numeric("ppprpm", { precision: 18, scale: 6 }),
  vaneli: numeric("vaneli", { precision: 18, scale: 4 }),
  feemli: timestamp("feemli"),
  feerli: timestamp("feerli"),
  devol1: numeric("devol1", { precision: 18, scale: 4 }),
  devol2: numeric("devol2", { precision: 18, scale: 4 }),
  stockfis: numeric("stockfis", { precision: 18, scale: 4 }),
});

// Staging: MAEEN (Entidades/Clientes)
export const stgMaeen = ventasSchema.table("stg_maeen", {
  koen: text("koen").primaryKey(),
  nokoen: text("nokoen"),
  rut: text("rut"),
  ruen: text("ruen"),
  zona: text("zona"),
  kofuen: text("kofuen"),
});

// Staging: MAEPR (Productos)
export const stgMaepr = ventasSchema.table("stg_maepr", {
  kopr: text("kopr").primaryKey(),
  nomrpr: text("nomrpr"),
  ud01pr: text("ud01pr"),
  ud02pr: text("ud02pr"),
  tipr: text("tipr"),
});

// Staging: MAEVEN (Vendedores)
export const stgMaeven = ventasSchema.table("stg_maeven", {
  kofu: text("kofu").primaryKey(),
  nokofu: text("nokofu"),
});

// Staging: TABBO (Bodegas)
export const stgTabbo = ventasSchema.table("stg_tabbo", {
  suli: text("suli").notNull(),
  bosuli: text("bosuli").notNull(),
  nobosuli: text("nobosuli"),
}, (table) => ({
  pk: primaryKey({ columns: [table.suli, table.bosuli] }),
}));

// Staging: TABRU (Segmentos/Rutas)
export const stgTabru = ventasSchema.table("stg_tabru", {
  koru: text("koru").primaryKey(),
  nokoru: text("nokoru"),
});

// Staging: TABPP (Precios de productos)
export const stgTabpp = ventasSchema.table("stg_tabpp", {
  kopr: text("kopr").primaryKey(),
  listacost: numeric("listacost", { precision: 18, scale: 4 }),
  liscosmod: numeric("liscosmod", { precision: 18, scale: 4 }),
});

// ===== TABLA DE CONFIGURACIÓN ETL =====
export const etlConfig = ventasSchema.table("etl_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  etlName: varchar("etl_name", { length: 100 }).notNull().unique(), // Identificador del ETL
  customWatermark: timestamp("custom_watermark"), // Watermark personalizado (si se configura)
  useCustomWatermark: boolean("use_custom_watermark").default(false).notNull(), // Si usar watermark personalizado
  keepCustomWatermark: boolean("keep_custom_watermark").default(false).notNull(), // Si mantener watermark personalizado permanente
  timeoutMinutes: integer("timeout_minutes").default(10).notNull(), // Timeout en minutos
  intervalMinutes: integer("interval_minutes").default(15).notNull(), // Intervalo de ejecución automática en minutos
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Types para etlConfig
export type EtlConfig = typeof etlConfig.$inferSelect;
export type InsertEtlConfig = typeof etlConfig.$inferInsert;

// ===== TABLA DE CONTROL ETL (Watermark) =====
export const etlExecutionLog = ventasSchema.table("etl_execution_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  etlName: varchar("etl_name", { length: 100 }).notNull().default('ventas_incremental'), // Identificador del ETL
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  status: varchar("status", { length: 20 }).notNull(), // success, failed, running
  period: varchar("period", { length: 100 }).notNull(), // Formato: Descripción del período (ej: "2025-10-01 to 2025-10-20")
  documentTypes: text("document_types").notNull(), // FCV,GDV,FVL,NCV
  branches: text("branches").notNull(), // 004,006,007
  recordsProcessed: integer("records_processed"),
  executionTimeMs: integer("execution_time_ms"),
  errorMessage: text("error_message"),
  statistics: text("statistics"), // JSON con detalles de cada tabla
  watermarkDate: timestamp("watermark_date"), // Última fecha procesada
});

// Types para etlExecutionLog
export type EtlExecutionLog = typeof etlExecutionLog.$inferSelect;
export type InsertEtlExecutionLog = typeof etlExecutionLog.$inferInsert;

// ===== TABLA AGREGADA: VENTAS SEMANALES POR CLIENTE =====
// Esta tabla se popula automáticamente durante el ETL para optimizar el cálculo de cumplimiento de promesas
export const weeklyVentasCliente = ventasSchema.table("weekly_ventas_cliente", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clienteId: text("cliente_id").notNull(), // nokoen del cliente
  vendedorId: text("vendedor_id").notNull(), // nokofu del vendedor principal (required for uniqueness)
  semana: varchar("semana", { length: 10 }).notNull(), // Formato: YYYY-WW
  anio: integer("anio").notNull(),
  numeroSemana: integer("numero_semana").notNull(),
  fechaInicio: date("fecha_inicio").notNull(),
  fechaFin: date("fecha_fin").notNull(),
  totalVentas: numeric("total_ventas", { precision: 20, scale: 2 }).default('0').notNull(),
  cantidadTransacciones: integer("cantidad_transacciones").default(0),
  ultimaActualizacion: timestamp("ultima_actualizacion").defaultNow(),
}, (table) => ({
  clienteSemanaIdx: index("IDX_weekly_ventas_cliente_semana").on(table.clienteId, table.fechaInicio),
  vendedorSemanaIdx: index("IDX_weekly_ventas_vendedor_semana").on(table.vendedorId, table.semana),
  uniqueClienteVendedorSemana: uniqueIndex("UNQ_weekly_ventas_cliente_vendedor_semana").on(table.clienteId, table.vendedorId, table.semana),
}));

// Types para weeklyVentasCliente
export type WeeklyVentasCliente = typeof weeklyVentasCliente.$inferSelect;
export type InsertWeeklyVentasCliente = typeof weeklyVentasCliente.$inferInsert;

// ===== TABLA FINAL: FACT_VENTAS (84 columnas - incluye campos de control) =====
export const factVentas = ventasSchema.table("fact_ventas", {
  idmaeddo: numeric("idmaeddo", { precision: 20, scale: 0 }).primaryKey(),
  idmaeedo: numeric("idmaeedo", { precision: 20, scale: 0 }),
  tido: text("tido"),
  nudo: numeric("nudo", { precision: 20, scale: 0 }),
  endo: text("endo"),
  suendo: text("suendo"),
  sudo: numeric("sudo", { precision: 20, scale: 0 }),
  feemdo: date("feemdo"),
  feulvedo: date("feulvedo"),
  esdo: text("esdo"),
  espgdo: text("espgdo"),
  kofudo: text("kofudo"),
  modo: text("modo"),
  timodo: text("timodo"),
  tamodo: numeric("tamodo", { precision: 18, scale: 6 }),
  caprad: numeric("caprad", { precision: 20, scale: 0 }),
  caprex: numeric("caprex", { precision: 20, scale: 0 }),
  vanedo: numeric("vanedo", { precision: 20, scale: 0 }),
  vaivdo: numeric("vaivdo", { precision: 18, scale: 6 }),
  vabrdo: numeric("vabrdo", { precision: 20, scale: 0 }),
  vaabdo: numeric("vaabdo", { precision: 20, scale: 0 }), // Abonado (pagos/NCV aplicados). Saldo doc = vabrdo - vaabdo
  fe01vedo: date("fe01vedo"), // Primer vencimiento (cuota 1) — cartera/vencido
  lilg: text("lilg"),
  nulido: numeric("nulido", { precision: 20, scale: 0 }),
  sulido: numeric("sulido", { precision: 20, scale: 0 }),
  luvtlido: numeric("luvtlido", { precision: 18, scale: 6 }),
  bosulido: numeric("bosulido", { precision: 20, scale: 0 }),
  kofulido: text("kofulido"),
  prct: boolean("prct"),
  tict: numeric("tict", { precision: 18, scale: 6 }),
  tipr: text("tipr"),
  nusepr: numeric("nusepr", { precision: 18, scale: 6 }),
  koprct: text("koprct"),
  udtrpr: numeric("udtrpr", { precision: 20, scale: 0 }),
  rludpr: numeric("rludpr", { precision: 18, scale: 6 }),
  caprco1: numeric("caprco1", { precision: 18, scale: 6 }),
  caprad1: numeric("caprad1", { precision: 18, scale: 6 }),
  caprex1: numeric("caprex1", { precision: 18, scale: 6 }),
  caprnc1: numeric("caprnc1", { precision: 18, scale: 6 }),
  ud01pr: text("ud01pr"),
  caprco2: numeric("caprco2", { precision: 20, scale: 0 }),
  caprad2: numeric("caprad2", { precision: 20, scale: 0 }),
  caprex2: numeric("caprex2", { precision: 20, scale: 0 }),
  caprnc2: numeric("caprnc2", { precision: 20, scale: 0 }),
  ud02pr: text("ud02pr"),
  ppprne: numeric("ppprne", { precision: 18, scale: 6 }),
  ppprbr: numeric("ppprbr", { precision: 18, scale: 6 }),
  vaneli: numeric("vaneli", { precision: 20, scale: 0 }),
  vabrli: numeric("vabrli", { precision: 20, scale: 0 }),
  feemli: date("feemli"),
  feerli: timestamp("feerli"),
  ppprpm: numeric("ppprpm", { precision: 18, scale: 6 }),
  ppprpmifrs: numeric("ppprpmifrs", { precision: 18, scale: 6 }),
  logistica: numeric("logistica", { precision: 20, scale: 0 }),
  eslido: text("eslido"),
  ppprnere1: numeric("ppprnere1", { precision: 18, scale: 6 }),
  ppprnere2: numeric("ppprnere2", { precision: 18, scale: 6 }),
  fmpr: numeric("fmpr", { precision: 20, scale: 0 }),
  mrpr: numeric("mrpr", { precision: 18, scale: 6 }),
  zona: numeric("zona", { precision: 18, scale: 6 }),
  ruen: numeric("ruen", { precision: 18, scale: 6 }),
  recaprre: boolean("recaprre"),
  pfpr: numeric("pfpr", { precision: 18, scale: 6 }),
  hfpr: numeric("hfpr", { precision: 18, scale: 6 }),
  monto: numeric("monto", { precision: 20, scale: 2 }),
  ocdo: text("ocdo"),
  nokoprct: text("nokoprct"),
  nokozo: numeric("nokozo", { precision: 18, scale: 6 }),
  nosudo: text("nosudo"),
  nokofu: text("nokofu"),
  nokofudo: text("nokofudo"),
  nobosuli: text("nobosuli"),
  nokoen: text("nokoen"),
  noruen: text("noruen"),
  nomrpr: numeric("nomrpr", { precision: 18, scale: 6 }),
  nofmpr: text("nofmpr"),
  nopfpr: text("nopfpr"),
  nohfpr: text("nohfpr"),
  devol1: numeric("devol1", { precision: 20, scale: 0 }),
  devol2: numeric("devol2", { precision: 20, scale: 0 }),
  stockfis: numeric("stockfis", { precision: 20, scale: 0 }),
  listacost: numeric("listacost", { precision: 18, scale: 6 }),
  liscosmod: numeric("liscosmod", { precision: 20, scale: 0 }),

  // ETL control fields - for compatibility with sales_transactions
  id: varchar("id").notNull().default(sql`gen_random_uuid()`).unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  dataSource: varchar("data_source", { length: 20 }).notNull().default('etl_sql_server'),
  lastEtlSync: timestamp("last_etl_sync"),
}, (table) => ({
  ixFeemli: index("ix_fact_ventas_feemli_id").on(table.feemli, table.idmaeedo, table.idmaeddo),
  ixCliente: index("ix_fact_ventas_cliente").on(table.endo),
  ixProducto: index("ix_fact_ventas_producto").on(table.koprct),
  ixVendedor: index("ix_fact_ventas_vendedor").on(table.kofudo),
  ixBodega: index("ix_fact_ventas_bodega").on(table.bosulido),
  // Additional indexes for query optimization
  ixFeemdo: index("ix_fact_ventas_feemdo").on(table.feemdo),
  ixNokoen: index("ix_fact_ventas_nokoen").on(table.nokoen),
  ixNoruen: index("ix_fact_ventas_noruen").on(table.noruen),
  ixNokofu: index("ix_fact_ventas_nokofu").on(table.nokofu),
  ixDataSource: index("ix_fact_ventas_data_source").on(table.dataSource),
}));

// Types para fact_ventas
export type FactVentas = typeof factVentas.$inferSelect;
export type InsertFactVentas = typeof factVentas.$inferInsert;

// Schema de validación para importación
export const insertFactVentasSchema = createInsertSchema(factVentas);

// ===== TABLA ESPECÍFICA DE GDV (Guías de Despacho) =====
export const factGdv = gdvSchema.table("fact_gdv", {
  idmaeddo: numeric("idmaeddo", { precision: 20, scale: 0 }).primaryKey(), // ID único de la línea (detalle)
  idmaeedo: numeric("idmaeedo", { precision: 20, scale: 0 }), // ID del documento GDV (cabecera)
  tido: text("tido"), // Siempre 'GDV'
  nudo: numeric("nudo", { precision: 20, scale: 0 }), // Número de documento
  endo: text("endo"), // Entidad
  suendo: text("suendo"), // Sub-entidad
  sudo: numeric("sudo", { precision: 20, scale: 0 }), // Sucursal (004, 006, 007)
  feemdo: date("feemdo"), // Fecha de emisión
  feulvedo: date("feulvedo"), // Fecha última venta
  esdo: text("esdo"), // Estado: NULL (abierto) o 'C' (cerrado)
  espgdo: text("espgdo"), // Estado de pago
  kofudo: text("kofudo"), // Código vendedor
  modo: text("modo"), // Moneda
  timodo: text("timodo"), // Tipo de moneda
  tamodo: numeric("tamodo", { precision: 18, scale: 6 }), // Tasa de cambio
  caprad: numeric("caprad", { precision: 20, scale: 0 }),
  caprex: numeric("caprex", { precision: 20, scale: 0 }),
  vanedo: numeric("vanedo", { precision: 20, scale: 0 }),
  vaivdo: numeric("vaivdo", { precision: 18, scale: 6 }),
  vabrdo: numeric("vabrdo", { precision: 20, scale: 0 }),
  lilg: text("lilg"), // Línea de negocio
  nulido: numeric("nulido", { precision: 20, scale: 0 }),
  sulido: numeric("sulido", { precision: 20, scale: 0 }),
  luvtlido: numeric("luvtlido", { precision: 18, scale: 6 }),
  bosulido: numeric("bosulido", { precision: 20, scale: 0 }),
  kofulido: text("kofulido"), // Código vendedor línea
  prct: boolean("prct"),
  tict: numeric("tict", { precision: 18, scale: 6 }),
  tipr: text("tipr"),
  nusepr: numeric("nusepr", { precision: 18, scale: 6 }),
  koprct: text("koprct"), // Código producto
  udtrpr: numeric("udtrpr", { precision: 20, scale: 0 }),
  rludpr: numeric("rludpr", { precision: 18, scale: 6 }),
  caprco1: numeric("caprco1", { precision: 18, scale: 6 }),
  caprad1: numeric("caprad1", { precision: 18, scale: 6 }),
  caprex1: numeric("caprex1", { precision: 18, scale: 6 }),
  caprnc1: numeric("caprnc1", { precision: 18, scale: 6 }),
  ud01pr: text("ud01pr"),
  caprco2: numeric("caprco2", { precision: 20, scale: 0 }), // Cantidad
  caprad2: numeric("caprad2", { precision: 20, scale: 0 }),
  caprex2: numeric("caprex2", { precision: 20, scale: 0 }),
  caprnc2: numeric("caprnc2", { precision: 20, scale: 0 }),
  ud02pr: text("ud02pr"),
  ppprne: numeric("ppprne", { precision: 18, scale: 6 }),
  ppprbr: numeric("ppprbr", { precision: 18, scale: 6 }),
  vaneli: numeric("vaneli", { precision: 20, scale: 0 }),
  vabrli: numeric("vabrli", { precision: 20, scale: 0 }),
  feemli: date("feemli"), // Fecha línea
  feerli: timestamp("feerli"),
  ppprpm: numeric("ppprpm", { precision: 18, scale: 6 }),
  ppprpmifrs: numeric("ppprpmifrs", { precision: 18, scale: 6 }),
  logistica: numeric("logistica", { precision: 20, scale: 0 }),
  eslido: text("eslido"),
  ppprnere1: numeric("ppprnere1", { precision: 18, scale: 6 }),
  ppprnere2: numeric("ppprnere2", { precision: 18, scale: 6 }),
  fmpr: numeric("fmpr", { precision: 20, scale: 0 }),
  mrpr: numeric("mrpr", { precision: 18, scale: 6 }),
  zona: numeric("zona", { precision: 18, scale: 6 }),
  ruen: numeric("ruen", { precision: 18, scale: 6 }),
  recaprre: boolean("recaprre"),
  pfpr: numeric("pfpr", { precision: 18, scale: 6 }),
  hfpr: numeric("hfpr", { precision: 18, scale: 6 }),
  monto: numeric("monto", { precision: 20, scale: 2 }), // Monto total
  ocdo: text("ocdo"),
  nokoprct: text("nokoprct"), // Nombre producto
  nokozo: numeric("nokozo", { precision: 18, scale: 6 }),
  nosudo: text("nosudo"), // Nombre sucursal
  nokofu: text("nokofu"), // Nombre vendedor
  nokofudo: text("nokofudo"),
  nobosuli: text("nobosuli"), // Nombre bodega
  nokoen: text("nokoen"), // Nombre cliente
  noruen: text("noruen"), // Nombre segmento
  nomrpr: numeric("nomrpr", { precision: 18, scale: 6 }),
  nofmpr: text("nofmpr"),
  nopfpr: text("nopfpr"),
  nohfpr: text("nohfpr"),
  devol1: numeric("devol1", { precision: 20, scale: 0 }),
  devol2: numeric("devol2", { precision: 20, scale: 0 }),
  stockfis: numeric("stockfis", { precision: 20, scale: 0 }),
  listacost: numeric("listacost", { precision: 18, scale: 6 }),
  liscosmod: numeric("liscosmod", { precision: 20, scale: 0 }),

  // Columna calculada para determinar si hay cantidad pendiente de despacho
  cantidadPendiente: boolean("cantidad_pendiente").notNull().default(false),

  // ETL control fields
  id: varchar("id").notNull().default(sql`gen_random_uuid()`).unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  dataSource: varchar("data_source", { length: 20 }).notNull().default('etl_gdv'),
  lastEtlSync: timestamp("last_etl_sync"),
}, (table) => ({
  ixIdmaeedo: index("ix_fact_gdv_idmaeedo").on(table.idmaeedo), // Para agrupar líneas por documento
  ixFeemdo: index("ix_fact_gdv_feemdo").on(table.feemdo),
  ixCantidadPendiente: index("ix_fact_gdv_cantidad_pendiente").on(table.cantidadPendiente), // Índice para filtrar GDV abiertas
  ixEstado: index("ix_fact_gdv_esdo").on(table.esdo), // Para filtrar por estado
  ixSucursal: index("ix_fact_gdv_sudo").on(table.sudo), // Para filtrar por sucursal
  ixNokoen: index("ix_fact_gdv_nokoen").on(table.nokoen),
  ixNokofu: index("ix_fact_gdv_nokofu").on(table.nokofu),
  ixFeemli: index("ix_fact_gdv_feemli").on(table.feemli),
}));

// Types para fact_gdv
export type FactGdv = typeof factGdv.$inferSelect;
export type InsertFactGdv = typeof factGdv.$inferInsert;

// ===== TABLAS DE STAGING PARA ETL GDV =====

// Staging: MAEEDO (Encabezado de documentos GDV)
export const stgMaeedoGdv = gdvSchema.table("stg_maeedo_gdv", {
  idmaeedo: numeric("idmaeedo", { precision: 20, scale: 0 }).primaryKey(),
  empresa: text("empresa"),
  tido: text("tido"),
  nudo: text("nudo"),
  endo: text("endo"),
  suendo: text("suendo"),
  endofi: text("endofi"),
  tigedo: text("tigedo"),
  sudo: text("sudo"),
  luvtdo: text("luvtdo"),
  feemdo: date("feemdo"),
  kofudo: text("kofudo"),
  esdo: text("esdo"),
  espgdo: text("espgdo"),
  suli: text("suli"),
  bosulido: text("bosulido"),
  feer: date("feer"),
  vanedo: numeric("vanedo", { precision: 18, scale: 4 }),
  vaivdo: numeric("vaivdo", { precision: 18, scale: 4 }),
  vabrdo: numeric("vabrdo", { precision: 18, scale: 4 }),
  lilg: text("lilg"),
  modo: text("modo"),
  timodo: text("timodo"),
  tamodo: numeric("tamodo", { precision: 18, scale: 4 }),
  ocdo: text("ocdo"),
  feulvedo: date("feulvedo"),
});

// Staging: MAEDDO (Detalle de documentos GDV)
export const stgMaeddoGdv = gdvSchema.table("stg_maeddo_gdv", {
  idmaeddo: numeric("idmaeddo", { precision: 20, scale: 0 }).primaryKey(),
  idmaeedo: numeric("idmaeedo", { precision: 20, scale: 0 }).notNull(),
  koprct: text("koprct"),
  nokopr: text("nokopr"),
  udtrpr: text("udtrpr"),
  caprco1: numeric("caprco1", { precision: 18, scale: 4 }),
  caprco2: numeric("caprco2", { precision: 18, scale: 4 }),
  caprad1: numeric("caprad1", { precision: 18, scale: 4 }),
  caprad2: numeric("caprad2", { precision: 18, scale: 4 }),
  caprnc1: numeric("caprnc1", { precision: 18, scale: 4 }),
  caprnc2: numeric("caprnc2", { precision: 18, scale: 4 }),
  eslido: text("eslido"), // Estado de línea: '' = abierto, 'C' = cerrado
  preuni: numeric("preuni", { precision: 18, scale: 6 }),
  vaneli: numeric("vaneli", { precision: 18, scale: 4 }),
  feemli: timestamp("feemli"),
  feerli: timestamp("feerli"),
  devol1: numeric("devol1", { precision: 18, scale: 4 }),
  devol2: numeric("devol2", { precision: 18, scale: 4 }),
  stockfis: numeric("stockfis", { precision: 18, scale: 4 }),
  kofulido: text("kofulido"),
  nulido: text("nulido"),
  sulido: text("sulido"),
  luvtlido: text("luvtlido"),
  bosulido: text("bosulido"),
});

// Staging: Tablas maestras propias para GDV (evita concurrencia con ETL ventas)
export const stgMaeenGdv = gdvSchema.table("stg_maeen_gdv", {
  koen: text("koen").primaryKey(),
  nokoen: text("nokoen"),
  rut: text("rut"),
  ruen: text("ruen"),
  zona: text("zona"),
  kofuen: text("kofuen"),
});

export const stgMaeprGdv = gdvSchema.table("stg_maepr_gdv", {
  kopr: text("kopr").primaryKey(),
  nomrpr: text("nomrpr"),
  ud01pr: text("ud01pr"),
  ud02pr: text("ud02pr"),
  tipr: text("tipr"),
});

export const stgMaevenGdv = gdvSchema.table("stg_maeven_gdv", {
  kofu: text("kofu").primaryKey(),
  nokofu: text("nokofu"),
});

export const stgTabboGdv = gdvSchema.table("stg_tabbo_gdv", {
  suli: text("suli").notNull(),
  bosuli: text("bosuli").notNull(),
  nobosuli: text("nobosuli"),
}, (table) => ({
  pk: primaryKey({ columns: [table.suli, table.bosuli] }),
}));

export const stgTabruGdv = gdvSchema.table("stg_tabru_gdv", {
  koru: text("koru").primaryKey(),
  nokoru: text("nokoru"),
});

// ===== TABLA DE LOG DE SINCRONIZACIÓN GDV =====
export const gdvSyncLog = gdvSchema.table("gdv_sync_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  status: varchar("status", { length: 20 }).notNull(), // success, failed, running
  period: varchar("period", { length: 100 }).notNull(), // Descripción del período
  branches: text("branches").notNull().default('004,006,007'), // Sucursales GDV
  recordsProcessed: integer("records_processed"),
  recordsInserted: integer("records_inserted"), // Nuevos documentos
  recordsUpdated: integer("records_updated"), // Documentos actualizados
  statusChanges: integer("status_changes"), // Cuántos documentos cambiaron de estado
  executionTimeMs: integer("execution_time_ms"),
  errorMessage: text("error_message"),
  watermarkDate: timestamp("watermark_date"), // Última fecha procesada
  startTime: timestamp("start_time").notNull().defaultNow(), // Inicio de ejecución
  endTime: timestamp("end_time").defaultNow(), // Fin de ejecución
});

// Types para gdvSyncLog
export type GdvSyncLog = typeof gdvSyncLog.$inferSelect;
export type InsertGdvSyncLog = typeof gdvSyncLog.$inferInsert;

// ===== TABLAS DE NVV (Notas de Venta) =====

// Tabla fact_nvv (Denormalizada para análisis)
export const factNvv = nvvSchema.table("fact_nvv", {
  idmaeddo: numeric("idmaeddo", { precision: 20, scale: 0 }).primaryKey(), // ID único de la línea (detalle)
  idmaeedo: numeric("idmaeedo", { precision: 20, scale: 0 }), // ID del documento NVV (cabecera)
  nudo: text("nudo"), // Número de documento
  tido: text("tido"), // Siempre 'NVV'
  endo: text("endo"), // Entidad (RUT)
  sudo: text("sudo"), // Sucursal (004, 006, 007)
  nosudo: text("nosudo"), // Nombre sucursal
  feemdo: date("feemdo"), // Fecha de emisión
  feer: date("feer"), // Fecha de entrega esperada

  // Información del producto
  koprct: text("koprct"), // Código producto
  nokopr: text("nokopr"), // Nombre producto
  tipr: text("tipr"), // Tipo producto
  pfpr: text("pfpr"),
  fmpr: text("fmpr"),
  mrpr: text("mrpr"),
  rupr: text("rupr"), // Código de segmento
  nombre_segmento: text("nombre_segmento"), // Nombre del segmento

  // Cantidades (unidad 1)
  caprco1: numeric("caprco1", { precision: 10, scale: 2 }),
  caprad1: numeric("caprad1", { precision: 10, scale: 2 }),
  caprex1: numeric("caprex1", { precision: 10, scale: 2 }),
  ud01pr: text("ud01pr"),

  // Cantidades (unidad 2)
  caprco2: numeric("caprco2", { precision: 10, scale: 2 }),
  caprad2: numeric("caprad2", { precision: 10, scale: 2 }),
  caprex2: numeric("caprex2", { precision: 10, scale: 2 }),
  ud02pr: text("ud02pr"),

  // Precio y montos
  ppprne: numeric("ppprne", { precision: 15, scale: 2 }),
  vaneli: numeric("vaneli", { precision: 15, scale: 2 }),
  monto: numeric("monto", { precision: 15, scale: 2 }), // Monto total

  // Información del cliente
  nokoen: text("nokoen"), // Nombre cliente
  endo_nombre: text("endo_nombre"),
  ruen: text("ruen"), // Código de segmento del cliente
  nombre_segmento_cliente: text("nombre_segmento_cliente"), // Nombre del segmento del cliente (desde ventas.stg_tabru)
  dien: text("dien"), // Dirección
  comuna: text("comuna"),

  // Información del vendedor
  kofulido: text("kofulido"), // Código vendedor
  nombre_vendedor: text("nombre_vendedor"),

  // Bodega
  bosulido: text("bosulido"),
  nombre_bodega: text("nombre_bodega"),

  // Estado de la línea (CRÍTICO)
  eslido: text("eslido"), // NULL/'' = abierto, 'C' = cerrado

  // Fechas importantes
  feerli: date("feerli"), // Fecha compromiso línea
  feemli: date("feemli"),

  // Información adicional
  ocdo: text("ocdo"), // Orden de compra
  obdo: text("obdo"), // Observaciones
  lilg: text("lilg"),
  luvtlido: integer("luvtlido"),

  // CAMPOS CALCULADOS: Cantidad y monto pendiente (sin usar ESLIDO)
  // cantidad_pendiente_ud2 = CAPRCO2 - CAPREX2 (cantidad pedida menos entregada en UD2)
  cantidad_pendiente_ud2: numeric("cantidad_pendiente_ud2", { precision: 15, scale: 2 }).default('0'),
  // monto_pendiente = cantidad_pendiente_ud2 * PPPRNE (valor monetario pendiente)
  monto_pendiente: numeric("monto_pendiente", { precision: 15, scale: 2 }).default('0'),

  // ETL control fields
  id: varchar("id").notNull().default(sql`gen_random_uuid()`).unique(),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
  data_source: varchar("data_source", { length: 20 }).notNull().default('etl_nvv'),
  last_etl_sync: timestamp("last_etl_sync"),
  last_etl_execution_id: varchar("last_etl_execution_id", { length: 50 }), // FK a nvv_sync_log.id
  last_status: varchar("last_status", { length: 20 }), // Estado actual para detectar cambios
});

// Types para fact_nvv
export type FactNvv = typeof factNvv.$inferSelect;
export type InsertFactNvv = typeof factNvv.$inferInsert;

// ===== NVV SYNC LOG =====

export const nvvSyncLog = nvvSchema.table("nvv_sync_log", {
  id: varchar("id", { length: 50 }).primaryKey().default(sql`gen_random_uuid()`),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  status: varchar("status", { length: 20 }), // 'running', 'completed', 'failed'
  period: varchar("period", { length: 100 }).notNull(), // Descripción del período (ISO timestamps)
  periodDisplay: varchar("period_display", { length: 100 }), // Período formateado para UI
  branches: text("branches").notNull().default('004,006,007'), // Sucursales NVV
  recordsProcessed: integer("records_processed"),
  recordsInserted: integer("records_inserted"), // Nuevos documentos
  recordsUpdated: integer("records_updated"), // Documentos actualizados
  statusChanges: integer("status_changes"), // Cuántos documentos cambiaron de estado
  executionTimeMs: integer("execution_time_ms"),
  watermarkDate: timestamp("watermark_date"), // Último watermark procesado (timestamp completo)
  watermarkStart: timestamp("watermark_start"), // Inicio del rango incremental
  watermarkEnd: timestamp("watermark_end"), // Fin del rango incremental
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type NvvSyncLog = typeof nvvSyncLog.$inferSelect;
export type InsertNvvSyncLog = typeof nvvSyncLog.$inferInsert;

// ===== NVV SYNC CHANGES =====
// Tabla para rastrear cambios por documento en cada ejecución del ETL
export const nvvSyncChanges = nvvSchema.table("nvv_sync_changes", {
  id: varchar("id", { length: 50 }).primaryKey().default(sql`gen_random_uuid()`),
  executionId: varchar("execution_id", { length: 50 }).notNull(), // FK a nvv_sync_log.id
  idmaeedo: numeric("idmaeedo", { precision: 20, scale: 0 }).notNull(), // ID del documento
  nudo: text("nudo"), // Número de documento
  sudo: text("sudo"), // Sucursal
  changeType: varchar("change_type", { length: 20 }).notNull(), // 'insert', 'update', 'state_change'
  previousStatus: varchar("previous_status", { length: 20 }), // Estado anterior
  newStatus: varchar("new_status", { length: 20 }), // Estado nuevo
  monto: numeric("monto", { precision: 15, scale: 2 }), // Monto total del documento
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  executionChangeTypeIdx: index("idx_nvv_sync_changes_execution_type").on(table.executionId, table.changeType),
  uniqueExecutionDoc: unique("unq_nvv_sync_changes_execution_doc_type").on(table.executionId, table.idmaeedo, table.changeType),
}));

export type NvvSyncChange = typeof nvvSyncChanges.$inferSelect;
export type InsertNvvSyncChange = typeof nvvSyncChanges.$inferInsert;

// ===== TABLAS DE STAGING PARA ETL NVV =====

// Staging: MAEEDO (Encabezado de documentos NVV)
export const stgMaeedoNvv = nvvSchema.table("stg_maeedo_nvv", {
  idmaeedo: numeric("idmaeedo", { precision: 20, scale: 0 }).primaryKey(),
  tido: text("tido"),
  nudo: text("nudo"),
  endo: text("endo"),
  suendo: text("suendo"),
  sudo: text("sudo"),
  feemdo: date("feemdo"),
  feer: date("feer"),
  modo: text("modo"),
  timodo: text("timodo"),
  tideve: text("tideve"),
  tidevefe: date("tidevefe"),
  tideveho: text("tideveho"),
  // Campos para fallback de vendor/warehouse (cuando detalle no tiene)
  empresa: text("empresa"),
  kofudo: text("kofudo"), // Vendedor cabecera
  suli: text("suli"), // Código bodega
  bosulido: text("bosulido"), // Código bodega sucursal
  created_at: timestamp("created_at").defaultNow(),
});

// Staging: MAEDDO (Detalle de documentos NVV)
export const stgMaeddoNvv = nvvSchema.table("stg_maeddo_nvv", {
  idmaeddo: numeric("idmaeddo", { precision: 20, scale: 0 }).primaryKey(),
  idmaeedo: numeric("idmaeedo", { precision: 20, scale: 0 }).notNull(),
  koprct: text("koprct"),
  nokopr: text("nokopr"),
  lilg: text("lilg"),
  prct: numeric("prct", { precision: 15, scale: 2 }),
  nulido: text("nulido"),
  feerli: date("feerli"),
  sulido: text("sulido"),
  bosulido: text("bosulido"),
  luvtlido: integer("luvtlido"),
  ud01pr: text("ud01pr"),
  nokozo: text("nokozo"),
  nusepr: text("nusepr"),

  // Cantidades en unidad 1
  caprco1: numeric("caprco1", { precision: 10, scale: 2 }),
  caprad1: numeric("caprad1", { precision: 10, scale: 2 }),
  caprex1: numeric("caprex1", { precision: 10, scale: 2 }),

  // Unidad 2
  ud02pr: text("ud02pr"),

  // Cantidades en unidad 2
  caprco2: numeric("caprco2", { precision: 10, scale: 2 }),
  caprad2: numeric("caprad2", { precision: 10, scale: 2 }),
  caprex2: numeric("caprex2", { precision: 10, scale: 2 }),

  // Precio y monto
  ppprne: numeric("ppprne", { precision: 15, scale: 2 }),
  tamopppr: numeric("tamopppr", { precision: 15, scale: 2 }),
  vaneli: numeric("vaneli", { precision: 15, scale: 2 }),
  feemli: date("feemli"),
  kofulido: text("kofulido"),

  // CAMPO CRÍTICO: Estado de la línea
  eslido: text("eslido"), // NULL/'' = abierto, 'C' = cerrado

  // Información adicional
  ocdo: text("ocdo"),
  obdo: text("obdo"),

  created_at: timestamp("created_at").defaultNow(),
});

// Staging: Tablas maestras propias para NVV (evita concurrencia con ETL ventas/gdv)
export const stgMaeenNvv = nvvSchema.table("stg_maeen_nvv", {
  koen: text("koen").primaryKey(),
  nokoen: text("nokoen"),
  ruen: text("ruen"), // Segmento del cliente
  dien: text("dien"),
  zoen: text("zoen"),
  foen: text("foen"),
  cpen: text("cpen"),
  cmen: text("cmen"),
  kofuen: text("kofuen"), // Vendedor asociado al cliente
  created_at: timestamp("created_at").defaultNow(),
});

export const stgMaeprNvv = nvvSchema.table("stg_maepr_nvv", {
  kopr: text("kopr").primaryKey(),
  nokopr: text("nokopr"),
  tipr: text("tipr"),
  pfpr: text("pfpr"),
  fmpr: text("fmpr"),
  rupr: text("rupr"),
  mrpr: text("mrpr"),
  created_at: timestamp("created_at").defaultNow(),
});

export const stgMaevenNvv = nvvSchema.table("stg_maeven_nvv", {
  kofuven: text("kofuven").primaryKey(),
  nokofuven: text("nokofuven"),
  created_at: timestamp("created_at").defaultNow(),
});

// NOTA: No necesitamos stg_tabru_nvv - reutilizamos ventas.stg_tabru para segmentos

export const stgTabboNvv = nvvSchema.table("stg_tabbo_nvv", {
  suli: text("suli"),
  bosuli: text("bosuli"),
  nobosuli: text("nobosuli"),
  created_at: timestamp("created_at").defaultNow(),
}, (table) => ({
  pk: primaryKey({ columns: [table.suli, table.bosuli] }),
}));

// ===== CRM PIPELINE SYSTEM =====

// CRM Leads - Pipeline de ventas
export const crmLeads = pgTable("crm_leads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clientName: text("client_name").notNull(),
  clientPhone: varchar("client_phone"),
  clientEmail: varchar("client_email"),
  clientCompany: text("client_company"),
  clientAddress: text("client_address"),
  clientCity: varchar("client_city"),

  // Pipeline stage
  stage: varchar("stage").notNull().default("lead"), // 'lead', 'contacto', 'visita', 'lista_precio', 'campana', 'primera_venta', 'promesa', 'venta'

  // Assignment
  salespersonId: varchar("salesperson_id").notNull(), // FK to salespeopleUsers.id
  salespersonName: text("salesperson_name"), // Denormalized for performance
  supervisorId: varchar("supervisor_id"), // FK to salespeopleUsers.id
  segment: varchar("segment"), // Segment (noruen)

  // Activity tracking
  hasCall: boolean("has_call").default(false),
  hasWhatsapp: boolean("has_whatsapp").default(false),
  lastContactDate: timestamp("last_contact_date"),

  // Purchase history tracking
  hasHistoricalSales: boolean("has_historical_sales").default(false), // True if client has previous purchases

  // Client classification
  clientType: varchar("client_type").default("nuevo"), // 'nuevo' o 'recurrente'
  nombreObra: text("nombre_obra"), // Nombre de la obra (solo para segmento construcción)

  // Metadata
  estimatedValue: numeric("estimated_value", { precision: 15, scale: 2 }),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  salespersonIdIdx: index("IDX_crm_leads_salesperson_id").on(table.salespersonId),
  supervisorIdIdx: index("IDX_crm_leads_supervisor_id").on(table.supervisorId),
  stageIdx: index("IDX_crm_leads_stage").on(table.stage),
  segmentIdx: index("IDX_crm_leads_segment").on(table.segment),
}));

// CRM Comments - Comentarios por lead
export const crmComments = pgTable("crm_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  leadId: varchar("lead_id").notNull(), // FK to crmLeads.id
  userId: varchar("user_id").notNull(), // FK to salespeopleUsers.id (quien escribió)
  userName: text("user_name"), // Denormalized for performance
  comment: text("comment").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  leadIdIdx: index("IDX_crm_comments_lead_id").on(table.leadId),
  userIdIdx: index("IDX_crm_comments_user_id").on(table.userId),
}));

// Relations
export const crmLeadsRelations = relations(crmLeads, ({ many, one }) => ({
  comments: many(crmComments),
  salesperson: one(salespeopleUsers, {
    fields: [crmLeads.salespersonId],
    references: [salespeopleUsers.id],
  }),
  supervisor: one(salespeopleUsers, {
    fields: [crmLeads.supervisorId],
    references: [salespeopleUsers.id],
  }),
}));

export const crmCommentsRelations = relations(crmComments, ({ one }) => ({
  lead: one(crmLeads, {
    fields: [crmComments.leadId],
    references: [crmLeads.id],
  }),
  user: one(salespeopleUsers, {
    fields: [crmComments.userId],
    references: [salespeopleUsers.id],
  }),
}));

// Types
export type CrmLead = typeof crmLeads.$inferSelect;
export type InsertCrmLead = typeof crmLeads.$inferInsert;
export type CrmComment = typeof crmComments.$inferSelect;
export type InsertCrmComment = typeof crmComments.$inferInsert;

// Validation schemas
export const insertCrmLeadSchema = createInsertSchema(crmLeads, {
  clientName: z.string().min(1, "Nombre del cliente es requerido"),
  clientPhone: z.string().optional().nullable(),
  clientEmail: z.string().email("Email inválido").optional().nullable().or(z.literal("")),
  stage: z.string().default("lead"),
  salespersonId: z.string().optional().nullable(),
  clientType: z.enum(["nuevo", "recurrente"]).default("nuevo"),
  nombreObra: z.string().optional().nullable(),
  estimatedValue: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ).optional().nullable(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCrmCommentSchema = createInsertSchema(crmComments, {
  leadId: z.string().min(1, "Lead ID es requerido"),
  userId: z.string().min(1, "User ID es requerido"),
  comment: z.string().min(1, "Comentario es requerido"),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertCrmLeadInput = z.infer<typeof insertCrmLeadSchema>;
export type InsertCrmCommentInput = z.infer<typeof insertCrmCommentSchema>;

// CRM Pipeline Stages - Etapas personalizables del pipeline
export const crmStages = pgTable("crm_stages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(), // Nombre de la etapa
  stageKey: varchar("stage_key").notNull().unique(), // Identificador único (ej: 'lead', 'contacto')
  color: varchar("color").notNull(), // Color en formato HSL o hex
  order: integer("order").notNull(), // Orden de visualización
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  orderIdx: index("IDX_crm_stages_order").on(table.order),
}));

export type CrmStage = typeof crmStages.$inferSelect;
export type InsertCrmStage = typeof crmStages.$inferInsert;

export const insertCrmStageSchema = createInsertSchema(crmStages, {
  name: z.string().min(1, "Nombre es requerido"),
  stageKey: z.string().min(1, "Identificador es requerido"),
  color: z.string().min(1, "Color es requerido"),
  order: z.number().min(0, "Orden debe ser positivo"),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCrmStageInput = z.infer<typeof insertCrmStageSchema>;

// Clientes Inactivos - Alertas de clientes que necesitan seguimiento
export const clientesInactivos = pgTable("clientes_inactivos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // Información del cliente
  clientName: text("client_name").notNull(),
  clientKoen: varchar("client_koen").notNull().unique(), // ID del cliente en el sistema de ventas - UNIQUE para UPSERT
  clientRut: varchar("client_rut"),
  clientEmail: varchar("client_email"),
  clientPhone: varchar("client_phone"),

  // Información de ventas
  lastPurchaseDate: timestamp("last_purchase_date"),
  lastPurchaseAmount: numeric("last_purchase_amount", { precision: 15, scale: 2 }),
  daysSinceLastPurchase: integer("days_since_last_purchase"),
  totalPurchasesLastYear: numeric("total_purchases_last_year", { precision: 15, scale: 2 }),

  // Segmentación y asignación
  segment: varchar("segment"), // Segmento del cliente (noruen)
  salespersonId: varchar("salesperson_id"), // Vendedor asignado (si lo tiene)
  salespersonName: text("salesperson_name"),
  supervisorId: varchar("supervisor_id"), // Supervisor del segmento
  supervisorName: text("supervisor_name"),

  // Estado de la alerta
  addedToCrm: boolean("added_to_crm").default(false),
  crmLeadId: varchar("crm_lead_id"), // FK a crmLeads si fue añadido
  dismissed: boolean("dismissed").default(false), // Si el usuario descartó la alerta

  // Metadata
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  clientKoenIdx: index("IDX_clientes_inactivos_koen").on(table.clientKoen),
  segmentIdx: index("IDX_clientes_inactivos_segment").on(table.segment),
  salespersonIdx: index("IDX_clientes_inactivos_salesperson").on(table.salespersonId),
  supervisorIdx: index("IDX_clientes_inactivos_supervisor").on(table.supervisorId),
  addedToCrmIdx: index("IDX_clientes_inactivos_added_to_crm").on(table.addedToCrm),
}));

export type ClienteInactivo = typeof clientesInactivos.$inferSelect;
export type InsertClienteInactivo = typeof clientesInactivos.$inferInsert;

export const insertClienteInactivoSchema = createInsertSchema(clientesInactivos, {
  clientName: z.string().min(1, "Nombre del cliente es requerido"),
  daysSinceLastPurchase: z.number().min(0, "Días debe ser positivo"),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertClienteInactivoInput = z.infer<typeof insertClienteInactivoSchema>;

// API Keys for external integrations (Make.com, Zapier, etc.)
export const apiKeys = pgTable("api_keys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // API Key information
  keyHash: varchar("key_hash").notNull().unique(), // Hashed API key
  keyPrefix: varchar("key_prefix").notNull(), // First 8 chars for identification (e.g., "mk_live_abcd1234...")
  name: varchar("name").notNull(), // Descriptive name for the key
  description: text("description"), // Optional description

  // Access control
  role: varchar("role").notNull().default("readonly"), // readonly, read_write, admin
  isActive: boolean("is_active").default(true),

  // Usage tracking
  lastUsedAt: timestamp("last_used_at"),
  usageCount: integer("usage_count").default(0),

  // Metadata
  createdBy: varchar("created_by").notNull(), // User ID who created the key
  createdAt: timestamp("created_at").defaultNow(),
  expiresAt: timestamp("expires_at"), // Optional expiration date
}, (table) => ({
  keyHashIdx: index("IDX_api_keys_hash").on(table.keyHash),
  isActiveIdx: index("IDX_api_keys_active").on(table.isActive),
  createdByIdx: index("IDX_api_keys_created_by").on(table.createdBy),
}));

export type ApiKey = typeof apiKeys.$inferSelect;
export type InsertApiKey = typeof apiKeys.$inferInsert;

export const insertApiKeySchema = createInsertSchema(apiKeys, {
  name: z.string().min(1, "Nombre es requerido"),
  description: z.string().optional().nullable(),
  role: z.enum(["readonly", "read_write", "admin"]).default("readonly"),
  createdBy: z.string().min(1, "Creador es requerido"),
}).omit({
  id: true,
  keyHash: true,
  keyPrefix: true,
  lastUsedAt: true,
  usageCount: true,
  createdAt: true,
});

export type InsertApiKeyInput = z.infer<typeof insertApiKeySchema>;

// ================================
// OAUTH 2.1 — Authorization Server para el MCP
// ================================
// La intranet emite tokens de usuario para clientes MCP (Claude, Cursor, ChatGPT).
// A diferencia de api_keys —una credencial compartida sin dueño— cada token acá
// pertenece a un usuario de `users`, así que el MCP opera con el rol de quien lo
// conectó y queda trazabilidad de quién hizo qué.

// Clientes registrados, normalmente vía Dynamic Client Registration (RFC 7591):
// el connector de Claude se auto-registra la primera vez que alguien lo conecta.
export const oauthClients = pgTable("oauth_clients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  clientId: varchar("client_id").notNull().unique(),
  // Hash del client_secret. NULL = cliente público: se autentica solo con PKCE
  // (es el caso del connector de Claude, que corre en el navegador del usuario).
  clientSecretHash: varchar("client_secret_hash"),
  clientName: varchar("client_name").notNull(),
  clientUri: varchar("client_uri"),
  logoUri: varchar("logo_uri"),

  redirectUris: jsonb("redirect_uris").$type<string[]>().notNull(),
  grantTypes: jsonb("grant_types").$type<string[]>().notNull().default(sql`'["authorization_code","refresh_token"]'::jsonb`),
  tokenEndpointAuthMethod: varchar("token_endpoint_auth_method").notNull().default("none"),
  scope: text("scope").notNull().default("mcp:read mcp:write"),

  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  lastUsedAt: timestamp("last_used_at"),
}, (table) => ({
  clientIdIdx: index("IDX_oauth_clients_client_id").on(table.clientId),
}));

// Códigos de autorización: viven ~5 minutos entre el consentimiento y el canje.
export const oauthAuthCodes = pgTable("oauth_auth_codes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  codeHash: varchar("code_hash").notNull().unique(), // sha256 del código
  clientId: varchar("client_id").notNull(),
  userId: varchar("user_id").notNull(),
  redirectUri: varchar("redirect_uri").notNull(),
  scope: text("scope").notNull(),

  // PKCE (RFC 7636) — obligatorio en OAuth 2.1, siempre S256.
  codeChallenge: varchar("code_challenge").notNull(),
  codeChallengeMethod: varchar("code_challenge_method").notNull().default("S256"),

  // Resource indicator (RFC 8707): a qué MCP server queda atado el token.
  resource: varchar("resource"),

  expiresAt: timestamp("expires_at").notNull(),
  consumedAt: timestamp("consumed_at"), // un código se canjea una sola vez
  // Grant emitido al canjearlo. Si el código reaparece, sabemos exactamente
  // qué tokens matar sin tocar otras sesiones del mismo usuario.
  grantId: varchar("grant_id"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  codeHashIdx: index("IDX_oauth_auth_codes_hash").on(table.codeHash),
  expiresAtIdx: index("IDX_oauth_auth_codes_expires").on(table.expiresAt),
}));

// Access y refresh tokens. `grantId` agrupa el par emitido por una misma
// autorización (y sus rotaciones), para poder revocar todo de una.
export const oauthTokens = pgTable("oauth_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  tokenHash: varchar("token_hash").notNull().unique(), // sha256 del token
  kind: varchar("kind").notNull(), // access | refresh
  grantId: varchar("grant_id").notNull(),

  clientId: varchar("client_id").notNull(),
  userId: varchar("user_id").notNull(),
  scope: text("scope").notNull(),
  resource: varchar("resource"),

  expiresAt: timestamp("expires_at").notNull(),
  revokedAt: timestamp("revoked_at"),
  lastUsedAt: timestamp("last_used_at"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  tokenHashIdx: index("IDX_oauth_tokens_hash").on(table.tokenHash),
  grantIdx: index("IDX_oauth_tokens_grant").on(table.grantId),
  userIdx: index("IDX_oauth_tokens_user").on(table.userId),
}));

export type OauthClient = typeof oauthClients.$inferSelect;
export type OauthAuthCode = typeof oauthAuthCodes.$inferSelect;
export type OauthToken = typeof oauthTokens.$inferSelect;

// ================================
// META ADS INTEGRATIONS
// ================================

export const integrations = pgTable("integrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  platform: varchar("platform").notNull(), // "meta_ads", "google_ads", etc.
  name: varchar("name").notNull(),
  accountId: varchar("account_id"), // Ad Account ID externo
  accountName: varchar("account_name"),
  status: varchar("status").notNull().default("pending"), // pending, active, disconnected, error

  // OAuth tokens - almacenamiento seguro
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),

  config: jsonb("config").default("{}"), // Configuración específica
  lastSync: timestamp("last_sync", { withTimezone: true }),
  createdBy: varchar("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  platformIdx: index("IDX_integrations_platform").on(table.platform),
  statusIdx: index("IDX_integrations_status").on(table.status),
}));

export type Integration = typeof integrations.$inferSelect;
export type InsertIntegration = typeof integrations.$inferInsert;

export const insertIntegrationSchema = createInsertSchema(integrations, {
  platform: z.string().min(1, "Plataforma es requerida"),
  name: z.string().min(1, "Nombre es requerido"),
  createdBy: z.string().min(1, "Usuario creador es requerido"),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertIntegrationInput = z.infer<typeof insertIntegrationSchema>;

// Proyecciones Manuales de Ventas - Planificación futura por vendedor y cliente
export const proyeccionesVentas = pgTable("proyecciones_ventas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // Información de la proyección
  year: integer("year").notNull(), // Año de la proyección
  month: integer("month"), // Mes de la proyección (1-12), null para proyecciones anuales
  salespersonCode: varchar("salesperson_code").notNull(), // Código del vendedor (vavven de fact_ventas)
  salespersonName: text("salesperson_name"), // Nombre del vendedor para referencia
  clientCode: varchar("client_code").notNull(), // Código del cliente (vakoen de fact_ventas)
  clientName: text("client_name"), // Nombre del cliente para referencia

  // Datos de la proyección
  projectedAmount: numeric("projected_amount", { precision: 15, scale: 2 }).default('0'), // Monto proyectado
  segment: varchar("segment"), // Segmento del cliente (noruen)

  // Metadata
  createdBy: varchar("created_by").notNull(), // Usuario que creó la proyección
  createdByName: text("created_by_name"), // Nombre del usuario
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  // Índices para búsqueda eficiente
  yearIdx: index("IDX_proyecciones_year").on(table.year),
  monthIdx: index("IDX_proyecciones_month").on(table.month),
  salespersonIdx: index("IDX_proyecciones_salesperson").on(table.salespersonCode),
  clientIdx: index("IDX_proyecciones_client").on(table.clientCode),
}));

export type ProyeccionVenta = typeof proyeccionesVentas.$inferSelect;
export type InsertProyeccionVenta = typeof proyeccionesVentas.$inferInsert;

export const insertProyeccionVentaSchema = createInsertSchema(proyeccionesVentas, {
  year: z.number().int().min(2020).max(2050),
  month: z.number().int().min(1).max(12).optional().nullable(),
  salespersonCode: z.string().min(1, "Código de vendedor es requerido"),
  clientCode: z.string().min(1, "Código de cliente es requerido"),
  projectedAmount: z.string().or(z.number()).transform(val => String(val)).default('0'),
  createdBy: z.string().min(1, "Usuario creador es requerido"),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertProyeccionVentaInput = z.infer<typeof insertProyeccionVentaSchema>;

// SEO Tracking - Campañas de posicionamiento web
export const seoCampaigns = pgTable("seo_campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombre: varchar("nombre").notNull(),
  dominio: varchar("dominio").notNull(), // ej: pinturaspanoramica.cl
  descripcion: text("descripcion"),
  activo: boolean("activo").default(true),
  createdBy: varchar("created_by").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type SeoCampaign = typeof seoCampaigns.$inferSelect;
export type InsertSeoCampaign = typeof seoCampaigns.$inferInsert;

export const insertSeoCampaignSchema = createInsertSchema(seoCampaigns, {
  nombre: z.string().min(1, "Nombre es requerido"),
  dominio: z.string().min(1, "Dominio es requerido"),
  descripcion: z.string().optional().nullable(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertSeoCampaignInput = z.infer<typeof insertSeoCampaignSchema>;

// SEO Keywords - Palabras clave a monitorear
export const seoKeywords = pgTable("seo_keywords", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => seoCampaigns.id, { onDelete: 'cascade' }),
  keyword: varchar("keyword").notNull(),
  urlObjetivo: varchar("url_objetivo"), // URL específica a trackear
  ubicacion: varchar("ubicacion").default("Chile"), // País o ciudad
  idioma: varchar("idioma").default("es"),
  dispositivo: varchar("dispositivo").default("desktop"), // desktop, mobile
  ultimaPosicion: integer("ultima_posicion"), // Última posición encontrada
  ultimaConsulta: timestamp("ultima_consulta"),
  activo: boolean("activo").default(true),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  campaignIdx: index("IDX_seo_keywords_campaign").on(table.campaignId),
  keywordIdx: index("IDX_seo_keywords_keyword").on(table.keyword),
}));

export type SeoKeyword = typeof seoKeywords.$inferSelect;
export type InsertSeoKeyword = typeof seoKeywords.$inferInsert;

export const insertSeoKeywordSchema = createInsertSchema(seoKeywords, {
  campaignId: z.string().min(1, "Campaña es requerida"),
  keyword: z.string().min(1, "Keyword es requerida"),
  urlObjetivo: z.string().optional().nullable(),
  ubicacion: z.string().default("Chile"),
  idioma: z.string().default("es"),
  dispositivo: z.enum(["desktop", "mobile"]).default("desktop"),
}).omit({
  id: true,
  ultimaPosicion: true,
  ultimaConsulta: true,
  createdAt: true,
});

export type InsertSeoKeywordInput = z.infer<typeof insertSeoKeywordSchema>;

// SEO Position History - Historial de posiciones
export const seoPositionHistory = pgTable("seo_position_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  keywordId: varchar("keyword_id").notNull().references(() => seoKeywords.id, { onDelete: 'cascade' }),
  posicion: integer("posicion"), // null si no aparece en resultados
  urlEncontrada: varchar("url_encontrada"), // URL que apareció en esa posición
  titulo: text("titulo"), // Título del resultado
  snippet: text("snippet"), // Descripción del resultado
  pagina: integer("pagina").default(1), // Página de resultados (1-10)
  totalResultados: integer("total_resultados"),
  fechaConsulta: timestamp("fecha_consulta").defaultNow(),
  busquedasRestantes: integer("busquedas_restantes"), // Créditos restantes en API
}, (table) => ({
  keywordIdx: index("IDX_seo_history_keyword").on(table.keywordId),
  fechaIdx: index("IDX_seo_history_fecha").on(table.fechaConsulta),
}));

export type SeoPositionHistory = typeof seoPositionHistory.$inferSelect;
export type InsertSeoPositionHistory = typeof seoPositionHistory.$inferInsert;

export const insertSeoPositionHistorySchema = createInsertSchema(seoPositionHistory, {
  keywordId: z.string().min(1, "Keyword es requerida"),
  posicion: z.number().int().optional().nullable(),
  urlEncontrada: z.string().optional().nullable(),
}).omit({
  id: true,
  fechaConsulta: true,
});

// ==================================================================================
// PANORAMICA MARKET - Programa de Lealtad de Clientes
// ==================================================================================

// Tiers de lealtad (Lider, Gold, Platinum)
export const loyaltyTiers = pgTable("loyalty_tiers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombre: varchar("nombre", { length: 100 }).notNull().unique(), // Panoramica Lider, Gold, Platinum
  codigo: varchar("codigo", { length: 50 }).notNull().unique(), // lider, gold, platinum
  descripcion: text("descripcion"),
  montoMinimo: numeric("monto_minimo", { precision: 15, scale: 2 }).notNull(), // Monto mínimo en período
  periodoEvaluacionDias: integer("periodo_evaluacion_dias").notNull().default(90), // 90 días por defecto
  colorPrimario: varchar("color_primario", { length: 20 }).default("#6B7280"), // Color para UI
  colorSecundario: varchar("color_secundario", { length: 20 }).default("#F3F4F6"),
  icono: varchar("icono", { length: 50 }).default("Award"), // Icono de lucide-react
  orden: integer("orden").notNull().default(1), // Orden de visualización (1=básico, 3=premium)
  activo: boolean("activo").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type LoyaltyTier = typeof loyaltyTiers.$inferSelect;
export type InsertLoyaltyTier = typeof loyaltyTiers.$inferInsert;

export const insertLoyaltyTierSchema = createInsertSchema(loyaltyTiers, {
  nombre: z.string().min(1, "Nombre es requerido"),
  codigo: z.string().min(1, "Código es requerido").regex(/^[a-z0-9_]+$/, "Solo letras minúsculas, números y guiones bajos"),
  montoMinimo: z.string().or(z.number()).transform(val => String(val)),
  periodoEvaluacionDias: z.number().int().min(1).default(90),
  colorPrimario: z.string().optional(),
  colorSecundario: z.string().optional(),
  icono: z.string().optional(),
  orden: z.number().int().min(1),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertLoyaltyTierInput = z.infer<typeof insertLoyaltyTierSchema>;

// Beneficios/Términos de cada tier
export const loyaltyTierBenefits = pgTable("loyalty_tier_benefits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tierId: varchar("tier_id").notNull().references(() => loyaltyTiers.id, { onDelete: 'cascade' }),
  titulo: varchar("titulo", { length: 200 }).notNull(), // Ej: "Descuento en compras"
  descripcion: text("descripcion"), // Descripción detallada del beneficio
  tipo: varchar("tipo", { length: 50 }).default("beneficio"), // beneficio, termino, condicion
  valor: varchar("valor", { length: 100 }), // Ej: "5%", "Envío gratis", etc.
  orden: integer("orden").default(1),
  activo: boolean("activo").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export type LoyaltyTierBenefit = typeof loyaltyTierBenefits.$inferSelect;
export type InsertLoyaltyTierBenefit = typeof loyaltyTierBenefits.$inferInsert;

export const insertLoyaltyTierBenefitSchema = createInsertSchema(loyaltyTierBenefits, {
  tierId: z.string().min(1, "Tier es requerido"),
  titulo: z.string().min(1, "Título es requerido"),
  descripcion: z.string().optional().nullable(),
  tipo: z.enum(["beneficio", "termino", "condicion"]).default("beneficio"),
  valor: z.string().optional().nullable(),
  orden: z.number().int().min(1).default(1),
}).omit({
  id: true,
  createdAt: true,
});

export type InsertLoyaltyTierBenefitInput = z.infer<typeof insertLoyaltyTierBenefitSchema>;

// Relaciones para loyalty
export const loyaltyTiersRelations = relations(loyaltyTiers, ({ many }) => ({
  benefits: many(loyaltyTierBenefits),
}));

export const loyaltyTierBenefitsRelations = relations(loyaltyTierBenefits, ({ one }) => ({
  tier: one(loyaltyTiers, {
    fields: [loyaltyTierBenefits.tierId],
    references: [loyaltyTiers.id],
  }),
}));

// ===== PRESUPUESTO DE VENTAS =====
export const presupuestoVentas = pgTable("presupuesto_ventas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  anio: integer("anio").notNull(),
  mes: integer("mes").notNull(), // 1-12
  categoria: varchar("categoria").notNull(), // "MCT", "CONSTRUCCION", "FERRETERIAS", etc.
  entidad: varchar("entidad").notNull(), // "TEMUCO", "PABLO SOTO", etc.
  monto: numeric("monto", { precision: 15, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  anioMesIdx: index("IDX_pv_anio_mes").on(table.anio, table.mes),
  categoriaIdx: index("IDX_pv_categoria").on(table.categoria),
  entidadIdx: index("IDX_pv_entidad").on(table.entidad),
  uniqueEntry: uniqueIndex("IDX_pv_unique").on(table.anio, table.mes, table.categoria, table.entidad),
}));

export type PresupuestoVentas = typeof presupuestoVentas.$inferSelect;
export type InsertPresupuestoVentas = typeof presupuestoVentas.$inferInsert;

export const insertPresupuestoVentasSchema = createInsertSchema(presupuestoVentas).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  monto: z.union([z.string(), z.number()]).transform((val) =>
    typeof val === 'string' ? val : val.toString()
  ),
});

export type InsertPresupuestoVentasInput = z.infer<typeof insertPresupuestoVentasSchema>;

export const bulkPresupuestoVentasSchema = z.object({
  records: z.array(insertPresupuestoVentasSchema).min(1, "Debe enviar al menos un registro"),
});

// ==================================================================================
// AI CHAT ASSISTANT
// ==================================================================================

export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(), // FK to users.id
  role: varchar("role").notNull(), // 'user' | 'assistant' | 'system' | 'tool'
  content: text("content"), // Message text (nullable for tool-call-only messages)
  toolCalls: jsonb("tool_calls"), // Tools invoked by the assistant
  toolResults: jsonb("tool_results"), // Results returned from tools
  metadata: jsonb("metadata"), // Extra data (model, tokens, latency, etc.)
  sessionId: varchar("session_id").notNull(), // Groups messages in a conversation session
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("IDX_chat_user_id").on(table.userId),
  sessionIdx: index("IDX_chat_session_id").on(table.sessionId),
  userSessionIdx: index("IDX_chat_user_session").on(table.userId, table.sessionId),
}));

export const aiKnowledgeBase = pgTable("ai_knowledge_base", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  content: text("content"), // Extracted text content for RAG
  fileUrl: varchar("file_url"), // Path to the file in storage
  fileType: varchar("file_type"), // 'pdf' | 'txt' | 'doc' | etc.
  userId: varchar("user_id").notNull(), // Who uploaded it
  metadata: jsonb("metadata"), // Tags, category, etc.
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  userIdIdx: index("IDX_ai_knowledge_user_id").on(table.userId),
}));

export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = typeof chatMessages.$inferInsert;

export type AiKnowledgeBase = typeof aiKnowledgeBase.$inferSelect;
export type InsertAiKnowledgeBase = typeof aiKnowledgeBase.$inferInsert;

export const insertAiKnowledgeBaseSchema = createInsertSchema(aiKnowledgeBase).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// ==================================================================================
// BITÁCORA DE SEGUIMIENTO DE PEDIDOS
// ==================================================================================

export const pedidoBitacora = pgTable("pedido_bitacora", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentoTipo: varchar("documento_tipo", { length: 20 }).notNull(), // 'cotizacion', 'nvv', 'gdv', 'factura'
  documentoId: varchar("documento_id", { length: 100 }).notNull(),
  documentoNumero: varchar("documento_numero", { length: 100 }),
  clienteNombre: varchar("cliente_nombre", { length: 500 }),
  clienteRut: varchar("cliente_rut", { length: 50 }),
  nota: text("nota").notNull(),
  tipo: varchar("tipo", { length: 30 }).notNull().default("nota"), // 'nota', 'llamada', 'visita', 'seguimiento', 'problema'
  autorId: varchar("autor_id").notNull(),
  autorNombre: varchar("autor_nombre", { length: 255 }).notNull(),
  fechaProgramada: timestamp("fecha_programada"), // Entrada agendada en calendario (opcional)
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  documentoIdx: index("IDX_bitacora_documento").on(table.documentoTipo, table.documentoId),
  autorIdx: index("IDX_bitacora_autor").on(table.autorId),
  clienteIdx: index("IDX_bitacora_cliente").on(table.clienteNombre),
  createdIdx: index("IDX_bitacora_created").on(table.createdAt),
}));

export type PedidoBitacora = typeof pedidoBitacora.$inferSelect;
export type InsertPedidoBitacora = typeof pedidoBitacora.$inferInsert;

// ==================================================================================
// CRM — SEGUIMIENTO DE CLIENTES (Pipeline de Ventas)
// ==================================================================================

export const CRM_ESTADOS = {
  NUEVO: 'nuevo',
  CONTACTADO: 'contactado',
  COTIZACION: 'cotizacion',
  VENTA: 'venta',
  DESPACHO: 'despacho',
  COMPLETADO: 'completado',
  PERDIDO: 'perdido',
} as const;

export type CrmEstado = typeof CRM_ESTADOS[keyof typeof CRM_ESTADOS];

export const CRM_PRIORIDADES = {
  BAJA: 'baja',
  MEDIA: 'media',
  ALTA: 'alta',
} as const;

export type CrmPrioridad = typeof CRM_PRIORIDADES[keyof typeof CRM_PRIORIDADES];

export const CRM_HITO_TIPOS = {
  CONTACTO: 'contacto',
  LLAMADA: 'llamada',
  COTIZACION: 'cotizacion',
  VISITA: 'visita',
  VENTA: 'venta',
  DESPACHO: 'despacho',
  NOTA: 'nota',
  SISTEMA: 'sistema',
} as const;

export type CrmHitoTipo = typeof CRM_HITO_TIPOS[keyof typeof CRM_HITO_TIPOS];

export const CRM_ORIGENES = {
  MANUAL: 'manual',
  DIGITAL_ORGANICO: 'digital_organico',
  DIGITAL_PAGADO: 'digital_pagado',
  // Legacy (registros antiguos; ya no se ofrecen en el formulario)
  REFERIDO: 'referido',
  WEB: 'web',
  LLAMADA: 'llamada',
} as const;

// Clientes en seguimiento (Pipeline CRM)
export const crmSeguimientoClientes = pgTable("crm_seguimiento_clientes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nombre: text("nombre").notNull(),
  telefono: varchar("telefono"),
  email: varchar("email"),
  empresa: varchar("empresa"),
  rut: varchar("rut"), // RUT asociado (opcional, vincula con clients.rten)
  region: varchar("region"), // Región de Chile (editable)
  comuna: varchar("comuna"), // Comuna del cliente (editable, overrides linked ERP data)
  contactoEncargado: varchar("contacto_encargado"), // Nombre del contacto encargado de compras (editable)
  segmento: varchar("segmento"), // Segmento del cliente (editable, ej: FERRETERIAS, CONSTRUCCION)
  condicionPago: varchar("condicion_pago"), // Condición de pago del cliente (editable, ej: CONTADO, CREDITO 30 DIAS)
  clienteId: varchar("cliente_id"), // FK a clients.id si se vincula un RUT
  vendedorId: varchar("vendedor_id").notNull(), // FK a salespeople_users.id
  vendedorNombre: varchar("vendedor_nombre").notNull(), // Denormalizado para performance
  estado: varchar("estado").notNull().default("nuevo"), // nuevo, contactado, cotizacion, venta, despacho, completado, perdido
  prioridad: varchar("prioridad").notNull().default("media"), // baja, media, alta
  notas: text("notas"), // Notas iniciales
  etiquetas: text("etiquetas"), // Tags libres del cliente (JSON array de strings)
  ultimoContacto: timestamp("ultimo_contacto"), // Fecha del último contacto registrado
  proximoContacto: timestamp("proximo_contacto"), // Fecha programada del próximo contacto
  montoEstimado: numeric("monto_estimado", { precision: 15, scale: 2 }), // Monto estimado de la oportunidad
  origen: varchar("origen").default("manual"), // manual, digital_organico, digital_pagado (legacy: referido, web, llamada)
  destacado: boolean("destacado").default(false).notNull(), // Cliente destacado/importante
  active: boolean("active").default(true).notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  vendedorIdx: index("IDX_crm_seg_vendedor").on(table.vendedorId),
  estadoIdx: index("IDX_crm_seg_estado").on(table.estado),
  rutIdx: index("IDX_crm_seg_rut").on(table.rut),
  activeIdx: index("IDX_crm_seg_active").on(table.active),
  createdIdx: index("IDX_crm_seg_created").on(table.createdAt),
}));

// Hitos/eventos del seguimiento
export const crmSeguimientoHitos = pgTable("crm_seguimiento_hitos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  seguimientoId: varchar("seguimiento_id").notNull(), // FK a crm_seguimiento_clientes.id
  tipo: varchar("tipo").notNull(), // contacto, llamada, cotizacion, visita, venta, despacho, nota, sistema
  descripcion: text("descripcion").notNull(),
  autorId: varchar("autor_id").notNull(), // Quién registró el hito
  autorNombre: varchar("autor_nombre").notNull(),
  documentoTipo: varchar("documento_tipo"), // nvv, gdv, factura
  documentoNumero: varchar("documento_numero"),
  autoDetectado: boolean("auto_detectado").default(false), // Si fue detectado automáticamente
  fechaProgramada: timestamp("fecha_programada"), // Hito agendado en calendario (opcional)
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  seguimientoIdx: index("IDX_crm_hito_seguimiento").on(table.seguimientoId),
  tipoIdx: index("IDX_crm_hito_tipo").on(table.tipo),
  createdIdx: index("IDX_crm_hito_created").on(table.createdAt),
}));

// Relaciones
export const crmSeguimientoClientesRelations = relations(crmSeguimientoClientes, ({ many, one }) => ({
  hitos: many(crmSeguimientoHitos),
  cliente: one(clients, {
    fields: [crmSeguimientoClientes.clienteId],
    references: [clients.id],
  }),
}));

export const crmSeguimientoHitosRelations = relations(crmSeguimientoHitos, ({ one }) => ({
  seguimiento: one(crmSeguimientoClientes, {
    fields: [crmSeguimientoHitos.seguimientoId],
    references: [crmSeguimientoClientes.id],
  }),
}));

// Types
export type CrmSeguimientoCliente = typeof crmSeguimientoClientes.$inferSelect;
export type InsertCrmSeguimientoCliente = typeof crmSeguimientoClientes.$inferInsert;
export type CrmSeguimientoHito = typeof crmSeguimientoHitos.$inferSelect;
export type InsertCrmSeguimientoHito = typeof crmSeguimientoHitos.$inferInsert;

// Validation schemas
export const insertCrmSeguimientoClienteSchema = createInsertSchema(crmSeguimientoClientes, {
  nombre: z.string().min(1, "Nombre es requerido"),
  email: z.string().email("Email inválido").optional().or(z.literal("")).nullable(),
  estado: z.enum(["nuevo", "contactado", "cotizacion", "venta", "despacho", "completado", "perdido"]).default("nuevo"),
  prioridad: z.enum(["baja", "media", "alta"]).default("media"),
  origen: z.enum(["manual", "digital_organico", "digital_pagado", "referido", "web", "llamada"]).default("manual"),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCrmSeguimientoHitoSchema = createInsertSchema(crmSeguimientoHitos, {
  descripcion: z.string().min(1, "Descripción es requerida"),
  tipo: z.enum(["contacto", "llamada", "cotizacion", "visita", "venta", "despacho", "nota", "sistema"]),
}).omit({
  id: true,
  createdAt: true,
});

// ==================================================================================
// CRM — AYUDA MEMORIA (Fichas de cliente para vendedores)
// ==================================================================================

export const crmAyudaMemoria = pgTable("crm_ayuda_memoria", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),

  // Vinculación con cliente CRM (opcional)
  clienteSeguimientoId: varchar("cliente_seguimiento_id"), // FK a crm_seguimiento_clientes.id
  clienteNombre: text("cliente_nombre").notNull(),
  rut: varchar("rut"),

  // Info del negocio
  giro: text("giro"),
  direccion: text("direccion"),
  ciudad: varchar("ciudad"),
  tipoCliente: varchar("tipo_cliente"), // ferreteria, construccion, industrial, etc.

  // Contactos
  contactoPrincipal: text("contacto_principal"),
  telefonoContacto: varchar("telefono_contacto"),
  emailContacto: varchar("email_contacto"),

  // Comercial
  productosInteres: text("productos_interes"),
  frecuenciaCompra: varchar("frecuencia_compra"),
  condicionesPago: text("condiciones_pago"),
  competencia: text("competencia"),

  // Análisis FODA
  fortalezas: text("fortalezas"),
  debilidades: text("debilidades"),
  oportunidades: text("oportunidades"),

  // Notas
  observaciones: text("observaciones"),

  // Metadata
  creadoPor: varchar("creado_por").notNull(),
  creadoPorNombre: text("creado_por_nombre").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  clienteIdx: index("IDX_ayuda_mem_cliente").on(table.clienteSeguimientoId),
  creadoPorIdx: index("IDX_ayuda_mem_creado_por").on(table.creadoPor),
  createdIdx: index("IDX_ayuda_mem_created").on(table.createdAt),
  nombreIdx: index("IDX_ayuda_mem_nombre").on(table.clienteNombre),
}));

// Relations
export const crmAyudaMemoriaRelations = relations(crmAyudaMemoria, ({ one }) => ({
  clienteSeguimiento: one(crmSeguimientoClientes, {
    fields: [crmAyudaMemoria.clienteSeguimientoId],
    references: [crmSeguimientoClientes.id],
  }),
}));

// Types
export type CrmAyudaMemoria = typeof crmAyudaMemoria.$inferSelect;
export type InsertCrmAyudaMemoria = typeof crmAyudaMemoria.$inferInsert;

// Validation schema
export const insertCrmAyudaMemoriaSchema = createInsertSchema(crmAyudaMemoria, {
  clienteNombre: z.string().min(1, "Nombre del cliente es requerido"),
  rut: z.string().optional().nullable(),
  giro: z.string().optional().nullable(),
  direccion: z.string().optional().nullable(),
  ciudad: z.string().optional().nullable(),
  tipoCliente: z.string().optional().nullable(),
  contactoPrincipal: z.string().optional().nullable(),
  telefonoContacto: z.string().optional().nullable(),
  emailContacto: z.string().email("Email inválido").optional().nullable().or(z.literal("")),
  productosInteres: z.string().optional().nullable(),
  frecuenciaCompra: z.string().optional().nullable(),
  condicionesPago: z.string().optional().nullable(),
  competencia: z.string().optional().nullable(),
  fortalezas: z.string().optional().nullable(),
  debilidades: z.string().optional().nullable(),
  oportunidades: z.string().optional().nullable(),
  observaciones: z.string().optional().nullable(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCrmAyudaMemoriaInput = z.infer<typeof insertCrmAyudaMemoriaSchema>;

// ════════════════════════════════════════════════════════════
// B2C PUBLIC QUOTATION REQUESTS
// ════════════════════════════════════════════════════════════

export interface QuoteRequestItem {
  sku: string;
  productName: string;
  color?: string;
  format?: string;
  quantity: number;
  imageUrl?: string;
  itemType?: 'standard' | 'custom_color' | 'shipping';
  customColorCode?: string;
  customColorBrand?: string;
  customColorHex?: string;
  customColorNotes?: string;
  unitPrice?: number;
  lineTotal?: number;
  priceListCode?: string;
  /**
   * Lo sumó quien cotiza en "Asignar precios" (el cliente no lo pidió). Se
   * puede corregir o sacar al editar precios; lo que pidió el cliente, no.
   */
  agregadoPorVendedor?: boolean;
}

export const quoteRequests = pgTable("quote_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // Visitor contact info
  visitorName: varchar("visitor_name").notNull(),
  visitorEmail: varchar("visitor_email").notNull(),
  visitorPhone: varchar("visitor_phone"),
  visitorCompany: varchar("visitor_company"),
  visitorCity: varchar("visitor_city"),
  visitorRut: varchar("visitor_rut"),
  // Segmento declarado por el visitante: rutea la solicitud al CRM del área
  // (construccion | ferreteria | industrial — ver shared/segmentos-cotizacion-web.ts)
  segmento: varchar("segmento"),
  message: text("message"),
  // Requested products (JSON array — prices optional, filled when quoted)
  items: jsonb("items").notNull().$type<QuoteRequestItem[]>(),
  itemCount: integer("item_count").notNull().default(0),
  // Internal management
  status: varchar("status").notNull().default("pending"), // pending, assigned, contacted, quoted, sale, closed
  assignedToUserId: varchar("assigned_to_user_id"),
  internalNotes: text("internal_notes"),
  // Pricing (filled when quote is assigned prices)
  quoteNumber: varchar("quote_number"),
  subtotal: numeric("subtotal", { precision: 15, scale: 2 }),
  taxAmount: numeric("tax_amount", { precision: 15, scale: 2 }),
  totalAmount: numeric("total_amount", { precision: 15, scale: 2 }),
  pricedAt: timestamp("priced_at"),
  pricedByUserId: varchar("priced_by_user_id"),
  validUntilDate: timestamp("valid_until_date"),
  // Tracking
  source: varchar("source").default("b2c_cotizador"),
  // Lead creado automáticamente en crm_seguimiento_clientes (FK blanda)
  crmSeguimientoId: varchar("crm_seguimiento_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertQuoteRequestSchema = createInsertSchema(quoteRequests, {
  visitorName: z.string().min(1, "Nombre es requerido"),
  visitorEmail: z.string().email("Email inválido"),
  visitorPhone: z.string().optional().nullable(),
  visitorCompany: z.string().optional().nullable(),
  visitorCity: z.string().optional().nullable(),
  visitorRut: z.string().optional().nullable(),
  // Obligatorio en los formularios públicos, opcional acá a propósito: si
  // llega vacío (frontend cacheado, integración externa) la cotización se
  // guarda igual y el lead cae al CRM sin área en vez de perderse.
  segmento: z.enum(['construccion', 'ferreteria', 'industrial']).optional().nullable(),
  message: z.string().optional().nullable(),
  items: z.array(z.object({
    sku: z.string(),
    productName: z.string(),
    color: z.string().optional(),
    format: z.string().optional(),
    quantity: z.number().positive(),
    imageUrl: z.string().optional(),
    itemType: z.enum(['standard', 'custom_color']).optional(),
    customColorCode: z.string().optional(),
    customColorBrand: z.string().optional(),
    customColorHex: z.string().optional(),
    customColorNotes: z.string().optional(),
    unitPrice: z.number().optional(),
    lineTotal: z.number().optional(),
  })).min(1, "Debe incluir al menos un producto"),
}).omit({
  id: true,
  itemCount: true,
  status: true,
  assignedToUserId: true,
  internalNotes: true,
  source: true,
  crmSeguimientoId: true,
  quoteNumber: true,
  subtotal: true,
  taxAmount: true,
  totalAmount: true,
  pricedAt: true,
  pricedByUserId: true,
  validUntilDate: true,
  createdAt: true,
  updatedAt: true,
});

export type QuoteRequest = typeof quoteRequests.$inferSelect;
export type InsertQuoteRequest = typeof quoteRequests.$inferInsert;
export type InsertQuoteRequestInput = z.infer<typeof insertQuoteRequestSchema>;

// ════════════════════════════════════════════════════════════
// COLORES PERSONALIZADOS YA COTIZADOS
// ════════════════════════════════════════════════════════════
//
// Cuando el equipo comercial le pone precio a un ítem itemType='custom_color'
// de una cotización web, el color se materializa acá como una variante privada
// del producto: comprable sólo por quien tiene el token (que llega por correo)
// o por el cliente logueado con ese mismo email. No entra al catálogo público
// porque el precio de un color a medida es negociado.
//
// El token existe porque el carrito vive en localStorage del navegador
// (ver client/src/contexts/CartContext.tsx): el servidor no puede dejar nada en
// el carrito por su cuenta, el enlace del correo es lo que lo inyecta.
export const customColorVariants = pgTable("custom_color_variants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // Origen: la cotización que le puso precio (FK blanda)
  quoteRequestId: varchar("quote_request_id"),
  quoteNumber: varchar("quote_number", { length: 60 }),
  // Token del enlace mágico: /tienda?colorPersonalizado=<token>
  token: varchar("token", { length: 64 }).notNull().unique(),
  // Dueño de la variante. clientUserId se llena si el email calza con una cuenta.
  clientEmail: varchar("client_email", { length: 160 }).notNull(),
  clientName: varchar("client_name", { length: 200 }),
  clientUserId: varchar("client_user_id"),
  // Producto base sobre el que se pidió el color
  baseSku: varchar("base_sku", { length: 60 }),
  baseProductName: text("base_product_name").notNull(),
  genericName: text("generic_name"),
  formatUnit: varchar("format_unit", { length: 60 }),
  imageUrl: text("image_url"),
  // El color en sí
  colorCode: varchar("color_code", { length: 120 }).notNull(),
  colorBrand: varchar("color_brand", { length: 120 }),
  colorHex: varchar("color_hex", { length: 9 }),
  colorNotes: text("color_notes"),
  // Descriptor legible que se muestra como "color" de la variante
  colorLabel: varchar("color_label", { length: 240 }).notNull(),
  // Precio unitario asignado por el equipo comercial (CLP)
  unitPrice: numeric("unit_price", { precision: 15, scale: 2 }).notNull(),
  // Cantidad cotizada; se usa como cantidad inicial en el carrito
  quantity: integer("quantity").notNull().default(1),
  minUnit: integer("min_unit").notNull().default(1),
  stepSize: integer("step_size").notNull().default(1),
  // active: comprable | ordered: ya se pidió | disabled: dado de baja a mano
  estado: varchar("estado", { length: 20 }).notNull().default("active"),
  // Cuándo el cliente abrió el enlace por primera vez
  claimedAt: timestamp("claimed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  emailIdx: index("IDX_custom_color_variants_email").on(table.clientEmail),
  quoteIdx: index("IDX_custom_color_variants_quote").on(table.quoteRequestId),
  estadoIdx: index("IDX_custom_color_variants_estado").on(table.estado),
}));

export type CustomColorVariant = typeof customColorVariants.$inferSelect;
export type InsertCustomColorVariant = typeof customColorVariants.$inferInsert;

/** Lo que la tienda necesita para meter la variante al carrito. Sin datos internos. */
export interface CustomColorVariantPublic {
  token: string;
  baseSku: string | null;
  baseProductName: string;
  formatUnit: string | null;
  imageUrl: string | null;
  colorCode: string;
  colorBrand: string | null;
  colorHex: string | null;
  colorNotes: string | null;
  colorLabel: string;
  unitPrice: number;
  quantity: number;
  minUnit: number;
  stepSize: number;
  quoteNumber: string | null;
  estado: string;
}

// ==================================================
// Retail Locations - "Dónde Comprar" público
// Sucursales propias + distribuidores/ferreterías
// ==================================================
export const retailLocations = pgTable("retail_locations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 200 }).notNull(),
  type: varchar("type", { length: 30 }).notNull().default("ferreteria"), // 'sucursal_propia' | 'distribuidor' | 'ferreteria'
  address: text("address").notNull(),
  comuna: varchar("comuna", { length: 100 }),
  region: varchar("region", { length: 100 }),
  latitude: numeric("latitude", { precision: 10, scale: 7 }),
  longitude: numeric("longitude", { precision: 10, scale: 7 }),
  phone: varchar("phone", { length: 50 }),
  email: varchar("email", { length: 150 }),
  website: varchar("website", { length: 255 }),
  schedule: text("schedule"),
  logoUrl: text("logo_url"),
  notes: text("notes"),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  activeIdx: index("IDX_retail_locations_active").on(table.active),
  typeIdx: index("IDX_retail_locations_type").on(table.type),
}));

/**
 * Coordenada que llega como texto del formulario (o como número de una
 * integración) y termina en una columna `numeric`. El texto se valida acá y no
 * en Postgres: un campo vacío o un "-38,73" pegado desde otra herramienta
 * reventaba el INSERT con un 500 sin explicación, y el usuario sólo veía que no
 * se podía guardar. Vacío = sin coordenada (null); basura = error entendible.
 */
const coordenadaDecimal = (etiqueta: string, minimo: number, maximo: number) =>
  z.union([z.string(), z.number()]).nullable().optional().transform((valor, ctx) => {
    if (valor === null || valor === undefined) return null;
    const texto = String(valor).trim();
    if (texto === '') return null;
    // Coma decimal ("-38,7358908") sí; par pegado completo ("-38.7, -72.5") no,
    // porque no hay forma de saber cuál de los dos números es este campo.
    const normalizado = /^-?\d+,\d+$/.test(texto) ? texto.replace(',', '.') : texto;
    const numero = Number(normalizado);
    if (!/^-?\d+(\.\d+)?$/.test(normalizado) || !Number.isFinite(numero)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${etiqueta} inválida: "${texto}". Usá sólo el número, por ejemplo -38.7358908` });
      return z.NEVER;
    }
    if (numero < minimo || numero > maximo) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${etiqueta} fuera de rango (${minimo} a ${maximo}): ${numero}` });
      return z.NEVER;
    }
    return numero.toFixed(7);
  });

export const insertRetailLocationSchema = createInsertSchema(retailLocations, {
  latitude: coordenadaDecimal('Latitud', -90, 90),
  longitude: coordenadaDecimal('Longitud', -180, 180),
}).omit({ id: true, createdAt: true, updatedAt: true });

export type RetailLocation = typeof retailLocations.$inferSelect;
export type InsertRetailLocation = z.infer<typeof insertRetailLocationSchema>;

// ==================================================
// Panel de Trabajo — registro de cambios por sección
// Cada mutación del panel (tareas, seguimiento, estimación, marketing, CRM,
// rutas) deja una fila acá; los "no vistos" por usuario se calculan contra
// panel_change_seen (marcador last_seen por usuario+sección+segmento).
// ==================================================
export const panelChangeLog = pgTable("panel_change_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  section: varchar("section", { length: 30 }).notNull(), // 'tareas' | 'seguimiento' | 'estimacion' | 'marketing' | 'crm' | 'rutas'
  segmento: varchar("segmento", { length: 30 }), // área del cambio; null = aplica a todas
  entityType: varchar("entity_type", { length: 40 }).notNull(), // 'task' | 'task_group' | 'comment' | 'actividad' | 'promesa' | 'solicitud' | 'seguimiento' | 'ruta'...
  entityId: varchar("entity_id"), // id del registro cambiado (para destacarlo al entrar)
  action: varchar("action", { length: 30 }).notNull(), // 'created' | 'updated' | 'completed' | 'reopened' | 'deleted' | 'commented' | 'estado'
  title: text("title").notNull(), // descripción humana: «Tarea "X" completada»
  userId: varchar("user_id").notNull(), // FK users.id (autor del cambio)
  userName: varchar("user_name", { length: 200 }),
  // timestamptz: se compara contra last_seen_at y se muestra como tiempo
  // relativo en el cliente; sin zona horaria el ISO llega corrido.
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (table) => ({
  createdAtIdx: index("IDX_panel_change_log_created_at").on(table.createdAt),
  sectionIdx: index("IDX_panel_change_log_section").on(table.section),
}));

export const panelChangeSeen = pgTable("panel_change_seen", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(), // FK users.id
  section: varchar("section", { length: 30 }).notNull(),
  segmento: varchar("segmento", { length: 30 }).notNull().default("__all"), // bucket de área; '__all' = cambios sin segmento
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  userSectionSegmentoIdx: unique("panel_change_seen_unique").on(table.userId, table.section, table.segmento),
  userIdIdx: index("IDX_panel_change_seen_user_id").on(table.userId),
}));

// Visto POR FICHA: los cambios sobre una tarea o un seguimiento de cliente no
// se dan por vistos al entrar a la pestaña sino al abrir esa ficha. Un marcador
// por (usuario, ficha); un cambio posterior al marcador vuelve a destacarla.
export const panelChangeEntitySeen = pgTable("panel_change_entity_seen", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(), // FK users.id
  entityId: varchar("entity_id").notNull(), // id de la tarea/seguimiento (panel_change_log.entity_id)
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  userEntityIdx: unique("panel_change_entity_seen_unique").on(table.userId, table.entityId),
}));

export type PanelChangeLogEntry = typeof panelChangeLog.$inferSelect;
export type InsertPanelChangeLogEntry = typeof panelChangeLog.$inferInsert;
export type PanelChangeSeenMarker = typeof panelChangeSeen.$inferSelect;

// ==================================================================================
// MAILING — CAMPAÑAS DE MARKETING (envío masivo con Resend)
// ==================================================================================
// Módulo separado del mailing transaccional (venta/cobranza). Permite armar
// campañas de correo, construir la audiencia desde clientes / CRM / seguimiento /
// listas manuales, y enviarlas masivamente. El tracking por destinatario vive en
// email_campaign_recipients (un registro por correo). Visible para admin y marketing.

// Plantillas reutilizables de contenido (bloque HTML que se envuelve con la
// plantilla de marca al enviar). Permite reusar diseños entre campañas.
export const emailCampaignTemplates = pgTable("email_campaign_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  subject: varchar("subject"), // asunto sugerido
  preheader: varchar("preheader"), // texto de preview en la bandeja
  bodyHtml: text("body_html").notNull(), // contenido del cuerpo (sin header/footer de marca)
  createdBy: varchar("created_by"), // FK users.id
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  nameIdx: index("IDX_email_campaign_templates_name").on(table.name),
}));

// Campaña de correo. status: draft | scheduled | sending | sent | partial | failed | cancelled
export const emailCampaigns = pgTable("email_campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(), // nombre interno de la campaña
  subject: varchar("subject").notNull(), // asunto del correo
  preheader: varchar("preheader"), // texto de preview en la bandeja
  fromName: varchar("from_name"), // nombre del remitente (opcional; usa default de Resend si no)
  replyTo: varchar("reply_to"), // responder-a (opcional)
  bodyHtml: text("body_html").notNull().default(""), // contenido del cuerpo (se envuelve con branding al enviar)
  status: varchar("status").notNull().default("draft"),
  scheduledAt: timestamp("scheduled_at"), // si está programada
  totalRecipients: integer("total_recipients").notNull().default(0),
  sentCount: integer("sent_count").notNull().default(0),
  failedCount: integer("failed_count").notNull().default(0),
  registerInCrm: boolean("register_in_crm").notNull().default(false), // insertar contactos manuales en CRM/Seguimiento
  archived: boolean("archived").notNull().default(false), // fuera de la lista principal, sin borrar el historial
  createdBy: varchar("created_by"), // FK users.id
  startedAt: timestamp("started_at"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  statusIdx: index("IDX_email_campaigns_status").on(table.status),
  scheduledIdx: index("IDX_email_campaigns_scheduled_at").on(table.scheduledAt),
  createdAtIdx: index("IDX_email_campaigns_created_at").on(table.createdAt),
}));

// Un registro por destinatario de una campaña.
// source: client | manual | crm | seguimiento | cotizador | market | inactivo |
//         ayuda_memoria | obra | distribuidor
// status: pending | sent | failed | skipped
export const emailCampaignRecipients = pgTable("email_campaign_recipients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull(), // FK email_campaigns.id
  email: varchar("email").notNull(),
  name: varchar("name"), // nombre para personalizar ({{nombre}})
  source: varchar("source").notNull().default("manual"),
  sourceId: varchar("source_id"), // id/koen del origen (cliente, lead, seguimiento)
  sourceDetail: varchar("source_detail"), // evidencia legible del origen ("Lead CRM · etapa Visita · Juan P.")
  status: varchar("status").notNull().default("pending"),
  errorMessage: text("error_message"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  campaignIdx: index("IDX_email_campaign_recipients_campaign").on(table.campaignId),
  statusIdx: index("IDX_email_campaign_recipients_status").on(table.status),
  campaignEmailUnique: unique("email_campaign_recipients_campaign_email_unique").on(table.campaignId, table.email),
}));

export type EmailCampaign = typeof emailCampaigns.$inferSelect;
export type InsertEmailCampaign = typeof emailCampaigns.$inferInsert;
export type EmailCampaignRecipient = typeof emailCampaignRecipients.$inferSelect;
export type InsertEmailCampaignRecipient = typeof emailCampaignRecipients.$inferInsert;
export type EmailCampaignTemplate = typeof emailCampaignTemplates.$inferSelect;
export type InsertEmailCampaignTemplate = typeof emailCampaignTemplates.$inferInsert;

export const insertEmailCampaignSchema = createInsertSchema(emailCampaigns, {
  name: z.string().min(1, "El nombre es requerido"),
  subject: z.string().min(1, "El asunto es requerido"),
}).omit({
  id: true,
  totalRecipients: true,
  sentCount: true,
  failedCount: true,
  archived: true,
  startedAt: true,
  sentAt: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEmailCampaignTemplateSchema = createInsertSchema(emailCampaignTemplates, {
  name: z.string().min(1, "El nombre es requerido"),
  bodyHtml: z.string().min(1, "El contenido es requerido"),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Listas de correos guardadas (Ferreteros, Constructoras, MCT…). Se arman una
// vez con las mismas fuentes de la audiencia y se cargan enteras en cualquier
// campaña. No se borran: se archivan, igual que las campañas.
export const emailLists = pgTable("email_lists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  archived: boolean("archived").notNull().default(false),
  createdBy: varchar("created_by"), // FK users.id
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  archivedIdx: index("IDX_email_lists_archived").on(table.archived),
}));

// Un registro por correo dentro de una lista. Guarda el origen real del contacto
// (client | crm | obra | manual…) para que la campaña herede esa evidencia.
export const emailListMembers = pgTable("email_list_members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  listId: varchar("list_id").notNull(), // FK email_lists.id
  email: varchar("email").notNull(),
  name: varchar("name"),
  source: varchar("source").notNull().default("manual"),
  sourceId: varchar("source_id"),
  sourceDetail: varchar("source_detail"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  listIdx: index("IDX_email_list_members_list").on(table.listId),
  listEmailUnique: unique("email_list_members_list_email_unique").on(table.listId, table.email),
}));

export type EmailList = typeof emailLists.$inferSelect;
export type EmailListMember = typeof emailListMembers.$inferSelect;

// ==================================================================================
// REMUNERACIONES — vínculo entre las personas de Talana y las de la intranet
// ==================================================================================
// Talana identifica a cada persona por RUT; la intranet, por `users.id` (email de
// login) y las ventas del ERP por el NOMBRE del vendedor (`fact_ventas.nokofu`).
// Son tres identidades distintas y ninguna tabla las tenía juntas: sin este puente
// no se puede comparar la comisión que la intranet calcula con la que Talana pagó.
//
// La fila la propone el sistema (calce por nombre) y la confirma RR.HH. desde la
// pestaña "Vínculos". `confirmado` distingue las dos cosas: un calce automático
// sirve para mostrar el cruce, pero solo el confirmado se considera revisado.
// `ignorado` es para las personas que no corresponde cruzar (por ejemplo, alguien
// que no usa la intranet): dejan de aparecer como alerta sin borrar el dato.
export const talanaVinculos = pgTable("talana_vinculos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  /** id del empleado en Talana (`empleado.id`). Identidad estable del lado de Talana. */
  talanaEmpleadoId: integer("talana_empleado_id").notNull(),
  /** RUT normalizado (sin puntos ni guion), para búsquedas y respaldo del calce. */
  rut: varchar("rut", { length: 20 }),
  /** Nombre completo en Talana, guardado para poder mostrar el vínculo sin llamar a la API. */
  nombreTalana: varchar("nombre_talana", { length: 255 }),
  /** Persona de la intranet (`users.id`). Da los gastos y reembolsos del período. */
  userId: varchar("user_id"),
  /** Nombre del vendedor en el ERP (`fact_ventas.nokofu`). Da la comisión calculada. */
  salespersonName: varchar("salesperson_name", { length: 255 }),
  /** true = RR.HH. revisó y confirmó el vínculo (no es solo un calce automático). */
  confirmado: boolean("confirmado").notNull().default(false),
  /** true = no corresponde cruzar a esta persona; se excluye de las alertas. */
  ignorado: boolean("ignorado").notNull().default(false),
  actualizadoPor: varchar("actualizado_por"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  empleadoUnico: uniqueIndex("UQ_talana_vinculos_empleado").on(table.talanaEmpleadoId),
  rutIdx: index("IDX_talana_vinculos_rut").on(table.rut),
}));

export type TalanaVinculo = typeof talanaVinculos.$inferSelect;
export type InsertTalanaVinculo = typeof talanaVinculos.$inferInsert;

// Vendedores del ERP que no son personas: mostradores y canales de venta
// (MCT Temuco, Mercado Libre, Falabella, Venta Tienda Online…). Facturan y
// pueden tener comisión configurada, pero no tienen liquidación en Talana
// porque no son nadie a quien pagarle sueldo. Marcarlos acá saca su alerta de
// Descuadres sin tocar el cálculo de comisiones, que los sigue informando.
//
// Va aparte de `talana_vinculos` porque ese "ignorado" se guarda por
// `talanaEmpleadoId`, y justamente lo que define a un canal es no tener uno.
export const talanaVendedoresIgnorados = pgTable("talana_vendedores_ignorados", {
  salespersonName: varchar("salesperson_name", { length: 255 }).primaryKey(),
  motivo: varchar("motivo", { length: 255 }),
  actualizadoPor: varchar("actualizado_por"),
  createdAt: timestamp("created_at").defaultNow(),
});

export type TalanaVendedorIgnorado = typeof talanaVendedoresIgnorados.$inferSelect;

/** Alta de un vendedor del ERP que no corresponde cruzar. */
export const ignorarVendedorSchema = z.object({
  salespersonName: z.string().min(1).max(255),
  motivo: z.string().max(255).nullable().optional(),
});

/** Alta/edición de un vínculo desde la pestaña "Vínculos". */
export const guardarTalanaVinculoSchema = z.object({
  talanaEmpleadoId: z.number().int().positive(),
  rut: z.string().max(20).nullable().optional(),
  nombreTalana: z.string().max(255).nullable().optional(),
  userId: z.string().nullable().optional(),
  salespersonName: z.string().max(255).nullable().optional(),
  ignorado: z.boolean().optional(),
});

// ==================================================================================
// BALANCE — plan de cuentas y resultado del período
// ==================================================================================
// Contabilidad vive en Softland y la intranet nunca la había tocado: el ETL sólo
// trae ventas y maestros (MAEEDO, MAEDDO, MAEEN, MAEPR, TABFU, TABBO, TABRU,
// TABSU), ninguna tabla contable. Estas tablas son el primer punto de apoyo.
//
// ⚠️ Es un ESTADO DE RESULTADOS, no un balance general. El plan que entregó el
// cliente sólo trae las grandes cuentas 41 (ingresos), 51 (egresos de la
// operación) y 52 (egresos no operacionales): no hay activo, pasivo ni
// patrimonio. Mientras no lleguen las cuentas 1/2/3, la pantalla habla de
// "resultado", no de "balance".

/**
 * El plan de cuentas, tal como lo exporta Softland.
 *
 * Dos códigos a propósito. Softland entrega el mayor sin rellenar a tres dígitos
 * —`CMAYOR = "20"` en vez de `"020"`— y deja el hueco como un espacio dentro del
 * código: las 20 cuentas de GASTOS DE OPERACION llegan como `"5120 106"` cuando
 * la cuenta real es `51020106`. `codigo` es el normalizado, que es con el que se
 * indexa y se compara; `codigoErp` guarda la forma cruda, porque es la que va a
 * venir en el archivo de saldos y hay que poder reconocerla.
 *
 * `nombre` es el del ERP, truncado a 25 caracteres por el ancho del campo
 * ("REMUNERACIONES ADMINISTRA", "DEPREC. ACTIVOS EN LEASIN"). `nombreLargo` es
 * el nombre legible que se escribe desde la intranet; el ERP sigue mandando en
 * el código, nosotros sólo mandamos en cómo se lee.
 */
export const cuentasContables = pgTable("cuentas_contables", {
  /** Código normalizado: granCuenta + mayor a 3 dígitos + sufijo. Ej. `51020106`. */
  codigo: varchar("codigo", { length: 20 }).primaryKey(),
  /** El código tal como lo escribió Softland, con espacios y todo. Ej. `"5120 106"`. */
  codigoErp: varchar("codigo_erp", { length: 20 }).notNull(),
  /** `CGRANCUE`: 41 ingresos, 51 egresos de la operación, 52 no operacionales. */
  granCuenta: varchar("gran_cuenta", { length: 4 }).notNull(),
  granCuentaNombre: varchar("gran_cuenta_nombre", { length: 120 }).notNull(),
  /** `CMAYOR` normalizado a 3 dígitos. */
  mayor: varchar("mayor", { length: 4 }).notNull(),
  mayorNombre: varchar("mayor_nombre", { length: 120 }).notNull(),
  /** `NOCUENTA` del ERP. Truncado a 25 caracteres en origen. */
  nombre: varchar("nombre", { length: 120 }).notNull(),
  /** Nombre legible escrito desde la intranet. Si está vacío se muestra `nombre`. */
  nombreLargo: varchar("nombre_largo", { length: 200 }),
  /** Derivada de la gran cuenta: 41 suma, 51 y 52 restan. */
  naturaleza: varchar("naturaleza", { length: 10 }).notNull(),
  /** Una cuenta que el cliente dejó de usar se apaga, no se borra: tiene historia. */
  activa: boolean("activa").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  erpUnico: uniqueIndex("UQ_cuentas_contables_codigo_erp").on(table.codigoErp),
  granCuentaIdx: index("IDX_cuentas_contables_gran_cuenta").on(table.granCuenta),
}));

export type CuentaContable = typeof cuentasContables.$inferSelect;
export type InsertCuentaContable = typeof cuentasContables.$inferInsert;

/**
 * Un mes cargado. `origen` distingue de dónde vinieron los saldos porque
 * todavía no está decidido: hoy se suben por Excel, y si mañana se conectan las
 * tablas contables de Softland los meses viejos tienen que seguir distinguiéndose
 * de los nuevos.
 */
export const balancePeriodos = pgTable("balance_periodos", {
  /** `YYYY-MM`. Es la llave: un período se carga una vez y se reemplaza entero. */
  periodo: varchar("periodo", { length: 7 }).primaryKey(),
  /** `borrador` = se puede volver a cargar; `cerrado` = no se toca más. */
  estado: varchar("estado", { length: 20 }).notNull().default('borrador'),
  /** `excel` | `erp` | `manual`. */
  origen: varchar("origen", { length: 20 }).notNull().default('excel'),
  archivoNombre: varchar("archivo_nombre", { length: 255 }),
  cargadoPor: varchar("cargado_por"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type BalancePeriodo = typeof balancePeriodos.$inferSelect;

/**
 * El saldo de cada cuenta en cada mes. `saldo` se guarda calculado y no se
 * deriva al leer: si el archivo del cliente trae un saldo que no cuadra con
 * debe − haber, gana el que él mandó y la diferencia se ve, en vez de quedar
 * tapada por nuestra aritmética.
 */
export const balanceSaldos = pgTable("balance_saldos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  periodo: varchar("periodo", { length: 7 }).notNull(),
  cuentaCodigo: varchar("cuenta_codigo", { length: 20 }).notNull(),
  debe: numeric("debe", { precision: 18, scale: 2 }).notNull().default('0'),
  haber: numeric("haber", { precision: 18, scale: 2 }).notNull().default('0'),
  saldo: numeric("saldo", { precision: 18, scale: 2 }).notNull().default('0'),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  unico: uniqueIndex("UQ_balance_saldos_periodo_cuenta").on(table.periodo, table.cuentaCodigo),
  periodoIdx: index("IDX_balance_saldos_periodo").on(table.periodo),
}));

export type BalanceSaldo = typeof balanceSaldos.$inferSelect;

/**
 * Meta mensual por cuenta.
 *
 * Hoy sólo se llena la línea de ingresos: el presupuesto que existe
 * (`info-extra/PRESUPUESTO 2026.csv`) es de ventas por vendedor y unidad de
 * negocio, sin una sola línea de gastos y sin cuentas contables. La tabla igual
 * es por cuenta para que un presupuesto de gastos entre sin rehacer el modelo.
 */
export const balancePresupuesto = pgTable("balance_presupuesto", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  periodo: varchar("periodo", { length: 7 }).notNull(),
  cuentaCodigo: varchar("cuenta_codigo", { length: 20 }).notNull(),
  monto: numeric("monto", { precision: 18, scale: 2 }).notNull().default('0'),
  actualizadoPor: varchar("actualizado_por"),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  unico: uniqueIndex("UQ_balance_presupuesto_periodo_cuenta").on(table.periodo, table.cuentaCodigo),
}));

export type BalancePresupuestoFila = typeof balancePresupuesto.$inferSelect;

/**
 * El puente entre la contabilidad y Talana.
 *
 * No se puede cruzar cuenta a cuenta: el `costoEmpresa` de Talana viene todo
 * junto por persona, mientras que la contabilidad separa remuneración de
 * indemnización y de leyes sociales. Lo que sí calza es el ÁREA — el plan tiene
 * cuentas distintas para administración, ventas, operación, Panorámica Store y
 * socios, y Talana trae el centro de costo de cada contrato.
 *
 * Un `concepto` es un área: agrupa N cuentas contables de un lado y N centros de
 * costo de Talana del otro. Una sola tabla con `tipo` en vez de dos, porque los
 * dos lados son lo mismo —la lista de qué pertenece al concepto— y así el mapeo
 * se lee de una consulta.
 *
 * El mapeo de centros de costo NO viene precargado: nadie sabe todavía cómo se
 * llaman en Talana. La pantalla lista los que aparecen en el período y quedan
 * sin asignar hasta que alguien los mapee, a la vista y no en silencio.
 */
export const balancePuentePersonal = pgTable("balance_puente_personal", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  /** Slug del área: `administracion`, `ventas`, `operacion`, `store_concepcion`, `socios`. */
  concepto: varchar("concepto", { length: 60 }).notNull(),
  /** `cuenta` (código contable) o `centro_costo` (nombre del centro en Talana). */
  tipo: varchar("tipo", { length: 20 }).notNull(),
  valor: varchar("valor", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  unico: uniqueIndex("UQ_balance_puente_tipo_valor").on(table.tipo, table.valor),
  conceptoIdx: index("IDX_balance_puente_concepto").on(table.concepto),
}));

export type BalancePuentePersonal = typeof balancePuentePersonal.$inferSelect;

/** Período en formato `YYYY-MM`. */
export const periodoBalanceSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'El período va como YYYY-MM');

/** Edición del nombre legible de una cuenta. */
export const editarCuentaContableSchema = z.object({
  nombreLargo: z.string().max(200).nullable().optional(),
  activa: z.boolean().optional(),
});

/** Alta/edición de la meta de una cuenta en un mes. */
export const guardarPresupuestoSchema = z.object({
  periodo: periodoBalanceSchema,
  cuentaCodigo: z.string().min(1).max(20),
  monto: z.union([z.string(), z.number()]),
});

/** Qué cuentas y qué centros de costo forman cada concepto del cruce con Talana. */
export const guardarPuentePersonalSchema = z.object({
  concepto: z.string().min(1).max(60),
  tipo: z.enum(['cuenta', 'centro_costo']),
  valores: z.array(z.string().min(1).max(255)),
});

// ===== JUEGO MEMORICE (Feria Redmat 2026) =====
// Partidas del memorice público /memorice. Ver migrations/099_juego_memorice.sql.
export const juegoMemoricePartidas = pgTable("juego_memorice_partidas", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  evento: varchar("evento").notNull().default("feria-redmat-2026"),
  dia: varchar("dia", { length: 10 }).notNull(), // YYYY-MM-DD, hora de Chile
  nombre: text("nombre").notNull(),
  ferreteria: text("ferreteria").notNull(),
  ciudad: text("ciudad"),
  telefono: varchar("telefono").notNull(),
  telefonoNorm: varchar("telefono_norm", { length: 9 }).notNull(), // últimos 9 dígitos: identifica a la persona
  email: varchar("email").notNull(),
  ms: integer("ms").notNull(),
  intentos: integer("intentos").notNull(),
  crmSeguimientoId: varchar("crm_seguimiento_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  eventoDiaIdx: index("IDX_memorice_evento_dia").on(table.evento, table.dia),
  telIdx: index("IDX_memorice_tel").on(table.telefonoNorm),
}));

export type JuegoMemoricePartida = typeof juegoMemoricePartidas.$inferSelect;

// ===== MENSAJES DESTACADOS (franja neón de la pantalla de inicio) =====
// Ver migrations/100_mensajes_destacados.sql. audiencia = clave de rol o 'todos'.
export const MENSAJE_COLORES = ["naranjo", "cian", "verde", "rosa", "amarillo"] as const;
export type MensajeColor = typeof MENSAJE_COLORES[number];

export const mensajesDestacados = pgTable("mensajes_destacados", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  texto: text("texto").notNull(),
  audiencia: varchar("audiencia", { length: 40 }).notNull(),
  segmento: varchar("segmento", { length: 40 }), // solo mensajes de supervisor: su área
  color: varchar("color", { length: 20 }).notNull().default("naranjo"),
  activo: boolean("activo").notNull().default(true),
  desde: varchar("desde", { length: 10 }), // YYYY-MM-DD, hora de Chile, inclusivo
  hasta: varchar("hasta", { length: 10 }), // YYYY-MM-DD, hora de Chile, inclusivo
  creadoPorId: varchar("creado_por_id").notNull(),
  creadoPorNombre: text("creado_por_nombre"),
  creadoPorRol: varchar("creado_por_rol", { length: 40 }).notNull(),
  archivadoAt: timestamp("archivado_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  audienciaIdx: index("IDX_mensajes_destacados_audiencia").on(table.audiencia),
  creadorIdx: index("IDX_mensajes_destacados_creador").on(table.creadoPorId),
}));

export type MensajeDestacado = typeof mensajesDestacados.$inferSelect;
