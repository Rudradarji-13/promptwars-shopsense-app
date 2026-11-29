import React, { useState, useEffect, useRef } from 'react';
import { CATEGORIES, UNITS } from '../constants.js';

/**
 * Accessible Modal Form for adding or editing an inventory item.
 * Clean, calm small-business design.
 *
 * @param {{
 *   item: Object | null,
 *   onSubmit: (itemData: Object) => Promise<void> | void,
 *   onClose: () => void
 * }} props
 */
export function ItemForm({ item, onSubmit, onClose }) {
  const isEditing = !!item;
  const initialCategory = item?.category || CATEGORIES[0];
  const isCustomInitialCategory = !CATEGORIES.includes(initialCategory);

  const initialUnit = item?.unit || UNITS[0];
  const isCustomInitialUnit = !UNITS.includes(initialUnit);

  const [name, setName] = useState(item?.name || '');
  const [category, setCategory] = useState(isCustomInitialCategory ? 'Other' : initialCategory);
  const [customCategory, setCustomCategory] = useState(isCustomInitialCategory ? initialCategory : '');
  const [quantity, setQuantity] = useState(item?.quantity != null ? item.quantity : '');
  const [unit, setUnit] = useState(isCustomInitialUnit ? 'Other' : initialUnit);
  const [customUnit, setCustomUnit] = useState(isCustomInitialUnit ? initialUnit : '');
  const [costPrice, setCostPrice] = useState(item?.costPrice != null ? item.costPrice : '');
  const [sellingPrice, setSellingPrice] = useState(item?.sellingPrice != null ? item.sellingPrice : '');
  const [expiryDate, setExpiryDate] = useState(item?.expiryDate || '');
  const [avgDailySales, setAvgDailySales] = useState(item?.avgDailySales != null ? item.avgDailySales : 0);
  const [reorderLevel, setReorderLevel] = useState(item?.reorderLevel != null ? item.reorderLevel : 5);
  const [leadTimeDays, setLeadTimeDays] = useState(item?.leadTimeDays != null ? item.leadTimeDays : 7);

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const firstInputRef = useRef(null);

  useEffect(() => {
    firstInputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const validate = () => {
    const newErrors = {};

    if (!name.trim()) newErrors.name = 'Item name is required';
    if (name.length > 100) newErrors.name = 'Name must be under 100 characters';

    const finalCategory = category === 'Other' && customCategory.trim() ? customCategory.trim() : category;
    if (!finalCategory) newErrors.category = 'Category is required';

    const finalUnit = unit === 'Other' && customUnit.trim() ? customUnit.trim() : unit;
    if (!finalUnit) newErrors.unit = 'Unit is required';

    if (quantity === '' || isNaN(Number(quantity)) || Number(quantity) < 0) {
      newErrors.quantity = 'Quantity must be a non-negative number';
    }

    if (costPrice === '' || isNaN(Number(costPrice)) || Number(costPrice) < 0) {
      newErrors.costPrice = 'Cost price must be a non-negative number';
    }

    if (sellingPrice === '' || isNaN(Number(sellingPrice)) || Number(sellingPrice) < 0) {
      newErrors.sellingPrice = 'Selling price must be a non-negative number';
    }

    if (avgDailySales !== '' && (isNaN(Number(avgDailySales)) || Number(avgDailySales) < 0)) {
      newErrors.avgDailySales = 'Average daily sales cannot be negative';
    }

    if (reorderLevel !== '' && (isNaN(Number(reorderLevel)) || Number(reorderLevel) < 0)) {
      newErrors.reorderLevel = 'Reorder level cannot be negative';
    }

    if (leadTimeDays !== '' && (isNaN(Number(leadTimeDays)) || Number(leadTimeDays) < 0)) {
      newErrors.leadTimeDays = 'Lead time cannot be negative';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const finalCategory = category === 'Other' && customCategory.trim() ? customCategory.trim() : category;
      const finalUnit = unit === 'Other' && customUnit.trim() ? customUnit.trim() : unit;

      const payload = {
        name: name.trim(),
        category: finalCategory,
        quantity: Number(quantity),
        unit: finalUnit,
        costPrice: Number(costPrice),
        sellingPrice: Number(sellingPrice),
        expiryDate: expiryDate ? expiryDate : null,
        avgDailySales: Number(avgDailySales || 0),
        reorderLevel: Number(reorderLevel || 0),
        leadTimeDays: Number(leadTimeDays || 7),
      };

      await onSubmit(payload);
      onClose();
    } catch (err) {
      setErrors((prev) => ({ ...prev, form: err.message || 'Failed to save item' }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-form-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-xl bg-white rounded-lg border border-slate-200 shadow-xl overflow-hidden my-6">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="item-form-title" className="text-sm font-semibold text-slate-900">
              {isEditing ? 'Edit inventory item' : 'New inventory item'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter item details. Triage status and margin calculations update automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <span aria-hidden="true" className="text-xl leading-none">×</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
          {errors.form && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-red-700" role="alert">
              {errors.form}
            </div>
          )}

          {/* Item Name */}
          <div>
            <label htmlFor="item-name" className="block font-medium text-slate-700 mb-1">
              Item name <span className="text-red-600">*</span>
            </label>
            <input
              ref={firstInputRef}
              id="item-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Amul Butter 100g, Tata Salt 1kg"
              className={`w-full min-h-[44px] px-3 py-2 rounded-md border text-xs text-slate-900 bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                errors.name ? 'border-red-400 bg-red-50/20' : 'border-slate-300'
              }`}
            />
            {errors.name && <p className="text-red-600 mt-1">{errors.name}</p>}
          </div>

          {/* Category & Unit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="item-category" className="block font-medium text-slate-700 mb-1">
                Category <span className="text-red-600">*</span>
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {category === 'Other' && (
                <input
                  type="text"
                  placeholder="Specify custom category"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] px-3 py-2 rounded-md border border-slate-300 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                />
              )}
            </div>

            <div>
              <label htmlFor="item-unit" className="block font-medium text-slate-700 mb-1">
                Unit of measurement <span className="text-red-600">*</span>
              </label>
              <select
                id="item-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              {unit === 'Other' && (
                <input
                  type="text"
                  placeholder="Specify custom unit"
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value)}
                  className="mt-1.5 w-full min-h-[44px] px-3 py-2 rounded-md border border-slate-300 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                />
              )}
            </div>
          </div>

          {/* Pricing & Stock */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="item-cost-price" className="block font-medium text-slate-700 mb-1">
                Cost price (₹) <span className="text-red-600">*</span>
              </label>
              <input
                id="item-cost-price"
                type="number"
                step="0.01"
                min="0"
                required
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                placeholder="0.00"
                className={`w-full min-h-[44px] px-3 py-2 rounded-md border text-xs text-slate-900 bg-white tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  errors.costPrice ? 'border-red-400 bg-red-50/20' : 'border-slate-300'
                }`}
              />
              {errors.costPrice && <p className="text-red-600 mt-1">{errors.costPrice}</p>}
            </div>

            <div>
              <label htmlFor="item-selling-price" className="block font-medium text-slate-700 mb-1">
                Selling price (₹) <span className="text-red-600">*</span>
              </label>
              <input
                id="item-selling-price"
                type="number"
                step="0.01"
                min="0"
                required
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="0.00"
                className={`w-full min-h-[44px] px-3 py-2 rounded-md border text-xs text-slate-900 bg-white tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  errors.sellingPrice ? 'border-red-400 bg-red-50/20' : 'border-slate-300'
                }`}
              />
              {errors.sellingPrice && <p className="text-red-600 mt-1">{errors.sellingPrice}</p>}
            </div>

            <div>
              <label htmlFor="item-quantity" className="block font-medium text-slate-700 mb-1">
                Quantity in stock <span className="text-red-600">*</span>
              </label>
              <input
                id="item-quantity"
                type="number"
                step="1"
                min="0"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="0"
                className={`w-full min-h-[44px] px-3 py-2 rounded-md border text-xs text-slate-900 bg-white tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  errors.quantity ? 'border-red-400 bg-red-50/20' : 'border-slate-300'
                }`}
              />
              {errors.quantity && <p className="text-red-600 mt-1">{errors.quantity}</p>}
            </div>
          </div>

          {/* Expiry Date & Daily Sales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="item-expiry" className="block font-medium text-slate-700 mb-1">
                Expiry date <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                id="item-expiry"
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              />
            </div>

            <div>
              <label htmlFor="item-sales" className="block font-medium text-slate-700 mb-1">
                Avg daily sales (units/day)
              </label>
              <input
                id="item-sales"
                type="number"
                step="0.1"
                min="0"
                value={avgDailySales}
                onChange={(e) => setAvgDailySales(e.target.value)}
                placeholder="0"
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-slate-300 text-xs text-slate-900 bg-white tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              />
            </div>
          </div>

          {/* Reorder Level & Lead Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="item-reorder-level" className="block font-medium text-slate-700 mb-1">
                Reorder level (units)
              </label>
              <input
                id="item-reorder-level"
                type="number"
                step="1"
                min="0"
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
                placeholder="5"
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-slate-300 text-xs text-slate-900 bg-white tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              />
            </div>

            <div>
              <label htmlFor="item-lead-time" className="block font-medium text-slate-700 mb-1">
                Supplier lead time (days)
              </label>
              <input
                id="item-lead-time"
                type="number"
                step="1"
                min="0"
                value={leadTimeDays}
                onChange={(e) => setLeadTimeDays(e.target.value)}
                placeholder="7"
                className="w-full min-h-[44px] px-3 py-2 rounded-md border border-slate-300 text-xs text-slate-900 bg-white tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="min-h-[44px] px-4 py-2 rounded-md text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-4 py-2 rounded-md text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Saving...' : isEditing ? 'Update item' : 'Add item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ItemForm;
