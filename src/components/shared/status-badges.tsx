import { Badge } from "@/components/ui/badge";
import {
  ITEM_CONDITION_LABELS,
  ITEM_STATUS_LABELS,
  NEED_STATUS_LABELS,
  REPORT_STATUS_LABELS,
  REQUEST_STATUS_LABELS,
  SHARING_METHOD_LABELS,
} from "@/lib/utils/format";
import type {
  ItemCondition,
  ItemStatus,
  NeedStatus,
  ReportStatus,
  RequestStatus,
  SharingMethod,
} from "@/types/database";

export function SharingMethodBadge({ method }: { method: SharingMethod }) {
  const variant =
    method === "DONATION" ? "donation" : method === "BORROWING" ? "borrowing" : "exchange";
  return <Badge variant={variant}>{SHARING_METHOD_LABELS[method]}</Badge>;
}

export function ItemConditionBadge({ condition }: { condition: ItemCondition }) {
  return <Badge variant="neutral">{ITEM_CONDITION_LABELS[condition]}</Badge>;
}

export function ItemStatusBadge({ status }: { status: ItemStatus }) {
  const variant =
    status === "AVAILABLE" ? "default" : status === "PENDING" ? "warning" : "neutral";
  return <Badge variant={variant}>{ITEM_STATUS_LABELS[status]}</Badge>;
}

export function NeedStatusBadge({ status }: { status: NeedStatus }) {
  const variant =
    status === "OPEN" ? "default" : status === "FULFILLED" ? "borrowing" : "neutral";
  return <Badge variant={variant}>{NEED_STATUS_LABELS[status]}</Badge>;
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const variant =
    status === "PENDING"
      ? "warning"
      : status === "APPROVED"
        ? "borrowing"
        : status === "COMPLETED"
          ? "default"
          : status === "REJECTED"
            ? "destructive"
            : "neutral";
  return <Badge variant={variant}>{REQUEST_STATUS_LABELS[status]}</Badge>;
}

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  const variant =
    status === "OPEN"
      ? "destructive"
      : status === "REVIEWED"
        ? "warning"
        : status === "RESOLVED"
          ? "default"
          : "neutral";
  return <Badge variant={variant}>{REPORT_STATUS_LABELS[status]}</Badge>;
}
