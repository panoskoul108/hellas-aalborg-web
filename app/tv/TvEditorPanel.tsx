'use client';

import React, { useState } from 'react';
import {
  TvKey,
  LangKey,
  CardScaleSize,
  TvBadgeType,
  TvThemeMode,
  TvLayoutStyle,
  TvBottomStripMode,
  TvShowcasePhoto,
  TvItemOverride,
  TvCustomCategoryItem,
  TvSavedLayout,
  SUPABASE_IMAGE_URL,
} from './tvTypes';

interface TvEditorPanelProps {
  tvScreen: TvKey;
  onSelectTv: (tv: TvKey) => void;
  onClose: () => void;
  statusMessage: string;
  dragModeEnabled: boolean;
  onToggleDragMode: () => void;
  onSaveCloud: () => void;
  onDiscardPreview?: () => void;
  isSavingCloud: boolean;
  hasUnsavedChanges: boolean;
  onSyncNow: () => void;
  lastSync: string;
  onResetScreen: () => void;
  activeCategories: string[];
  tvOnlyCategories: string[];
  onCreateTvOnlyCategory: (name: string) => void;
  availableToAdd: string[];
  onAddCategory: (cat: string) => void;
  onMoveCategory: (index: number, dir: -1 | 1) => void;
  onRemoveCategory: (cat: string) => void;
  allDbCategories: string[];
  selectedCategoryForItems: string;
  onSelectCategoryForItems: (cat: string) => void;
  itemsInSelectedCategory: any[];
  customItemsInSelectedCategory: TvCustomCategoryItem[];
  onAddCustomItemToCategory: (
    cat: string,
    item: Omit<TvCustomCategoryItem, 'id'>
  ) => void;
  onUpdateCustomItemInCategory: (
    cat: string,
    itemId: string,
    patch: Partial<TvCustomCategoryItem>
  ) => void;
  onRemoveCustomItemFromCategory: (cat: string, itemId: string) => void;
  selectedProductIdForEdit: string;
  onSelectProductIdForEdit: (id: string) => void;
  onMoveItemInCategory: (index: number, dir: -1 | 1) => void;
  itemOverrides: Record<string, TvItemOverride>;
  onUpdateItemOverride: (itemId: string | number, patch: TvItemOverride) => void;
  onClearItemOverride: (itemId: string | number) => void;
  getItemFields: (item: any) => {
    title: string;
    desc: string;
    price: number;
    strikePrice: number | null;
    hidden: boolean;
    badge: TvBadgeType;
    isAvailable: boolean;
    comboNumber: number | null;
  };
  productsWithImages: any[];
  showcasePhotos: TvShowcasePhoto[];
  onAddPhotoFromProduct: (productId: string) => void;
  onAddStandalonePhoto: (photo: Omit<TvShowcasePhoto, 'id'>) => void;
  onUpdatePhoto: (photoId: string, patch: Partial<TvShowcasePhoto>) => void;
  onRemovePhoto: (photoId: string) => void;
  layoutSettings: Pick<
    TvSavedLayout,
    | 'lang'
    | 'fontScalePercent'
    | 'autoFit'
    | 'themeMode'
    | 'layoutStyle'
    | 'bottomStripMode'
    | 'carouselIntervalSec'
    | 'columnsCount'
    | 'showHeader'
    | 'showCategoryTitles'
    | 'showDescriptions'
    | 'showStoreCard'
    | 'showBottomBar'
    | 'showWeatherCycle'
    | 'alertBannerText'
    | 'showAlertBanner'
  >;
  onUpdateLayoutPatch: (patch: Partial<TvSavedLayout>, saveImmediately?: boolean) => void;
}

