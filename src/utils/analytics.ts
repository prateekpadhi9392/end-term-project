import {
  BreakdownMetric,
  DelayReasonMetric,
  FilterState,
  InventoryItem,
  ManagerActionItem,
  MonthlyMetric,
  OverallKpis,
  PurchaseOrder,
  ReorderAlertItem,
  StoryNarrative,
  SupplierMetric,
} from '../types/supplyChain';

export function filterOrders(orders: PurchaseOrder[], filters: FilterState): PurchaseOrder[] {
  return orders.filter((o) => {
    if (filters.supplier !== 'All' && o.supplier !== filters.supplier) return false;
    if (filters.warehouse !== 'All' && o.warehouse !== filters.warehouse) return false;
    if (filters.category !== 'All' && o.category !== filters.category) return false;
    if (filters.transportMode !== 'All' && o.transportMode !== filters.transportMode) return false;
    if (filters.month !== 'All' && o.monthKey !== filters.month) return false;
    return true;
  });
}

export function filterInventory(
  inventory: InventoryItem[],
  filters: FilterState
): InventoryItem[] {
  return inventory.filter((item) => {
    if (filters.warehouse !== 'All' && item.warehouse !== filters.warehouse) return false;
    if (filters.category !== 'All' && item.category !== filters.category) return false;
    return true;
  });
}

export function computeReorderAlerts(inventory: InventoryItem[]): ReorderAlertItem[] {
  return inventory
    .map((item) => {
      const isBelowReorder = item.stockOnHand < item.reorderPoint;
      const isBelowSafety = item.stockOnHand < item.safetyStock;
      const shortfall = Math.max(0, item.reorderPoint - item.stockOnHand);
      const daysOfCover =
        item.dailyDemand > 0 ? Math.round((item.stockOnHand / item.dailyDemand) * 10) / 10 : 99;
      const severity: 'Critical' | 'Reorder Due' | 'Healthy' = isBelowSafety
        ? 'Critical'
        : isBelowReorder
          ? 'Reorder Due'
          : 'Healthy';
      const stockRatioPct =
        item.reorderPoint > 0
          ? Math.min(180, Math.round((item.stockOnHand / item.reorderPoint) * 100))
          : 100;
      const recommendedOrderQty = isBelowReorder
        ? Math.max(shortfall + Math.round(item.dailyDemand * item.leadTimeDays * 0.5), 10)
        : 0;

      return {
        ...item,
        shortfall,
        daysOfCover,
        isBelowReorder,
        isBelowSafety,
        severity,
        stockRatioPct,
        recommendedOrderQty,
      };
    })
    .sort((a, b) => {
      const rank = { Critical: 0, 'Reorder Due': 1, Healthy: 2 };
      if (rank[a.severity] !== rank[b.severity]) return rank[a.severity] - rank[b.severity];
      return a.daysOfCover - b.daysOfCover;
    });
}

export function computeKpis(
  orders: PurchaseOrder[],
  alerts: ReorderAlertItem[]
): OverallKpis {
  const totalOrders = orders.length;
  let onTimeCount = 0;
  let inFullCount = 0;
  let otifCount = 0;
  let totalReceivedUnits = 0;
  let totalDefectiveUnits = 0;
  let totalOrderValue = 0;
  let totalFreightCost = 0;
  let delayDaysSum = 0;
  let lateOrderCount = 0;

  for (const o of orders) {
    if (o.onTime) onTimeCount++;
    if (o.inFull) inFullCount++;
    if (o.otif) otifCount++;
    totalReceivedUnits += o.receivedQty;
    totalDefectiveUnits += o.defectiveUnits;
    totalOrderValue += o.orderValue;
    totalFreightCost += o.freightCost;
    if (!o.onTime && o.delayDays > 0) {
      delayDaysSum += o.delayDays;
      lateOrderCount++;
    }
  }

  const onTimeRate = totalOrders > 0 ? (onTimeCount / totalOrders) * 100 : 0;
  const inFullRate = totalOrders > 0 ? (inFullCount / totalOrders) * 100 : 0;
  const otifRate = totalOrders > 0 ? (otifCount / totalOrders) * 100 : 0;
  const defectRate =
    totalReceivedUnits > 0 ? (totalDefectiveUnits / totalReceivedUnits) * 100 : 0;
  const freightPctOfValue =
    totalOrderValue > 0 ? (totalFreightCost / totalOrderValue) * 100 : 0;
  const avgDelayDaysLateOrders = lateOrderCount > 0 ? delayDaysSum / lateOrderCount : 0;

  return {
    totalOrders,
    onTimeCount,
    inFullCount,
    otifCount,
    onTimeRate,
    inFullRate,
    otifRate,
    totalReceivedUnits,
    totalDefectiveUnits,
    defectRate,
    totalOrderValue,
    totalFreightCost,
    freightPctOfValue,
    avgDelayDaysLateOrders,
    lateOrderCount,
    belowReorderCount: alerts.filter((a) => a.isBelowReorder).length,
    belowSafetyCount: alerts.filter((a) => a.isBelowSafety).length,
  };
}

