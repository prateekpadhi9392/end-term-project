import * as XLSX from 'xlsx';
import {
  InventoryItem,
  OverallKpis,
  PurchaseOrder,
  ReorderAlertItem,
  StoryNarrative,
} from '../types/supplyChain';
import { formatCurrency } from './analytics';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getField(row: Record<string, unknown>, aliases: string[]): unknown {
  const normalizedMap = new Map<string, unknown>();
  for (const [k, v] of Object.entries(row)) {
    normalizedMap.set(normalizeKey(k), v);
  }
  for (const alias of aliases) {
    const val = normalizedMap.get(normalizeKey(alias));
    if (val !== undefined && val !== null && val !== '') return val;
  }
  return undefined;
}

function parseNumber(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && !Number.isNaN(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[$,%\s,]/g, '');
    const parsed = Number(cleaned);
    return Number.isNaN(parsed) ? fallback : parsed;
  }
  return fallback;
}

function parseDateIso(val: unknown): string | null {
  if (val === undefined || val === null || val === '') return null;
  if (typeof val === 'number') {
    // Excel serial date number
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
    }
  }
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  // Handle DD/MM/YYYY or MM/DD/YYYY
  const slashMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (slashMatch) {
    let p1 = Number(slashMatch[1]);
    let p2 = Number(slashMatch[2]);
    let y = Number(slashMatch[3]);
    if (y < 100) y += 2000;
    // Assume DD/MM if first > 12, else MM/DD fallback
    let m = p1;
    let d = p2;
    if (p1 > 12) {
      d = p1;
      m = p2;
    }
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  const dObj = new Date(str);
  if (!Number.isNaN(dObj.getTime())) {
    return dObj.toISOString().slice(0, 10);
  }
  return null;
}

function dateDiffDays(laterIso: string, earlierIso: string): number {
  const t1 = Date.parse(laterIso);
  const t2 = Date.parse(earlierIso);
  if (Number.isNaN(t1) || Number.isNaN(t2)) return 0;
  return Math.round((t1 - t2) / (1000 * 60 * 60 * 24));
}

function deriveSeason(monthNum: number): 'Peak Q4' | 'Winter' | 'Spring' | 'Monsoon' {
  if (monthNum >= 9 && monthNum <= 12) return 'Peak Q4';
  if (monthNum === 1 || monthNum === 2) return 'Winter';
  if (monthNum >= 3 && monthNum <= 5) return 'Spring';
  return 'Monsoon';
}

export interface ParsedDatasetResult {
  orders: PurchaseOrder[];
  inventory: InventoryItem[] | null;
  warnings: string[];
}

