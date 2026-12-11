import { InventoryItem, PurchaseOrder } from '../types/supplyChain';

// Deterministic PRNG (Mulberry32) so built-in 2,000 PO dataset is 100% reproducible
function createRng(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MONTHS = [
  { key: '2025-10', label: 'Oct 2025', days: 31, season: 'Peak Q4' as const, delayFactor: 1.25 },
  { key: '2025-11', label: 'Nov 2025', days: 30, season: 'Peak Q4' as const, delayFactor: 1.38 },
  { key: '2025-12', label: 'Dec 2025', days: 31, season: 'Peak Q4' as const, delayFactor: 1.32 },
  { key: '2026-01', label: 'Jan 2026', days: 31, season: 'Winter' as const, delayFactor: 0.92 },
  { key: '2026-02', label: 'Feb 2026', days: 28, season: 'Winter' as const, delayFactor: 0.85 },
  { key: '2026-03', label: 'Mar 2026', days: 31, season: 'Spring' as const, delayFactor: 0.88 },
  { key: '2026-04', label: 'Apr 2026', days: 30, season: 'Spring' as const, delayFactor: 0.90 },
  { key: '2026-05', label: 'May 2026', days: 31, season: 'Spring' as const, delayFactor: 0.96 },
  { key: '2026-06', label: 'Jun 2026', days: 30, season: 'Monsoon' as const, delayFactor: 1.18 },
  { key: '2026-07', label: 'Jul 2026', days: 31, season: 'Monsoon' as const, delayFactor: 1.44 },
  { key: '2026-08', label: 'Aug 2026', days: 31, season: 'Monsoon' as const, delayFactor: 1.40 },
  { key: '2026-09', label: 'Sep 2026', days: 30, season: 'Peak Q4' as const, delayFactor: 1.10 },
];

interface SupplierProfile {
  name: string;
  baseLateProb: number;
  baseShortProb: number;
  baseDefectRate: number;
  primaryDelay: string;
  secondaryDelay: string;
}

const SUPPLIERS: SupplierProfile[] = [
  {
    name: 'Meridian Metals',
    baseLateProb: 0.34,
    baseShortProb: 0.19,
    baseDefectRate: 0.044,
    primaryDelay: 'Raw Material Shortage',
    secondaryDelay: 'Quality Rework',
  },
  {
    name: 'Orion Polymers',
    baseLateProb: 0.29,
    baseShortProb: 0.16,
    baseDefectRate: 0.036,
    primaryDelay: 'Customs Hold',
    secondaryDelay: 'Carrier Delay',
  },
  {
    name: 'Vanguard Logistics',
    baseLateProb: 0.23,
    baseShortProb: 0.11,
    baseDefectRate: 0.021,
    primaryDelay: 'Carrier Delay',
    secondaryDelay: 'Weather Disruption',
  },
  {
    name: 'Kestrel Packaging',
    baseLateProb: 0.17,
    baseShortProb: 0.10,
    baseDefectRate: 0.018,
    primaryDelay: 'Weather Disruption',
    secondaryDelay: 'Carrier Delay',
  },
  {
    name: 'Zenith Components',
    baseLateProb: 0.12,
    baseShortProb: 0.06,
    baseDefectRate: 0.014,
    primaryDelay: 'Customs Hold',
    secondaryDelay: 'Quality Rework',
  },
  {
    name: 'Apex Precision',
    baseLateProb: 0.08,
    baseShortProb: 0.04,
    baseDefectRate: 0.008,
    primaryDelay: 'Carrier Delay',
    secondaryDelay: 'Customs Hold',
  },
];

const PRODUCTS = [
  { sku: 'EL-104', product: 'Servo Controller X2', category: 'Electronics', unitCost: 145 },
  { sku: 'EL-209', product: 'Optical Proximity Sensor', category: 'Electronics', unitCost: 68 },
  { sku: 'MP-312', product: 'CNC Aluminum Housing', category: 'Mechanical Parts', unitCost: 92 },
  { sku: 'MP-418', product: 'Hydraulic Valve Assembly', category: 'Mechanical Parts', unitCost: 185 },
  { sku: 'MP-505', product: 'Stainless Drive Shaft', category: 'Mechanical Parts', unitCost: 112 },
  { sku: 'RM-601', product: 'Cold-Rolled Steel Coil', category: 'Raw Materials', unitCost: 76 },
  { sku: 'RM-715', product: 'HDPE Resin Pellets (25kg)', category: 'Raw Materials', unitCost: 54 },
  { sku: 'PK-802', product: 'Corrugated Export Crate', category: 'Packaging', unitCost: 18 },
  { sku: 'PK-910', product: 'Anti-Static Barrier Film', category: 'Packaging', unitCost: 26 },
];

const WAREHOUSES = [
  'Mumbai Port DC',
  'Delhi NCR Hub',
  'Chennai South DC',
  'Bengaluru Tech Hub',
];

const MODES = [
  { mode: 'Road', weight: 0.44, freightPct: 0.062, lateMod: 1.05, leadDays: 7 },
  { mode: 'Sea', weight: 0.24, freightPct: 0.041, lateMod: 1.32, leadDays: 18 },
  { mode: 'Rail', weight: 0.18, freightPct: 0.049, lateMod: 0.92, leadDays: 10 },
  { mode: 'Air', weight: 0.14, freightPct: 0.138, lateMod: 0.58, leadDays: 3 },
];

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function pickWeightedMode(rng: () => number) {
  const r = rng();
  let acc = 0;
  for (const m of MODES) {
    acc += m.weight;
    if (r <= acc) return m;
  }
  return MODES[0];
}

export function getBuiltInPurchaseOrders(): PurchaseOrder[] {
  const rng = createRng(20251001);
  const orders: PurchaseOrder[] = [];

  for (let i = 0; i < 2000; i++) {
    // Distribute 2,000 orders across 12 months with slight peak in Oct-Dec and Jul-Aug
    const monthIdx = Math.min(11, Math.floor((i / 2000) * 12));
    const mInfo = MONTHS[monthIdx];
    const day = 1 + Math.floor(rng() * mInfo.days);
    const orderDate = `${mInfo.key}-${String(day).padStart(2, '0')}`;

    const supplier = SUPPLIERS[Math.floor(rng() * SUPPLIERS.length)];
    const prod = PRODUCTS[Math.floor(rng() * PRODUCTS.length)];
    const warehouse = WAREHOUSES[Math.floor(rng() * WAREHOUSES.length)];
    const modeInfo = pickWeightedMode(rng);

    const orderedQty = 40 + Math.floor(rng() * 260);
    const unitCost = Math.round(prod.unitCost * (0.94 + rng() * 0.12) * 100) / 100;
    const orderValue = Math.round(orderedQty * unitCost * 100) / 100;

    const promisedLead = modeInfo.leadDays + Math.floor(rng() * 5);
    const promisedDate = addDays(orderDate, promisedLead);

    // Determine delay probability
    let lateProb = supplier.baseLateProb * mInfo.delayFactor * modeInfo.lateMod;
    if (warehouse === 'Mumbai Port DC' && modeInfo.mode === 'Sea') lateProb *= 1.18;
    if (mInfo.season === 'Monsoon' && modeInfo.mode === 'Road') lateProb *= 1.25;
    lateProb = Math.min(0.75, lateProb);

    const isLate = rng() < lateProb;
    const delayDays = isLate ? 1 + Math.floor(Math.pow(rng(), 1.3) * 11) : 0;
    const actualDate = addDays(promisedDate, delayDays);

    let delayReason = 'None';
    if (isLate) {
      if (mInfo.season === 'Monsoon' && modeInfo.mode === 'Road' && rng() < 0.55) {
        delayReason = 'Weather Disruption';
      } else if (modeInfo.mode === 'Sea' && rng() < 0.45) {
        delayReason = 'Customs Hold';
      } else {
        delayReason = rng() < 0.65 ? supplier.primaryDelay : supplier.secondaryDelay;
      }
    }

    // In-full calculation
    const shortProb = supplier.baseShortProb * (isLate ? 1.35 : 0.7);
    const isShort = rng() < shortProb;
    const fillRatio = isShort ? 0.72 + rng() * 0.24 : 1;
    const receivedQty = Math.max(1, Math.round(orderedQty * fillRatio));

    // Defects calculation
    const defectRateExpected =
      supplier.baseDefectRate * (isLate ? 1.35 : 0.85) * (0.7 + rng() * 0.8);
    const defectiveUnits = Math.min(
      receivedQty,
      Math.max(0, Math.round(receivedQty * defectRateExpected))
    );

    // Freight cost (with expedite / delay surcharge on late orders or air freight)
    const surcharge = isLate ? 1.12 + rng() * 0.16 : 0.94 + rng() * 0.12;
    const freightCost = Math.round(orderValue * modeInfo.freightPct * surcharge * 100) / 100;

    const onTime = delayDays <= 0;
    const inFull = receivedQty >= orderedQty;
    const otif = onTime && inFull;

    orders.push({
      poId: `PO-${String(10001 + i)}`,
      orderDate,
      monthKey: mInfo.key,
      monthLabel: mInfo.label,
      season: mInfo.season,
      supplier: supplier.name,
      category: prod.category,
      product: prod.product,
      warehouse,
      transportMode: modeInfo.mode,
      orderedQty,
      receivedQty,
      defectiveUnits,
      unitCost,
      orderValue,
      freightCost,
      promisedDate,
      actualDate,
      delayDays,
      delayReason,
      onTime,
      inFull,
      otif,
    });
  }

  return orders;
}

export function getBuiltInInventory(): InventoryItem[] {
  const rng = createRng(20260915);
  const items: InventoryItem[] = [];

  // Hand-crafted stock multipliers so specific high-impact SKUs sit below Reorder Point and Safety Stock
  const criticalCombos = new Set([
    'Mumbai Port DC|Servo Controller X2',
    'Mumbai Port DC|Cold-Rolled Steel Coil',
    'Delhi NCR Hub|Hydraulic Valve Assembly',
    'Delhi NCR Hub|HDPE Resin Pellets (25kg)',
    'Chennai South DC|CNC Aluminum Housing',
    'Chennai South DC|Optical Proximity Sensor',
    'Bengaluru Tech Hub|Servo Controller X2',
    'Bengaluru Tech Hub|Stainless Drive Shaft',
    'Mumbai Port DC|Anti-Static Barrier Film',
    'Delhi NCR Hub|Corrugated Export Crate',
  ]);

  const ultraCriticalCombos = new Set([
    'Mumbai Port DC|Cold-Rolled Steel Coil',
    'Delhi NCR Hub|Hydraulic Valve Assembly',
    'Bengaluru Tech Hub|Servo Controller X2',
    'Chennai South DC|Optical Proximity Sensor',
  ]);

  for (const warehouse of WAREHOUSES) {
    for (const prod of PRODUCTS) {
      const key = `${warehouse}|${prod.product}`;
      const dailyDemand = 14 + Math.floor(rng() * 34);
      const leadTimeDays = 8 + Math.floor(rng() * 11);
      const safetyStock = Math.round(dailyDemand * (3.5 + rng() * 2.5));
      const reorderPoint = Math.round(dailyDemand * leadTimeDays + safetyStock);

      let stockOnHand: number;
      if (ultraCriticalCombos.has(key)) {
        stockOnHand = Math.max(12, Math.round(safetyStock * (0.45 + rng() * 0.4)));
      } else if (criticalCombos.has(key)) {
        stockOnHand = Math.round(
          safetyStock + (reorderPoint - safetyStock) * (0.25 + rng() * 0.5)
        );
      } else {
        stockOnHand = Math.round(reorderPoint * (1.15 + rng() * 0.95));
      }

      items.push({
        sku: `${prod.sku}-${warehouse.slice(0, 3).toUpperCase()}`,
        product: prod.product,
        category: prod.category,
        warehouse,
        stockOnHand,
        dailyDemand,
        leadTimeDays,
        safetyStock,
        reorderPoint,
        unitCost: prod.unitCost,
      });
    }
  }

  return items;
}
