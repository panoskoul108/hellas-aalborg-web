import { useState, useEffect } from 'react';

const DRAFT_CART_STORAGE_KEY = 'hellas_landing_draft_cart';
const CART_STORAGE_KEY = 'hellas_cart';

export function useCart(loyaltyDiscount: number = 0) {
  const [cart, setCart] = useState<{ item: any; quantity: number; cartId: string }[]>([]);
  const [isCartLoaded, setIsCartLoaded] = useState(false);

  // 1. ΦΟΡΤΩΣΗ (hellas_cart + συγχώνευση/εφαρμογή draft καλαθιού από το landing page)
  useEffect(() => {
    let initialCart: { item: any; quantity: number; cartId: string }[] = [];

    const savedCart = localStorage.getItem(CART_STORAGE_KEY);
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) initialCart = parsed;
      } catch {
        // Αγνοούμε κατεστραμμένο JSON
      }
    }

    const draftCartRaw = localStorage.getItem(DRAFT_CART_STORAGE_KEY);
    if (draftCartRaw) {
      try {
        const draftCart = JSON.parse(draftCartRaw);
        if (Array.isArray(draftCart) && draftCart.length > 0) {
          const normalizedDraft = draftCart.map((entry: any, idx: number) => ({
            cartId:
              entry.cartId ||
              `draft-${entry.item?.id ?? idx}-${Date.now().toString()}-${idx}`,
            quantity: Math.max(1, Number(entry.quantity || 1)),
            item: {
              ...entry.item,
              final_price: Number(
                entry.item?.final_price ??
                  entry.item?.price_takeaway ??
                  entry.item?.price ??
                  0
              ),
              selectedOptions: Array.isArray(entry.item?.selectedOptions)
                ? entry.item.selectedOptions
                : [],
              note: entry.item?.note || '',
            },
          }));

          // Αν ο πελάτης έρχεται από το landing με έτοιμο Your sum, το κρατάμε ως ενεργό καλάθι
          // (ή αν θες να προστίθεται πάνω στο υπάρχον, άλλαξε τη γραμμή σε [...initialCart, ...normalizedDraft])
          initialCart = normalizedDraft;
        }
      } catch {
        // Αγνοούμε κατεστραμμένο draft JSON
      } finally {
        localStorage.removeItem(DRAFT_CART_STORAGE_KEY);
      }
    }

    setCart(initialCart);
    setIsCartLoaded(true);
  }, []);

  // 2. ΑΠΟΘΗΚΕΥΣΗ
  useEffect(() => {
    if (isCartLoaded) {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    }
  }, [cart, isCartLoaded]);

  // Υπολογισμός τιμής πιάτου
  const getItemPrice = (item: any) =>
    Number(item.final_price || item.price_takeaway || item.price || 0);

  // Προσθήκη ή Ενημέρωση στο Καλάθι
  const addToCart = (item: any, quantity: number = 1) => {
    setCart((prev) => {
      if (item.cartId) {
        return prev.map((cartItem) =>
          cartItem.cartId === item.cartId
            ? { item, quantity, cartId: item.cartId }
            : cartItem
        );
      }
      const cartId =
        item.id +
        (item.selectedOptions?.join('-') || '') +
        (item.note || '') +
        Date.now().toString();
      return [...prev, { item, quantity, cartId }];
    });
  };

  // Επεξεργασία Υπάρχοντος Προϊόντος (Αντικατάσταση)
  const editCartItem = (cartId: string, updatedItem: any, newQuantity: number) => {
    setCart((prevCart) =>
      prevCart.map((cartItem) =>
        cartItem.cartId === cartId
          ? { item: updatedItem, quantity: newQuantity, cartId: cartId }
          : cartItem
      )
    );
  };

  // Αφαίρεση από το Καλάθι
  const removeFromCart = (cartId: string) => {
    setCart((prev) => prev.filter((cartItem) => cartItem.cartId !== cartId));
  };

  // Αυξομείωση Ποσότητας (+ / -)
  const updateQuantity = (cartId: string, delta: number) => {
    setCart((prev) =>
      prev.map((cartItem) =>
        cartItem.cartId === cartId
          ? cartItem.quantity + delta > 0
            ? { ...cartItem, quantity: cartItem.quantity + delta }
            : cartItem
          : cartItem
      )
    );
  };

  // Καθαρισμός Καλαθιού
  const clearCart = () => setCart([]);

  // Οικονομικοί Υπολογισμοί
  const subtotal = cart.reduce(
    (total, cartItem) => total + getItemPrice(cartItem.item) * cartItem.quantity,
    0
  );
  const finalTotal = Math.max(0, subtotal - loyaltyDiscount);
  const vatMoms = Number((finalTotal * 0.2).toFixed(2));

  return {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    editCartItem,
    clearCart,
    subtotal,
    finalTotal,
    vatMoms,
    getItemPrice,
  };
}