export async function parseSupplyChainFile(file: File): Promise<ParsedDatasetResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const warnings: string[] = [];

  const sheetNames = workbook.SheetNames;
  if (sheetNames.length === 0) {
    throw new Error('The uploaded file contains no readable sheets.');
  }

  // Locate Purchase_Orders sheet or fall back to first sheet
  const poSheetName =
    sheetNames.find((s) => /purchase|order|po_?data/i.test(s)) || sheetNames[0];
  const invSheetName = sheetNames.find((s) => /inventory|stock/i.test(s));

  const poRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    workbook.Sheets[poSheetName],
    { defval: '' }
  );

  const orders: PurchaseOrder[] = [];
  let skippedRows = 0;

  for (let i = 0; i < poRows.length; i++) {
    const row = poRows[i];
    const supplier = String(
      getField(row, ['Supplier', 'Supplier_Name', 'Vendor', 'Vendor_Name']) || ''
    ).trim();
    if (!supplier) {
      skippedRows++;
      continue;
    }

    const orderDate =
      parseDateIso(getField(row, ['Order_Date', 'PO_Date', 'Date', 'OrderDate'])) ||
      '2025-10-01';
    const promisedDate =
      parseDateIso(
        getField(row, ['Promised_Date', 'Promised_Delivery_Date', 'Expected_Date', 'Due_Date'])
      ) || orderDate;
    const actualDate =
      parseDateIso(
        getField(row, ['Actual_Date', 'Actual_Delivery_Date', 'Delivered_Date', 'Receipt_Date'])
      ) || promisedDate;

    const [yStr, mStr] = orderDate.split('-');
    const mNum = Math.max(1, Math.min(12, Number(mStr) || 1));
    const monthKey = `${yStr}-${String(mNum).padStart(2, '0')}`;
    const monthLabel = `${MONTH_NAMES[mNum - 1]} ${yStr}`;

    const orderedQty = Math.max(
      1,
      Math.round(parseNumber(getField(row, ['Ordered_Qty', 'Order_Qty', 'Qty_Ordered', 'Quantity']), 100))
    );
    const receivedQty = Math.max(
      0,
      Math.round(parseNumber(getField(row, ['Received_Qty', 'Qty_Received', 'Delivered_Qty']), orderedQty))
    );
    const defectiveUnits = Math.max(
      0,
      Math.round(parseNumber(getField(row, ['Defective_Units', 'Defect_Qty', 'Defects', 'Rejected_Qty']), 0))
    );

    const rawOrderValue = parseNumber(
      getField(row, ['Order_Value', 'Total_Cost', 'PO_Value', 'Total_Value']),
      0
    );
    const rawUnitCost = parseNumber(getField(row, ['Unit_Cost', 'Cost_Per_Unit', 'Price']), 0);
    const unitCost =
      rawUnitCost > 0 ? rawUnitCost : rawOrderValue > 0 ? rawOrderValue / orderedQty : 50;
    const orderValue = rawOrderValue > 0 ? rawOrderValue : orderedQty * unitCost;
    const freightCost = parseNumber(
      getField(row, ['Freight_Cost', 'Shipping_Cost', 'Logistics_Cost', 'Freight']),
      orderValue * 0.06
    );

    const delayDays = Math.max(0, dateDiffDays(actualDate, promisedDate));
    const delayReasonRaw = String(
      getField(row, ['Delay_Reason', 'Reason', 'Late_Reason']) || (delayDays > 0 ? 'Carrier Delay' : 'None')
    ).trim();

    const onTime = delayDays <= 0;
    const inFull = receivedQty >= orderedQty;
    const otif = onTime && inFull;

    const rawSeason = String(getField(row, ['Season']) || '').trim();
    const season =
      rawSeason === 'Peak Q4' ||
      rawSeason === 'Winter' ||
      rawSeason === 'Spring' ||
      rawSeason === 'Monsoon'
        ? rawSeason
        : deriveSeason(mNum);

    orders.push({
      poId: String(getField(row, ['PO_ID', 'Order_ID', 'PO_Number', 'ID']) || `PO-${1001 + i}`),
      orderDate,
      monthKey,
      monthLabel,
      season,
      supplier,
      category: String(getField(row, ['Category', 'Product_Category']) || 'General').trim(),
      product: String(getField(row, ['Product', 'Product_Name', 'Item', 'SKU_Name']) || 'Standard SKU').trim(),
      warehouse: String(getField(row, ['Warehouse', 'Hub', 'DC', 'Location']) || 'Main Warehouse').trim(),
      transportMode: String(getField(row, ['Transport_Mode', 'Mode', 'Shipping_Mode']) || 'Road').trim(),
      orderedQty,
      receivedQty,
      defectiveUnits,
      unitCost,
      orderValue,
      freightCost,
      promisedDate,
      actualDate,
      delayDays,
      delayReason: delayDays > 0 && (!delayReasonRaw || delayReasonRaw === 'None') ? 'Carrier Delay' : delayReasonRaw || 'None',
      onTime,
      inFull,
      otif,
    });
  }

  if (orders.length === 0) {
    throw new Error(
      `No valid Purchase Order rows found in sheet "${poSheetName}". Ensure columns like Supplier, Order_Date, Ordered_Qty, and Received_Qty are present.`
    );
  }

  if (skippedRows > 0) {
    warnings.push(`Skipped ${skippedRows} incomplete row(s) missing a Supplier name.`);
  }

  let inventory: InventoryItem[] | null = null;
  if (invSheetName) {
    const invRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets[invSheetName],
      { defval: '' }
    );
    const parsedInv: InventoryItem[] = [];
    for (let i = 0; i < invRows.length; i++) {
      const row = invRows[i];
      const product = String(
        getField(row, ['Product', 'Product_Name', 'Item', 'SKU_Name']) || ''
      ).trim();
      const warehouse = String(
        getField(row, ['Warehouse', 'Hub', 'DC', 'Location']) || ''
      ).trim();
      if (!product || !warehouse) continue;

      parsedInv.push({
        sku: String(getField(row, ['SKU', 'Item_Code', 'Product_ID']) || `SKU-${101 + i}`),
        product,
        category: String(getField(row, ['Category', 'Product_Category']) || 'General').trim(),
        warehouse,
        stockOnHand: Math.max(
          0,
          Math.round(parseNumber(getField(row, ['Stock_On_Hand', 'On_Hand', 'Current_Stock', 'Stock']), 0))
        ),
        dailyDemand: Math.max(
          1,
          parseNumber(getField(row, ['Daily_Demand', 'Avg_Daily_Demand', 'Demand_Per_Day']), 10)
        ),
        leadTimeDays: Math.max(
          1,
          Math.round(parseNumber(getField(row, ['Lead_Time', 'Lead_Time_Days']), 7))
        ),
        safetyStock: Math.max(
          0,
          Math.round(parseNumber(getField(row, ['Safety_Stock', 'Min_Stock']), 50))
        ),
        reorderPoint: Math.max(
          1,
          Math.round(parseNumber(getField(row, ['Reorder_Point', 'ROP', 'Reorder_Level']), 120))
        ),
        unitCost: Math.max(1, parseNumber(getField(row, ['Unit_Cost', 'Cost']), 50)),
      });
    }
    if (parsedInv.length > 0) {
      inventory = parsedInv;
    } else {
      warnings.push(`Found "${invSheetName}" sheet but could not parse valid inventory rows; kept existing inventory snapshot.`);
    }
  } else {
    warnings.push('No "Inventory" sheet detected in uploaded file; retaining built-in inventory snapshot for reorder alerts.');
  }

  return { orders, inventory, warnings };
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportFilteredOrdersCsv(orders: PurchaseOrder[], filename = 'chainpulse_filtered_orders.csv') {
  const headers = [
    'PO_ID',
    'Order_Date',
    'Month',
    'Season',
    'Supplier',
    'Category',
    'Product',
    'Warehouse',
    'Transport_Mode',
    'Ordered_Qty',
    'Received_Qty',
    'Defective_Units',
    'Order_Value',
    'Freight_Cost',
    'Promised_Date',
    'Actual_Date',
    'Delay_Days',
    'Delay_Reason',
    'On_Time',
    'In_Full',
    'OTIF',
  ];

  const rows = orders.map((o) => [
    o.poId,
    o.orderDate,
    o.monthLabel,
    o.season,
    `"${o.supplier.replace(/"/g, '""')}"`,
    `"${o.category.replace(/"/g, '""')}"`,
    `"${o.product.replace(/"/g, '""')}"`,
    `"${o.warehouse.replace(/"/g, '""')}"`,
    o.transportMode,
    o.orderedQty,
    o.receivedQty,
    o.defectiveUnits,
    o.orderValue.toFixed(2),
    o.freightCost.toFixed(2),
    o.promisedDate,
    o.actualDate,
    o.delayDays,
    `"${o.delayReason.replace(/"/g, '""')}"`,
    o.onTime ? 'Yes' : 'No',
    o.inFull ? 'Yes' : 'No',
    o.otif ? 'Yes' : 'No',
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), filename);
}

