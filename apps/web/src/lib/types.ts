import type { OverallStatus, Origin, ProcessField } from "./statuses";

export type Project = {
  id: string;
  name: string;
  article: string | null;
  responsible: string | null;
  overallStatus: OverallStatus;
  // Отечественный/иномарка — по марке (первое слово названия), см.
  // apps/server/src/origin.ts. Обычное редактируемое поле.
  origin: Origin;
  plannedDate: string | null;
  createdAt: string;
  updatedAt: string;
  progress: number;
  nextAction: string;
  // Продажи Ozon (этап «Свод цен» агента) — период источника: 28 дней,
  // не календарный месяц, см. комментарий в schema.prisma.
  salesQty28d: number | null;
  salesSumRub: string | null;
  salesAvgPriceRub: string | null;
  salesUpdatedAt: string | null;
} & Record<ProcessField, string>;

export type ProjectInput = Partial<
  Omit<Project, "id" | "createdAt" | "updatedAt" | "progress" | "nextAction">
> & { name: string };

export type ChangeLogEntry = {
  id: string;
  projectId: string;
  field: string;
  fieldLabel: string;
  oldValue: string | null;
  newValue: string | null;
  changedBy: string;
  changedAt: string;
  project?: { id: string; name: string };
};

// --- Этап 2: комплектующие и поставщики ---------------------------------

export type ComponentCategory = { id: string; name: string };

export type Component = {
  id: string;
  internalArticle: string;
  name: string;
  categoryId: string | null;
  category?: ComponentCategory | null;
  unit: string;
  imagePath: string | null;
  description: string | null;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { crossReferences: number; projectComponents: number };
};

export type CostResult = { amount: string | null; currency: string | null; source: "supplier" | "planned" | "unknown" };

export type ProjectComponent = {
  id: string;
  projectId: string;
  componentId: string;
  component: Component;
  quantity: string;
  status: string;
  primaryOfferId: string | null;
  primaryOffer?: CrossReference | null;
  plannedPrice: string | null;
  plannedCurrency: string | null;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  cost: CostResult;
  lineTotal: string | null;
};

export type Supplier = {
  id: string;
  code: string;
  name: string;
  country: string | null;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  messenger: string | null;
  website: string | null;
  defaultCurrency: string;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  crossReferenceCount?: number;
  pricedArticleCount?: number;
  lastImportAt?: string | null;
  lastPriceChangeAt?: string | null;
  // Рейтинг 1-3 по числу кроссировок относительно других поставщиков,
  // 1 = верхняя треть (больше всего разъёмов) — см. apps/server/src/routes/suppliers.ts.
  connectorRank?: 1 | 2 | 3 | null;
};

export type SupplierDetail = Supplier & {
  crossReferences: CrossReference[];
  importProfiles: ImportProfile[];
  importBatches: ImportBatch[];
  exportHistory: ExportHistoryEntry[];
  projects: { id: string; name: string }[];
};

export type CurrentPrice = {
  price: string;
  currency: string;
  availability: string | null;
  minimumOrderQuantity: number | null;
  leadTimeDays: number | null;
  effectiveAt: string;
};

export type CrossReference = {
  id: string;
  supplierId?: string;
  supplier?: { id: string; code: string; name: string };
  // Список /api/cross-references отдаёт только вложенный component.id,
  // без отдельного componentId — используйте component?.id.
  component?: { id: string; internalArticle: string; name: string };
  supplierArticle: string;
  status: string;
  isPrimary: boolean;
  source: string;
  currentPrice?: CurrentPrice | null;
  prices?: CurrentPrice[];
  projects?: { id: string; name: string }[];
  createdAt: string;
  updatedAt: string;
};

export type PriceHistoryEntry = {
  id: string;
  crossReferenceId: string;
  oldPrice: string | null;
  newPrice: string;
  currency: string;
  changedAt: string;
  sourceFileId: string | null;
};

