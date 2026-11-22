import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Category,
  CounterpartyContact,
  Item,
  ItemImage,
  ItemRequestWithDetails,
  ItemWithDetails,
  Need,
  NeedResponseWithDetails,
  NeedWithDetails,
  NotificationItem,
  Profile,
  PublicProfile,
  ReportWithReporter,
  SharingMethod,
  Transaction,
} from "@/types/database";

export async function fetchPublicProfilesMap(
  supabase: SupabaseClient,
  userIds: string[],
): Promise<Map<string, PublicProfile>> {
  const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
  const map = new Map<string, PublicProfile>();
  if (uniqueIds.length === 0) return map;

  const { data } = await supabase
    .from("public_profiles")
    .select("*")
    .in("id", uniqueIds);

  if (data) {
    for (const row of data as PublicProfile[]) {
      map.set(row.id, row);
    }
  }
  return map;
}

export async function getCategories(
  supabase: SupabaseClient,
  includeInactive = false,
): Promise<Category[]> {
  let query = supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (!includeInactive) {
    query = query.eq("is_active", true);
  }

  const { data } = await query;
  return (data as Category[] | null) ?? [];
}

interface RawItemRow extends Item {
  category: Pick<Category, "id" | "name" | "slug" | "icon_name"> | null;
  images: ItemImage[] | null;
}

async function hydrateItems(
  supabase: SupabaseClient,
  rows: RawItemRow[],
): Promise<ItemWithDetails[]> {
  const ownerMap = await fetchPublicProfilesMap(
    supabase,
    rows.map((r) => r.owner_id),
  );

  return rows.map((row) => ({
    ...row,
    images: [...(row.images ?? [])].sort((a, b) => a.sort_order - b.sort_order),
    owner: ownerMap.get(row.owner_id) ?? null,
  }));
}

export interface ExploreItemsFilter {
  q?: string;
  category?: string;
  method?: SharingMethod | "";
  condition?: string;
  status?: string;
  sort?: "newest" | "oldest";
  limit?: number;
}

export async function getItems(
  supabase: SupabaseClient,
  filters: ExploreItemsFilter = {},
): Promise<{ items: ItemWithDetails[]; error: string | null }> {
  let query = supabase
    .from("items")
    .select(
      `
      *,
      category:categories(id, name, slug, icon_name),
      images:item_images(id, item_id, storage_path, public_url, sort_order, created_at, updated_at)
    `,
    )
    .eq("is_removed", false);

  if (filters.status && ["AVAILABLE", "PENDING", "UNAVAILABLE"].includes(filters.status)) {
    query = query.eq("status", filters.status);
  }

  if (filters.method && ["DONATION", "BORROWING", "EXCHANGE"].includes(filters.method)) {
    query = query.eq("sharing_method", filters.method);
  }

  if (filters.condition && ["NEW", "LIKE_NEW", "GOOD", "FAIR"].includes(filters.condition)) {
    query = query.eq("condition", filters.condition);
  }

  if (filters.category) {
    // Support filtering either by UUID or category slug
    if (/^[0-9a-f-]{36}$/i.test(filters.category)) {
      query = query.eq("category_id", filters.category);
    } else {
      const { data: cat } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", filters.category)
        .maybeSingle();
      if (cat?.id) {
        query = query.eq("category_id", cat.id);
      } else {
        return { items: [], error: null };
      }
    }
  }

  if (filters.q && filters.q.trim()) {
    const safeTerm = filters.q.trim().replace(/[,%()]/g, " ");
    query = query.or(`title.ilike.%${safeTerm}%,description.ilike.%${safeTerm}%,location_note.ilike.%${safeTerm}%`);
  }

  query = query.order("created_at", { ascending: filters.sort === "oldest" });

  if (filters.limit) {
    query = query.limit(filters.limit);
  }

  const { data, error } = await query;
  if (error) {
    return { items: [], error: error.message };
  }

  const hydrated = await hydrateItems(supabase, (data as unknown as RawItemRow[]) ?? []);
  return { items: hydrated, error: null };
}