export function exportStoryBriefTxt(
  story: StoryNarrative,
  kpis: OverallKpis,
  alerts: ReorderAlertItem[],
  sourceName: string
) {
  const below = alerts.filter((a) => a.isBelowReorder);
  const lines = [
    'CHAINPULSE: SUPPLY CHAIN STORY DESK — EXECUTIVE BRIEF',
    `Source: ${sourceName} | Generated: ${new Date().toLocaleString()}`,
    '='.repeat(72),
    '',
    `HEADLINE: ${story.headline}`,
    '',
    '1. CONTEXT',
    story.context,
    '',
    'KEY PERFORMANCE INDICATORS',
    `- Purchase Orders: ${kpis.totalOrders.toLocaleString()}`,
    `- OTIF %: ${kpis.otifRate.toFixed(1)}% (On-Time: ${kpis.onTimeRate.toFixed(1)}% | In-Full: ${kpis.inFullRate.toFixed(1)}%)`,
    `- Defect Rate %: ${kpis.defectRate.toFixed(2)}% (${kpis.totalDefectiveUnits.toLocaleString()} / ${kpis.totalReceivedUnits.toLocaleString()} units)`,
    `- Order Value: ${formatCurrency(kpis.totalOrderValue)} | Freight Cost: ${formatCurrency(kpis.totalFreightCost)} (${kpis.freightPctOfValue.toFixed(1)}%)`,
    `- Items Below Reorder Point: ${below.length} (${kpis.belowSafetyCount} below safety stock)`,
    '',
    '2. INSIGHT',
    story.insight,
    '',
    '3. PRIORITIZED ACTIONS',
    ...story.actions.map(
      (a) =>
        `[${a.priority}] ${a.focusArea}\n    Action: ${a.action}\n    Expected Impact: ${a.expectedImpact}\n    Success KPI: ${a.successKpi} -> Target: ${a.targetValue}`
    ),
    '',
    'INVENTORY REORDER ALERTS (BELOW REORDER POINT)',
    ...(below.length === 0
      ? ['No inventory items currently below reorder point in this selection.']
      : below.map(
          (a) =>
            `- ${a.warehouse} | ${a.product} (${a.sku}): On Hand ${a.stockOnHand} vs ROP ${a.reorderPoint} (Shortfall ${a.shortfall}, Cover ${a.daysOfCover}d vs Lead ${a.leadTimeDays}d) [${a.severity}]`
        )),
  ];

  triggerDownload(
    new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' }),
    'chainpulse_story_brief.txt'
  );
}

