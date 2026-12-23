

import { getOrdersByPaidEmail, getOrdersByUserUuid } from "@/models/order";
import { reconcilePendingStripeOrdersForUser } from "@/services/order";
import { getUserEmail, getUserUuid } from "@/services/user";

import { TableColumn } from "@/types/blocks/table";
import TableSlot from "@/components/console/slots/table";
import { Table as TableSlotType } from "@/types/slots/table";
import { getTranslations } from "next-intl/server";
import moment from "moment";
import { redirect } from "next/navigation";
import { buildCanonical } from "@/lib/seo";
import { GuestRecoveryHandoff } from "@/components/guest/GuestOrderRecoveryBanner";


export default async function MyOrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<{ rt?: string; order_no?: string }>;
}) {
  const { locale } = await params;
  const sp = (await searchParams) || {};
  const recoveryToken = typeof sp.rt === "string" ? sp.rt.trim() : "";
  const orderNo = typeof sp.order_no === "string" ? sp.order_no.trim() : "";
  const t = await getTranslations();

  const user_uuid = await getUserUuid();
  const user_email = await getUserEmail();

  if (!user_uuid && recoveryToken) {
    return <GuestRecoveryHandoff recoveryToken={recoveryToken} orderNo={orderNo} />;
  }

  const callbackUrl = buildCanonical(locale, "my-orders");
  if (!user_uuid) {
    const signInPath =
      locale === "en" ? "/auth/signin" : `/${locale}/auth/signin`;
    redirect(`${signInPath}?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }

  await reconcilePendingStripeOrdersForUser(user_uuid).catch((err) =>
    console.warn("[Stripe][Reconcile] my-orders skipped:", err),
  );
  let orders = await getOrdersByUserUuid(user_uuid);
  if (!orders || orders.length === 0) {
    orders = await getOrdersByPaidEmail(user_email);
  }

  const columns: TableColumn[] = [
    { name: "order_no", title: t("my_orders.table.order_no") },
    { name: "paid_email", title: t("my_orders.table.email") },
    { name: "product_name", title: t("my_orders.table.product_name") },
    {
      name: "amount",
      title: t("my_orders.table.amount"),
      callback: (item: any) =>
        `${item.currency.toUpperCase() === "CNY" ? "¥" : "$"} ${
          item.amount / 100
        }`,
    },
    {
      name: "paid_at",
      title: t("my_orders.table.paid_at"),
      callback: (item: any) =>
        moment(item.paid_at).format("YYYY-MM-DD HH:mm:ss"),
    },
  ];

  const table: TableSlotType = {
    title: t("my_orders.title"),
    description: t("my_orders.description"),
    columns: columns,
    data: orders,
    empty_message: t("my_orders.no_orders"),
  };

  return <TableSlot {...table} />;
}
