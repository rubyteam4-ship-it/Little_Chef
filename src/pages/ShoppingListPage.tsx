import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLanguage } from '../context/LanguageContext';
import { formatQuantity } from '../lib/scaling';
import type { ShoppingListItem } from '../types';

const AISLE_ORDER: ShoppingListItem['aisle'][] = [
  'produce',
  'meat',
  'dairy',
  'bakery',
  'pantry',
  'spices',
  'beverages',
  'other',
];

export const ShoppingListPage: React.FC = () => {
  const {
    shoppingList,
    addCustomShoppingItem,
    toggleShoppingItem,
    removeShoppingItem,
    clearCheckedShoppingItems,
    clearAllShoppingItems,
    notify,
  } = useApp();
  const { t } = useLanguage();

  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('1');
  const [itemUnit, setItemUnit] = useState('pcs');

  const grouped = useMemo(() => {
    const map: Record<string, ShoppingListItem[]> = {};
    for (const aisle of AISLE_ORDER) {
      map[aisle] = [];
    }
    for (const item of shoppingList) {
      const key = map[item.aisle] ? item.aisle : 'other';
      map[key].push(item);
    }
    return map;
  }, [shoppingList]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    addCustomShoppingItem(itemName, Number(itemQty) || 1, itemUnit);
    setItemName('');
    setItemQty('1');
  };

  const handleCopy = async () => {
    const text = shoppingList
      .map((i) => `${i.checked ? '[x]' : '[ ]'} ${formatQuantity(i.quantity)} ${i.unit} ${i.name}`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      notify(t.shopping.copied, 'success');
    } catch {
      notify(t.shopping.copied, 'info');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5F7A61] mb-1">
            <ShoppingBasket className="w-4 h-4" />
            <span>Little_Chef Basket</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#241E1A]">
            {t.shopping.title}
          </h1>
          <p className="text-[#64584E] mt-1 text-sm">{t.shopping.subtitle}</p>
        </div>

        {shoppingList.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FDFBF7] border border-[#E2D6C3] text-xs font-semibold hover:border-[#5F7A61] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{t.shopping.copyList}</span>
            </button>
            <button
              type="button"
              onClick={clearCheckedShoppingItems}
              className="px-4 py-2 rounded-full bg-[#EFE8DC] text-xs font-semibold text-[#241E1A] cursor-pointer"
            >
              {t.shopping.clearChecked}
            </button>
            <button
              type="button"
              onClick={clearAllShoppingItems}
              className="px-4 py-2 rounded-full bg-[#E06D3B]/15 text-xs font-semibold text-[#C85A28] cursor-pointer"
            >
              {t.shopping.clearAll}
            </button>
          </div>
        )}
      </div>

      {/* Add Custom Item */}
      <form
        onSubmit={handleAdd}
        className="flex flex-col sm:flex-row gap-2.5 bg-[#FDFBF7] border border-[#E2D6C3] rounded-3xl p-4 shadow-sm"
      >
        <input
          type="text"
          value={itemName}
          onChange={(e) => setItemName(e.target.value)}
          placeholder={t.shopping.addCustomPlaceholder}
          className="flex-1 px-4 py-2.5 rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm focus:outline-none"
        />
        <div className="flex gap-2">
          <input
            type="number"
            step="0.25"
            min="0.25"
            value={itemQty}
            onChange={(e) => setItemQty(e.target.value)}
            placeholder={t.shopping.qtyPlaceholder}
            className="w-20 px-3 py-2.5 rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
          />
          <input
            type="text"
            value={itemUnit}
            onChange={(e) => setItemUnit(e.target.value)}
            placeholder={t.shopping.unitPlaceholder}
            className="w-20 px-3 py-2.5 rounded-2xl bg-[#F6F0E6] border border-[#E2D6C3] text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#E06D3B] hover:bg-[#C85A28] text-white text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.shopping.addItem}</span>
          </button>
        </div>
      </form>

      {/* Items */}
      {shoppingList.length === 0 ? (
        <div className="rounded-3xl bg-[#F6F0E6] border border-[#E2D6C3] p-12 text-center space-y-4">
          <ShoppingBasket className="w-10 h-10 text-[#E06D3B] mx-auto" />
          <h2 className="font-display text-2xl font-bold text-[#241E1A]">
            {t.shopping.emptyTitle}
          </h2>
          <p className="text-sm text-[#64584E] max-w-md mx-auto">{t.shopping.emptySubtitle}</p>
          <Link
            to="/recipes"
            className="inline-block px-6 py-3 rounded-full bg-[#241E1A] text-white text-sm font-semibold"
          >
            {t.favorites.browseBtn}
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {AISLE_ORDER.map((aisle) => {
            const list = grouped[aisle];
            if (!list || list.length === 0) return null;
            return (
              <div
                key={aisle}
                className="rounded-3xl bg-[#FDFBF7] border border-[#E2D6C3] p-5 space-y-3"
              >
                <h2 className="font-display text-lg font-bold text-[#5F7A61] border-b border-[#EFE8DC] pb-2">
                  {t.shopping.aisles[aisle]}
                </h2>
                <ul className="divide-y divide-[#EFE8DC]">
                  {list.map((item) => (
                    <li
                      key={item.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => toggleShoppingItem(item.id)}
                        className="flex items-center gap-3 flex-1 text-left cursor-pointer"
                      >
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            item.checked
                              ? 'bg-[#5F7A61] border-[#5F7A61] text-white'
                              : 'border-[#C9BDAF] bg-white'
                          }`}
                        >
                          {item.checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <div className={item.checked ? 'line-through text-[#9E9183]' : 'text-[#241E1A]'}>
                          <span className="text-sm font-medium">
                            <strong className="text-[#C85A28]">
                              {formatQuantity(item.quantity)} {item.unit}
                            </strong>{' '}
                            {item.name}
                          </span>
                          {item.recipeTitle && (
                            <span className="block text-[11px] text-[#8B7D70]">
                              {item.recipeTitle}
                            </span>
                          )}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeShoppingItem(item.id)}
                        aria-label="Remove item"
                        className="p-1.5 text-[#8B7D70] hover:text-[#E06D3B] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