export function downloadSampleWorkbook(orders: PurchaseOrder[], inventory: InventoryItem[]) {
  const poSheetData = orders.map((o) => ({
    PO_ID: o.poId,
    Order_Date: o.orderDate,
    Season: o.season,
    Supplier: o.supplier,
    Category: o.category,
    Product: o.product,
    Warehouse: o.warehouse,
    Transport_Mode: o.transportMode,
    Ordered_Qty: o.orderedQty,
    Received_Qty: o.receivedQty,
    Defective_Units: o.defectiveUnits,
    Unit_Cost: o.unitCost,
    Order_Value: o.orderValue,
    Freight_Cost: o.freightCost,
    Promised_Date: o.promisedDate,
    Actual_Date: o.actualDate,
    Delay_Days: o.delayDays,
    Delay_Reason: o.delayReason,
  }));

  const invSheetData = inventory.map((i) => ({
    SKU: i.sku,
    Product: i.product,
    Category: i.category,
    Warehouse: i.warehouse,
    Stock_On_Hand: i.stockOnHand,
    Daily_Demand: i.dailyDemand,
    Lead_Time_Days: i.leadTimeDays,
    Safety_Stock: i.safetyStock,
    Reorder_Point: i.reorderPoint,
    Unit_Cost: i.unitCost,
  }));

  const dictSheetData = [
    { Field: 'OTIF %', Definition: 'Orders delivered On Time (Actual_Date <= Promised_Date) AND In Full (Received_Qty >= Ordered_Qty) / All Orders * 100' },
    { Field: 'Defect Rate %', Definition: 'Defective_Units / Received_Qty * 100' },
    { Field: 'Reorder Alert', Definition: 'Triggered when Stock_On_Hand < Reorder_Point; Critical if Stock_On_Hand < Safety_Stock' },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(poSheetData), 'Purchase_Orders');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(invSheetData), 'Inventory');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dictSheetData), 'Data_Dictionary');
  XLSX.writeFile(wb, 'Supply_Chain_Dataset_Sample.xlsx');
}
