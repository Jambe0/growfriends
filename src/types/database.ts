export type UserRole = "STUDENT" | "ADMIN";
export type SharingMethod = "DONATION" | "BORROWING" | "EXCHANGE";
export type RequestType = "STANDARD" | "BUYOUT";
export type OfferNegotiationAction = "INITIAL_OFFER" | "COUNTER_OFFER" | "ACCEPTED" | "REJECTED";
export type ItemCondition = "NEW" | "LIKE_NEW" | "GOOD" | "FAIR";
export type ItemStatus = "AVAILABLE" | "PENDING" | "UNAVAILABLE";
export type NeedStatus = "OPEN" | "FULFILLED" | "CLOSED";
export type RequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" | "COMPLETED";
export type TransactionStatus = "IN_PROGRESS" | "RETURN_SUBMITTED" | "COMPLETED" | "CANCELLED";
export type ReportTargetType = "ITEM" | "NEED" | "USER";
export type ReportStatus = "OPEN" | "REVIEWED" | "RESOLVED" | "DISMISSED";
export type NotificationType =
  | "REQUEST_RECEIVED"
  | "REQUEST_APPROVED"
  | "REQUEST_REJECTED"
  | "REQUEST_CANCELLED"
  | "BORROW_DUE_SOON"
  | "ITEM_RETURNED"
  | "TRANSACTION_COMPLETED"
  | "NEED_RESPONSE"
  | "OFFER_COUNTERED"
  | "SYSTEM";

export interface Profile {
  id: string;
  full_name: string;
  nim: string;
  university_email: string;
  faculty: string;
  study_program: string;
  avatar_url: string | null;
  bio: string | null;
  contact_whatsapp: string | null;
  show_contact_on_approved: boolean;
  role: UserRole;
  is_suspended: boolean;
  suspended_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicProfile {
  id: string;
  full_name: string;
  faculty: string;
  study_program: string;
  avatar_url: string | null;
  bio: string | null;
  is_suspended: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon_name: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ItemImage {
  id: string;
  item_id: string;
  storage_path: string;
  public_url: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Item {
  id: string;
  owner_id: string;
  category_id: string;
  title: string;
  description: string;
  condition: ItemCondition;
  sharing_method: SharingMethod;
  status: ItemStatus;
  location_note: string | null;
  borrow_max_days: number | null;
  exchange_preference: string | null;
  allow_buyout: boolean;
  buyout_reference_price: number | null;
  is_removed: boolean;
  created_at: string;
  updated_at: string;
}

export interface ItemWithDetails extends Item {
  category: Pick<Category, "id" | "name" | "slug" | "icon_name"> | null;
  images: ItemImage[];
  owner: PublicProfile | null;
}

export interface Need {
  id: string;
  owner_id: string;
  category_id: string;
  title: string;
  description: string;
  preferred_method: SharingMethod;
  status: NeedStatus;
  created_at: string;
  updated_at: string;
}

export interface NeedResponse {
  id: string;
  need_id: string;
  responder_id: string;
  offered_item_id: string | null;
  message: string;
  contact_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface NeedResponseWithDetails extends NeedResponse {
  responder: PublicProfile | null;
  offered_item?: Pick<Item, "id" | "title" | "sharing_method" | "status"> | null;
}

export interface NeedWithDetails extends Need {
  category: Pick<Category, "id" | "name" | "slug" | "icon_name"> | null;
  owner: PublicProfile | null;
  responses?: NeedResponseWithDetails[];
}

export interface OfferNegotiation {
  id: string;
  request_id: string;
  actor_id: string;
  round_number: number;
  action: OfferNegotiationAction;
  proposed_price: number;
  note: string | null;
  created_at: string;
  actor?: PublicProfile | null;
}

export interface ItemRequest {
  id: string;
  item_id: string;
  requester_id: string;
  owner_id: string;
  sharing_method: SharingMethod;
  request_type: RequestType;
  status: RequestStatus;
  message: string;
  borrow_start_date: string | null;
  borrow_end_date: string | null;
  exchange_item_title: string | null;
  exchange_item_description: string | null;
  offered_price: number | null;
  current_offer_price: number | null;
  last_offer_by: string | null;
  negotiation_round: number;
  agreed_price: number | null;
  owner_note: string | null;
  handover_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  request_id: string;
  item_id: string;
  owner_id: string;
  requester_id: string;
  sharing_method: SharingMethod;
  is_buyout: boolean;
  agreed_price: number | null;
  status: TransactionStatus;
  handover_location: string | null;
  handover_confirmed_by_owner: boolean;
  handover_confirmed_by_requester: boolean;
  expected_return_date: string | null;
  return_confirmed_by_borrower: boolean;
  return_confirmed_by_owner: boolean;
  returned_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ItemRequestWithDetails extends ItemRequest {
  item: Pick<
    Item,
    | "id"
    | "title"
    | "sharing_method"
    | "condition"
    | "status"
    | "location_note"
    | "allow_buyout"
    | "buyout_reference_price"
  > & {
    images?: Pick<ItemImage, "id" | "public_url" | "sort_order">[];
  };
  owner: PublicProfile | null;
  requester: PublicProfile | null;
  transaction: Transaction | null;
  negotiations: OfferNegotiation[];
}

export interface CounterpartyContact {
  counterparty_id: string;
  full_name: string;
  university_email: string | null;
  contact_whatsapp: string | null;
  show_contact_on_approved: boolean;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  link_url: string | null;
  is_read: boolean;
  created_at: string;
  updated_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  target_type: ReportTargetType;
  target_id: string;
  reason: string;
  details: string | null;
  status: ReportStatus;
  admin_notes: string | null;
  resolved_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReportWithReporter extends Report {
  reporter: PublicProfile | null;
}

export interface ActionResult<T = undefined> {
  success: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  data?: T;
}