export type ColumnMapping = {
  ourArticle?: number;
  supplierArticle: number;
  price?: number;
  currency?: number;
  availability?: number;
  moq?: number;
  leadTimeDays?: number;
};

export type ImportProfile = {
  id: string;
  supplierId: string;
  profileName: string;
  fileType: "xlsx" | "xls" | "csv";
  sheetName: string | null;
  headerRow: number;
  dataStartRow: number;
  columnMapping: ColumnMapping;
  localSourceKey: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ImportBatch = {
  id: string;
  supplierId: string;
  profileId: string | null;
  sourceFile: string;
  sourceHash: string;
  importedAt: string;
  rowsRead: number;
  rowsCreated: number;
  rowsUpdated: number;
  rowsRejected: number;
  status: "pending" | "previewed" | "applied" | "failed";
  report?: ImportDiff | null;
};

export type ImportDiffRow = Record<string, any>;
export type ImportDiff = {
  diff: {
    newLinks: ImportDiffRow[];
    priceUpdates: ImportDiffRow[];
    noChange: ImportDiffRow[];
    unknownArticles: ImportDiffRow[];
    orphanPrices: ImportDiffRow[];
    duplicates: ImportDiffRow[];
    errors: ImportDiffRow[];
    counts: Record<string, number>;
  };
};

export type ImportPreviewResult =
  | { alreadyImported: true; message: string; batch: ImportBatch }
  | { alreadyImported: false; batchId: string; diff: ImportDiff["diff"] };

export type InspectResult = { sheetNames: string[]; headers: string[]; sampleRows: string[][] };

export type ExportHistoryEntry = {
  id: string;
  supplierId: string;
  selectedProjectIds: string[];
  exportedAt: string;
  rowsExported: number;
  excludedRows: number;
  exportStatus: string;
  supplier?: { name: string; code: string };
};

export type ExportPreview = {
  supplier: { id: string; code: string; name: string };
  projectCount: number;
  componentCount: number;
  crossReferenceCount: number;
  noPriceCount: number;
  noOfferCount: number;
  conflictCount: number;
  uniqueRowCount: number;
  currencyBreakdown: Record<string, number>;
  isMixedCurrency: boolean;
  rows: { supplierArticle: string; price: string; currency: string; ourArticle: string; componentName: string }[];
  noPriceComponents: { ourArticle: string; componentName: string }[];
  noOfferComponents: { ourArticle: string; componentName: string }[];
  conflicts: { componentId: string; ourArticle: string; reason: string }[];
};

export type ProjectImage = { id: string; projectId: string; imagePath: string; mimeType: string; sizeBytes: number; uploadedAt: string };

// Период продаж Ozon (отчёт за 28 дней), см. ProjectSalesPeriod в schema.prisma.
// Decimal-поля приходят строками. prevSame* — продажи предыдущего периода
// у тех же карточек: изменение считается только по ним.
export type ProjectSalesPeriod = {
  id: string;
  projectId: string;
  source: string;
  period: string;
  qty: number;
  sumRub: string;
  avgPriceRub: string | null;
  ownQty: number | null;
  ownSumRub: string | null;
  cards: number;
  cardsTotal: number;
  prevSameQty: number | null;
  prevSameSum: string | null;
  updatedAt: string;
};

export type ProjectCompetitor = {
  id: string;
  projectId: string;
  sellerName: string;
  productName: string;
  productUrl: string | null;
  price: string | null;
  currency: string | null;
  comment: string | null;
  checkedAt: string;
  updatedAt: string;
};

export type ProjectSummary = {
  specFillPercent: number;
  costSummary: {
    totalsByCurrency: Record<string, string>;
    totalRub: string | null;
    isRubPartial: boolean;
    isPartial: boolean;
    isMixedCurrency: boolean;
    pricedCount: number;
    missingCount: number;
    applicableCount: number;
  };
  supplierCount: number;
  missingCount: number;
  componentCount: number;
};

// --- Чертежи жгутов (вкладка «Электросхемы», загружает spec-import-agent) ---

export type DrawingConnector = {
  id: string;
  sheet: string;
  designator: string;
  bomPosition: string | null;
  purpose: string | null;
  housingPn: string | null;
  manufacturer: string | null;
  positions: string | null;
  contactPn: string | null;
  contactQty: string | null;
  status: string | null;
  note: string | null;
};

export type DrawingPin = {
  id: string;
  sheet: string;
  connector: string;
  housingPn: string | null;
  contactPn: string | null;
  pin: string | null;
  wire: string | null;
  color: string | null;
  crossSection: string | null;
  destination: string | null;
  doubleCrimp: boolean;
  crossSectionCheck: string | null;
  note: string | null;
};

export type DrawingNote = { id: string; number: number; topic: string | null; text: string; recommendation: string | null };

export type ProjectDrawing = {
  id: string;
  projectId: string;
  drawingNo: number;
  brand: string;
  model: string;
  sourceFile: string | null;
  sheets: { sheet: string; description: string | null }[];
  importedAt: string;
  updatedAt: string;
  connectors: DrawingConnector[];
  pins: DrawingPin[];
  notes: DrawingNote[];
};

// --- Кнопка "Обновить данные" на дашборде: сервер сам запускает
// spec-import-agent и возвращает его отчёт (план или результат записи) ---

export type SpecImportReport = {
  startedAt: string;
  apply: boolean;
  server: string;
  drawings: Array<{
    drawingNo: number;
    file: string;
    actions: string[];
    errors: string[];
    project?: { id?: string; name: string; article?: string | null };
  }>;
  totals: {
    drawings: number;
    projectsCreated: number;
    catalogCreated: number;
    catalogFilled: number;
    added: number;
    updated: number;
    extra: number;
    removed: number;
    errors: number;
    // этап «Свод цен» (export/price_import.json)
    suppliersCreated?: number;
    offersCreated?: number;
    pricesUpdated?: number;
    salesUpdated?: number;
    competitorsCreated?: number;
    competitorsUpdated?: number;
  };
  prices?: Array<{
    key: string;
    title: string;
    actions: string[];
    errors: string[];
    project?: { id?: string; name: string; article?: string | null };
  }>;
  relink?: { connectorsLinked: number; pinsLinked: number };
};

// --- Поиск "откуда этот разъём/пин" (связь с общим каталогом
// комплектующих через DrawingConnector/DrawingPin.componentId) ---

export type ConnectorSearchResultGroup = {
  projectId: string;
  projectName: string;
  projectArticle: string | null;
  drawingNo: number;
  brand: string;
  model: string;
  connectors: Array<{ sheet: string; designator: string; housingPn: string | null; manufacturer: string | null; positions: string | null }>;
  pins: Array<{ sheet: string; connector: string; contactPn: string | null; pin: string | null; wire: string | null; color: string | null }>;
};

export type ConnectorSearchResult = {
  query: string;
  component: Component | null;
  componentMatches: Component[];
  results: ConnectorSearchResultGroup[];
};

// --- График проекта (вехи/задачи), ведёт отдельный агент в
// project/plan.yaml — см. apps/server/src/gantt.ts ---

export type GanttStatus = "done" | "active" | "planned" | "blocked";

export type GanttTask = {
  id: string;
  name: string;
  status: GanttStatus;
  milestone: boolean;
  start: string | null;
  end: string | null;
  date: string | null;
  period: string | null;
  owner: string | null;
  note: string | null;
  after: string[];
  progress: number;
  overdue: boolean;
  subtasks: GanttTask[];
};

export type GanttPhase = { id: string; name: string; tasks: GanttTask[] };

export type GanttPlan = {
  project: string;
  updated: string | null;
  phases: GanttPhase[];
  summary: { total: number; done: number; active: number; planned: number; blocked: number; overdue: number; progress: number };
};