export default function TvEditorPanel({
  tvScreen,
  onSelectTv,
  onClose,
  statusMessage,
  dragModeEnabled,
  onToggleDragMode,
  onSaveCloud,
  onDiscardPreview,
  isSavingCloud,
  hasUnsavedChanges,
  onSyncNow,
  lastSync,
  onResetScreen,
  activeCategories,
  tvOnlyCategories,
  onCreateTvOnlyCategory,
  availableToAdd,
  onAddCategory,
  onMoveCategory,
  onRemoveCategory,
  allDbCategories,
  selectedCategoryForItems,
  onSelectCategoryForItems,
  itemsInSelectedCategory,
  customItemsInSelectedCategory,
  onAddCustomItemToCategory,
  onUpdateCustomItemInCategory,
  onRemoveCustomItemFromCategory,
  selectedProductIdForEdit,
  onSelectProductIdForEdit,
  onMoveItemInCategory,
  itemOverrides,
  onUpdateItemOverride,
  onClearItemOverride,
  getItemFields,
  productsWithImages,
  showcasePhotos,
  onAddPhotoFromProduct,
  onAddStandalonePhoto,
  onUpdatePhoto,
  onRemovePhoto,
  layoutSettings,
  onUpdateLayoutPatch,
}: TvEditorPanelProps) {
  const [editorTab, setEditorTab] = useState<'categories' | 'items' | 'photos' | 'display'>('categories');
  const [selectedPhotoSourceId, setSelectedPhotoSourceId] = useState<string>('');
  const [newTvCategoryName, setNewTvCategoryName] = useState<string>('');

  const [standaloneLabel, setStandaloneLabel] = useState<string>('');
  const [standalonePathOrUrl, setStandalonePathOrUrl] = useState<string>('');
  const [standalonePrice, setStandalonePrice] = useState<string>('');

  const [newItemComboNo, setNewItemComboNo] = useState<string>('');
  const [newItemTitle, setNewItemTitle] = useState<string>('');
  const [newItemDesc, setNewItemDesc] = useState<string>('');
  const [newItemPrice, setNewItemPrice] = useState<string>('');
  const [newItemBadge, setNewItemBadge] = useState<TvBadgeType>('NONE');

  const activeProduct =
    itemsInSelectedCategory.find((it) => String(it.id) === String(selectedProductIdForEdit)) || null;
  const activeFields = activeProduct ? getItemFields(activeProduct) : null;
  const activeOverride: TvItemOverride = activeProduct
    ? itemOverrides[String(activeProduct.id)] || {}
    : {};

  const currentLayoutStyle = layoutSettings.layoutStyle as TvLayoutStyle | 'split_carousel';

  const handleAddTvOnly = () => {
    const trimmed = newTvCategoryName.trim();
    if (!trimmed) return;
    onCreateTvOnlyCategory(trimmed);
    setNewTvCategoryName('');
  };

  const handleCreateCustomItem = () => {
    const titleTrim = newItemTitle.trim();
    const priceNum = Number(newItemPrice);
    if (!titleTrim || !selectedCategoryForItems || Number.isNaN(priceNum) || priceNum < 0) return;

    const parsedCombo = newItemComboNo.trim() !== '' ? Number(newItemComboNo) : null;

    onAddCustomItemToCategory(selectedCategoryForItems, {
      title: titleTrim,
      desc: newItemDesc.trim(),
      price: priceNum,
      badge: newItemBadge,
      comboNumber:
        parsedCombo && !Number.isNaN(parsedCombo) && parsedCombo > 0 ? parsedCombo : null,
    });
    setNewItemComboNo('');
    setNewItemTitle('');
    setNewItemDesc('');
    setNewItemPrice('');
    setNewItemBadge('NONE');
  };

  const handleCreateStandalonePhoto = () => {
    const rawPath = standalonePathOrUrl.trim();
    if (!rawPath) return;
    const resolvedUrl =
      rawPath.startsWith('http://') || rawPath.startsWith('https://') || rawPath.startsWith('/')
        ? rawPath
        : `${SUPABASE_IMAGE_URL}${rawPath}`;
    const parsedPrice = standalonePrice.trim() ? Number(standalonePrice) : null;

    onAddStandalonePhoto({
      label: standaloneLabel.trim() || rawPath,
      price: parsedPrice && !Number.isNaN(parsedPrice) && parsedPrice > 0 ? parsedPrice : null,
      imageUrl: resolvedUrl,
      xPercent: 12,
      yPercent: 62,
      size: 'lg',
      showCaption: true,
    });
    setStandaloneLabel('');
    setStandalonePathOrUrl('');
    setStandalonePrice('');
  };

  const currentComboInputValue =
    activeOverride.comboNumber !== undefined && activeOverride.comboNumber !== null
      ? String(activeOverride.comboNumber)
      : activeFields?.comboNumber !== undefined && activeFields?.comboNumber !== null
      ? String(activeFields.comboNumber)
      : '';

  return (
    <div className="relative bg-[#081d33] text-white border-b-2 border-sky-400 px-4 py-3 z-50 shadow-2xl shrink-0">
      <div className="max-w-[1880px] mx-auto flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-sky-300 bg-sky-500/15 border border-sky-400/30 px-2.5 py-1 rounded">
              LIVE TV EDITOR
            </span>

            {hasUnsavedChanges && (
              <span className="text-[11px] font-black uppercase tracking-wider text-[#081d33] bg-amber-400 border border-amber-300 px-2.5 py-1 rounded">
                👁️ PREVIEW
              </span>
            )}

            <div className="flex items-center gap-1 bg-white/10 p-0.5 rounded-lg">
              {(['1', '2', '3'] as TvKey[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => onSelectTv(k)}
                  className={`px-3 py-1 rounded-md text-xs font-extrabold transition-colors ${
                    tvScreen === k ? 'bg-sky-400 text-[#07192c]' : 'text-white hover:bg-white/10'
                  }`}
                >
                  TV {k}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1 ml-1">
              {(
                [
                  { id: 'categories', label: 'Κατηγορίες' },
                  { id: 'items', label: 'Προϊόντα & Badge' },
                  { id: 'photos', label: `Φωτογραφίες (${showcasePhotos.length})` },
                  { id: 'display', label: 'Διάταξη & Στυλ' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEditorTab(tab.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                    editorTab === tab.id
                      ? 'bg-white text-[#081d33] border-white'
                      : 'bg-white/5 text-sky-100 border-white/15 hover:bg-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {statusMessage && (
              <span className="text-xs font-semibold text-emerald-300 ml-2">✓ {statusMessage}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleDragMode}
              className={`px-3 py-1.5 rounded-lg text-xs font-black border transition-colors ${
                dragModeEnabled
                  ? 'bg-amber-400 text-[#07192c] border-amber-300'
                  : 'bg-white/10 text-amber-200 border-amber-400/30 hover:bg-white/15'
              }`}
            >
              {dragModeEnabled ? '✋ Drag & Resize: ΕΝΕΡΓΟ' : '✋ Drag & Resize'}
            </button>

            {hasUnsavedChanges && onDiscardPreview && (
              <button
                type="button"
                onClick={onDiscardPreview}
                className="px-2.5 py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 text-amber-200 text-xs font-extrabold border border-amber-300/40 transition-colors"
              >
                Ακύρωση Preview
              </button>
            )}

            <button
              type="button"
              onClick={onSaveCloud}
              disabled={isSavingCloud}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-colors shadow-md ${
                hasUnsavedChanges
                  ? 'bg-amber-400 hover:bg-amber-300 text-[#07192c]'
                  : 'bg-emerald-600/80 hover:bg-emerald-500 text-white'
              }`}
            >
              {isSavingCloud
                ? 'Δημοσίευση...'
                : hasUnsavedChanges
                ? '🚀 Δημοσίευση*'
                : '✓ Δημοσιευμένο'}
            </button>

            <button
              type="button"
              onClick={onSyncNow}
              className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-sky-200"
            >
              ↻ ({lastSync || '--:--'})
            </button>

            <button
              type="button"
              onClick={onResetScreen}
              className="px-2.5 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs font-bold text-red-200 border border-red-400/30"
            >
              Επαναφορά
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold text-white"
            >
              ✕ (E)
            </button>
          </div>
        </div>

        {editorTab === 'categories' && (
          <div className="flex flex-col gap-2.5 bg-white/5 rounded-xl p-3 border border-white/10 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sky-200">
                Κατηγορίες στην TV {tvScreen} (αλλαγές σε preview μέχρι τη δημοσίευση):
              </span>
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) {
                    onAddCategory(e.target.value);
                    e.target.value = '';
                  }
                }}
                className="bg-[#0d2b4a] text-white border border-sky-400/40 rounded-lg px-2.5 py-1 text-xs font-semibold outline-none"
              >
                <option value="">+ Προσθήκη κατηγορίας...</option>
                {availableToAdd.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2 bg-[#0b2540] p-2 rounded-lg border border-amber-300/25">
              <span className="font-bold text-amber-200">Νέα κατηγορία ΜΟΝΟ για TV:</span>
              <input
                type="text"
                placeholder="π.χ. EXTRAS ή LATE NIGHT SPECIAL"
                value={newTvCategoryName}
                onChange={(e) => setNewTvCategoryName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddTvOnly();
                }}
                className="bg-[#07192c] border border-white/15 rounded-lg px-2.5 py-1 text-white outline-none focus:border-amber-400 min-w-[200px]"
              />
              <button
                type="button"
                onClick={handleAddTvOnly}
                className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#07192c] font-black"
              >
                + Προσθήκη (TV Only)
              </button>
              {tvOnlyCategories.length > 0 && (
                <span className="text-[11px] text-sky-200 ml-1">
                  TV-only: <strong>{tvOnlyCategories.join(', ')}</strong>
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {activeCategories.map((cat, idx) => {
                const isTvOnly = tvOnlyCategories.some(
                  (tc) => tc.toUpperCase().trim() === cat.toUpperCase().trim()
                );
                return (
                  <div
                    key={cat}
                    className={`flex items-center gap-1.5 border rounded-lg px-2.5 py-1 text-xs ${
                      isTvOnly
                        ? 'bg-amber-500/15 border-amber-300/50'
                        : 'bg-[#0e2d4d] border-sky-300/30'
                    }`}
                  >
                    <span className="font-bold text-white">{cat}</span>
                    {isTvOnly && (
                      <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-amber-300 text-[#07192c]">
                        TV ONLY
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveCategory(idx, -1)}
                      className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 text-sky-200 font-bold"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      disabled={idx === activeCategories.length - 1}
                      onClick={() => onMoveCategory(idx, 1)}
                      className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 text-sky-200 font-bold"
                    >
                      ▼
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveCategory(cat)}
                      className="px-1.5 py-0.5 rounded bg-red-500/20 hover:bg-red-500/40 text-red-200 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {editorTab === 'items' && (
          <div className="flex flex-col gap-3 bg-white/5 rounded-xl p-3 border border-white/10 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <label className="font-bold text-sky-200">Κατηγορία:</label>
              <select
                value={selectedCategoryForItems}
                onChange={(e) => onSelectCategoryForItems(e.target.value)}
                className="bg-[#0d2b4a] text-white border border-sky-400/40 rounded-lg px-2.5 py-1 font-semibold outline-none"
              >
                {allDbCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <span className="text-[11px] font-bold text-amber-300 bg-amber-500/15 border border-amber-400/30 px-2.5 py-0.5 rounded-lg">
                # Αριθμός σε όλα τα προϊόντα (κενό = χωρίς αριθμό)
              </span>

              {itemsInSelectedCategory.length > 0 && (
                <>
                  <label className="font-bold text-sky-200 ml-2">Υπάρχον προϊόν (TV):</label>
                  <select
                    value={selectedProductIdForEdit}
                    onChange={(e) => onSelectProductIdForEdit(e.target.value)}
                    className="bg-[#0d2b4a] text-white border border-sky-400/40 rounded-lg px-2.5 py-1 font-semibold outline-none max-w-xs"
                  >
                    {itemsInSelectedCategory.map((item) => {
                      const f = getItemFields(item);
                      const prefix = f.comboNumber ? `${f.comboNumber}. ` : '';
                      return (
                        <option key={item.id} value={String(item.id)}>
                          {prefix}
                          {f.title}
                        </option>
                      );
                    })}
                  </select>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2 bg-[#0b2540] p-2.5 rounded-xl border border-amber-300/30 items-end">
              <div className="md:col-span-1">
                <span className="block text-[10px] font-bold text-amber-300 mb-1">Αριθμός #</span>
                <input
                  type="number"
                  min={1}
                  placeholder="-"
                  value={newItemComboNo}
                  onChange={(e) => setNewItemComboNo(e.target.value)}
                  className="w-full bg-[#07192c] border border-amber-400/40 rounded-lg px-2 py-1.5 text-amber-200 font-bold outline-none focus:border-amber-400"
                />
              </div>
              <div className="md:col-span-3">
                <span className="block text-[10px] font-bold text-amber-200 mb-1">
                  Νέο στοιχείο σε «{selectedCategoryForItems || 'Κατηγορία'}» (TV Only)
                </span>
                <input
                  type="text"
                  placeholder="π.χ. Ekstra Feta ή Hvidløgsolie"
                  value={newItemTitle}
                  onChange={(e) => setNewItemTitle(e.target.value)}
                  className="w-full bg-[#07192c] border border-white/15 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-amber-400"
                />
              </div>
              <div className="md:col-span-3">
                <span className="block text-[10px] font-bold text-sky-200 mb-1">Περιγραφή (προαιρετικό)</span>
                <input
                  type="text"
                  placeholder="σύντομη περιγραφή"
                  value={newItemDesc}
                  onChange={(e) => setNewItemDesc(e.target.value)}
                  className="w-full bg-[#07192c] border border-white/15 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-amber-400"
                />
              </div>
              <div className="md:col-span-2">
                <span className="block text-[10px] font-bold text-sky-200 mb-1">Τιμή (DKK)</span>
                <input
                  type="number"
                  placeholder="15"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  className="w-full bg-[#07192c] border border-white/15 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-amber-400"
                />
              </div>
              <div className="md:col-span-1">
                <span className="block text-[10px] font-bold text-sky-200 mb-1">Badge</span>
                <select
                  value={newItemBadge}
                  onChange={(e) => setNewItemBadge(e.target.value as TvBadgeType)}
                  className="w-full bg-[#07192c] border border-sky-400/35 rounded-lg px-1.5 py-1.5 text-white outline-none"
                >
                  <option value="NONE">-</option>
                  <option value="POPULAR">POPULAR</option>
                  <option value="BESTSELLER">BESTSELLER</option>
                  <option value="NEW">NEW</option>
                  <option value="VEGETARIAN">VEGETARIAN</option>
                </select>
              </div>
              <div className="md:col-span-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleCreateCustomItem}
                  className="w-full px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#07192c] font-black"
                >
                  + Προσθήκη στην TV
                </button>
              </div>
            </div>

            {customItemsInSelectedCategory.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {customItemsInSelectedCategory.map((cItem) => (
                  <div
                    key={cItem.id}
                    className="flex items-center gap-1.5 bg-amber-500/15 border border-amber-300/40 rounded-lg px-2.5 py-1 text-white"
                  >
                    <input
                      type="number"
                      min={1}
                      placeholder="#"
                      value={cItem.comboNumber ?? ''}
                      onChange={(e) => {
                        const val = e.target.value.trim();
                        if (val === '') {
                          onUpdateCustomItemInCategory(selectedCategoryForItems, cItem.id, {
                            comboNumber: null,
                          });
                        } else {
                          const num = Number(val);
                          if (!Number.isNaN(num) && num > 0) {
                            onUpdateCustomItemInCategory(selectedCategoryForItems, cItem.id, {
                              comboNumber: num,
                            });
                          }
                        }
                      }}
                      className="w-12 bg-[#07192c] border border-amber-300/50 rounded px-1.5 py-0.5 text-amber-200 font-black text-center outline-none"
                    />
                    <span className="font-bold">{cItem.title}</span>
                    <span className="text-amber-200 font-extrabold">{cItem.price} DKK</span>
                    <button
                      type="button"
                      onClick={() => onRemoveCustomItemFromCategory(selectedCategoryForItems, cItem.id)}
                      className="px-1.5 rounded bg-red-500/25 hover:bg-red-500/45 text-red-200 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            {itemsInSelectedCategory.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {itemsInSelectedCategory.map((item, idx) => {
                  const f = getItemFields(item);
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center gap-1 rounded-lg px-2 py-1 border ${
                        f.hidden
                          ? 'bg-slate-800/80 text-slate-400 border-slate-600'
                          : 'bg-[#0e2d4d] text-white border-sky-400/30'
                      }`}
                    >
                      {f.comboNumber !== null && (
                        <span className="text-[10px] font-black px-1.5 py-0.2 rounded bg-amber-400 text-[#07192c]">
                          {f.comboNumber}.
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectProductIdForEdit(String(item.id))}
                        className={`font-semibold text-left ${f.hidden ? 'line-through' : ''}`}
                      >
                        {f.title}
                      </button>
                      {f.badge !== 'NONE' && (
                        <span
                          className={`text-[9px] font-black uppercase px-1.5 py-0.2 rounded ${
                            f.badge === 'VEGETARIAN'
                              ? 'bg-lime-400 text-[#07192c]'
                              : 'bg-sky-400 text-[#07192c]'
                          }`}
                        >
                          {f.badge}
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveItemInCategory(idx, -1)}
                        className="px-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 text-sky-200"
                      >
                        ▲
                      </button>
                      <button
                        type="button"
                        disabled={idx === itemsInSelectedCategory.length - 1}
                        onClick={() => onMoveItemInCategory(idx, 1)}
                        className="px-1 rounded bg-white/10 hover:bg-white/20 disabled:opacity-30 text-sky-200"
                      >
                        ▼
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateItemOverride(item.id, { hidden: !f.hidden })}
                        className="px-1.5 rounded bg-white/10 hover:bg-white/20 text-amber-200 font-bold"
                      >
                        {f.hidden ? '👁' : '✕'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {activeProduct && activeFields && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 bg-[#0b2540] p-2.5 rounded-xl border border-sky-400/25 items-end">
                <div className="md:col-span-1">
                  <span className="block text-[10px] font-bold text-amber-300 mb-1">Αριθμός #</span>
                  <input
                    type="number"
                    min={1}
                    placeholder="-"
                    value={currentComboInputValue}
                    onChange={(e) => {
                      const raw = e.target.value.trim();
                      if (raw === '') {
                        onUpdateItemOverride(activeProduct.id, { comboNumber: null });
                      } else {
                        const num = Number(raw);
                        if (!Number.isNaN(num) && num > 0) {
                          onUpdateItemOverride(activeProduct.id, { comboNumber: num });
                        }
                      }
                    }}
                    className="w-full bg-[#07192c] border border-amber-400/45 rounded-lg px-2 py-1.5 text-amber-200 font-black outline-none focus:border-amber-400"
                  />
                </div>
                <div className="md:col-span-2">
                  <span className="block text-[10px] font-bold text-sky-200 mb-1">Τίτλος (TV)</span>
                  <input
                    type="text"
                    value={activeOverride.title ?? activeFields.title}
                    onChange={(e) => onUpdateItemOverride(activeProduct.id, { title: e.target.value })}
                    className="w-full bg-[#07192c] border border-white/15 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-sky-400"
                  />
                </div>
                <div className="md:col-span-3">
                  <span className="block text-[10px] font-bold text-sky-200 mb-1">Περιγραφή (TV)</span>
                  <input
                    type="text"
                    value={activeOverride.desc ?? activeFields.desc}
                    onChange={(e) => onUpdateItemOverride(activeProduct.id, { desc: e.target.value })}
                    className="w-full bg-[#07192c] border border-white/15 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-sky-400"
                  />
                </div>
                <div className="md:col-span-2">
                  <span className="block text-[10px] font-bold text-sky-200 mb-1">Badge</span>
                  <select
                    value={activeOverride.badge || 'NONE'}
                    onChange={(e) =>
                      onUpdateItemOverride(activeProduct.id, {
                        badge: e.target.value as TvBadgeType,
                      })
                    }
                    className="w-full bg-[#07192c] border border-sky-400/35 rounded-lg px-2 py-1.5 text-white outline-none"
                  >
                    <option value="NONE">Χωρίς badge</option>
                    <option value="POPULAR">🔥 POPULAR</option>
                    <option value="BESTSELLER">⭐ BESTSELLER</option>
                    <option value="NEW">✨ NEW</option>
                    <option value="VEGETARIAN">🌱 VEGETARIAN</option>
                  </select>
                </div>
                <div className="md:col-span-1">
                  <span className="block text-[10px] font-bold text-amber-200 mb-1">Σβησμένη</span>
                  <input
                    type="number"
                    placeholder="-"
                    value={
                      activeOverride.strikePrice !== undefined && activeOverride.strikePrice !== null
                        ? activeOverride.strikePrice
                        : ''
                    }
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      onUpdateItemOverride(activeProduct.id, {
                        strikePrice: val === '' ? null : Number(val),
                      });
                    }}
                    className="w-full bg-[#07192c] border border-amber-400/35 rounded-lg px-2 py-1.5 text-amber-200 outline-none focus:border-amber-400"
                  />
                </div>
                <div className="md:col-span-2">
                  <span className="block text-[10px] font-bold text-sky-200 mb-1">Τιμή (DKK)</span>
                  <input
                    type="number"
                    value={
                      activeOverride.price !== undefined && activeOverride.price !== null
                        ? activeOverride.price
                        : activeFields.price
                    }
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      onUpdateItemOverride(activeProduct.id, {
                        price: val === '' ? null : Number(val),
                      });
                    }}
                    className="w-full bg-[#07192c] border border-white/15 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-sky-400"
                  />
                </div>
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onClearItemOverride(activeProduct.id)}
                    className="px-2 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-sky-100 font-bold"
                  >
                    Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {editorTab === 'photos' && (
          <div className="flex flex-col gap-2.5 bg-white/5 rounded-xl p-3 border border-white/10 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-sky-200">Από προϊόν:</span>
                <select
                  value={selectedPhotoSourceId}
                  onChange={(e) => setSelectedPhotoSourceId(e.target.value)}
                  className="bg-[#0d2b4a] text-white border border-sky-400/40 rounded-lg px-2.5 py-1 font-semibold outline-none"
                >
                  <option value="">Διάλεξε προϊόν με φωτο...</option>
                  {productsWithImages.map((m) => (
                    <option key={m.id} value={String(m.id)}>
                      {m.title_da || m.title_el || m.name} ({m.category})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedPhotoSourceId) onAddPhotoFromProduct(selectedPhotoSourceId);
                  }}
                  className="px-3 py-1 rounded-lg bg-sky-400 hover:bg-sky-300 text-[#07192c] font-black"
                >
                  + Προσθήκη Κάρτας
                </button>
              </div>

              <button
                type="button"
                onClick={onToggleDragMode}
                className={`px-3 py-1 rounded-lg font-bold border ${
                  dragModeEnabled
                    ? 'bg-amber-400 text-[#07192c] border-amber-300'
                    : 'bg-white/10 text-white border-white/20'
                }`}
              >
                {dragModeEnabled
                  ? 'Σύρε κάρτα ή γωνία ↘ για μέγεθος'
                  : 'Ενεργοποίηση Drag & Resize'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2 bg-[#0b2540] p-2.5 rounded-xl border border-amber-300/25 items-end">
              <div className="md:col-span-3">
                <span className="block text-[10px] font-bold text-amber-200 mb-1">
                  Τίτλος κάρτας (εκτός προϊόντων)
                </span>
                <input
                  type="text"
                  placeholder="π.χ. Gyros i Pita / Skepasti / Pita Club"
                  value={standaloneLabel}
                  onChange={(e) => setStandaloneLabel(e.target.value)}
                  className="w-full bg-[#07192c] border border-white/15 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-amber-400"
                />
              </div>
              <div className="md:col-span-5">
                <span className="block text-[10px] font-bold text-sky-200 mb-1">
                  Αρχείο στο Storage (menu-images) ή πλήρες URL
                </span>
                <input
                  type="text"
                  placeholder="π.χ. gyros-infographic.jpg ή https://..."
                  value={standalonePathOrUrl}
                  onChange={(e) => setStandalonePathOrUrl(e.target.value)}
                  className="w-full bg-[#07192c] border border-white/15 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-sky-400"
                />
              </div>
              <div className="md:col-span-2">
                <span className="block text-[10px] font-bold text-sky-200 mb-1">Τιμή (προαιρετικό)</span>
                <input
                  type="number"
                  placeholder="-"
                  value={standalonePrice}
                  onChange={(e) => setStandalonePrice(e.target.value)}
                  className="w-full bg-[#07192c] border border-white/15 rounded-lg px-2.5 py-1.5 text-white outline-none focus:border-sky-400"
                />
              </div>
              <div className="md:col-span-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleCreateStandalonePhoto}
                  className="w-full px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#07192c] font-black"
                >
                  + Προσθήκη Εικόνας
                </button>
              </div>
            </div>

            {showcasePhotos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {showcasePhotos.map((ph) => (
                  <div
                    key={ph.id}
                    className="flex items-center gap-2 bg-[#0e2d4d] border border-sky-300/30 rounded-lg px-2.5 py-1"
                  >
                    <span className="font-bold text-white">{ph.label}</span>
                    {(['sm', 'md', 'lg', 'xl'] as CardScaleSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          onUpdatePhoto(ph.id, {
                            size: sz,
                            widthPx: undefined,
                            heightPx: undefined,
                          })
                        }
                        className={`px-1.5 py-0.5 rounded uppercase font-bold ${
                          !ph.widthPx && ph.size === sz
                            ? 'bg-sky-400 text-[#07192c]'
                            : 'bg-white/10 text-sky-100'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => onUpdatePhoto(ph.id, { showCaption: !ph.showCaption })}
                      className="px-1.5 py-0.5 rounded bg-white/10 text-sky-200 font-semibold"
                    >
                      {ph.showCaption ? 'Ταμπελάκι: ΝΑΙ' : 'Ταμπελάκι: ΟΧΙ'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePhoto(ph.id)}
                      className="px-1.5 py-0.5 rounded bg-red-500/20 hover:bg-red-500/40 text-red-200 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {editorTab === 'display' && (
          <div className="flex flex-col gap-3 bg-white/5 rounded-xl p-3 border border-white/10 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sky-200">Προβολή:</span>
                {(
                  [
                    { id: 'list', label: '📋 Λίστα Κατηγοριών' },
                    { id: 'photo_grid', label: '📸 Photo Grid (4×2)' },
                    { id: 'carousel', label: '🎞️ Full Carousel' },
                    { id: 'split_carousel', label: '🧩 Split Carousel' },
                  ] as const
                ).map((ls) => (
                  <button
                    key={ls.id}
                    type="button"
                    onClick={() =>
                      onUpdateLayoutPatch({ layoutStyle: ls.id as TvLayoutStyle })
                    }
                    className={`px-2.5 py-1 rounded font-bold border ${
                      currentLayoutStyle === ls.id
                        ? 'bg-emerald-400 text-[#07192c] border-emerald-300'
                        : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                    }`}
                  >
                    {ls.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sky-200">Στυλ:</span>
                {(
                  [
                    { id: 'day', label: '☀️ Day' },
                    { id: 'night', label: '🌙 Vibrant Night' },
                    { id: 'auto_22', label: '⚡ Auto 22:00' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onUpdateLayoutPatch({ themeMode: mode.id as TvThemeMode })}
                    className={`px-2.5 py-1 rounded font-bold border ${
                      (layoutSettings.themeMode || 'day') === mode.id
                        ? 'bg-amber-400 text-[#07192c] border-amber-300'
                        : 'bg-white/10 text-white border-white/15 hover:bg-white/20'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {currentLayoutStyle === 'list' && (
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sky-200">Κάτω Ζώνη:</span>
                  {(
                    [
                      { id: 'cards', label: 'Κάρτες' },
                      { id: 'vertical_loop', label: '↻ Λούπα Κάθετων' },
                      { id: 'off', label: 'Κλειστή' },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        onUpdateLayoutPatch({ bottomStripMode: st.id as TvBottomStripMode })
                      }
                      className={`px-2 py-1 rounded font-bold border ${
                        (layoutSettings.bottomStripMode || 'cards') === st.id
                          ? 'bg-sky-400 text-[#07192c] border-sky-300'
                          : 'bg-white/10 text-sky-100 border-white/15 hover:bg-white/20'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              )}

              {(currentLayoutStyle === 'carousel' || currentLayoutStyle === 'split_carousel') && (
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-amber-200">Carousel (δ):</span>
                  {[4, 6, 8, 10].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => onUpdateLayoutPatch({ carouselIntervalSec: sec })}
                      className={`px-2 py-1 rounded font-bold ${
                        (layoutSettings.carouselIntervalSec || 6) === sec
                          ? 'bg-sky-400 text-[#07192c]'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              )}

              {(currentLayoutStyle === 'list' || currentLayoutStyle === 'split_carousel') && (
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sky-200">Στήλες:</span>
                  {([1, 2, 3] as const).map((cols) => (
                    <button
                      key={cols}
                      type="button"
                      onClick={() => onUpdateLayoutPatch({ columnsCount: cols })}
                      className={`px-2.5 py-1 rounded font-bold ${
                        layoutSettings.columnsCount === cols
                          ? 'bg-sky-400 text-[#07192c]'
                          : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {cols}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sky-200">Μέγεθος:</span>
                {[80, 90, 100, 105, 110, 115, 130].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() =>
                      onUpdateLayoutPatch({ fontScalePercent: pct, autoFit: false })
                    }
                    className={`px-2 py-1 rounded font-bold ${
                      !layoutSettings.autoFit && layoutSettings.fontScalePercent === pct
                        ? 'bg-sky-400 text-[#07192c]'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onUpdateLayoutPatch({ autoFit: !layoutSettings.autoFit })}
                  className={`px-2.5 py-1 rounded font-black border ${
                    layoutSettings.autoFit
                      ? 'bg-emerald-400 text-[#07192c] border-emerald-300'
                      : 'bg-white/10 text-emerald-200 border-emerald-400/30'
                  }`}
                >
                  Auto-Fit: {layoutSettings.autoFit ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sky-200">Γλώσσα:</span>
                {(['da', 'en', 'el'] as LangKey[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => onUpdateLayoutPatch({ lang: l })}
                    className={`px-2.5 py-1 rounded font-bold uppercase ${
                      layoutSettings.lang === l
                        ? 'bg-sky-400 text-[#07192c]'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>

              {(
                [
                  { key: 'showHeader', label: 'Header', val: layoutSettings.showHeader },
                  { key: 'showCategoryTitles', label: 'Τίτλοι Κατηγοριών', val: layoutSettings.showCategoryTitles },
                  { key: 'showDescriptions', label: 'Περιγραφές', val: layoutSettings.showDescriptions },
                  { key: 'showStoreCard', label: 'Ωράριο & QR', val: layoutSettings.showStoreCard },
                  { key: 'showBottomBar', label: 'Κάτω Μπάρα', val: layoutSettings.showBottomBar },
                  { key: 'showWeatherCycle', label: 'Θερμοκρασίες Πόλεων', val: Boolean(layoutSettings.showWeatherCycle) },
                ] as const
              ).map((tgl) => (
                <button
                  key={tgl.key}
                  type="button"
                  onClick={() => onUpdateLayoutPatch({ [tgl.key]: !tgl.val })}
                  className={`px-3 py-1 rounded font-bold border ${
                    tgl.val
                      ? 'bg-sky-400 text-[#07192c] border-sky-300'
                      : 'bg-white/10 text-sky-100 border-white/20'
                  }`}
                >
                  {tgl.label}: {tgl.val ? 'ΝΑΙ' : 'ΟΧΙ'}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() =>
                  onUpdateLayoutPatch({ showAlertBanner: !layoutSettings.showAlertBanner })
                }
                className={`px-3 py-1.5 rounded-lg font-black border ${
                  layoutSettings.showAlertBanner
                    ? 'bg-amber-400 text-[#07192c] border-amber-300'
                    : 'bg-white/10 text-amber-200 border-amber-400/30'
                }`}
              >
                {layoutSettings.showAlertBanner ? '🔔 Ειδοποίηση: ΕΝΕΡΓΗ' : '🔕 Ειδοποίηση: ΚΛΕΙΣΤΗ'}
              </button>

              <input
                type="text"
                placeholder="Γράψε μήνυμα για την TV π.χ. Προσφορά για λίγο: Pita + Dip 89 kr"
                value={layoutSettings.alertBannerText || ''}
                onChange={(e) => onUpdateLayoutPatch({ alertBannerText: e.target.value })}
                className="flex-1 min-w-[240px] bg-[#07192c] border border-white/15 rounded-lg px-3 py-1.5 text-white outline-none focus:border-amber-400"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
