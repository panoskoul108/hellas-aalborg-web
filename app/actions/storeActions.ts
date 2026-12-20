'use server'

import { supabaseAdmin } from '@/lib/supabaseAdmin';

const ALLOWED_MENU_ITEM_FIELDS = [
  'title_da',
  'title_en',
  'title_el',
  'desc_da',
  'desc_en',
  'desc_el',
  'price_takeaway',
  'price_delivery',
  'category',
  'image_path',
  'sort_order',
  'popular',
  'vegetarian',
  'featured',
  'is_available',
  'extras',
] as const;

function sanitizeMenuItemPayload(raw: any) {
  const clean: Record<string, any> = {};
  if (!raw || typeof raw !== 'object') return clean;

  for (const field of ALLOWED_MENU_ITEM_FIELDS) {
    if (raw[field] !== undefined) {
      clean[field] = raw[field];
    }
  }
  return clean;
}

export async function logCheckoutErrorAdmin(payload: {
  step: string;
  errorMessage: string;
  errorCode?: string | null;
  orderType?: string;
  itemsCount?: number;
  totalPrice?: number;
  userAgent?: string;
  appVersion?: string;
}) {
  try {
    const safePayload = {
      action_type: 'CHECKOUT_ERROR',
      order_id: null,
      details: {
        company: 'Nordic-mythos 1 ApS',
        step: String(payload?.step || 'unknown').slice(0, 80),
        error_message: String(payload?.errorMessage || 'Unknown error').slice(0, 500),
        error_code: payload?.errorCode ? String(payload.errorCode).slice(0, 60) : null,
        order_type: payload?.orderType || 'takeaway',
        items_count: Number(payload?.itemsCount || 0),
        total_price: Number(payload?.totalPrice || 0),
        user_agent: payload?.userAgent ? String(payload.userAgent).slice(0, 200) : null,
        app_version: payload?.appVersion || null,
        recorded_at: new Date().toISOString(),
      },
    };

    const { error } = await supabaseAdmin.from('action_logs').insert([safePayload]);
    if (error) {
      console.error('Failed to persist checkout error log:', error.message);
    }
  } catch (err) {
    console.error('logCheckoutErrorAdmin unexpected error:', err);
  }
}

export async function updateStoreHours(hoursData: any) {
  const updateData: any = {};
  if (hoursData.open_time !== undefined) updateData.open_time = hoursData.open_time;
  if (hoursData.close_time !== undefined) updateData.close_time = hoursData.close_time;
  if (hoursData.is_closed !== undefined) updateData.is_closed = hoursData.is_closed;

  const { data, error } = await supabaseAdmin
    .from('store_hours')
    .update(updateData)
    .eq('day_of_week', hoursData.day_of_week);

  if (error) {
    console.error("Supabase Error (StoreHours):", error);
    throw new Error(error.message);
  }
  return data;
}

export async function updateStoreSettings(settingsData: any) {
  const { data, error } = await supabaseAdmin
    .from('store_settings')
    .update(settingsData)
    .eq('id', 1)
    .select();

  if (error) {
    console.error("Supabase Error (StoreSettings):", error);
    throw new Error(error.message);
  }
  return data;
}

export async function deleteSupportChat(orderId: number) {
  const { data, error } = await supabaseAdmin
    .from('support_chats')
    .delete()
    .eq('order_id', orderId);

  if (error) {
    console.error("Supabase Error (Delete Chat):", error);
    throw new Error(error.message);
  }
  return data;
}

