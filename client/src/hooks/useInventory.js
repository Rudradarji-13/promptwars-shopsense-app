import { useState, useCallback, useEffect } from 'react';
import { api } from '../utils/api.js';

/**
 * Full CRUD state management for inventory items.
 * @returns {{ items: Array, summary: Object, loading: boolean, error: string|null, fetchInventory, addItem, updateItem, deleteItem, uploadCsv, loadDemo, clearAll }}
 */
export function useInventory() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    expired: 0,
    expiringSoon: 0,
    deadStock: 0,
    stockoutRisk: 0,
    healthy: 0,
    moneyAtRisk: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getInventory();
      const inventoryItems = data.items || data || [];
      setItems(inventoryItems);
      if (data.summary) {
        setSummary(data.summary);
      } else {
        // Compute summary from items if not provided by API
        computeSummary(inventoryItems);
      }
    } catch (err) {
      setError(err.message);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const computeSummary = useCallback((inventoryItems) => {
    const result = {
      total: inventoryItems.length,
      expired: 0,
      expiringSoon: 0,
      deadStock: 0,
      stockoutRisk: 0,
      healthy: 0,
      moneyAtRisk: 0,
    };

    for (const item of inventoryItems) {
      const status = item.triageStatus || 'HEALTHY';
      switch (status) {
        case 'EXPIRED':
          result.expired++;
          result.moneyAtRisk += (item.costPrice || 0) * (item.quantity || 0);
          break;
        case 'EXPIRING_SOON':
          result.expiringSoon++;
          result.moneyAtRisk += (item.costPrice || 0) * (item.quantity || 0);
          break;
        case 'DEAD_STOCK':
          result.deadStock++;
          result.moneyAtRisk += (item.costPrice || 0) * (item.quantity || 0);
          break;
        case 'STOCKOUT_RISK':
          result.stockoutRisk++;
          break;
        case 'HEALTHY':
        default:
          result.healthy++;
          break;
      }
    }

    setSummary(result);
  }, []);

  const addItem = useCallback(async (item) => {
    const data = await api.addItem(item);
    await fetchInventory();
    return data;
  }, [fetchInventory]);

  const updateItem = useCallback(async (id, item) => {
    const data = await api.updateItem(id, item);
    await fetchInventory();
    return data;
  }, [fetchInventory]);

  const deleteItem = useCallback(async (id) => {
    await api.deleteItem(id);
    await fetchInventory();
  }, [fetchInventory]);

  const uploadCsv = useCallback(async (csvText) => {
    const data = await api.uploadCsv(csvText);
    await fetchInventory();
    return data;
  }, [fetchInventory]);

  const loadDemo = useCallback(async () => {
    const data = await api.loadDemo();
    await fetchInventory();
    return data;
  }, [fetchInventory]);

  const clearAll = useCallback(async () => {
    await api.clearAll();
    await fetchInventory();
  }, [fetchInventory]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  return {
    items,
    summary,
    loading,
    error,
    fetchInventory,
    addItem,
    updateItem,
    deleteItem,
    uploadCsv,
    loadDemo,
    clearAll,
  };
}

export default useInventory;
