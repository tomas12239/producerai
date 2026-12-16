import { redirect } from "next/navigation";

import SubscriptionManager from "@/components/subscription/subscription-manager";
import { getSubscriptionCopy } from "@/i18n/subscription";
import { getSubscriptionForUser } from "@/services/subscription";
import { getUserEmail, getUserUuid } from "@/services/user";

export default async function MySubscriptionPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const userUuid = await getUserUuid();
  const userEmail = await getUserEmail();

  if (!userUuid) {
    redirect(locale === "en" ? "/auth/signin" : `/${locale}/auth/signin`);
  }

  const [copy, subscription] = await Promise.all([
    getSubscriptionCopy(locale),
    getSubscriptionForUser({ userUuid, userEmail }),
  ]);

  return (
    <SubscriptionManager
      copy={copy}
      locale={locale}
      subscription={subscription}
    />
  );
}