export async function updateOrderAdmin(orderId: number, updateData: any) {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .update(updateData)
    .eq('id', orderId);

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteOrdersAdmin(orderIds: number[]) {
  const validIds = Array.from(
    new Set(
      (orderIds || [])
        .map((id) => Number(id))
        .filter((id) => Number.isFinite(id) && id > 0)
    )
  );

  if (validIds.length === 0) return { deletedIds: [] };

  // 1. Παίρνουμε snapshot των παραγγελιών πριν διαγραφούν
  const { data: ordersToArchive, error: fetchError } = await supabaseAdmin
    .from('orders')
    .select('*')
    .in('id', validIds);

  if (fetchError) {
    console.error("Supabase Error (Fetch Orders for Trash):", fetchError);
    throw new Error(fetchError.message);
  }

  if (ordersToArchive && ordersToArchive.length > 0) {
    const trashRows = ordersToArchive.map((row: any) => ({
      original_order_id: Number(row.id),
      order_number: row.order_number ? String(row.order_number) : String(row.id),
      order_snapshot: row,
    }));

    const { error: trashError } = await supabaseAdmin
      .from('deleted_orders_trash')
      .insert(trashRows);

    if (trashError) {
      console.error("Supabase Error (Insert Orders Trash):", trashError);
      throw new Error(trashError.message);
    }
  }

  // 2. Καθαρίζουμε πρώτα τα σχετικά support_chats για αποφυγή foreign key conflict
  const { error: chatError } = await supabaseAdmin
    .from('support_chats')
    .delete()
    .in('order_id', validIds);

  if (chatError) {
    console.error("Supabase Error (Delete Order Support Chats):", chatError);
    throw new Error(chatError.message);
  }

  // Αν υπάρχει πίνακας logs με order_id, δοκιμάζουμε να καθαρίσουμε σχετικές εγγραφές
  for (const logTable of ['action_logs', 'order_logs', 'activity_logs']) {
    const { error: logErr } = await supabaseAdmin
      .from(logTable)
      .delete()
      .in('order_id', validIds);

    if (logErr && logErr.code !== '42P01' && logErr.code !== 'PGRST205') {
      console.warn(`Log cleanup warning on ${logTable}:`, logErr.message);
    }
  }

  // 3. Εκτελούμε τη διαγραφή από το orders
  const { error: deleteError } = await supabaseAdmin
    .from('orders')
    .delete()
    .in('id', validIds);

  if (deleteError) {
    console.error("Supabase Error (Delete Orders):", deleteError);
    throw new Error(deleteError.message);
  }

  return { deletedIds: validIds };
}

export async function getDeletedOrdersTrashAdmin() {
  const nowIso = new Date().toISOString();
  const { data, error } = await supabaseAdmin
    .from('deleted_orders_trash')
    .select('id, original_order_id, order_number, order_snapshot, deleted_at, expires_at')
    .gt('expires_at', nowIso)
    .order('deleted_at', { ascending: false });

  if (error) {
    console.error("Supabase Error (Get Trash Orders):", error);
    throw new Error(error.message);
  }
  return data || [];
}

export async function restoreOrderFromTrashAdmin(trashId: number) {
  const validTrashId = Number(trashId);
  if (!Number.isFinite(validTrashId) || validTrashId <= 0) {
    throw new Error("Invalid trash id");
  }

  const { data: trashRow, error: fetchErr } = await supabaseAdmin
    .from('deleted_orders_trash')
    .select('*')
    .eq('id', validTrashId)
    .single();

  if (fetchErr || !trashRow) {
    throw new Error(fetchErr?.message || "Trash record not found");
  }

  const snapshot = trashRow.order_snapshot;
  if (!snapshot || typeof snapshot !== 'object') {
    throw new Error("Invalid order snapshot");
  }

  const { error: insertErr } = await supabaseAdmin
    .from('orders')
    .insert([snapshot]);

  if (insertErr) {
    console.error("Supabase Error (Restore Order):", insertErr);
    throw new Error(insertErr.message);
  }

  const { error: delTrashErr } = await supabaseAdmin
    .from('deleted_orders_trash')
    .delete()
    .eq('id', validTrashId);

  if (delTrashErr) {
    console.error("Supabase Error (Remove Restored From Trash):", delTrashErr);
    throw new Error(delTrashErr.message);
  }

  return { restoredOrderId: snapshot.id ?? trashRow.original_order_id };
}

export async function purgeDeletedOrderTrashAdmin(trashId: number) {
  const validTrashId = Number(trashId);
  if (!Number.isFinite(validTrashId) || validTrashId <= 0) {
    throw new Error("Invalid trash id");
  }

  const { error } = await supabaseAdmin
    .from('deleted_orders_trash')
    .delete()
    .eq('id', validTrashId);

  if (error) {
    console.error("Supabase Error (Purge Trash Order):", error);
    throw new Error(error.message);
  }

  return { purgedId: validTrashId };
}

export async function rollbackOrderLoyaltyAdmin(payload: any) {
  const { data, error } = await supabaseAdmin.rpc('rollback_order_loyalty', payload);
  if (error) throw new Error(error.message);
  return data;
}

export async function insertSupportChatAdmin(chatData: any) {
  const { data, error } = await supabaseAdmin.from('support_chats').insert([chatData]);
  if (error) throw new Error(error.message);
  return data;
}

export async function updateProductAvailability(productId: number, isAvailable: boolean) {
  const { data, error } = await supabaseAdmin
    .from('menu_items')
    .update({ is_available: isAvailable })
    .eq('id', productId);

  if (error) {
    console.error("Supabase Error (Update Product):", error);
    throw new Error(error.message);
  }
  return data;
}

// ACTIONS ΓΙΑ ΤΑ ΠΡΟΪΟΝΤΑ ΚΑΙ ΤΟΝ ΚΑΤΑΛΟΓΟ
export async function insertMenuItemAdmin(itemData: any) {
  const payload = sanitizeMenuItemPayload(itemData);
  const { data, error } = await supabaseAdmin.from('menu_items').insert([payload]).select();
  if (error) {
    console.error("Supabase Error (Insert Menu Item):", error);
    throw new Error(error.message);
  }
  return data;
}

export async function updateMenuItemAdmin(itemId: number, updateData: any) {
  const payload = sanitizeMenuItemPayload(updateData);
  const { data, error } = await supabaseAdmin
    .from('menu_items')
    .update(payload)
    .eq('id', itemId)
    .select();

  if (error) {
    console.error("Supabase Error (Update Menu Item):", error);
    throw new Error(error.message);
  }
  return data;
}

export async function deleteMenuItemAdmin(itemId: number) {
  const { data, error } = await supabaseAdmin.from('menu_items').delete().eq('id', itemId);
  if (error) throw new Error(error.message);
  return data;
}

export async function bulkUpdateMenuSortOrderAdmin(updates: { id: number; sort_order: number }[]) {
  const updatePromises = updates.map(update =>
    supabaseAdmin.from('menu_items').update({ sort_order: update.sort_order }).eq('id', update.id)
  );

  const results = await Promise.all(updatePromises);
  const failed = results.find(res => res.error);
  if (failed && failed.error) throw new Error(failed.error.message);

  return true;
}

export async function uploadReceiptAdmin(formData: FormData) {
  const file = formData.get('file') as File;
  const fileName = formData.get('fileName') as string;

  if (!file || !fileName) {
    throw new Error("Missing file or fileName");
  }

  const { data, error } = await supabaseAdmin
    .storage
    .from('receipts')
    .upload(fileName, file);

  if (error) {
    console.error("Supabase Error (Upload Receipt):", error);
    throw new Error(error.message);
  }

  return data;
}

export async function getReceiptUrlAdmin(fileName: string) {
  const { data, error } = await supabaseAdmin
    .storage
    .from('receipts')
    .createSignedUrl(fileName, 60);

  if (error) throw new Error(error.message);
  return data.signedUrl;
}

// === PUSH NOTIFICATIONS ΓΙΑ ΤΟ ΚΙΝΗΤΟ ΤΟΥ ΚΑΤΑΣΤΗΜΑΤΟΣ ===
export async function saveAdminPushSubscription(
  sub: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  },
  deviceLabel = 'Shop Mobile'
) {
  const { error } = await supabaseAdmin
    .from('admin_push_subscriptions')
    .upsert(
      {
        endpoint: sub.endpoint,
        p256dh: sub.keys.p256dh,
        auth: sub.keys.auth,
        device_label: deviceLabel,
      },
      { onConflict: 'endpoint' }
    );

  if (error) {
    console.error('Supabase Error (Save Push Sub):', error);
    throw new Error(error.message);
  }
  return { success: true };
}

export async function removeAdminPushSubscription(endpoint: string) {
  const { error } = await supabaseAdmin
    .from('admin_push_subscriptions')
    .delete()
    .eq('endpoint', endpoint);

  if (error) {
    console.error('Supabase Error (Remove Push Sub):', error);
    throw new Error(error.message);
  }
  return { success: true };
}
