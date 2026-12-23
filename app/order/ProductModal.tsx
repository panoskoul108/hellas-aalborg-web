'use client';
import React, { useState, useEffect, useMemo } from 'react';

export default function ProductModal({
  activeProduct,
  lang,
  closeModal,
  addToCart,
  editCartItem,
  editingCartItem,
  supabaseImageUrl,
}: any) {
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [selections, setSelections] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (activeProduct) {
      setQuantity(editingCartItem ? editingCartItem.quantity : activeProduct.quantity || 1);
      setNote(activeProduct.note || '');
      setSelections(activeProduct.rawSelections || {});
    }
  }, [activeProduct, editingCartItem]);

  const isEditing = !!editingCartItem?.cartId;
  const title =
    activeProduct?.[`title_${lang}`] ||
    activeProduct?.title_da ||
    activeProduct?.title_el ||
    activeProduct?.name ||
    '';
  const desc = activeProduct?.[`desc_${lang}`] || activeProduct?.desc_da || '';

  const basePrice = Number(
    activeProduct?.original_price || activeProduct?.price_takeaway || activeProduct?.price || 0
  );
  const addBtnText = isEditing
    ? lang === 'da'
      ? 'GEM ÆNDRINGER'
      : lang === 'en'
      ? 'SAVE CHANGES'
      : 'ΑΠΟΘΗΚΕΥΣΗ'
    : lang === 'da'
    ? 'TILFØJ'
    : lang === 'en'
    ? 'ADD'
    : 'ΠΡΟΣΘΗΚΗ';

  const extras: Record<string, any> = useMemo(() => {
    if (!activeProduct?.extras) return {};
    try {
      const parsed =
        typeof activeProduct.extras === 'string'
          ? JSON.parse(activeProduct.extras)
          : activeProduct.extras;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }, [activeProduct?.extras]);

  const sortedGroupKeys = useMemo(() => {
    const keys = Object.keys(extras);
    return keys
      .map((key, idx) => ({
        key,
        idx,
        sortOrder: typeof extras[key]?.sort_order === 'number' ? extras[key].sort_order : idx,
      }))
      .sort((a, b) => {
        if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
        return a.idx - b.idx;
      })
      .map((entry) => entry.key);
  }, [extras]);

  const getGroupTitle = (group: any, key: string) =>
    group?.[`title_${lang}`] || group?.title_da || key;
  const getOptLabel = (opt: any) => opt?.[`label_${lang}`] || opt?.label_da || opt?.name || '';

  let extraPrice = 0;
  sortedGroupKeys.forEach((groupKey) => {
    const group = extras[groupKey];
    if (group && Array.isArray(group.options)) {
      (selections[groupKey] || []).forEach((optName) => {
        const optionDef = group.options.find((o: any) => o.name === optName);
        if (optionDef) extraPrice += Number(optionDef.price || 0);
      });
    }
  });

  const totalPrice = (basePrice + extraPrice) * quantity;

  const checkIsRequired = (group: any) => {
    if (!group) return false;
    if (group.type && String(group.type).trim().toLowerCase() === 'single') return true;
    if (group.required === true || String(group.required).trim().toLowerCase() === 'true')
      return true;
    if (group.isRequired === true || String(group.isRequired).trim().toLowerCase() === 'true')
      return true;
    return false;
  };

  const handleSelect = (
    groupKey: string,
    optionName: string,
    isRadio: boolean,
    maxVal: number
  ) => {
    setSelections((prev) => {
      const currentSelections = prev[groupKey] || [];
      if (isRadio) return { ...prev, [groupKey]: [optionName] };
      if (currentSelections.includes(optionName)) {
        return { ...prev, [groupKey]: currentSelections.filter((n) => n !== optionName) };
      }
      if (maxVal > 0 && currentSelections.length >= maxVal) return prev;
      return { ...prev, [groupKey]: [...currentSelections, optionName] };
    });
  };

  const handleAdd = () => {
    for (const groupKey of sortedGroupKeys) {
      const group = extras[groupKey];
      const isRequired = checkIsRequired(group);

      if (isRequired && (!selections[groupKey] || selections[groupKey].length === 0)) {
        alert(
          lang === 'da'
            ? `Vælg mindst én: ${getGroupTitle(group, groupKey)}`
            : lang === 'en'
            ? `Please select at least one: ${getGroupTitle(group, groupKey)}`
            : `Παρακαλώ επιλέξτε τουλάχιστον 1: ${getGroupTitle(group, groupKey)}`
        );
        return;
      }
    }

    const flatSelections: string[] = [];
    sortedGroupKeys.forEach((groupKey) => {
      const group = extras[groupKey];
      if (group && Array.isArray(group.options)) {
        (selections[groupKey] || []).forEach((optName) => {
          const optionDef = group.options.find((o: any) => o.name === optName);
          if (optionDef) {
            const label = getOptLabel(optionDef);
            const priceStr = Number(optionDef.price) > 0 ? ` (+${optionDef.price} kr.)` : '';
            flatSelections.push(`${label}${priceStr}`);
          }
        });
      }
    });

    const finalProduct = {
      ...activeProduct,
      original_price: basePrice,
      final_price: basePrice + extraPrice,
      price_takeaway: basePrice + extraPrice,
      selectedOptions: flatSelections,
      rawSelections: selections,
      note,
    };

    if (isEditing && editCartItem) {
      editCartItem(editingCartItem.cartId, finalProduct, quantity);
    } else {
      addToCart(finalProduct, quantity);
    }

    closeModal();
  };

  if (!activeProduct) return null;

  return (
    <div
      className="fixed inset-0 bg-[#0C2D48]/60 z-[100] flex items-end md:items-center justify-center pt-2 px-1.5 sm:p-4 backdrop-blur-sm"
      onClick={closeModal}
    >
      <div
        className="bg-[#F4FAFF] text-[#0C2D48] w-full max-h-[94dvh] md:max-w-xl md:max-h-[90vh] rounded-t-3xl md:rounded-3xl overflow-hidden flex flex-col shadow-2xl border border-[#BAE6FD]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-64 sm:h-72 shrink-0 bg-[#E6F6FC] overflow-hidden">
          <button
            type="button"
            onClick={closeModal}
            aria-label="Close"
            className="absolute top-3 right-3 w-10 h-10 bg-white/95 text-[#0C2D48] rounded-full flex items-center justify-center font-black text-lg hover:bg-white transition-colors shadow-md z-10 border border-[#BAE6FD]"
          >
            ✕
          </button>
          {activeProduct?.image_path ? (
            <img
              src={`${supabaseImageUrl}${activeProduct.image_path}`}
              alt={title}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-5xl">🍽️</div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#F4FAFF] to-transparent pointer-events-none" />
        </div>

        <div className="px-5 pt-3 pb-6 overflow-y-auto flex-1">
          <h2 className="text-2xl font-black text-[#0C2D48] uppercase tracking-tight mb-1">
            {title}
          </h2>
          <p className="text-[#0E7490] font-black text-lg mb-2">{basePrice} DKK</p>
          <p className="text-[#0C2D48]/75 text-sm mb-6 leading-relaxed">{desc}</p>

          {sortedGroupKeys.length > 0 && (
            <div className="flex flex-col gap-5 mb-6">
              {sortedGroupKeys.map((groupKey) => {
                const group = extras[groupKey];
                const maxVal = Number(group.max) || 0;
                const isRequired = checkIsRequired(group);
                const isRadio = isRequired && maxVal <= 1;
                const currentSelections = selections[groupKey] || [];

                return (
                  <div
                    key={groupKey}
                    className="bg-white p-4 rounded-2xl border border-[#BAE6FD] shadow-sm"
                  >
                    <div className="flex justify-between items-center gap-2 mb-3.5">
                      <h3 className="font-extrabold text-[#0C2D48] text-sm uppercase tracking-wide">
                        {getGroupTitle(group, groupKey)}
                      </h3>

                      <span
                        className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-md shrink-0 ${
                          isRequired
                            ? 'bg-[#E6F6FC] text-[#0E7490] border border-[#BAE6FD]'
                            : 'bg-[#F4FAFF] text-[#0C2D48]/65 border border-[#BAE6FD]/70'
                        }`}
                      >
                        {isRequired
                          ? maxVal > 1
                            ? lang === 'da'
                              ? `OBLIGATORISK (MAX ${maxVal})`
                              : lang === 'en'
                              ? `REQUIRED (MAX ${maxVal})`
                              : `ΥΠΟΧΡΕΩΤΙΚΟ (ΕΩΣ ${maxVal})`
                            : lang === 'da'
                            ? 'OBLIGATORISK (Vælg 1)'
                            : lang === 'en'
                            ? 'REQUIRED (Select 1)'
                            : 'ΥΠΟΧΡΕΩΤΙΚΟ (Επιλέξτε 1)'
                          : maxVal > 0
                          ? lang === 'da'
                            ? `VALGFRIT (MAX ${maxVal})`
                            : lang === 'en'
                            ? `OPTIONAL (MAX ${maxVal})`
                            : `ΠΡΟΑΙΡΕΤΙΚΟ (ΕΩΣ ${maxVal})`
                          : lang === 'da'
                          ? 'VALGFRIT'
                          : lang === 'en'
                          ? 'OPTIONAL'
                          : 'ΠΡΟΑΙΡΕΤΙΚΟ'}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2">
                      {(Array.isArray(group.options) ? group.options : []).map(
                        (opt: any, idx: number) => {
                          const isSelected = currentSelections.includes(opt.name);
                          const isDisabled =
                            !isRadio &&
                            !isSelected &&
                            maxVal > 0 &&
                            currentSelections.length >= maxVal;

                          return (
                            <label
                              key={idx}
                              className={`flex items-center justify-between p-3.5 rounded-xl border transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-[#0284C7] bg-[#E6F6FC]'
                                  : 'border-[#BAE6FD] bg-[#F4FAFF]/60 hover:bg-[#E6F6FC]/60'
                              } ${isDisabled ? 'opacity-45 cursor-not-allowed' : ''}`}
                            >
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-5 h-5 shrink-0 flex items-center justify-center border-2 transition-colors ${
                                    isRadio ? 'rounded-full' : 'rounded-md'
                                  } ${
                                    isSelected
                                      ? 'border-[#0284C7] bg-[#0284C7]'
                                      : 'border-[#0284C7]/45 bg-white'
                                  }`}
                                >
                                  {isSelected && (
                                    <span
                                      className={
                                        isRadio
                                          ? 'w-2 h-2 rounded-full bg-white'
                                          : 'w-3 h-3 bg-white'
                                      }
                                      style={
                                        !isRadio
                                          ? {
                                              clipPath:
                                                'polygon(14% 44%, 0 65%, 50% 100%, 100% 16%, 80% 0%, 43% 62%)',
                                            }
                                          : undefined
                                      }
                                    />
                                  )}
                                </div>
                                <span
                                  className={`text-sm font-bold ${
                                    isSelected ? 'text-[#0C2D48]' : 'text-[#0C2D48]/85'
                                  }`}
                                >
                                  {getOptLabel(opt)}
                                </span>
                              </div>
                              <span className="text-xs font-extrabold text-[#0E7490]">
                                {Number(opt.price) > 0 ? `+${opt.price} kr.` : ''}
                              </span>
                              <input
                                type={isRadio ? 'radio' : 'checkbox'}
                                name={groupKey}
                                checked={isSelected}
                                disabled={isDisabled}
                                onChange={() =>
                                  handleSelect(groupKey, opt.name, isRadio, maxVal)
                                }
                                className="hidden"
                              />
                            </label>
                          );
                        }
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mb-1">
            <label className="text-[10px] font-black text-[#0E7490] uppercase tracking-widest block mb-2">
              {lang === 'da'
                ? 'Kommentarer / Særlige instruktioner'
                : lang === 'en'
                ? 'Comments / Special Instructions'
                : 'ΣΧΟΛΙΑ / ΕΙΔΙΚΕΣ ΟΔΗΓΙΕΣ'}
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="..."
              className="w-full bg-white border border-[#BAE6FD] rounded-xl p-4 text-[#0C2D48] text-sm outline-none focus:border-[#0284C7] resize-none h-24 placeholder:text-[#0C2D48]/45"
            />
          </div>
        </div>

        <div className="p-4 md:p-5 border-t border-[#BAE6FD] bg-white shrink-0 flex flex-col md:flex-row items-stretch md:items-center gap-3.5">
          <div className="flex items-center justify-between md:justify-start gap-4 bg-[#F4FAFF] rounded-xl p-2 md:p-1.5 border border-[#BAE6FD]">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-11 h-11 md:w-10 md:h-10 flex items-center justify-center text-[#0C2D48] bg-white hover:bg-[#E6F6FC] rounded-lg font-black text-2xl transition-colors border border-[#BAE6FD]"
            >
              -
            </button>
            <span className="font-black text-xl md:text-lg w-8 text-center text-[#0C2D48]">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="w-11 h-11 md:w-10 md:h-10 flex items-center justify-center text-[#0C2D48] bg-white hover:bg-[#E6F6FC] rounded-lg font-black text-2xl transition-colors border border-[#BAE6FD]"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className="flex-1 bg-[#0284C7] hover:bg-[#0369A1] text-white font-black py-4 rounded-xl shadow-md transition-transform active:scale-95 flex justify-between px-6 uppercase tracking-wider items-center"
          >
            <span className="text-sm md:text-base">{addBtnText}</span>
            <span className="bg-white/15 px-3 py-1.5 rounded-lg text-sm md:text-base">
              {totalPrice} DKK
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
