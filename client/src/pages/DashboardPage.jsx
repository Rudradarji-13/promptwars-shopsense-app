import React, { useState, useMemo, useContext } from 'react';
import { useInventory } from '../hooks/useInventory.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { Dashboard } from '../components/Dashboard.jsx';
import { InventoryTable } from '../components/InventoryTable.jsx';
import { ItemForm } from '../components/ItemForm.jsx';
import { CsvUpload } from '../components/CsvUpload.jsx';
import { PromoGenerator } from '../components/PromoGenerator.jsx';
import { ReorderSuggestions } from '../components/ReorderSuggestions.jsx';
import { ToastContext } from '../App.jsx';
import { TRIAGE_STATUS, CATEGORIES } from '../constants.js';

/**
 * Clean, calm small-business inventory dashboard for ShopSense.
 * Follows the top-header single-view layout (no sidebar, max-width ~1280px).
 */
export function DashboardPage() {
  const {
    items,
    summary,
    error,
    addItem,
    updateItem,
    deleteItem,
    uploadCsv,
    loadDemo,
    clearAll,
  } = useInventory();

  const { addToast } = useContext(ToastContext);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 250);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('');

  // Sorting State
  const [sortField, setSortField] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc');

  // Modals
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [showCsvUpload, setShowCsvUpload] = useState(false);
  const [promoTargetItems, setPromoTargetItems] = useState(null);

  // Sorting handler
  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    setShowItemForm(true);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setShowItemForm(true);
  };

  const handleDelete = async (id) => {
    const item = items.find((i) => i.id === id);
    const itemName = item ? item.name : 'Item';
    if (window.confirm(`Delete "${itemName}" from inventory?`)) {
      try {
        await deleteItem(id);
        addToast(`Removed "${itemName}"`, 'info');
      } catch (err) {
        addToast(err.message || 'Failed to delete item', 'error');
      }
    }
  };

  const handleItemSubmit = async (itemData) => {
    try {
      if (editingItem) {
        await updateItem(editingItem.id, itemData);
        addToast(`Updated "${itemData.name}"`, 'success');
      } else {
        await addItem(itemData);
        addToast(`Added "${itemData.name}"`, 'success');
      }
      setShowItemForm(false);
      setEditingItem(null);
    } catch (err) {
      addToast(err.message || 'Operation failed', 'error');
      throw err;
    }
  };

  const handleLoadDemo = async () => {
    try {
      const res = await loadDemo();
      addToast(res.message || 'Loaded 18 demo items', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to load demo data', 'error');
    }
  };

  const handleClearAll = async () => {
    if (window.confirm('Clear all inventory items? This cannot be undone.')) {
      try {
        await clearAll();
        addToast('Inventory cleared', 'info');
      } catch (err) {
        addToast(err.message || 'Failed to clear inventory', 'error');
      }
    }
  };

  const handleCreatePromo = (item) => {
    setPromoTargetItems([item]);
  };

  const handleCreateBatchPromo = () => {
    const atRiskItems = items.filter(
      (item) =>
        (item.triageStatus || item.triage?.status) &&
        (item.triageStatus || item.triage?.status) !== TRIAGE_STATUS.HEALTHY
    );
    if (atRiskItems.length === 0) {
      addToast('No items currently at risk for promotions', 'info');
      return;
    }
    setPromoTargetItems(atRiskItems.slice(0, 10));
  };

  // Filtered & Sorted items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (debouncedSearch.trim()) {
        const query = debouncedSearch.toLowerCase().trim();
        const matchesName = item.name.toLowerCase().includes(query);
        const matchesCat = item.category?.toLowerCase().includes(query);
        if (!matchesName && !matchesCat) return false;
      }

      if (selectedStatus) {
        const currentStatus = item.triageStatus || item.triage?.status || TRIAGE_STATUS.HEALTHY;
        if (currentStatus !== selectedStatus) return false;
      }

      if (selectedCategory) {
        if (item.category !== selectedCategory) return false;
      }

      return true;
    });
  }, [items, debouncedSearch, selectedStatus, selectedCategory]);

  const sortedItems = useMemo(() => {
    const sorted = [...filteredItems];
    sorted.sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];

      if (sortField === 'triageStatus') {
        const priorityOrder = {
          [TRIAGE_STATUS.EXPIRED]: 1,
          [TRIAGE_STATUS.EXPIRING_SOON]: 2,
          [TRIAGE_STATUS.STOCKOUT_RISK]: 3,
          [TRIAGE_STATUS.DEAD_STOCK]: 4,
          [TRIAGE_STATUS.HEALTHY]: 5,
        };
        valA = priorityOrder[a.triageStatus || a.triage?.status] || 99;
        valB = priorityOrder[b.triageStatus || b.triage?.status] || 99;
      }

      if (valA === valB) return 0;
      if (valA == null) return 1;
      if (valB == null) return -1;

      if (typeof valA === 'string') {
        return sortDirection === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }

      return sortDirection === 'asc' ? valA - valB : valB - valA;
    });
    return sorted;
  }, [filteredItems, sortField, sortDirection]);

  const stockoutRiskItems = useMemo(() => {
    return items.filter(
      (item) => (item.triageStatus || item.triage?.status) === TRIAGE_STATUS.STOCKOUT_RISK
    );
  }, [items]);

  const atRiskCount = useMemo(() => {
    return (summary.expired || 0) + (summary.expiringSoon || 0) + (summary.deadStock || 0);
  }, [summary]);

  const filterChips = [
    { label: 'All', value: null, count: items.length },
    { label: 'Expiring soon', value: TRIAGE_STATUS.EXPIRING_SOON, count: summary.expiringSoon || 0 },
    { label: 'Expired', value: TRIAGE_STATUS.EXPIRED, count: summary.expired || 0 },
    { label: 'Dead stock', value: TRIAGE_STATUS.DEAD_STOCK, count: summary.deadStock || 0 },
    { label: 'Stockout risk', value: TRIAGE_STATUS.STOCKOUT_RISK, count: summary.stockoutRisk || 0 },
    { label: 'Healthy', value: TRIAGE_STATUS.HEALTHY, count: summary.healthy || 0 },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* ── Top Header (No Sidebar) ── */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-2xs">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: App Title and Plain Tagline */}
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
            <h1 className="text-base font-bold tracking-tight text-slate-900">
              ShopSense
            </h1>
            <span className="text-xs text-slate-500 font-normal hidden sm:inline">
              Inventory triage & hyperlocal promo assistant
            </span>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenAdd}
              className="min-h-[44px] px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 transition-colors shadow-2xs"
            >
              Add item
            </button>
            <button
              type="button"
              onClick={() => setShowCsvUpload(true)}
              className="min-h-[44px] px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 transition-colors"
            >
              Upload CSV
            </button>
            <button
              type="button"
              onClick={handleCreateBatchPromo}
              className="min-h-[44px] px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 transition-colors"
            >
              Batch promo ({atRiskCount})
            </button>
            <button
              type="button"
              onClick={handleLoadDemo}
              className="min-h-[44px] px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-transparent rounded focus:outline-none focus-visible:ring-1 focus-visible:ring-slate-400"
            >
              Load demo
            </button>
            {items.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="min-h-[44px] px-2.5 py-2 text-xs font-medium text-slate-500 hover:text-red-700 bg-transparent rounded focus:outline-none focus-visible:ring-1 focus-visible:ring-red-400"
              >
                Clear all
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── Main Content Container (Max width ~1280px) ── */}
      <main id="main-content" tabIndex={-1} className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6 focus:outline-none">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700 flex items-center justify-between" role="alert">
            <span>{error}</span>
            <button type="button" onClick={handleLoadDemo} className="font-semibold underline">
              Load demo data
            </button>
          </div>
        )}

        {/* ── Collapsible "How it works" section ── */}
        <details className="group bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-600 shadow-2xs">
          <summary className="cursor-pointer font-medium text-slate-700 flex items-center justify-between list-none">
            <span className="font-semibold text-slate-800">How ShopSense works</span>
            <span className="text-slate-400 text-[11px] group-open:rotate-180 transition-transform">▼</span>
          </summary>
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-800 inline-flex items-center justify-center text-[10px] font-bold">1</span>
              <span>Add stock and expiry dates</span>
            </div>
            <span className="hidden sm:inline text-slate-400">→</span>
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-800 inline-flex items-center justify-center text-[10px] font-bold">2</span>
              <span>See what's at risk</span>
            </div>
            <span className="hidden sm:inline text-slate-400">→</span>
            <div className="flex items-center gap-1.5 font-medium text-slate-700">
              <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-800 inline-flex items-center justify-center text-[10px] font-bold">3</span>
              <span>Send a promo on WhatsApp</span>
            </div>
          </div>
        </details>

        {/* ── Six Summary Cards ── */}
        <Dashboard
          summary={summary}
          activeFilter={selectedStatus}
          onSelectFilter={setSelectedStatus}
        />

        {/* ── Reorder Suggestions Panel ── */}
        <ReorderSuggestions
          items={stockoutRiskItems}
          onEditItem={handleOpenEdit}
        />

        {/* ── Inventory Section: Search, Filters, Table ── */}
        <section aria-labelledby="inventory-section-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 id="inventory-section-heading" className="text-sm font-semibold text-slate-900">
                Inventory items ({sortedItems.length})
              </h2>
              <p className="text-xs text-slate-500">
                Filter by status chips, category, or search by product name.
              </p>
            </div>
          </div>

          {/* Search box & Filter controls */}
          <div className="bg-white p-3.5 rounded-lg border border-slate-200 space-y-3 shadow-2xs">
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <div className="relative flex-1 w-full">
                <input
                  id="search-input"
                  type="search"
                  placeholder="Search items by name or category..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full min-h-[40px] pl-8 pr-3 py-1.5 rounded-md border border-slate-300 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 bg-white"
                  aria-label="Search inventory items"
                />
                <svg className="w-3.5 h-3.5 absolute left-2.5 top-3 text-slate-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>

              <select
                id="category-filter"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full sm:w-auto min-h-[40px] px-3 py-1.5 rounded-md border border-slate-300 text-xs font-medium text-slate-700 bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                aria-label="Filter by category"
              >
                <option value="">All categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100" role="group" aria-label="Status filter chips">
              <span className="text-[11px] font-medium text-slate-500 mr-1">Status:</span>
              {filterChips.map((chip) => {
                const isActive = selectedStatus === chip.value;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => setSelectedStatus(isActive ? null : chip.value)}
                    className={`min-h-[32px] px-2.5 py-1 text-xs rounded transition-colors ${
                      isActive
                        ? 'bg-slate-900 text-white font-semibold'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 font-medium'
                    }`}
                    aria-pressed={isActive}
                  >
                    {chip.label} <span className="text-[10px] opacity-75 font-mono">({chip.count})</span>
                  </button>
                );
              })}

              {(searchTerm || selectedStatus || selectedCategory) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedStatus(null);
                    setSelectedCategory('');
                  }}
                  className="text-xs text-teal-700 hover:text-teal-800 underline ml-auto py-1"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {/* Inventory Table */}
          <InventoryTable
            items={sortedItems}
            onEdit={handleOpenEdit}
            onDelete={handleDelete}
            onCreatePromo={handleCreatePromo}
            sortField={sortField}
            sortDirection={sortDirection}
            onSort={handleSort}
            onLoadDemo={handleLoadDemo}
            onOpenUpload={() => setShowCsvUpload(true)}
          />
        </section>
      </main>

      {/* ── Modals ── */}
      {showItemForm && (
        <ItemForm
          item={editingItem}
          onSubmit={handleItemSubmit}
          onClose={() => {
            setShowItemForm(false);
            setEditingItem(null);
          }}
        />
      )}

      {showCsvUpload && (
        <CsvUpload
          onUpload={async (csvText, fileName) => {
            const res = await uploadCsv(csvText, fileName);
            addToast(res.message || `Imported ${res.added} items`, 'success');
            return res;
          }}
          onClose={() => setShowCsvUpload(false)}
        />
      )}

      {promoTargetItems && (
        <PromoGenerator
          items={promoTargetItems}
          onClose={() => setPromoTargetItems(null)}
          onToast={addToast}
        />
      )}
    </div>
  );
}

export default DashboardPage;
