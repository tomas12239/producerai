
import { handleOrderSession } from "@/services/order";
import { getUserUuid } from "@/services/user";
import { redirect } from "next/navigation";
import { buildCanonical } from "@/lib/seo";


export default async function PaySuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ session_id: string; locale: string }>;
  searchParams?: Promise<{ rt?: string; order_no?: string }>;
}) {
  const { session_id, locale } = await params;
  const sp = (await searchParams) || {};
  const recoveryToken = typeof sp.rt === "string" ? sp.rt.trim() : "";
  const orderNo = typeof sp.order_no === "string" ? sp.order_no.trim() : "";

  try {
    // 使用 REST API 调用 Stripe（Edge Runtime 兼容）
    const stripeKey = process.env.STRIPE_PRIVATE_KEY || "";
    const response = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(session_id)}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to retrieve Stripe session');
    }

    const session = await response.json();

    await handleOrderSession(session as any);

    // 游客跨站跳转若丢失 cookie，优先走 GuestRecoveryHandoff 恢复会话
    const activeUserUuid = await getUserUuid();
    if (!activeUserUuid && recoveryToken) {
      const targetOrderNo = orderNo || session?.metadata?.order_no || "";
      const ordersPath = buildCanonical(locale, "my-orders");
      redirect(
        `${ordersPath}?payment=stripe&order_no=${encodeURIComponent(targetOrderNo)}&rt=${encodeURIComponent(recoveryToken)}`,
      );
    }

    // 重定向到首页，并传递付款信息用于转化跟踪
    const amount = session.amount_total || 0;
    const currency = session.currency || 'USD';
    
    // 构建带查询参数的重定向路径（包含 locale）
    const redirectPath = `${buildCanonical(locale)}?payment_success=true&amount=${amount}&currency=${currency}`;
    redirect(redirectPath);
  } catch (e: any) {
    // 如果是 NEXT_REDIRECT 错误，重新抛出（这是正常的）
    if (e?.digest?.startsWith('NEXT_REDIRECT')) {
      throw e;
    }
    
    console.error('支付成功页面处理失败:', e);
    // 失败时重定向到首页
    redirect(buildCanonical(locale));
  }
}
