import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { getSupabaseConfig } from "@/lib/supabase/config";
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
  OfferNegotiation,
  Profile,
  PublicProfile,
  ReportWithReporter,
  SharingMethod,
  Transaction,
} from "@/types/database";

function formatSupabaseQueryError(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (
    lower.includes("<!doctype html") ||
    lower.includes("<html") ||
    lower.includes("fetch failed") ||
    lower.includes("enotfound") ||
    lower.includes("econnrefused")
  ) {
    return "Koneksi ke server database sementara tidak tersedia. Pastikan proyek Supabase sedang aktif lalu muat ulang halaman.";
  }

  if (
    lower.includes("allow_buyout") ||
    lower.includes("buyout_reference_price") ||
    lower.includes("offer_negotiations")
  ) {
    return "Skema database belum diperbarui untuk fitur Tawar Beli. Jalankan migrasi SQL 202612120001 dan 202612120002 di Supabase SQL Editor.";
  }

  return rawMessage.length > 220 ? `${rawMessage.slice(0, 220)}...` : rawMessage;
}

const getCachedActiveCategories = unstable_cache(
  async (): Promise<Category[]> => {
    const config = getSupabaseConfig();
    if (!config) return [];

    const publicClient = createSupabaseClient(config.url, config.publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data } = await publicClient
      .from("categories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    return (data as Category[] | null) ?? [];
  },
  ["active-categories-v1"],
  { revalidate: 300, tags: ["categories"] },
);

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
  if (!includeInactive) {
    const cached = await getCachedActiveCategories();
    if (cached.length > 0) return cached;
  }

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

function createPublicReadClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config) return null;
  return createSupabaseClient(config.url, config.publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const fetchCachedPublicItems = unstable_cache(
  async (
    method: string,
    buyoutOnly: boolean,
    categorySlugOrId: string,
    condition: string,
    sort: "newest" | "oldest",
    limit: number,
  ): Promise<ItemWithDetails[]> => {
    const publicClient = createPublicReadClient();
    if (!publicClient) return [];

    let query = publicClient
      .from("items")
      .select(
        `
        *,
        category:categories(id, name, slug, icon_name),
        images:item_images(id, item_id, storage_path, public_url, sort_order, created_at, updated_at)
      `,
      )
      .eq("is_removed", false)
      .eq("status", "AVAILABLE");

    if (method && ["DONATION", "BORROWING", "EXCHANGE"].includes(method)) {
      query = query.eq("sharing_method", method);
    }

    if (condition && ["NEW", "LIKE_NEW", "GOOD", "FAIR"].includes(condition)) {
      query = query.eq("condition", condition);
    }

    if (buyoutOnly) {
      query = query.eq("allow_buyout", true);
    }

    if (categorySlugOrId) {
      if (/^[0-9a-f-]{36}$/i.test(categorySlugOrId)) {
        query = query.eq("category_id", categorySlugOrId);
      } else {
        const cachedCats = await getCachedActiveCategories();
        const matched = cachedCats.find((c) => c.slug === categorySlugOrId);
        if (!matched) return [];
        query = query.eq("category_id", matched.id);
      }
    }

    query = query.order("created_at", { ascending: sort === "oldest" });
    if (limit > 0) {
      query = query.limit(limit);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    return hydrateItems(publicClient, (data as unknown as RawItemRow[]) ?? []);
  },
  ["public-available-items-v1"],
  { revalidate: 30, tags: ["items"] },
);

export async function getPublicAvailableItems(
  supabase: SupabaseClient,
  filters: {
    method?: SharingMethod | "";
    buyoutOnly?: boolean;
    category?: string;
    condition?: string;
    sort?: "newest" | "oldest";
    limit?: number;
  } = {},
): Promise<{ items: ItemWithDetails[]; error: string | null }> {
  try {
    const items = await fetchCachedPublicItems(
      filters.method ?? "",
      Boolean(filters.buyoutOnly),
      filters.category ?? "",
      filters.condition ?? "",
      filters.sort ?? "newest",
      filters.limit ?? 0,
    );
    return { items, error: null };
  } catch {
    return getItems(supabase, {
      ...filters,
      status: "AVAILABLE",
    });
  }
}

const fetchCachedPublicOpenNeeds = unstable_cache(
  async (limit: number): Promise<NeedWithDetails[]> => {
    const publicClient = createPublicReadClient();
    if (!publicClient) return [];

    let query = publicClient
      .from("needs")
      .select(
        `
        *,
        category:categories(id, name, slug, icon_name)
      `,
      )
      .eq("status", "OPEN")
      .order("created_at", { ascending: false });

    if (limit > 0) {
      query = query.limit(limit);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }

    const rows = (data as unknown as RawNeedRow[]) ?? [];
    if (rows.length === 0) return [];

    const profileMap = await fetchPublicProfilesMap(
      publicClient,
      rows.map((r) => r.owner_id),
    );

    return rows.map((row) => ({
      ...row,
      owner: profileMap.get(row.owner_id) ?? null,
      responses: [],
    }));
  },
  ["public-open-needs-v1"],
  { revalidate: 30, tags: ["needs"] },
);

export async function getPublicOpenNeeds(
  supabase: SupabaseClient,
  limit = 4,
): Promise<{ needs: NeedWithDetails[]; error: string | null }> {
  try {
    const needs = await fetchCachedPublicOpenNeeds(limit);
    return { needs, error: null };
  } catch {
    return getNeeds(supabase, { status: "OPEN", limit, includeResponses: false });
  }
}

interface RawItemRow extends Item {
  category: Pick<Category, "id" | "name" | "slug" | "icon_name"> | null;
  images: ItemImage[] | null;
}

function mapHydratedItems(
  rows: RawItemRow[],
  ownerMap: Map<string, PublicProfile>,
): ItemWithDetails[] {
  return rows.map((row) => ({
    ...row,
    images: [...(row.images ?? [])].sort((a, b) => a.sort_order - b.sort_order),
    owner: ownerMap.get(row.owner_id) ?? null,
  }));
}

async function hydrateItems(
  supabase: SupabaseClient,
  rows: RawItemRow[],
): Promise<ItemWithDetails[]> {
  if (rows.length === 0) return [];
  const ownerMap = await fetchPublicProfilesMap(
    supabase,
    rows.map((r) => r.owner_id),
  );
  return mapHydratedItems(rows, ownerMap);
}

export interface ExploreItemsFilter {
  q?: string;
  category?: string;
  method?: SharingMethod | "";
  condition?: string;
  status?: string;
  buyoutOnly?: boolean;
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

  if (filters.buyoutOnly) {
    query = query.eq("allow_buyout", true);
  }

  if (filters.category) {
    if (/^[0-9a-f-]{36}$/i.test(filters.category)) {
      query = query.eq("category_id", filters.category);
    } else {
      const cachedCats = await getCachedActiveCategories();
      const matchedCat = cachedCats.find((c) => c.slug === filters.category);
      if (matchedCat) {
        query = query.eq("category_id", matchedCat.id);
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
  }

  if (filters.q && filters.q.trim()) {
    const safeTerm = filters.q.trim().replace(/[,%()]/g, " ");
    query = query.or(
      `title.ilike.%${safeTerm}%,description.ilike.%${safeTerm}%,location_note.ilike.%${safeTerm}%`,
    );
  }

  query = query.order("created_at", { ascending: filters.sort === "oldest" });

  if (filters.limit) {
    query = query.limit(filters.limit);
  }

  const { data, error } = await query;
  if (error) {
    return { items: [], error: formatSupabaseQueryError(error.message) };
  }

  const hydrated = await hydrateItems(supabase, (data as unknown as RawItemRow[]) ?? []);
  return { items: hydrated, error: null };
}

export function deriveRecommendedItems(
  pool: ItemWithDetails[],
  currentUserId: string,
  userFaculty: string,
  limit = 4,
): ItemWithDetails[] {
  const candidates = pool.filter(
    (item) => item.status === "AVAILABLE" && item.owner_id !== currentUserId,
  );
  const facultyLower = userFaculty.trim().toLowerCase();

  candidates.sort((a, b) => {
    const aSameFaculty = a.owner?.faculty?.trim().toLowerCase() === facultyLower ? 1 : 0;
    const bSameFaculty = b.owner?.faculty?.trim().toLowerCase() === facultyLower ? 1 : 0;
    if (aSameFaculty !== bSameFaculty) return bSameFaculty - aSameFaculty;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return candidates.slice(0, limit);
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

  return deriveRecommendedItems(items, currentUserId, userFaculty, limit);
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
  knownOwner?: Profile,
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

  const rows = (data as unknown as RawItemRow[]) ?? [];
  if (rows.length === 0) return [];

  if (knownOwner && knownOwner.id === userId) {
    const ownerMap = new Map<string, PublicProfile>([
      [
        knownOwner.id,
        {
          id: knownOwner.id,
          full_name: knownOwner.full_name,
          faculty: knownOwner.faculty,
          study_program: knownOwner.study_program,
          avatar_url: knownOwner.avatar_url,
          bio: knownOwner.bio,
          is_suspended: knownOwner.is_suspended,
          created_at: knownOwner.created_at,
        },
      ],
    ]);
    return mapHydratedItems(rows, ownerMap);
  }

  return hydrateItems(supabase, rows);
}

export interface AvailableItemOption {
  id: string;
  title: string;
}

export async function getUserAvailableItemOptions(
  supabase: SupabaseClient,
  userId: string,
): Promise<AvailableItemOption[]> {
  const { data } = await supabase
    .from("items")
    .select("id, title")
    .eq("owner_id", userId)
    .eq("is_removed", false)
    .eq("status", "AVAILABLE")
    .order("created_at", { ascending: false });

  return (data as AvailableItemOption[] | null) ?? [];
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
  includeResponses?: boolean;
}

export async function getNeeds(
  supabase: SupabaseClient,
  filters: NeedsFilter = {},
): Promise<{ needs: NeedWithDetails[]; error: string | null }> {
  const includeResponses = filters.includeResponses ?? true;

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
      const cachedCats = await getCachedActiveCategories();
      const matchedCat = cachedCats.find((c) => c.slug === filters.category);
      if (matchedCat) {
        query = query.eq("category_id", matchedCat.id);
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
    return { needs: [], error: formatSupabaseQueryError(error.message) };
  }

  const rows = (data as unknown as RawNeedRow[]) ?? [];
  if (rows.length === 0) {
    return { needs: [], error: null };
  }

  const needIds = rows.map((r) => r.id);
  const responsesByNeed = new Map<string, NeedResponseWithDetails[]>();
  const extraUserIds: string[] = [];

  if (includeResponses && needIds.length > 0) {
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

    const rawResponses =
      (respData as Array<
        NeedResponseWithDetails & {
          offered_item: Pick<Item, "id" | "title" | "sharing_method" | "status"> | null;
        }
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
  request_type?: ItemRequestWithDetails["request_type"];
  status: ItemRequestWithDetails["status"];
  message: string;
  borrow_start_date: string | null;
  borrow_end_date: string | null;
  exchange_item_title: string | null;
  exchange_item_description: string | null;
  offered_price?: number | null;
  current_offer_price?: number | null;
  last_offer_by?: string | null;
  negotiation_round?: number;
  agreed_price?: number | null;
  owner_note: string | null;
  handover_note: string | null;
  created_at: string;
  updated_at: string;
  item: ItemRequestWithDetails["item"] | null;
  transaction: Transaction | Transaction[] | null;
}

function mapHydratedRequests(
  rows: RawRequestRow[],
  profileMap: Map<string, PublicProfile>,
  negotiationsByRequest?: Map<string, OfferNegotiation[]>,
): ItemRequestWithDetails[] {
  return rows
    .filter((row): row is RawRequestRow & { item: NonNullable<RawRequestRow["item"]> } =>
      Boolean(row.item),
    )
    .map((row) => {
      const tx = Array.isArray(row.transaction)
        ? (row.transaction[0] ?? null)
        : (row.transaction ?? null);
      const rawNegs = negotiationsByRequest?.get(row.id) ?? [];
      return {
        ...row,
        request_type: row.request_type ?? "STANDARD",
        offered_price: row.offered_price ?? null,
        current_offer_price: row.current_offer_price ?? null,
        last_offer_by: row.last_offer_by ?? null,
        negotiation_round: row.negotiation_round ?? 0,
        agreed_price: row.agreed_price ?? null,
        item: {
          ...row.item,
          allow_buyout: Boolean(row.item.allow_buyout),
          buyout_reference_price: row.item.buyout_reference_price ?? null,
          images: [...(row.item.images ?? [])].sort((a, b) => a.sort_order - b.sort_order),
        },
        owner: profileMap.get(row.owner_id) ?? null,
        requester: profileMap.get(row.requester_id) ?? null,
        transaction: tx,
        negotiations: rawNegs.map((n) => ({
          ...n,
          actor: profileMap.get(n.actor_id) ?? null,
        })),
      };
    });
}

async function hydrateRequests(
  supabase: SupabaseClient,
  rows: RawRequestRow[],
  negotiationsByRequest?: Map<string, OfferNegotiation[]>,
): Promise<ItemRequestWithDetails[]> {
  if (rows.length === 0) return [];
  const extraActorIds = negotiationsByRequest
    ? Array.from(negotiationsByRequest.values()).flatMap((list) => list.map((n) => n.actor_id))
    : [];

  const profileMap = await fetchPublicProfilesMap(supabase, [
    ...rows.flatMap((r) => [r.owner_id, r.requester_id]),
    ...extraActorIds,
  ]);

  return mapHydratedRequests(rows, profileMap, negotiationsByRequest);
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
      item:items(id, title, sharing_method, condition, status, location_note, allow_buyout, buyout_reference_price, images:item_images(id, public_url, sort_order)),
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
  const [reqRes, negRes] = await Promise.all([
    supabase
      .from("item_requests")
      .select(
        `
        *,
        item:items(id, title, sharing_method, condition, status, location_note, allow_buyout, buyout_reference_price, images:item_images(id, public_url, sort_order)),
        transaction:transactions(*)
      `,
      )
      .eq("id", requestId)
      .maybeSingle(),
    supabase
      .from("offer_negotiations")
      .select("*")
      .eq("request_id", requestId)
      .order("created_at", { ascending: true }),
  ]);

  if (!reqRes.data) {
    return { request: null, counterpartyContact: null };
  }

  const rawRow = reqRes.data as unknown as RawRequestRow;
  const rawNegs = (negRes.data as OfferNegotiation[] | null) ?? [];
  const negMap = new Map<string, OfferNegotiation[]>([[requestId, rawNegs]]);

  const shouldLoadContact = rawRow.status === "APPROVED" || rawRow.status === "COMPLETED";

  const [profileMap, contactRes] = await Promise.all([
    fetchPublicProfilesMap(supabase, [
      rawRow.owner_id,
      rawRow.requester_id,
      ...rawNegs.map((n) => n.actor_id),
    ]),
    shouldLoadContact
      ? supabase.rpc("get_request_counterparty_contact", { p_request_id: rawRow.id })
      : Promise.resolve({ data: null }),
  ]);

  const hydrated = mapHydratedRequests([rawRow], profileMap, negMap);
  const request = hydrated[0] ?? null;

  const contactRows = contactRes.data;
  const counterpartyContact =
    Array.isArray(contactRows) && contactRows.length > 0
      ? (contactRows[0] as CounterpartyContact)
      : null;

  return { request, counterpartyContact };
}

export async function getNotifications(
  supabase: SupabaseClient,
  userId: string,
): Promise<{ notifications: NotificationItem[]; unreadCount: number }> {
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

  const profileMap = new Map<string, PublicProfile>();
  for (const u of users) {
    profileMap.set(u.id, {
      id: u.id,
      full_name: u.full_name,
      faculty: u.faculty,
      study_program: u.study_program,
      avatar_url: u.avatar_url,
      bio: u.bio,
      is_suspended: u.is_suspended,
      created_at: u.created_at,
    });
  }

  const items = mapHydratedItems((itemsRes.data as unknown as RawItemRow[]) ?? [], profileMap);
  const categories = (categoriesRes.data as Category[] | null) ?? [];
  const rawReports = (reportsRes.data as Array<Omit<ReportWithReporter, "reporter">> | null) ?? [];
  const reports: ReportWithReporter[] = rawReports.map((r) => ({
    ...r,
    reporter: profileMap.get(r.reporter_id) ?? null,
  }));

  const transactions =
    (transactionsRes.data as Pick<
      Transaction,
      "id" | "status" | "sharing_method" | "created_at"
    >[] | null) ?? [];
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
