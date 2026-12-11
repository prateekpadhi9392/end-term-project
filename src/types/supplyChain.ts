export interface PurchaseOrder {
  poId: string;
  orderDate: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  monthLabel: string; // e.g., Oct 2025
  season: 'Peak Q4' | 'Winter' | 'Spring' | 'Monsoon';
  supplier: string;
  category: string;
  product: string;
  warehouse: string;
  transportMode: 'Road' | 'Sea' | 'Air' | 'Rail' | string;
  orderedQty: number;
  receivedQty: number;
  defectiveUnits: number;
  unitCost: number;
  orderValue: number;
  freightCost: number;
  promisedDate: string; // YYYY-MM-DD
  actualDate: string; // YYYY-MM-DD
  delayDays: number;
  delayReason: string;
  onTime: boolean;
  inFull: boolean;
  otif: boolean;
}

export interface InventoryItem {
  sku: string;
  product: string;
  category: string;
  warehouse: string;
  stockOnHand: number;
  dailyDemand: number;
  leadTimeDays: number;
  safetyStock: number;
  reorderPoint: number;
  unitCost: number;
}

export interface FilterState {
  supplier: string;
  warehouse: string;
  category: string;
  transportMode: string;
  month: string;
}

export interface OverallKpis {
  totalOrders: number;
  onTimeCount: number;
  inFullCount: number;
  otifCount: number;
  onTimeRate: number;
  inFullRate: number;
  otifRate: number;
  totalReceivedUnits: number;
  totalDefectiveUnits: number;
  defectRate: number;
  totalOrderValue: number;
  totalFreightCost: number;
  freightPctOfValue: number;
  avgDelayDaysLateOrders: number;
  lateOrderCount: number;
  belowReorderCount: number;
  belowSafetyCount: number;
}

export interface MonthlyMetric {
  monthKey: string;
  monthLabel: string;
  season: string;
  orders: number;
  onTimeCount: number;
  inFullCount: number;
  otifCount: number;
  receivedUnits: number;
  defectiveUnits: number;
  onTimeRate: number;
  inFullRate: number;
  otifRate: number;
  defectRate: number;
  orderValue: number;
  freightCost: number;
}

export interface SupplierMetric {
  supplier: string;
  orders: number;
  otifCount: number;
  receivedUnits: number;
  defectiveUnits: number;
  onTimeRate: number;
  inFullRate: number;
  otifRate: number;
  defectRate: number;
  orderValue: number;
  freightCost: number;
  avgDelayDays: number;
  topDelayReason: string;
}

export interface BreakdownMetric {
  label: string;
  orders: number;
  otifCount: number;
  otifRate: number;
  onTimeRate: number;
  defectRate: number;
  orderValue: number;
  freightCost: number;
  avgFreightPerOrder: number;
  freightPctOfValue: number;
}

export interface DelayReasonMetric {
  reason: string;
  count: number;
  sharePct: number;
  cumulativePct: number;
  avgDelayDays: number;
  freightCost: number;
}

export interface ReorderAlertItem extends InventoryItem {
  shortfall: number;
  daysOfCover: number;
  isBelowReorder: boolean;
  isBelowSafety: boolean;
  severity: 'Critical' | 'Reorder Due' | 'Healthy';
  stockRatioPct: number;
  recommendedOrderQty: number;
}

export interface ManagerActionItem {
  priority: number;
  focusArea: string;
  action: string;
  expectedImpact: string;
  successKpi: string;
  targetValue: string;
}

export interface StoryNarrative {
  headline: string;
  context: string;
  insight: string;
  actionSummary: string;
  actions: ManagerActionItem[];
  topRiskSupplier: SupplierMetric | null;
}

export interface DatasetMetadata {
  sourceName: string;
  isBuiltIn: boolean;
  loadedAt: string;
  poCount: number;
  inventoryCount: number;
  warnings: string[];
}
