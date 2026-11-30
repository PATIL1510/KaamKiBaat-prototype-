import React, { useMemo, useState } from 'react';
import { Plus, Minus, AlertTriangle, Check, PackagePlus, Search } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api/client';
import { Product } from '../types';

export const InventoryView: React.FC = () => {
  const { products, refreshAll } = useBusiness();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newProd, setNewProd] = useState({
    name: '',
    category: 'Staples',
    unit: 'kg',
    stock: '10',
    minStock: '5',
    price: '50',
    costPrice: '',
  });

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && p.stockStatus !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.aliases.some((a) => a.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [products, categoryFilter, statusFilter, search]);

  const handleAdjust = async (
    product: Product,
    type: 'add' | 'reduce' | 'damage' | 'mark_ordered',
    quantity = 1
  ) => {
    try {
      const res = await api.adjustProduct(product._id, { type, quantity });
      await refreshAll();
      showToast(res.message, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Stock adjustment failed', 'error');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createProduct({
        name: newProd.name,
        category: newProd.category,
        unit: newProd.unit,
        stock: Number(newProd.stock),
        minStock: Number(newProd.minStock),
        price: Number(newProd.price),
        ...(newProd.costPrice !== '' ? { costPrice: Number(newProd.costPrice) } : {}),
      });
      await refreshAll();
      showToast(`${newProd.name} added to inventory`, 'success');
      setShowAddForm(false);
      setNewProd({
        name: '',
        category: 'Staples',
        unit: 'kg',
        stock: '10',
        minStock: '5',
        price: '50',
        costPrice: '',
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create product', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-text-primary">Real-time Inventory</h2>
          <p className="text-sm text-text-secondary">
            Manage stock levels, threshold alerts, and quick restock adjustments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
        >
          <PackagePlus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleCreateProduct}
          className="bg-surface rounded-2xl border border-surface-border shadow-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <input
            required
            placeholder="Product Name"
            value={newProd.name}
            onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
            className="rounded-xl border border-surface-border px-3 py-2 text-sm"
          />
          <input
            placeholder="Category"
            value={newProd.category}
            onChange={(e) => setNewProd({ ...newProd, category: e.target.value })}
            className="rounded-xl border border-surface-border px-3 py-2 text-sm"
          />
          <input
            placeholder="Unit (kg, packet, litre)"
            value={newProd.unit}
            onChange={(e) => setNewProd({ ...newProd, unit: e.target.value })}
            className="rounded-xl border border-surface-border px-3 py-2 text-sm"
          />
          <input
            type="number"
            min="0"
            placeholder="Current Stock"
            value={newProd.stock}
            onChange={(e) => setNewProd({ ...newProd, stock: e.target.value })}
            className="rounded-xl border border-surface-border px-3 py-2 text-sm"
          />
          <input
            type="number"
            min="0"
            placeholder="Min Stock Alert"
            value={newProd.minStock}
            onChange={(e) => setNewProd({ ...newProd, minStock: e.target.value })}
            className="rounded-xl border border-surface-border px-3 py-2 text-sm"
          />
          <input
            type="number"
            min="1"
            step="any"
            required
            placeholder="Selling Price (₹)"
            value={newProd.price}
            onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
            className="rounded-xl border border-surface-border px-3 py-2 text-sm"
          />
          <input
            type="number"
            min="0"
            step="any"
            placeholder="Cost Price (₹, optional)"
            value={newProd.costPrice}
            onChange={(e) => setNewProd({ ...newProd, costPrice: e.target.value })}
            className="rounded-xl border border-surface-border px-3 py-2 text-sm"
          />
          <div className="sm:col-span-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl border border-surface-border text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
            >
              Save Product
            </button>
          </div>
        </form>
      )}

      <div className="bg-surface rounded-2xl border border-surface-border shadow-card p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products or Hindi/Marathi aliases..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand-600"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-surface-border px-3 py-2 text-sm bg-white"
        >
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat === 'all' ? 'All Categories' : cat}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-surface-border px-3 py-2 text-sm bg-white"
        >
          <option value="all">All Stock Status</option>
          <option value="healthy">Healthy</option>
          <option value="low">Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>
      </div>

      <div className="bg-surface rounded-2xl border border-surface-border shadow-card overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-surface-border text-xs font-semibold text-text-secondary uppercase bg-surface-soft">
              <th className="py-3.5 px-4">Product</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4">Price</th>
              <th className="py-3.5 px-4">Stock</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Quick Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border text-sm">
            {filtered.map((item) => (
              <tr key={item._id} className="hover:bg-surface-soft/50">
                <td className="py-3.5 px-4">
                  <p className="font-semibold text-text-primary">{item.name}</p>
                  <p className="text-xs text-text-muted">Min threshold: {item.minStock} {item.unit}</p>
                </td>
                <td className="py-3.5 px-4 text-text-secondary">{item.category}</td>
                <td className="py-3.5 px-4 font-medium">
                  ₹{item.price}/{item.unit}
                </td>
                <td className="py-3.5 px-4 font-bold text-text-primary">
                  {item.stock} {item.unit}
                </td>
                <td className="py-3.5 px-4">
                  {item.stockStatus === 'healthy' ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-accent-green">
                      Healthy
                    </span>
                  ) : item.stockStatus === 'low' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-accent-amber">
                      <AlertTriangle className="w-3 h-3" /> Low Stock
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-accent-red">
                      Out of Stock
                    </span>
                  )}
                </td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAdjust(item, 'add', 5)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-accent-green text-xs font-semibold inline-flex items-center gap-1"
                      title="Add 5 units"
                    >
                      <Plus className="w-3.5 h-3.5" /> 5
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjust(item, 'reduce', 1)}
                      className="px-2.5 py-1.5 rounded-lg bg-surface-muted hover:bg-surface-border text-text-primary text-xs font-semibold inline-flex items-center gap-1"
                      title="Reduce 1 unit"
                    >
                      <Minus className="w-3.5 h-3.5" /> 1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjust(item, 'damage', 1)}
                      className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-accent-red text-xs font-semibold"
                      title="Log 1 damaged unit"
                    >
                      Damaged
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAdjust(item, 'mark_ordered')}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 border ${
                        item.isOrdered
                          ? 'bg-brand-50 border-brand-200 text-brand-700'
                          : 'bg-white border-surface-border text-text-secondary'
                      }`}
                    >
                      {item.isOrdered && <Check className="w-3 h-3" />}
                      {item.isOrdered ? 'Ordered' : 'Mark Ordered'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