export function computeMonthlyTrends(orders: PurchaseOrder[]): MonthlyMetric[] {
  const map = new Map<
    string,
    {
      monthKey: string;
      monthLabel: string;
      season: string;
      orders: number;
      onTime: number;
      inFull: number;
      otif: number;
      received: number;
      defective: number;
      orderValue: number;
      freightCost: number;
    }
  >();

  for (const o of orders) {
    let entry = map.get(o.monthKey);
    if (!entry) {
      entry = {
        monthKey: o.monthKey,
        monthLabel: o.monthLabel,
        season: o.season,
        orders: 0,
        onTime: 0,
        inFull: 0,
        otif: 0,
        received: 0,
        defective: 0,
        orderValue: 0,
        freightCost: 0,
      };
      map.set(o.monthKey, entry);
    }
    entry.orders++;
    if (o.onTime) entry.onTime++;
    if (o.inFull) entry.inFull++;
    if (o.otif) entry.otif++;
    entry.received += o.receivedQty;
    entry.defective += o.defectiveUnits;
    entry.orderValue += o.orderValue;
    entry.freightCost += o.freightCost;
  }

  return Array.from(map.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((e) => ({
      monthKey: e.monthKey,
      monthLabel: e.monthLabel,
      season: e.season,
      orders: e.orders,
      onTimeCount: e.onTime,
      inFullCount: e.inFull,
      otifCount: e.otif,
      receivedUnits: e.received,
      defectiveUnits: e.defective,
      onTimeRate: e.orders > 0 ? (e.onTime / e.orders) * 100 : 0,
      inFullRate: e.orders > 0 ? (e.inFull / e.orders) * 100 : 0,
      otifRate: e.orders > 0 ? (e.otif / e.orders) * 100 : 0,
      defectRate: e.received > 0 ? (e.defective / e.received) * 100 : 0,
      orderValue: e.orderValue,
      freightCost: e.freightCost,
    }));
}

export function computeSupplierMetrics(orders: PurchaseOrder[]): SupplierMetric[] {
  const map = new Map<
    string,
    {
      orders: number;
      onTime: number;
      inFull: number;
      otif: number;
      received: number;
      defective: number;
      orderValue: number;
      freightCost: number;
      delaySum: number;
      lateCount: number;
      reasonCounts: Map<string, number>;
    }
  >();

  for (const o of orders) {
    let entry = map.get(o.supplier);
    if (!entry) {
      entry = {
        orders: 0,
        onTime: 0,
        inFull: 0,
        otif: 0,
        received: 0,
        defective: 0,
        orderValue: 0,
        freightCost: 0,
        delaySum: 0,
        lateCount: 0,
        reasonCounts: new Map(),
      };
      map.set(o.supplier, entry);
    }
    entry.orders++;
    if (o.onTime) entry.onTime++;
    if (o.inFull) entry.inFull++;
    if (o.otif) entry.otif++;
    entry.received += o.receivedQty;
    entry.defective += o.defectiveUnits;
    entry.orderValue += o.orderValue;
    entry.freightCost += o.freightCost;
    if (!o.onTime && o.delayDays > 0) {
      entry.delaySum += o.delayDays;
      entry.lateCount++;
      const reason = o.delayReason && o.delayReason !== 'None' ? o.delayReason : 'Unspecified';
      entry.reasonCounts.set(reason, (entry.reasonCounts.get(reason) || 0) + 1);
    }
  }

  return Array.from(map.entries())
    .map(([supplier, e]) => {
      let topReason = 'None';
      let topCount = 0;
      for (const [r, c] of e.reasonCounts.entries()) {
        if (c > topCount) {
          topCount = c;
          topReason = r;
        }
      }
      return {
        supplier,
        orders: e.orders,
        otifCount: e.otif,
        receivedUnits: e.received,
        defectiveUnits: e.defective,
        onTimeRate: e.orders > 0 ? (e.onTime / e.orders) * 100 : 0,
        inFullRate: e.orders > 0 ? (e.inFull / e.orders) * 100 : 0,
        otifRate: e.orders > 0 ? (e.otif / e.orders) * 100 : 0,
        defectRate: e.received > 0 ? (e.defective / e.received) * 100 : 0,
        orderValue: e.orderValue,
        freightCost: e.freightCost,
        avgDelayDays: e.lateCount > 0 ? e.delaySum / e.lateCount : 0,
        topDelayReason: topReason,
      };
    })
    .sort((a, b) => a.otifRate - b.otifRate);
}

export function computeBreakdown(
  orders: PurchaseOrder[],
  by: 'transportMode' | 'season'
): BreakdownMetric[] {
  const map = new Map<
    string,
    {
      orders: number;
      onTime: number;
      otif: number;
      received: number;
      defective: number;
      orderValue: number;
      freightCost: number;
    }
  >();

  for (const o of orders) {
    const key = by === 'transportMode' ? o.transportMode : o.season;
    let entry = map.get(key);
    if (!entry) {
      entry = {
        orders: 0,
        onTime: 0,
        otif: 0,
        received: 0,
        defective: 0,
        orderValue: 0,
        freightCost: 0,
      };
      map.set(key, entry);
    }
    entry.orders++;
    if (o.onTime) entry.onTime++;
    if (o.otif) entry.otif++;
    entry.received += o.receivedQty;
    entry.defective += o.defectiveUnits;
    entry.orderValue += o.orderValue;
    entry.freightCost += o.freightCost;
  }

  return Array.from(map.entries())
    .map(([label, e]) => ({
      label,
      orders: e.orders,
      otifCount: e.otif,
      otifRate: e.orders > 0 ? (e.otif / e.orders) * 100 : 0,
      onTimeRate: e.orders > 0 ? (e.onTime / e.orders) * 100 : 0,
      defectRate: e.received > 0 ? (e.defective / e.received) * 100 : 0,
      orderValue: e.orderValue,
      freightCost: e.freightCost,
      avgFreightPerOrder: e.orders > 0 ? e.freightCost / e.orders : 0,
      freightPctOfValue: e.orderValue > 0 ? (e.freightCost / e.orderValue) * 100 : 0,
    }))
    .sort((a, b) => b.orders - a.orders);
}

export function computeDelayReasons(orders: PurchaseOrder[]): DelayReasonMetric[] {
  const lateOrders = orders.filter((o) => !o.onTime || (o.delayReason && o.delayReason !== 'None'));
  const map = new Map<
    string,
    { count: number; delaySum: number; freightCost: number }
  >();

  for (const o of lateOrders) {
    const reason = o.delayReason && o.delayReason !== 'None' ? o.delayReason : 'Unspecified Delay';
    let entry = map.get(reason);
    if (!entry) {
      entry = { count: 0, delaySum: 0, freightCost: 0 };
      map.set(reason, entry);
    }
    entry.count++;
    entry.delaySum += Math.max(1, o.delayDays);
    entry.freightCost += o.freightCost;
  }

  const totalLate = lateOrders.length;
  const sorted = Array.from(map.entries())
    .map(([reason, e]) => ({
      reason,
      count: e.count,
      sharePct: totalLate > 0 ? (e.count / totalLate) * 100 : 0,
      avgDelayDays: e.count > 0 ? e.delaySum / e.count : 0,
      freightCost: e.freightCost,
    }))
    .sort((a, b) => b.count - a.count);

  let cumulative = 0;
  return sorted.map((item) => {
    cumulative += item.sharePct;
    return {
      ...item,
      cumulativePct: Math.min(100, cumulative),
    };
  });
}

export function formatCurrency(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  return `$${val.toFixed(0)}`;
}

export function generateStoryNarrative(params: {
  kpis: OverallKpis;
  monthly: MonthlyMetric[];
  suppliers: SupplierMetric[];
  modes: BreakdownMetric[];
  seasons: BreakdownMetric[];
  delayReasons: DelayReasonMetric[];
  alerts: ReorderAlertItem[];
  filters: FilterState;
}): StoryNarrative {
  const { kpis, monthly, suppliers, modes, seasons, delayReasons, alerts, filters } = params;

  if (kpis.totalOrders === 0) {
    return {
      headline: 'No purchase orders match the current filter selection.',
      context:
        'Your current filter combination returned zero purchase orders. Reset one or more filters to restore operational visibility across suppliers, routes, and warehouses.',
      insight:
        'Without active order history in this slice, OTIF, defect rate, and delay attribution cannot be benchmarked.',
      actionSummary:
        'Reset filters or widen the transport mode or month window to evaluate supplier and inventory risk.',
      actions: [],
      topRiskSupplier: null,
    };
  }

  const worstDeliverySupplier = suppliers[0] || null;
  const worstQualitySupplier =
    [...suppliers].sort((a, b) => b.defectRate - a.defectRate)[0] || null;
  const worstMonth =
    [...monthly].sort((a, b) => a.otifRate - b.otifRate)[0] || null;
  const bestMonth =
    [...monthly].sort((a, b) => b.otifRate - a.otifRate)[0] || null;
  const topDelay = delayReasons[0] || null;
  const costliestMode =
    [...modes].sort((a, b) => b.freightPctOfValue - a.freightPctOfValue)[0] || null;
  const riskiestMode = [...modes].sort((a, b) => a.otifRate - b.otifRate)[0] || null;
  const worstSeason = [...seasons].sort((a, b) => a.otifRate - b.otifRate)[0] || null;
  const belowReorder = alerts.filter((a) => a.isBelowReorder);
  const topAlert = belowReorder[0] || null;

  const activeScopeParts: string[] = [];
  if (filters.supplier !== 'All') activeScopeParts.push(filters.supplier);
  if (filters.warehouse !== 'All') activeScopeParts.push(filters.warehouse);
  if (filters.category !== 'All') activeScopeParts.push(filters.category);
  if (filters.transportMode !== 'All') activeScopeParts.push(`${filters.transportMode} freight`);
  if (filters.month !== 'All' && monthly[0]) activeScopeParts.push(monthly[0].monthLabel);

  const scopeDesc =
    activeScopeParts.length > 0 ? activeScopeParts.join(' · ') : 'all suppliers, hubs, and modes';

  // Dynamic Headline
  let headline = `OTIF sits at ${kpis.otifRate.toFixed(1)}% across ${kpis.totalOrders.toLocaleString()} orders`;
  if (worstDeliverySupplier && worstDeliverySupplier.otifRate < 75) {
    headline = `${worstDeliverySupplier.supplier} (${worstDeliverySupplier.otifRate.toFixed(1)}% OTIF) and ${belowReorder.length} low-stock SKUs put delivery continuity at risk`;
  } else if (belowReorder.length > 0) {
    headline = `OTIF is ${kpis.otifRate.toFixed(1)}%, with ${belowReorder.length} warehouse items below reorder point`;
  }

  // Context
  const periodRange =
    monthly.length > 1
      ? `${monthly[0].monthLabel} to ${monthly[monthly.length - 1].monthLabel}`
      : monthly[0]?.monthLabel || 'the selected period';

  const context = `Across ${kpis.totalOrders.toLocaleString()} purchase orders (${periodRange}) covering ${scopeDesc}, total spend reached ${formatCurrency(kpis.totalOrderValue)} with ${formatCurrency(kpis.totalFreightCost)} (${kpis.freightPctOfValue.toFixed(1)}% of order value) spent on freight. Overall On-Time delivery is ${kpis.onTimeRate.toFixed(1)}%, In-Full completion is ${kpis.inFullRate.toFixed(1)}%, composite OTIF is ${kpis.otifRate.toFixed(1)}%, and the defect rate stands at ${kpis.defectRate.toFixed(2)}% (${kpis.totalDefectiveUnits.toLocaleString()} defective units).`;

  // Insight (phrased as observed associations rather than unproven causes)
  const insightParts: string[] = [];
  if (worstDeliverySupplier && worstQualitySupplier) {
    if (worstDeliverySupplier.supplier === worstQualitySupplier.supplier) {
      insightParts.push(
        `${worstDeliverySupplier.supplier} records the lowest delivery rate (${worstDeliverySupplier.otifRate.toFixed(1)}% OTIF) alongside the highest defect rate (${worstQualitySupplier.defectRate.toFixed(2)}%), most frequently co-occurring with ${worstDeliverySupplier.topDelayReason}.`
      );
    } else {
      insightParts.push(
        `${worstDeliverySupplier.supplier} records the lowest OTIF (${worstDeliverySupplier.otifRate.toFixed(1)}%), whereas ${worstQualitySupplier.supplier} is associated with the highest defect rate (${worstQualitySupplier.defectRate.toFixed(2)}%).`
      );
    }
  }
  if (worstMonth && bestMonth && monthly.length > 1) {
    insightParts.push(
      `Monthly OTIF reaches its lowest point in ${worstMonth.monthLabel} (${worstMonth.otifRate.toFixed(1)}% vs ${bestMonth.otifRate.toFixed(1)}% in ${bestMonth.monthLabel}), coinciding with the ${worstSeason ? worstSeason.label : worstMonth.season} window.`
    );
  }
  if (topDelay && riskiestMode && costliestMode) {
    insightParts.push(
      `${topDelay.reason} appears on ${topDelay.sharePct.toFixed(1)}% of late shipments (averaging ${topDelay.avgDelayDays.toFixed(1)} days late). Across modes, lower OTIF is observed on ${riskiestMode.label} (${riskiestMode.otifRate.toFixed(1)}%), while ${costliestMode.label} shows the highest freight-to-value ratio (${costliestMode.freightPctOfValue.toFixed(1)}%).`
    );
  }
  if (belowReorder.length > 0 && topAlert) {
    insightParts.push(
      `In inventory, ${belowReorder.length} SKU-warehouse pairs sit below reorder point (${kpis.belowSafetyCount} below safety stock), led by ${topAlert.product} at ${topAlert.warehouse} (${topAlert.daysOfCover} days of cover vs ${topAlert.leadTimeDays}-day lead time).`
    );
  }

  const insight = insightParts.join(' ');

  // Top 3 Actions
  const actions: ManagerActionItem[] = [];

  if (worstDeliverySupplier) {
    const targetOtif = Math.min(92, Math.max(82, Math.round(worstDeliverySupplier.otifRate + 12)));
    actions.push({
      priority: 1,
      focusArea: `Supplier SLA · ${worstDeliverySupplier.supplier}`,
      action: `Review ${worstDeliverySupplier.topDelayReason} bottlenecks with ${worstDeliverySupplier.supplier}, enforce pre-shipment quality checks, and prepare a 20% volume shift to higher-OTIF suppliers if targets are missed for two consecutive cycles.`,
      expectedImpact: `Targets improving supplier OTIF from ${worstDeliverySupplier.otifRate.toFixed(1)}% and reducing defect exposure (${worstDeliverySupplier.defectRate.toFixed(2)}%).`,
      successKpi: 'Supplier OTIF % & Defect Rate %',
      targetValue: `OTIF >= ${targetOtif}% · Defects <= 1.5%`,
    });
  }

  if (topAlert) {
    actions.push({
      priority: 2,
      focusArea: `Inventory Replenishment · ${topAlert.warehouse}`,
      action: `Issue replenishment POs for the ${belowReorder.length} below-ROP items, prioritizing ${topAlert.recommendedOrderQty.toLocaleString()} units of ${topAlert.product} at ${topAlert.warehouse} (${topAlert.daysOfCover}d cover vs ${topAlert.leadTimeDays}d lead).`,
      expectedImpact: `Addresses stockout exposure across ${kpis.belowSafetyCount} safety-stock breaches.`,
      successKpi: 'Items Below Reorder Point',
      targetValue: '0 Critical Stockouts · <= 2 Below ROP',
    });
  } else {
    actions.push({
      priority: 2,
      focusArea: 'Safety Stock Buffer Review',
      action: `Maintain weekly cycle counts across active warehouses and review seasonal safety buffers ahead of ${worstSeason?.label || 'Peak Q4'} demand surges.`,
      expectedImpact: 'Supports inventory continuity during seasonal lead-time variability.',
      successKpi: 'In-Full Rate %',
      targetValue: 'In-Full >= 94%',
    });
  }

  if (riskiestMode && topDelay) {
    const targetModeOtif = Math.min(92, Math.round(riskiestMode.otifRate + 10));
    actions.push({
      priority: 3,
      focusArea: `Route & Mode Mix · ${riskiestMode.label} / ${topDelay.reason}`,
      action: `Pre-clear customs documentation 72h prior and evaluate Rail or selective Air consolidations for urgent ${riskiestMode.label} lanes during ${worstSeason?.label || 'peak'} months.`,
      expectedImpact: `Targets shorter late-delivery spans (currently ${kpis.avgDelayDaysLateOrders.toFixed(1)}d avg) while keeping freight under 7.5% of value.`,
      successKpi: 'Route OTIF % & Freight-to-Value %',
      targetValue: `${riskiestMode.label} OTIF >= ${targetModeOtif}% · Freight <= 7.5%`,
    });
  }

  const actionSummary = actions
    .map((a) => `${a.priority}. ${a.focusArea}: ${a.action}`)
    .join(' ');

  return {
    headline,
    context,
    insight,
    actionSummary,
    actions,
    topRiskSupplier: worstDeliverySupplier,
  };
}