export async function getRecommendedItems(
  supabase: SupabaseClient,
  currentUserId: string,
  userFaculty: string,
  limit = 4,
): Promise<ItemWithDetails[]> {
  const { items } = await getItems(supabase, {
    status: "AVAILABLE",
    sort: "newest",
    limit: 24,
  });

  const candidates = items.filter((item) => item.owner_id !== currentUserId);
  const facultyLower = userFaculty.trim().toLowerCase();

  // Prioritize items shared by fellow students from the same faculty, then newest available
  candidates.sort((a, b) => {
    const aSameFaculty = a.owner?.faculty?.trim().toLowerCase() === facultyLower ? 1 : 0;
    const bSameFaculty = b.owner?.faculty?.trim().toLowerCase() === facultyLower ? 1 : 0;
    if (aSameFaculty !== bSameFaculty) return bSameFaculty - aSameFaculty;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return candidates.slice(0, limit);
}

export async function getItemById(
  supabase: SupabaseClient,
  itemId: string,
): Promise<ItemWithDetails | null> {
  const { data, error } = await supabase
    .from("items")
    .select(
      `
      *,
      category:categories(id, name, slug, icon_name),
      images:item_images(id, item_id, storage_path, public_url, sort_order, created_at, updated_at)
    `,
    )
    .eq("id", itemId)
    .maybeSingle();

  if (error || !data) return null;
  const hydrated = await hydrateItems(supabase, [data as unknown as RawItemRow]);
  return hydrated[0] ?? null;
}

export async function getUserItems(
  supabase: SupabaseClient,
  userId: string,
): Promise<ItemWithDetails[]> {
  const { data } = await supabase
    .from("items")
    .select(
      `
      *,
      category:categories(id, name, slug, icon_name),
      images:item_images(id, item_id, storage_path, public_url, sort_order, created_at, updated_at)
    `,
    )
    .eq("owner_id", userId)
    .eq("is_removed", false)
    .order("created_at", { ascending: false });

  return hydrateItems(supabase, (data as unknown as RawItemRow[]) ?? []);
}

interface RawNeedRow extends Need {
  category: Pick<Category, "id" | "name" | "slug" | "icon_name"> | null;
}

export interface NeedsFilter {
  q?: string;
  category?: string;
  method?: SharingMethod | "";
  status?: string;
  limit?: number;
}

export async function getNeeds(
  supabase: SupabaseClient,
  filters: NeedsFilter = {},
): Promise<{ needs: NeedWithDetails[]; error: string | null }> {
  let query = supabase
    .from("needs")
    .select(
      `
      *,
      category:categories(id, name, slug, icon_name)
    `,
    )
    .order("created_at", { ascending: false });

  if (filters.status && ["OPEN", "FULFILLED", "CLOSED"].includes(filters.status)) {
    query = query.eq("status", filters.status);
  }

  if (filters.method && ["DONATION", "BORROWING", "EXCHANGE"].includes(filters.method)) {
    query = query.eq("preferred_method", filters.method);
  }

  if (filters.category) {
    if (/^[0-9a-f-]{36}$/i.test(filters.category)) {
      query = query.eq("category_id", filters.category);
    } else {
      const { data: cat } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", filters.category)
        .maybeSingle();
      if (cat?.id) {
        query = query.eq("category_id", cat.id);
      } else {
        return { needs: [], error: null };
      }
    }
  }

  if (filters.q && filters.q.trim()) {
    const safeTerm = filters.q.trim().replace(/[,%()]/g, " ");
    query = query.or(`title.ilike.%${safeTerm}%,description.ilike.%${safeTerm}%`);
  }

  if (filters.limit) {
    query = query.limit(filters.limit);
  }

  const { data, error } = await query;
  if (error) {
    return { needs: [], error: error.message };
  }

  const rows = (data as unknown as RawNeedRow[]) ?? [];
  const needIds = rows.map((r) => r.id);

  // Fetch responses accessible to current user (RLS restricts to need owner, responder, or admin)
  const responsesByNeed = new Map<string, NeedResponseWithDetails[]>();
  const extraUserIds: string[] = [];

  if (needIds.length > 0) {
    const { data: respData } = await supabase
      .from("need_responses")
      .select(
        `
        *,
        offered_item:items(id, title, sharing_method, status)
      `,
      )
      .in("need_id", needIds)
      .order("created_at", { ascending: false });

    const rawResponses = (respData as Array<
      NeedResponseWithDetails & { offered_item: Pick<Item, "id" | "title" | "sharing_method" | "status"> | null }
    > | null) ?? [];

    for (const r of rawResponses) {
      extraUserIds.push(r.responder_id);
      const list = responsesByNeed.get(r.need_id) ?? [];
      list.push(r);
      responsesByNeed.set(r.need_id, list);
    }
  }

  const profileMap = await fetchPublicProfilesMap(supabase, [
    ...rows.map((r) => r.owner_id),
    ...extraUserIds,
  ]);

  const hydrated: NeedWithDetails[] = rows.map((row) => ({
    ...row,
    owner: profileMap.get(row.owner_id) ?? null,
    responses: (responsesByNeed.get(row.id) ?? []).map((resp) => ({
      ...resp,
      responder: profileMap.get(resp.responder_id) ?? null,
    })),
  }));

  return { needs: hydrated, error: null };
}

export async function getNeedById(
  supabase: SupabaseClient,
  needId: string,
): Promise<NeedWithDetails | null> {
  const { data } = await supabase
    .from("needs")
    .select(
      `
      *,
      category:categories(id, name, slug, icon_name)
    `,
    )
    .eq("id", needId)
    .maybeSingle();

  if (!data) return null;
  const row = data as unknown as RawNeedRow;
  const profileMap = await fetchPublicProfilesMap(supabase, [row.owner_id]);
  return {
    ...row,
    owner: profileMap.get(row.owner_id) ?? null,
  };
}

interface RawRequestRow {
  id: string;
  item_id: string;
  requester_id: string;
  owner_id: string;
  sharing_method: SharingMethod;
  status: ItemRequestWithDetails["status"];
  message: string;
  borrow_start_date: string | null;
  borrow_end_date: string | null;
  exchange_item_title: string | null;
  exchange_item_description: string | null;
  owner_note: string | null;
  handover_note: string | null;
  created_at: string;
  updated_at: string;
  item: ItemRequestWithDetails["item"] | null;
  transaction: Transaction | Transaction[] | null;
}

async function hydrateRequests(
  supabase: SupabaseClient,
  rows: RawRequestRow[],
): Promise<ItemRequestWithDetails[]> {
  const profileMap = await fetchPublicProfilesMap(
    supabase,
    rows.flatMap((r) => [r.owner_id, r.requester_id]),
  );

  return rows
    .filter((row): row is RawRequestRow & { item: NonNullable<RawRequestRow["item"]> } => Boolean(row.item))
    .map((row) => {
      const tx = Array.isArray(row.transaction)
        ? (row.transaction[0] ?? null)
        : (row.transaction ?? null);
      return {
        ...row,
        item: {
          ...row.item,
          images: [...(row.item.images ?? [])].sort((a, b) => a.sort_order - b.sort_order),
        },
        owner: profileMap.get(row.owner_id) ?? null,
        requester: profileMap.get(row.requester_id) ?? null,
        transaction: tx,
      };
    });
}

export async function getUserRequests(
  supabase: SupabaseClient,
  userId: string,
): Promise<ItemRequestWithDetails[]> {
  const { data } = await supabase
    .from("item_requests")
    .select(
      `
      *,
      item:items(id, title, sharing_method, condition, status, location_note, images:item_images(id, public_url, sort_order)),
      transaction:transactions(*)
    `,
    )
    .or(`owner_id.eq.${userId},requester_id.eq.${userId}`)
    .order("created_at", { ascending: false });

  return hydrateRequests(supabase, (data as unknown as RawRequestRow[]) ?? []);
}

export async function getRequestById(
  supabase: SupabaseClient,
  requestId: string,
): Promise<{
  request: ItemRequestWithDetails | null;
  counterpartyContact: CounterpartyContact | null;
}> {
  const { data } = await supabase
    .from("item_requests")
    .select(
      `
      *,
      item:items(id, title, sharing_method, condition, status, location_note, images:item_images(id, public_url, sort_order)),
      transaction:transactions(*)
    `,
    )
    .eq("id", requestId)
    .maybeSingle();

  if (!data) {
    return { request: null, counterpartyContact: null };
  }

  const hydrated = await hydrateRequests(supabase, [data as unknown as RawRequestRow]);
  const request = hydrated[0] ?? null;

  let counterpartyContact: CounterpartyContact | null = null;
  if (request && (request.status === "APPROVED" || request.status === "COMPLETED")) {
    const { data: contactRows } = await supabase.rpc("get_request_counterparty_contact", {
      p_request_id: request.id,
    });
    if (Array.isArray(contactRows) && contactRows.length > 0) {
      counterpartyContact = contactRows[0] as CounterpartyContact;
    }
  }

  return { request, counterpartyContact };
}

export async function getNotifications(
  supabase: SupabaseClient,
  userId: string,
): Promise<{ notifications: NotificationItem[]; unreadCount: number }> {
  // Check due borrowings idempotently when viewing notifications
  await supabase.rpc("check_due_borrowings");

  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  const notifications = (data as NotificationItem[] | null) ?? [];
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  return { notifications, unreadCount };
}

export async function getUnreadNotificationCount(
  supabase: SupabaseClient,
  userId: string,
): Promise<number> {
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_read", false);

  return count ?? 0;
}

export async function getAdminOverviewData(supabase: SupabaseClient) {
  const [usersRes, itemsRes, categoriesRes, reportsRes, transactionsRes, needsRes] =
    await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase
        .from("items")
        .select(
          `
          *,
          category:categories(id, name, slug, icon_name),
          images:item_images(id, item_id, storage_path, public_url, sort_order, created_at, updated_at)
        `,
        )
        .order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("sort_order", { ascending: true }),
      supabase.from("reports").select("*").order("created_at", { ascending: false }),
      supabase.from("transactions").select("id, status, sharing_method, created_at"),
      supabase.from("needs").select("id, status"),
    ]);

  const users = (usersRes.data as Profile[] | null) ?? [];
  const items = await hydrateItems(supabase, (itemsRes.data as unknown as RawItemRow[]) ?? []);
  const categories = (categoriesRes.data as Category[] | null) ?? [];
  const rawReports = (reportsRes.data as Array<Omit<ReportWithReporter, "reporter">> | null) ?? [];
  const reporterMap = await fetchPublicProfilesMap(
    supabase,
    rawReports.map((r) => r.reporter_id),
  );
  const reports: ReportWithReporter[] = rawReports.map((r) => ({
    ...r,
    reporter: reporterMap.get(r.reporter_id) ?? null,
  }));

  const transactions = (transactionsRes.data as Pick<Transaction, "id" | "status" | "sharing_method" | "created_at">[] | null) ?? [];
  const needs = (needsRes.data as Array<{ id: string; status: string }> | null) ?? [];

  return {
    users,
    items,
    categories,
    reports,
    stats: {
      totalUsers: users.length,
      suspendedUsers: users.filter((u) => u.is_suspended).length,
      totalItems: items.filter((i) => !i.is_removed).length,
      availableItems: items.filter((i) => !i.is_removed && i.status === "AVAILABLE").length,
      openNeeds: needs.filter((n) => n.status === "OPEN").length,
      completedTransactions: transactions.filter((t) => t.status === "COMPLETED").length,
      openReports: reports.filter((r) => r.status === "OPEN" || r.status === "REVIEWED").length,
    },
  };
}
