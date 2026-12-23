
import { respErr, respData } from "@/lib/resp";
import { getUserCredits } from "@/services/credit";
import { reconcilePendingStripeOrdersForUser } from "@/services/order";
import { getUserUuid } from "@/services/user";

export async function POST(req: Request) {
  try {
    const user_uuid = await getUserUuid();
    if (!user_uuid) {
      return respErr("no auth");
    }

    await reconcilePendingStripeOrdersForUser(user_uuid).catch((err) =>
      console.warn("[Stripe][Reconcile] get-user-credits skipped:", err),
    );
    const credits = await getUserCredits(user_uuid);

    return respData(credits);
  } catch (e) {
    console.log("get user credits failed: ", e);
    return respErr("get user credits failed");
  }
}
