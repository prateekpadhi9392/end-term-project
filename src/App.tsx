import { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { X } from 'lucide-react';
import { ChartsSection } from './components/ChartsSection';
import { DataDictionaryModal } from './components/DataDictionaryModal';
import { FilterToolbar } from './components/FilterToolbar';
import { FollowUpModal } from './components/FollowUpModal';
import { KpiStrip } from './components/KpiStrip';
import { OrderExplorerSection } from './components/OrderExplorerSection';
import { ReorderAlertsSection } from './components/ReorderAlertsSection';
import { SavedViewsModal } from './components/SavedViewsModal';
import { SignInPage } from './components/SignInPage';
import { StoryPanel } from './components/StoryPanel';
import { TopBar } from './components/TopBar';
import { UploadModal } from './components/UploadModal';
import { WarehouseCategoryMatrix } from './components/WarehouseCategoryMatrix';
import { WhatIfSimulator } from './components/WhatIfSimulator';
import { getBuiltInInventory, getBuiltInPurchaseOrders } from './data/builtInDataset';
import {
  SavedStoryView,
  listSavedViews,
  removeSavedView,
  saveStoryView,
  signInWithGooglePopup,
  signOutUser,
  subscribeAuthState,
  syncUserProfile,
} from './firebase';
import {
  DatasetMetadata,
  FilterState,
  InventoryItem,
  PurchaseOrder,
  SupplierMetric,
} from './types/supplyChain';
import {
  computeBreakdown,
  computeDelayReasons,
  computeKpis,
  computeMonthlyTrends,
  computeReorderAlerts,
  computeSupplierMetrics,
  filterInventory,
  filterOrders,
  generateStoryNarrative,
} from './utils/analytics';
import {
  downloadSampleWorkbook,
  exportFilteredOrdersCsv,
  exportStoryBriefTxt,
  parseSupplyChainFile,
} from './utils/fileParser';

const INITIAL_FILTERS: FilterState = {
  supplier: 'All',
  warehouse: 'All',
  category: 'All',
  transportMode: 'All',
  month: 'All',
};

export default function App() {
  const [orders, setOrders] = useState<PurchaseOrder[]>(() => getBuiltInPurchaseOrders());
  const [inventory, setInventory] = useState<InventoryItem[]>(() => getBuiltInInventory());
  const [metadata, setMetadata] = useState<DatasetMetadata>(() => ({
    sourceName: 'Built-in Sample Dataset',
    isBuiltIn: true,
    loadedAt: new Date().toISOString(),
    poCount: 2000,
    inventoryCount: 36,
    warnings: [],
  }));

  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [dictionaryOpen, setDictionaryOpen] = useState(false);
  const [followUpSupplier, setFollowUpSupplier] = useState<SupplierMetric | null>(null);
  const [showWarnings, setShowWarnings] = useState(true);

  // Firebase Auth & Saved Views state
  const [user, setUser] = useState<User | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [savedViews, setSavedViews] = useState<SavedStoryView[]>([]);
  const [savedViewsLoading, setSavedViewsLoading] = useState(false);
  const [savedViewsModalOpen, setSavedViewsModalOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeAuthState((nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setSavedViews([]);
      return;
    }

    let cancelled = false;
    setSavedViewsLoading(true);

    (async () => {
      try {
        await syncUserProfile(user);
        const views = await listSavedViews(user.uid);
        if (!cancelled) {
          setSavedViews(views);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load user workspace:', err);
        }
      } finally {
        if (!cancelled) {
          setSavedViewsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const handleSignInGoogle = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    await signOutUser();
    setGuestMode(false);
    setSavedViewsModalOpen(false);
  };

  const filterOptions = useMemo(() => {
    const supplierSet = new Set<string>();
    const warehouseSet = new Set<string>();
    const categorySet = new Set<string>();
    const modeSet = new Set<string>();
    const monthMap = new Map<string, string>();

    for (const o of orders) {
      supplierSet.add(o.supplier);
      warehouseSet.add(o.warehouse);
      categorySet.add(o.category);
      modeSet.add(o.transportMode);
      monthMap.set(o.monthKey, o.monthLabel);
    }

    for (const inv of inventory) {
      warehouseSet.add(inv.warehouse);
      categorySet.add(inv.category);
    }

    const months = Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, label]) => ({ key, label }));

    return {
      suppliers: Array.from(supplierSet).sort(),
      warehouses: Array.from(warehouseSet).sort(),
      categories: Array.from(categorySet).sort(),
      modes: Array.from(modeSet).sort(),
      months,
    };
  }, [orders, inventory]);

  const filteredOrders = useMemo(() => filterOrders(orders, filters), [orders, filters]);
  const filteredInventory = useMemo(
    () => filterInventory(inventory, filters),
    [inventory, filters]
  );

  const reorderAlerts = useMemo(
    () => computeReorderAlerts(filteredInventory),
    [filteredInventory]
  );
  const kpis = useMemo(
    () => computeKpis(filteredOrders, reorderAlerts),
    [filteredOrders, reorderAlerts]
  );
  const monthlyTrends = useMemo(
    () => computeMonthlyTrends(filteredOrders),
    [filteredOrders]
  );
  const supplierMetrics = useMemo(
    () => computeSupplierMetrics(filteredOrders),
    [filteredOrders]
  );
  const modeMetrics = useMemo(
    () => computeBreakdown(filteredOrders, 'transportMode'),
    [filteredOrders]
  );
  const seasonMetrics = useMemo(
    () => computeBreakdown(filteredOrders, 'season'),
    [filteredOrders]
  );
  const delayReasons = useMemo(
    () => computeDelayReasons(filteredOrders),
    [filteredOrders]
  );

  const story = useMemo(
    () =>
      generateStoryNarrative({
        kpis,
        monthly: monthlyTrends,
        suppliers: supplierMetrics,
        modes: modeMetrics,
        seasons: seasonMetrics,
        delayReasons,
        alerts: reorderAlerts,
        filters,
      }),
    [kpis, monthlyTrends, supplierMetrics, modeMetrics, seasonMetrics, delayReasons, reorderAlerts, filters]
  );

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const handleFileUpload = async (file: File) => {
    const parsed = await parseSupplyChainFile(file);
    const nextInv = parsed.inventory ?? inventory;
    setOrders(parsed.orders);
    if (parsed.inventory) {
      setInventory(parsed.inventory);
    }
    setMetadata({
      sourceName: file.name,
      isBuiltIn: false,
      loadedAt: new Date().toISOString(),
      poCount: parsed.orders.length,
      inventoryCount: nextInv.length,
      warnings: parsed.warnings,
    });
    setFilters(INITIAL_FILTERS);
    setShowWarnings(true);
  };

  const handleRestoreBuiltIn = () => {
    const builtInOrders = getBuiltInPurchaseOrders();
    const builtInInv = getBuiltInInventory();
    setOrders(builtInOrders);
    setInventory(builtInInv);
    setMetadata({
      sourceName: 'Built-in Sample Dataset',
      isBuiltIn: true,
      loadedAt: new Date().toISOString(),
      poCount: builtInOrders.length,
      inventoryCount: builtInInv.length,
      warnings: [],
    });
    setFilters(INITIAL_FILTERS);
  };

  const handleOpenOrPromptSavedViews = async () => {
    if (!user) {
      await handleSignInGoogle();
      return;
    }
    setSavedViewsModalOpen(true);
  };

  const handleSaveCurrentView = async (title: string) => {
    if (!user) return;
    const saved = await saveStoryView(user.uid, {
      title,
      datasetName: metadata.sourceName,
      supplier: filters.supplier,
      warehouse: filters.warehouse,
      category: filters.category,
      transportMode: filters.transportMode,
      month: filters.month,
      headline: story.headline,
      otifRate: kpis.otifRate,
    });
    setSavedViews((prev) => [saved, ...prev]);
  };

  const handleDeleteSavedView = async (viewId: string) => {
    if (!user) return;
    await removeSavedView(user.uid, viewId);
    setSavedViews((prev) => prev.filter((v) => v.id !== viewId));
  };

  const handleApplySavedView = (view: SavedStoryView) => {
    setFilters({
      supplier: filterOptions.suppliers.includes(view.supplier) ? view.supplier : 'All',
      warehouse: filterOptions.warehouses.includes(view.warehouse) ? view.warehouse : 'All',
      category: filterOptions.categories.includes(view.category) ? view.category : 'All',
      transportMode: filterOptions.modes.includes(view.transportMode) ? view.transportMode : 'All',
      month: filterOptions.months.some((m) => m.key === view.month) ? view.month : 'All',
    });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 gap-4">
        <img
          src="/assets/aistudio/image_e141108a.png"
          alt="ChainPulse: Supply Chain Story Desk"
          referrerPolicy="no-referrer"
          className="h-16 w-auto object-contain mix-blend-multiply"
        />
        <p className="text-sm font-medium text-slate-500">Checking session...</p>
      </div>
    );
  }

  if (!user && !guestMode) {
    return (
      <SignInPage
        loading={authLoading}
        error={authError}
        onSignInGoogle={() => void handleSignInGoogle()}
        onContinueGuest={() => setGuestMode(true)}
        onDismissError={() => setAuthError(null)}
      />
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <div className="fixed inset-0 z-0 pointer-events-none bg-[#F8FAFC] no-print" aria-hidden="true">
        <img
          src="/src/assets/images/supply_chain_backdrop_1796972425726.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#F8FAFC]/75 via-[#F8FAFC]/55 to-[#F8FAFC]/85" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col">
        <TopBar
        metadata={metadata}
        filteredCount={filteredOrders.length}
        user={user}
        authReady={authReady}
        authLoading={authLoading}
        savedViewsCount={savedViews.length}
        onSignInGoogle={() => void handleSignInGoogle()}
        onSignOut={() => void handleSignOut()}
        onOpenSavedViews={() => setSavedViewsModalOpen(true)}
        onOpenUpload={() => setUploadModalOpen(true)}
        onOpenDictionary={() => setDictionaryOpen(true)}
        onExportCsv={() => exportFilteredOrdersCsv(filteredOrders)}
        onExportStory={() =>
          exportStoryBriefTxt(story, kpis, reorderAlerts, metadata.sourceName)
        }
        onDownloadSample={() => downloadSampleWorkbook(orders, inventory)}
      />

      <FilterToolbar
        filters={filters}
        onChangeFilter={handleFilterChange}
        onResetFilters={handleResetFilters}
        suppliers={filterOptions.suppliers}
        warehouses={filterOptions.warehouses}
        categories={filterOptions.categories}
        modes={filterOptions.modes}
        months={filterOptions.months}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-7">
        {authError && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs sm:text-sm text-[#DC2626]">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              aria-label="Dismiss authentication error"
              className="p-1 text-red-600 hover:text-red-900 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {showWarnings && metadata.warnings.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start justify-between gap-4 text-xs sm:text-sm text-amber-900">
            <div className="space-y-1">
              {metadata.warnings.map((w, idx) => (
                <p key={idx}>{w}</p>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowWarnings(false)}
              aria-label="Dismiss dataset notices"
              className="p-1 text-amber-700 hover:text-amber-900 rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <KpiStrip kpis={kpis} />

        <StoryPanel
          story={story}
          onOpenFollowUp={(supplier) => setFollowUpSupplier(supplier)}
          onSaveStoryView={() => void handleOpenOrPromptSavedViews()}
        />

        <ChartsSection
          monthly={monthlyTrends}
          suppliers={supplierMetrics}
          modes={modeMetrics}
          seasons={seasonMetrics}
          delayReasons={delayReasons}
          selectedSupplier={filters.supplier}
          onSelectSupplier={(sup) => handleFilterChange('supplier', sup)}
          selectedMonth={filters.month}
          onSelectMonth={(m) => handleFilterChange('month', m)}
        />

        <WarehouseCategoryMatrix
          orders={orders}
          selectedWarehouse={filters.warehouse}
          selectedCategory={filters.category}
          onSelectIntersection={(wh, cat) => {
            if (filters.warehouse === wh && filters.category === cat) {
              setFilters((prev) => ({ ...prev, warehouse: 'All', category: 'All' }));
            } else {
              setFilters((prev) => ({ ...prev, warehouse: wh, category: cat }));
            }
          }}
        />

        <WhatIfSimulator
          orders={filteredOrders}
          kpis={kpis}
          suppliers={supplierMetrics}
        />

        <ReorderAlertsSection alerts={reorderAlerts} />

        <OrderExplorerSection orders={filteredOrders} />
      </main>

      <footer className="bg-white border-t border-slate-200 mt-10 no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            ChainPulse: Supply Chain Story Desk · Context, Insight, Action
          </div>
          <div>
            OTIF % = (On-Time &amp; In-Full Orders / All Orders) × 100 · Defect Rate % = (Defective Units / Received Units) × 100
          </div>
        </div>
      </footer>
      </div>

      <UploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onFileSelected={handleFileUpload}
        onRestoreBuiltIn={handleRestoreBuiltIn}
        isBuiltIn={metadata.isBuiltIn}
      />

      <FollowUpModal
        supplier={followUpSupplier}
        onClose={() => setFollowUpSupplier(null)}
      />

      <SavedViewsModal
        isOpen={savedViewsModalOpen}
        onClose={() => setSavedViewsModalOpen(false)}
        savedViews={savedViews}
        loading={savedViewsLoading}
        currentFilters={filters}
        currentHeadline={story.headline}
        currentOtif={kpis.otifRate}
        datasetName={metadata.sourceName}
        onSaveCurrent={handleSaveCurrentView}
        onApplyView={handleApplySavedView}
        onDeleteView={handleDeleteSavedView}
      />

      <DataDictionaryModal
        isOpen={dictionaryOpen}
        onClose={() => setDictionaryOpen(false)}
        story={story}
        kpis={kpis}
        alerts={reorderAlerts}
      />
    </div>
  );
}
