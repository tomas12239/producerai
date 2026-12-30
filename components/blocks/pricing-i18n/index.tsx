"use client";

import {
  LITE_MONTHLY_CREDITS,
  LITE_MONTHLY_USD_CENTS,
  LITE_YEARLY_CREDITS,
  LITE_YEARLY_USD_CENTS,
  STARTER_PACK_CREDITS,
  STARTER_PACK_USD_CENTS,
} from "@/lib/pricing-plans";
import { getClientBrowserFingerprint } from "@/lib/guest-client";
import { WaffoPricingCheckout } from "@/components/waffo/waffo-pricing-checkout";
import { getWaffoBusinessProductId } from "@/lib/waffo-pricing";
import {
  isStripeCheckoutAllowedForInterval,
  PAYPAL_CHECKOUT_ENABLED,
  STRIPE_CHECKOUT_ENABLED,
  WAFFO_CHECKOUT_ENABLED,
} from "@/lib/payment/provider-availability";
import {
  fetchEdgeCountryCodeOnce,
  shouldDefaultToOneTimePricing,
} from "@/lib/pricing-region";

import { Check, Loader, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "@/i18n/routing";
import {
  PayPalPricingCheckout,
  PayPalPricingProvider,
} from "@/components/paypal/paypal-pricing-checkout";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useEffect, useState, useRef } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Icon from "@/components/icon";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAppContext } from "@/contexts/app";
import { collectDeviceInfo } from "@/lib/device-info";
import {
  createCheckoutAttemptId,
  getPaymentRequestId,
  reportPaymentError,
  wasPaymentErrorReported,
} from "@/lib/payment/payment-error-client";
import { recoverCheckoutAttempt } from "@/lib/payment/checkout-recovery-client";
import { useTranslations, useLocale } from "next-intl";
import {
  createCheckoutAnalyticsContext,
  getPricingSurface,
  rememberPendingPurchase,
  trackAnalyticsEvent,
} from "@/lib/analytics";
import { buildCheckoutExitReturnUrl } from "@/lib/payment/checkout-exit-return";
import {
  buildPrehydrationCheckoutKey,
  consumePendingPrehydrationCheckout,
  consumePendingPrehydrationTab,
  formatUsdMinorPrice,
  hasRecentPrehydrationInteraction,
} from "@/lib/prehydration-checkout";

// Product data that doesn't change with language
export const productData = {
  weekly: [
    {
      product_id: "free_weekly",
      product_name: "Free Weekly",
      amount: 0, // Free
      currency: "usd",
      credits: 10, // 10积分 (不变)
      valid_months: 0,
      interval: "week",
      is_free: true
    },
    {
      product_id: "pro_weekly",
      product_name: "Professional Weekly",
      amount: 799, // $7.99 (默认)
      currency: "usd",
      credits: 200, // 200积分 (不变)
      valid_months: 0,
      interval: "week",
      is_slider: true, // 标记为滑块套餐
      is_free: false
    },
    {
      product_id: "lite_weekly",
      product_name: "Lite Weekly",
      amount: 299, // $2.99
      currency: "usd",
      credits: 75, // 75积分 (不变)
      valid_months: 0,
      interval: "week",
      is_free: false,
      is_featured: true
    }
  ],
  monthly: [
    {
      product_id: "free_monthly",
      product_name: "Free Monthly",
      amount: 0, // Free
      currency: "usd",
      credits: 10, // 10积分 (不变)
      valid_months: 1,
      interval: "month",
      is_free: true
    },
    {
      product_id: "pro_monthly",
      product_name: "Professional Monthly",
      amount: 2990, // $29.90 (默认)
      currency: "usd",
      credits: 3000, // 3000积分 (不变)
      valid_months: 1,
      interval: "month",
      is_slider: true, // 标记为滑块套餐
      is_free: false,
    },
    {
      product_id: "lite_monthly",
      product_name: "Lite Monthly",
      amount: LITE_MONTHLY_USD_CENTS, // $9.90
      currency: "usd",
      credits: LITE_MONTHLY_CREDITS, // 800积分
      valid_months: 1,
      interval: "month",
      is_free: false,
      is_featured: true
    }
  ],
  yearly: [
    {
      product_id: "free_yearly",
      product_name: "Free Yearly",
      amount: 0, // Free
      currency: "usd",
      credits: 10, // 10积分 (不变)
      valid_months: 12,
      interval: "year",
      is_free: true
    },
    {
      product_id: "pro_yearly",
      product_name: "Professional Yearly",
      amount: 28680, // $286.80/year ($23.90×12, 默认值)
      currency: "usd",
      credits: 36000, // 3000积分/月 × 12月 (不变)
      valid_months: 12,
      interval: "year",
      is_slider: true, // 标记为滑块套餐
      is_free: false
    },
    {
      product_id: "lite_yearly",
      product_name: "Lite Yearly",
      amount: LITE_YEARLY_USD_CENTS, // $94.80/year ($7.90×12, 20% off $9.90/mo)
      currency: "usd",
      credits: LITE_YEARLY_CREDITS, // 1000积分/月 × 12月 (12,000 credits/year)
      valid_months: 12,
      interval: "year",
      is_free: false,
      is_featured: true
    }
  ],
  "one-time": [
    {
      product_id: "starter_pack",
      product_name: "Starter Pack",
      amount: STARTER_PACK_USD_CENTS, // $20.00
      currency: "usd",
      credits: STARTER_PACK_CREDITS, // 1000积分
      valid_months: null, // Never expires
      interval: "one-time",
      is_slider: false,
      is_free: false,
      is_featured: true
    },
    {
      product_id: "growth_pack",
      product_name: "Growth Pack",
      amount: 5000, // $50.00
      currency: "usd",
      credits: 3000, // 不变
      valid_months: null, // Never expires
      interval: "one-time",
      is_slider: false,
      is_free: false,
    },
    {
      product_id: "professional_pack",
      product_name: "Professional Pack",
      amount: 10000, // $100.00
      currency: "usd",
      credits: 8000, // 不变
      valid_months: null, // Never expires
      interval: "one-time",
      is_slider: false,
      is_free: false
    },
    {
      product_id: "business_pack",
      product_name: "Business Pack",
      amount: 20000, // $200.00
      currency: "usd",
      credits: 20000, // 不变
      valid_months: null, // Never expires
      interval: "one-time",
      is_slider: false,
      is_free: false
    },
    {
      product_id: "enterprise_pack",
      product_name: "Enterprise Pack",
      amount: 80000, // $800.00
      currency: "usd",
      credits: 100000, // 不变
      valid_months: null, // Never expires
      interval: "one-time",
      is_slider: false,
      is_free: false
    }
  ]
};

const HIGH_PURCHASING_POWER_COUNTRIES = new Set([
  "US",
  "CA",
  "GB",
  "IE",
  "DE",
  "FR",
  "NL",
  "BE",
  "LU",
  "CH",
  "AT",
  "DK",
  "SE",
  "NO",
  "FI",
  "IS",
  "ES",
  "IT",
  "PT",
  "AU",
  "NZ",
  "SG",
  "JP",
  "KR",
  "HK",
  "TW",
  "AE",
  "QA",
  "KW",
  "IL",
]);

const LOW_PURCHASING_POWER_COUNTRIES = new Set([
  "IN",
  "ID",
  "PH",
  "PK",
  "ET",
  "MM",
  "LK",
  "IQ",
  "BD",
  "EG",
  "NG",
  "KE",
  "KH",
  "AF",
  "VN",
  "NP",
  "SO",
  "YE",
  "TR",
  "MA",
]);

function normalizeCountryCode(countryCode?: string | null) {
  return countryCode ? countryCode.toUpperCase() : "";
}

export default function PricingI18n({
  variant = "page",
  headingAs = "h2",
  initialOneTime,
}: {
  variant?: "page" | "modal";
  headingAs?: "h1" | "h2";
  initialOneTime?: boolean;
}) {
  const HeadingTag = headingAs;
  const {
    user,
    setUser,
    openSignModal,
    pricingModalContext,
  } = useAppContext();
  const t = useTranslations('pricing');
  const locale = useLocale();
  // 读取 URL 参数以决定是否展示来自额度不足的提示
  const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : undefined;
  const fromPaywall = searchParams?.get('from') === 'insufficient_credits';
  
  // 仅弹出 toast，不在页面插入额外提示元素
  // 保持定价页干净：不再弹 toast

  const [group, setGroup] = useState("one-time");
  const [detectedCountryCode, setDetectedCountryCode] = useState<string | null>(
    null,
  );
  const hasUserSelectedPricingRef = useRef(false);
  const effectiveCountryCode = user?.country_code || detectedCountryCode;

  useEffect(() => {
    if (user?.country_code || shouldDefaultToOneTimePricing(locale, null)) {
      return;
    }
    let cancelled = false;
    fetchEdgeCountryCodeOnce().then((code) => {
      if (!cancelled && code) {
        setDetectedCountryCode(code);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [locale, user?.country_code]);
  
  // 如果当前选中的是weekly，自动切换到yearly（隐藏周度选项）
  useEffect(() => {
    if (group === "weekly") {
      setGroup("yearly");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [isLoading, setIsLoading] = useState(false);
  const [showEnterprisePacks, setShowEnterprisePacks] = useState(false);
  const [productId, setProductId] = useState<string | null>(null);
  const checkoutInFlightRef = useRef(false);
  const handleCheckoutRef = useRef<(planIndex: number, cn_pay?: boolean) => Promise<void>>(
    async () => {},
  );
  const [selectedPlanIndex, setSelectedPlanIndex] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);
  const surfaceViewedRef = useRef(false);
  const viewedPlansRef = useRef(new Set<string>());
  const pricingSurface =
    variant === "modal" ? "modal" : getPricingSurface();
  const pricingSource =
    variant === "modal"
      ? pricingModalContext?.source || "unknown_modal"
      : searchParams?.get("from") ||
        (pricingSurface === "pricing_page"
          ? "pricing_page"
          : "homepage_pricing_section");
  
  // 滑动指示器状态
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 });
  const tabRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  
  // 动态定价滑块状态
  const [customPrice, setCustomPrice] = useState<{ [key: string]: number }>({
    monthly: 2990, // 默认 $29.90
    yearly: 2390, // 默认 $23.90/月 (Pro 年付月均价格)
    weekly: 799, // 默认 $7.99
  });

  const rawGroups = t.raw('groups');
  const groups = (Array.isArray(rawGroups) ? rawGroups : []).filter((g: any) => g.name !== 'weekly');
  const rawPlans = t.raw('plans');
  const plans = Array.isArray(rawPlans) ? rawPlans : [];

  const selectGroup = (value: string) => {
    if (!value) return;
    hasUserSelectedPricingRef.current = true;
    if (value === group) return;
    trackAnalyticsEvent("PricingTabSelected", {
      ...pricingModalContext,
      source: pricingSource,
      pricing_surface: pricingSurface,
      pricing_group: value,
    });
    setGroup(value);
  };

  const getPlanData = (targetGroup: string) => {
    return targetGroup === "monthly" ? productData.monthly :
           targetGroup === "yearly" ? productData.yearly :
           targetGroup === "weekly" ? productData.weekly :
           productData["one-time"];
  };

  const getDefaultPaidPlanIndex = (targetGroup: string) => {
    const planData = getPlanData(targetGroup);
    const normalizedCountry = normalizeCountryCode(effectiveCountryCode);

    if (targetGroup === "monthly") {
      const liteMonthlyIndex = planData.findIndex((item) => item.product_id === "lite_monthly");
      if (liteMonthlyIndex >= 0) return liteMonthlyIndex;
    }

    if (targetGroup === "one-time") {
      const starterPackIndex = planData.findIndex((item) => item.product_id === "starter_pack");
      if (starterPackIndex >= 0) return starterPackIndex;
    }

    const featuredIndex = planData.findIndex((item: any) => !item.is_free && item.is_featured);
    if (featuredIndex >= 0) return featuredIndex;
    const firstPaidIndex = planData.findIndex((item: any) => !item.is_free);
    return firstPaidIndex >= 0 ? firstPaidIndex : 0;
  };

  useEffect(() => {
    const restoreOnPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      checkoutInFlightRef.current = false;
      setIsLoading(false);
      setProductId(null);
    };
    window.addEventListener("pageshow", restoreOnPageShow);
    return () => window.removeEventListener("pageshow", restoreOnPageShow);
  }, []);

  useEffect(() => {
    const pendingTab = consumePendingPrehydrationTab();
    if (pendingTab === "monthly" || pendingTab === "yearly" || pendingTab === "one-time") {
      hasUserSelectedPricingRef.current = true;
      setGroup(pendingTab);
      setSelectedPlanIndex(getDefaultPaidPlanIndex(pendingTab));
      return;
    }
    if (hasRecentPrehydrationInteraction()) {
      hasUserSelectedPricingRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (hasUserSelectedPricingRef.current || hasRecentPrehydrationInteraction()) return;
    if (initialOneTime === false) {
      setGroup("monthly");
      setSelectedPlanIndex(getDefaultPaidPlanIndex("monthly"));
    } else {
      setGroup("one-time");
      setSelectedPlanIndex(getDefaultPaidPlanIndex("one-time"));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale, effectiveCountryCode, initialOneTime]);


  const songCreditsDivisor = 10;

  // 计算动态价格对应的积分（按比例，原始版本）
  const calculateCredits = (price: number, interval: 'monthly' | 'yearly' | 'weekly') => {
    if (interval === 'monthly') {
      // 月付 Pro 滑块：精确对应5个价格点
      // $29.9 = 3000积分, $39.9 = 4500积分, $49.9 = 6000积分, $59.9 = 8000积分, $69.9 = 10000积分
      // price 是美分，所以 $29.9 = 2990 美分
      if (price <= 2990) return 3000;
      if (price <= 3990) {
        // $29.9-$39.9: 3000-4500 (每$10 = 1500积分，每$1 = 150积分)
        // (price - 2990) 是美分差，除以100得到美元差，再乘以150得到积分差
        return Math.round(3000 + (price - 2990) / 100 * 150);
      }
      if (price <= 4990) {
        // $39.9-$49.9: 4500-6000 (每$10 = 1500积分，每$1 = 150积分)
        return Math.round(4500 + (price - 3990) / 100 * 150);
      }
      if (price <= 5990) {
        // $49.9-$59.9: 6000-8000 (每$10 = 2000积分，每$1 = 200积分)
        return Math.round(6000 + (price - 4990) / 100 * 200);
      }
      // $59.9-$69.9: 8000-10000 (每$10 = 2000积分，每$1 = 200积分)
      return Math.round(8000 + (price - 5990) / 100 * 200);
    } else if (interval === 'yearly') {
      // 年付 Pro 滑块：精确对应5个价格点（每月积分，显示时会乘以12显示为年度总量）
      // $23.9/月 = 3000积分/月, $31.9/月 = 4500积分/月, $39.9/月 = 6000积分/月, $47.9/月 = 8000积分/月, $55.9/月 = 10000积分/月
      // price 是美分，所以 $23.9 = 2390 美分
      if (price <= 2390) return 3000;
      if (price <= 3190) {
        // $23.9-$31.9: 3000-4500 (差800美分=8美元，差1500积分，每美元=187.5积分)
        return Math.round(3000 + (price - 2390) / 100 * 187.5);
      }
      if (price <= 3990) {
        // $31.9-$39.9: 4500-6000 (差800美分=8美元，差1500积分，每美元=187.5积分)
        return Math.round(4500 + (price - 3190) / 100 * 187.5);
      }
      if (price <= 4790) {
        // $39.9-$47.9: 6000-8000 (差800美分=8美元，差2000积分，每美元=250积分)
        return Math.round(6000 + (price - 3990) / 100 * 250);
      }
      // $47.9-$55.9: 8000-10000 (差800美分=8美元，差2000积分，每美元=250积分)
      return Math.round(8000 + (price - 4790) / 100 * 250);
    } else {
      // 周付：$7.99 = 200积分, $16.99 = 500积分（线性）
      const minPrice = 799; // $7.99
      const maxPrice = 1699; // $16.99
      const minCredits = 200;
      const maxCredits = 500;
      const ratio = (price - minPrice) / (maxPrice - minPrice);
      return Math.round(minCredits + ratio * (maxCredits - minCredits));
    }
  };

  const getPlanDetails = (planIndex: number) => {
    const productInfo = getPlanData(group)[planIndex];
    if (!productInfo) return null;

    const isSliderPlan = productInfo.is_slider && group !== "one-time";
    let finalAmount = isSliderPlan ? customPrice[group] : productInfo.amount;
    if (isSliderPlan && group === "yearly") {
      finalAmount = customPrice[group] * 12;
    }

    let finalCredits = isSliderPlan
      ? calculateCredits(customPrice[group], group as 'monthly' | 'yearly' | 'weekly')
      : productInfo.credits;
    if (group === "yearly" && isSliderPlan) {
      finalCredits = finalCredits * 12;
    }

    return {
      productInfo,
      isSliderPlan,
      finalAmount,
      finalCredits,
      displayAmount: group === "yearly" ? Math.round(finalAmount / 12) : finalAmount,
    };
  };

  const formatModalPrice = (amount: number) => {
    return formatUsdMinorPrice(amount);
  };

  const getDiscountPercent = (plan: any) => {
    const percent = Number(plan?.discount_percent);
    return Number.isFinite(percent) && percent > 0 && percent < 100 ? percent : null;
  };

  const getOriginalDisplayPrice = (plan: any, displayAmount: number) => {
    if (plan?.original_price) return plan.original_price;
    const discountPercent = getDiscountPercent(plan);
    if (!discountPercent || displayAmount <= 0) return "";

    const rawOriginalAmount = displayAmount / (1 - discountPercent / 100);
    const charmRoundedAmount = Math.ceil(rawOriginalAmount / 100) * 100 - 10;
    return formatModalPrice(Math.max(Math.round(rawOriginalAmount), charmRoundedAmount));
  };

  const getDiscountBadgeParts = (label?: string) => {
    const text = label?.trim();
    if (!text) return null;
    const percentMatch = text.match(/\d+\s*%/);
    if (!percentMatch) return { text };

    return {
      percent: percentMatch[0].replace(/\s+/g, ""),
      suffix: "OFF",
    };
  };

  const renderDiscountBadgeContent = (label?: string) => {
    const parts = getDiscountBadgeParts(label);
    if (!parts) return null;
    if ("text" in parts) return parts.text;

    return (
      <>
        <span className="leading-none">{parts.percent}</span>
        <span className="mt-0.5 text-[7px] leading-none md:mt-0 md:text-[10px]">
          {parts.suffix}
        </span>
      </>
    );
  };

  const getModalBillingText = (details: NonNullable<ReturnType<typeof getPlanDetails>>) => {
    if (group === "one-time") return t('credit_pack.never_expires');
    return t('cancel_anytime');
  };

  const getSongEstimate = (credits: number) => Math.round(credits / songCreditsDivisor);

  // 更新滑动指示器位置
  useEffect(() => {
    const updateIndicator = () => {
      const activeTab = tabRefs.current[group];
      if (activeTab) {
        setIndicatorStyle({
          left: activeTab.offsetLeft,
          width: activeTab.offsetWidth,
        });
      }
    };
    
    // 使用 requestAnimationFrame 确保DOM已完全渲染
    requestAnimationFrame(() => {
      updateIndicator();
    });
    
    // 监听窗口大小变化
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [group]);

  const activeGroupRef = useRef(group);
  activeGroupRef.current = group;

  // 组件挂载时初始化指示器位置
  useEffect(() => {
    const timer = setTimeout(() => {
      const activeTab = tabRefs.current[activeGroupRef.current];
      if (activeTab) {
        setIndicatorStyle({
          left: activeTab.offsetLeft,
          width: activeTab.offsetWidth,
        });
      }
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const handleCheckout = async (planIndex: number, cn_pay: boolean = false) => {
    if (checkoutInFlightRef.current) return;
    checkoutInFlightRef.current = true;
    let redirectStarted = false;
    let checkoutAttemptId: string | undefined;
    let checkoutProductId: string | undefined;
    let checkoutAnalytics:
      | ReturnType<typeof createCheckoutAnalyticsContext>
      | undefined;
    try {
      const currentPlans = group === "monthly" ? productData.monthly : 
                          group === "yearly" ? productData.yearly : 
                          group === "weekly" ? productData.weekly :
                          productData["one-time"];
      const productInfo = currentPlans[planIndex];
      
      if (!productInfo) return;

      // 如果是滑块套餐，使用动态价格
      const isSliderPlan = productInfo.is_slider && group !== "one-time";
      // 对于年付滑块，需要将月均价格转换为年付总价
      let finalAmount = isSliderPlan ? customPrice[group] : productInfo.amount;
      if (isSliderPlan && group === "yearly") {
        // 年付：月均价格 × 12 = 年付总价
        finalAmount = customPrice[group] * 12;
      }
      // 计算积分：对于滑块套餐，calculateCredits返回的是每月积分
      let finalCredits = isSliderPlan 
        ? calculateCredits(customPrice[group], group as 'monthly' | 'yearly' | 'weekly')
        : productInfo.credits;
      // 年付时，如果是滑块套餐，需要将每月积分乘以12得到年度总积分
      if (group === "yearly" && isSliderPlan) {
        finalCredits = finalCredits * 12;
      }

      checkoutProductId = isSliderPlan
        ? `${productInfo.product_id}_custom`
        : productInfo.product_id;
      checkoutAnalytics = createCheckoutAnalyticsContext({
        ...pricingModalContext,
        source: pricingSource,
        pricing_surface: pricingSurface,
        pricing_group: group,
        product_id: checkoutProductId,
        payment_method: "stripe_card",
      });
      trackAnalyticsEvent("PaymentButtonClicked", {
        ...checkoutAnalytics,
        provider: "stripe",
        interval: productInfo.interval,
        is_authenticated: Boolean(user),
      });

      // Allow direct guest Stripe checkout (1-tap Apple Pay / Google Pay / Card) without login modal.
      const browserFp = getClientBrowserFingerprint();

      checkoutAttemptId = createCheckoutAttemptId("stripe");
      const exitProductId = isSliderPlan
        ? `${productInfo.product_id}_${finalAmount}`
        : productInfo.product_id;
      const cancelUrl = buildCheckoutExitReturnUrl({
        currentUrl: window.location.href,
        checkoutAttemptId,
        productId: exitProductId,
        provider: "stripe",
      });
      const params = {
        product_id: checkoutProductId,
        product_name: isSliderPlan ? `${productInfo.product_name} (Custom)` : productInfo.product_name,
        credits: finalCredits,
        interval: productInfo.interval,
        amount: finalAmount,
        currency: productInfo.currency,
        valid_months: productInfo.valid_months,
        locale: locale, // 添加 locale 参数
        device_info: collectDeviceInfo(),
        browser_fp: browserFp || undefined,
        checkout_attempt_id: checkoutAttemptId,
        cancel_url: cancelUrl,
        analytics_context: checkoutAnalytics,
      };

      setIsLoading(true);
      setProductId(productInfo.product_id);

      let response: Response;
      try {
        response = await fetch("/api/checkout", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(browserFp ? { "x-guest-browser-fp": browserFp } : {}),
          },
          body: JSON.stringify(params),
        });
      } catch (error) {
        const recovered = await recoverCheckoutAttempt({
          checkoutAttemptId,
          provider: "stripe",
          productId: checkoutProductId,
        });
        if (recovered?.checkout_url) {
          console.info("[Stripe][Checkout] create_response_recovered", {
            checkoutAttemptId,
            productId: checkoutProductId,
            orderNo: recovered.order_no,
          });
          response = Response.json({ code: 0, data: recovered });
        } else {
          reportPaymentError({
            checkoutAttemptId,
            provider: "stripe",
            entryPoint: "stripe_card",
            stage: "stripe_checkout_api_failed",
            error,
            apiPath: "/api/checkout",
            responseCode: "network_error",
            productId: checkoutProductId,
          });
          throw error;
        }
      }

      const requestId = getPaymentRequestId(response);

      if (response.status === 401) {
        reportPaymentError({
          checkoutAttemptId,
          provider: "stripe",
          entryPoint: "stripe_card",
          stage: "stripe_checkout_api_failed",
          error: new Error("Stripe checkout request was unauthorized"),
          httpStatus: response.status,
          apiPath: "/api/checkout",
          requestId,
          responseCode: "unauthorized",
          productId: checkoutProductId,
        });
        setIsLoading(false);
        setProductId(null);
        openSignModal("payment_stripe_pricing");
        return;
      }

      let payload: {
        code?: number;
        message?: string;
        data?: {
          public_key?: string;
          session_id?: string;
          checkout_url?: string;
        };
      };
      try {
        payload = await response.json();
      } catch (error) {
        const recovered = await recoverCheckoutAttempt({
          checkoutAttemptId,
          provider: "stripe",
          productId: checkoutProductId,
        });
        if (recovered?.checkout_url) {
          console.info("[Stripe][Checkout] create_response_recovered", {
            checkoutAttemptId,
            productId: checkoutProductId,
            orderNo: recovered.order_no,
          });
          response = Response.json({ code: 0, data: recovered });
          payload = { code: 0, data: recovered };
        } else {
          reportPaymentError({
            checkoutAttemptId,
            provider: "stripe",
            entryPoint: "stripe_card",
            stage: "stripe_checkout_response_invalid",
            error,
            httpStatus: response.status,
            apiPath: "/api/checkout",
            requestId,
            responseCode: "invalid_json",
            productId: checkoutProductId,
            metadata: {
              response_content_type: response.headers.get("content-type") || undefined,
            },
          });
          throw error;
        }
      }

      const { code, message, data } = payload;
      if (!response.ok || code !== 0) {
        trackAnalyticsEvent("CheckoutFailed", {
          ...checkoutAnalytics,
          provider: "stripe",
          failure_stage: "create_response",
        });
        reportPaymentError({
          checkoutAttemptId,
          provider: "stripe",
          entryPoint: "stripe_card",
          stage: "stripe_checkout_response_invalid",
          error: new Error(message || "Stripe checkout failed"),
          httpStatus: response.status,
          apiPath: "/api/checkout",
          requestId,
          responseCode: code ?? response.status,
          productId: checkoutProductId,
        });
        toast.error(<span>{t("checkout_failed")}</span>);
        return;
      }

      const checkout_url = data?.checkout_url;
      if (!checkout_url) {
        trackAnalyticsEvent("CheckoutFailed", {
          ...checkoutAnalytics,
          provider: "stripe",
          failure_stage: "missing_checkout_url",
        });
        const error = new Error("Stripe checkout response is missing required fields");
        reportPaymentError({
          checkoutAttemptId,
          provider: "stripe",
          entryPoint: "stripe_card",
          stage: "stripe_checkout_response_invalid",
          error,
          httpStatus: response.status,
          apiPath: "/api/checkout",
          requestId,
          responseCode: "missing_checkout_url",
          productId: checkoutProductId,
        });
        toast.error(t("checkout_failed"));
        return;
      }

      trackAnalyticsEvent("CheckoutCreated", {
        ...checkoutAnalytics,
        provider: "stripe",
      });
      rememberPendingPurchase({
        ...checkoutAnalytics,
        amount_minor: finalAmount,
        currency: productInfo.currency,
      });

      try {
        trackAnalyticsEvent("CheckoutRedirected", {
          ...checkoutAnalytics,
          provider: "stripe",
        });
        window.location.assign(checkout_url);
        redirectStarted = true;
      } catch (error) {
        reportPaymentError({
          checkoutAttemptId,
          provider: "stripe",
          entryPoint: "stripe_card",
          stage: "stripe_redirect_failed",
          error,
          apiPath: "/api/checkout",
          requestId,
          responseCode: "checkout_url_assign_failed",
          productId: checkoutProductId,
        });
        throw error;
      }
      return;
    } catch (e) {
      trackAnalyticsEvent("CheckoutFailed", {
        ...checkoutAnalytics,
        provider: "stripe",
        failure_stage: "client_error",
      });
      console.log("checkout failed: ", e);
      if (!wasPaymentErrorReported(e)) {
        reportPaymentError({
          checkoutAttemptId,
          provider: "stripe",
          entryPoint: "stripe_card",
          stage: "stripe_client_unexpected_error",
          error: e,
          productId: checkoutProductId,
        });
      }
      toast.error(<span>{t("checkout_failed")}</span>);
    } finally {
      if (!redirectStarted) {
        checkoutInFlightRef.current = false;
        setIsLoading(false);
        setProductId(null);
      }
    }
  };
  handleCheckoutRef.current = handleCheckout;

  useEffect(() => {
    if (!STRIPE_CHECKOUT_ENABLED) return;
    const planData = getPlanData(group);
    for (let i = 0; i < planData.length; i += 1) {
      const item = planData[i];
      if (!item || item.is_free) continue;
      const key = buildPrehydrationCheckoutKey("stripe", item.product_id);
      if (key && consumePendingPrehydrationCheckout(key)) {
        hasUserSelectedPricingRef.current = true;
        void handleCheckoutRef.current(i);
        break;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group]);


  const refreshUserAfterPayPal = async () => {
    try {
      const response = await fetch("/api/get-user-info", { method: "POST" });
      const payload = await response.json();
      if (response.ok && payload.code === 0 && payload.data) {
        setUser(payload.data);
      }
    } catch (error) {
      console.error("[PayPal Checkout] failed to refresh user:", error);
    }
  };

  const currentPlans = plans.filter((plan: any) => plan.group === group);

  useEffect(() => {
    const element = sectionRef.current;
    if (!element || surfaceViewedRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || surfaceViewedRef.current) return;
        surfaceViewedRef.current = true;
        trackAnalyticsEvent("PricingSurfaceViewed", {
          ...pricingModalContext,
          source: pricingSource,
          pricing_surface: pricingSurface,
          pricing_group: group,
        });
        observer.disconnect();
      },
      { threshold: 0.01 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [group, pricingModalContext, pricingSource, pricingSurface]);

  useEffect(() => {
    const element = sectionRef.current;
    if (!element) return;
    const cards = Array.from(
      element.querySelectorAll<HTMLElement>("[data-pricing-product-id]"),
    );
    if (!cards.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const card = entry.target as HTMLElement;
          const productId = card.dataset.pricingProductId;
          if (!productId) continue;
          const key = `${pricingSurface}:${group}:${productId}`;
          if (viewedPlansRef.current.has(key)) {
            observer.unobserve(card);
            continue;
          }
          viewedPlansRef.current.add(key);
          trackAnalyticsEvent("PricingPlanViewed", {
            ...pricingModalContext,
            source: pricingSource,
            pricing_surface: pricingSurface,
            pricing_group: group,
            product_id: productId,
            interval: card.dataset.pricingInterval,
            amount_minor: Number(card.dataset.pricingAmount || 0),
            currency: card.dataset.pricingCurrency,
          });
          observer.unobserve(card);
        }
      },
      { threshold: 0.15 },
    );
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [
    currentPlans,
    group,
    pricingModalContext,
    pricingSource,
    pricingSurface,
  ]);

  const getMobilePlanOrderClass = (planIndex: number) => {
    if (group !== "monthly" && group !== "yearly") return "";

    const currentPlanData = getPlanData(group);
    const productInfo = currentPlanData[planIndex];
    if (!productInfo) return "";

    const paidPlanIndexes = currentPlanData
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !item.is_free)
      .sort((a, b) => a.item.amount - b.item.amount)
      .map(({ index }) => index);

    const order = productInfo.is_free ? paidPlanIndexes.length + 1 : paidPlanIndexes.indexOf(planIndex) + 1;

    switch (order) {
      case 1:
        return "order-1 md:order-none";
      case 2:
        return "order-2 md:order-none";
      case 3:
        return "order-3 md:order-none";
      default:
        return "";
    }
  };

  const prevGroupRef = useRef(group);
  useEffect(() => {
    if (prevGroupRef.current === group) return;
    prevGroupRef.current = group;
    setSelectedPlanIndex(getDefaultPaidPlanIndex(group));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group]);

  if (variant === "modal") {
    const modalPlans = currentPlans
      .map((plan: any, index: number) => ({
        plan,
        index,
        details: getPlanDetails(index),
      }))
      .filter((item) => item.details?.productInfo && !item.details.productInfo.is_free);
    const activeModalItem =
      modalPlans.find((item) => item.index === selectedPlanIndex) ||
      modalPlans.find((item) => item.details?.productInfo?.is_featured) ||
      modalPlans[0] ||
      null;
    const activePlanIndex = activeModalItem ? activeModalItem.index : selectedPlanIndex;
    const selectedDetails = activeModalItem?.details || null;
    const selectedPlan = activeModalItem?.plan;
    const isCompactModalList = modalPlans.length > 3;
    const selectedFeatures = Array.isArray(selectedPlan?.features)
      ? selectedPlan.features.slice(0, 10)
      : [];
    const showSongEstimate = group !== "one-time";
    const selectedSongs = selectedDetails ? getSongEstimate(selectedDetails.finalCredits) : 0;
    const selectedSongsLabel = group === "yearly"
      ? t('songs_per_year')
      : group === "monthly"
        ? t('songs_per_month')
        : group === "weekly"
          ? t('songs_per_week')
          : "";
    const isSelectedStripeLoading = !!selectedDetails && isLoading && productId === selectedDetails.productInfo.product_id;

    return (
      <PayPalPricingProvider
        locale={locale}
        mode={group === "one-time" ? "order" : "subscription"}
        enabled={PAYPAL_CHECKOUT_ENABLED && Boolean(user)}
      >
      <section ref={sectionRef} id="pricing" className="bg-[#0f0e0d] text-stone-100">
        <div className="grid gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
          <aside
            onClick={(event) => {
              const target = event.target as HTMLElement | null;
              if (target?.closest("button, a, input, label, select, textarea, [role='button']")) {
                return;
              }
              if (window.getSelection()?.toString()) return;
              const cta = sectionRef.current?.querySelector<HTMLButtonElement>(
                "[data-pricing-cta-container] button:not(:disabled)",
              );
              if (cta) {
                cta.scrollIntoView({ behavior: "smooth", block: "nearest" });
                cta.focus({ preventScroll: true });
              }
            }}
            className="hidden cursor-pointer overflow-hidden rounded-2xl border border-[#3a3327] bg-[#171411] shadow-[0_18px_45px_rgba(0,0,0,0.34)] transition-colors hover:border-amber-300/35 lg:block lg:min-h-[560px]"
          >
            <div className="border-b border-[#3a3327] p-4">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-[#2a2114] px-3 py-1 text-xs font-bold text-[#ffc44d]">
                <Sparkles className="size-3.5" />
                <span>
                  {selectedDetails?.productInfo.product_id === "lite_monthly"
                    ? selectedPlan?.title
                    : selectedPlan?.label || selectedPlan?.title}
                </span>
              </div>
              <div className="text-2xl font-black leading-tight text-[#f4efe7]">
                {selectedPlan?.title}
              </div>
              {selectedPlan?.description && (
                <div className="mt-2 text-sm leading-6 text-[#b8b0a4]">
                  {selectedPlan.description}
                </div>
              )}

              {selectedDetails && (
                <div className={`mt-4 grid gap-2 ${showSongEstimate ? "grid-cols-2" : "grid-cols-1"}`}>
                  <div className="rounded-xl border border-amber-300/35 bg-[#080807] p-3">
                    <div className="text-xl font-black text-[#fff9ec]">
                      {selectedDetails.finalCredits.toLocaleString()}
                    </div>
                    <div className="mt-1 text-[11px] font-black uppercase text-[#ffc44d]">
                      {group === "yearly" ? t('credits_per_year') : group === "monthly" ? t('credits_per_month') : group === "weekly" ? t('credits_per_week') : t('credit_pack.never_expires')}
                    </div>
                  </div>
                  {showSongEstimate && (
                    <div className="rounded-xl border border-amber-300/35 bg-[#080807] p-3">
                      <div className="text-xl font-black text-[#fff9ec]">
                        {selectedSongs.toLocaleString()}
                      </div>
                      <div className="mt-1 text-[11px] font-black uppercase text-[#ffc44d]">
                        {selectedSongsLabel}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-4">
              <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#f4efe7]">
                <ShieldCheck className="size-4 text-[#ffc44d]" />
                <span>{selectedPlan?.features_title}</span>
              </div>
              <ul className="space-y-2.5">
                {selectedFeatures.map((feature: string, index: number) => (
                  <li key={`${feature}-${index}`} className="flex gap-2.5 rounded-xl bg-white/5 p-2 text-sm font-medium leading-5 text-[#c9c0b2]">
                    <Check className="mt-0.5 size-4 shrink-0 text-[#ffc44d]" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          <div className="min-w-0">
            <div className="mb-5 flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:justify-between">
              {groups && groups.length > 0 && (
                <div className="inline-flex w-full rounded-full border border-[#3a3327] bg-[#171411] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] sm:w-auto">
                  {groups.map((item: any) => (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => selectGroup(item.name)}
                      className={`relative flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 text-xs font-semibold transition-colors sm:flex-none sm:flex-row sm:gap-1.5 sm:px-4 sm:text-sm ${
                        group === item.name
                          ? "bg-[#070706] text-white shadow-sm"
                          : "text-[#b8b0a4] hover:text-[#f4efe7]"
                      }`}
                    >
                      <span className="whitespace-nowrap text-center leading-tight">
                        {item.title}
                      </span>
                      {item.label && item.name !== "monthly" && (
                        <span className="inline-flex shrink-0 items-center justify-center gap-0.5 whitespace-nowrap rounded-full border border-amber-100/70 bg-gradient-to-r from-[#ff8a00] to-[#ffd166] px-1.5 py-0.5 text-[9px] font-black leading-none text-stone-950 shadow-[0_0_14px_rgba(255,176,0,0.36)] sm:px-2 sm:py-0.5 sm:text-xs">
                          {renderDiscountBadgeContent(item.label)}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className={isCompactModalList ? "flex flex-col gap-2" : "flex flex-col gap-3"}>
              {modalPlans.map(({ plan, index, details }) => {
                if (!details) return null;
                const selected = index === activePlanIndex;
                const songCount = getSongEstimate(details.finalCredits);
                const songLabel = group === "yearly"
                  ? t('songs_per_year')
                  : group === "monthly"
                    ? t('songs_per_month')
                    : group === "weekly"
                      ? t('songs_per_week')
                      : "";
                const creditsLabel = group === "yearly"
                  ? t('yearly_credits', { count: details.finalCredits })
                  : group === "one-time"
                    ? t('credit_pack.credits', { count: details.finalCredits })
                    : group === "weekly"
                      ? `${details.finalCredits.toLocaleString()} credits/week`
                      : `${details.finalCredits.toLocaleString()} credits/month`;
                const hideLiteDiscountBadge =
                  details.productInfo.product_id === "lite_monthly";
                const modalPlanLabel = hideLiteDiscountBadge ? "" : plan.label;
                const originalPriceLabel = hideLiteDiscountBadge
                  ? ""
                  : getOriginalDisplayPrice(plan, details.displayAmount);

                return (
                  <button
                    key={`${group}-${details.productInfo.product_id}`}
                    type="button"
                    data-pricing-product-id={details.productInfo.product_id}
                    data-pricing-interval={details.productInfo.interval}
                    data-pricing-amount={details.finalAmount}
                    data-pricing-currency={details.productInfo.currency}
                    onClick={() => {
                      hasUserSelectedPricingRef.current = true;
                      setSelectedPlanIndex(index);
                      trackAnalyticsEvent("PricingPlanSelected", {
                        ...pricingModalContext,
                        source: pricingSource,
                        pricing_surface: pricingSurface,
                        pricing_group: group,
                        product_id: details.productInfo.product_id,
                      });
                    }}
                    className={`relative w-full rounded-lg border text-left transition-all ${
                      isCompactModalList ? "px-3.5 py-2.5" : "p-4 sm:p-4"
                    } ${
                      selected
                        ? "border-amber-300/45 bg-[#171411] shadow-lg shadow-black/30"
                        : "border-[#3a3327] bg-[#14120f] hover:border-amber-300/35 hover:bg-[#171411]"
                    } ${getMobilePlanOrderClass(index)}`}
                  >
                    {(details.productInfo.is_featured || modalPlanLabel) && (
                      <span className={`absolute -right-2 -top-3 rounded-full px-3 py-1 text-xs font-semibold ${
                        details.productInfo.is_featured
                          ? "bg-[#070706] text-white"
                          : "bg-[#2a2114] text-[#ffc44d]"
                      }`}>
                        {modalPlanLabel || "Popular"}
                      </span>
                    )}
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          selected ? "border-slate-950" : "border-slate-300"
                        }`}>
                          {selected && <span className="h-2.5 w-2.5 rounded-full bg-[#ffc44d]" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-lg font-black text-[#f4efe7] sm:text-lg">{plan.title}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="text-sm text-[#b8b0a4]">{creditsLabel}</span>
                            {group !== "one-time" && (
                              <span className="hidden rounded-full border border-amber-300/30 bg-[#2a2114] px-2 py-0.5 text-xs font-bold text-[#ffc44d] sm:inline-flex">
                                {songCount.toLocaleString()} {songLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        {originalPriceLabel && (
                          <div className="mb-1 whitespace-nowrap text-xs font-semibold text-[#9f9689] line-through">
                            {originalPriceLabel}
                          </div>
                        )}
                        <div className="text-2xl font-black leading-none text-[#f4efe7] sm:text-3xl">
                          {formatModalPrice(details.displayAmount)}
                          {plan.unit && group !== "one-time" && (
                            <span className="text-sm font-semibold text-[#b8b0a4]">{plan.unit}</span>
                          )}
                        </div>
                        <div className="mt-1 text-xs text-[#9f9689]">
                          {getModalBillingText(details)}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedDetails && (
              <div
                data-pricing-cta-container=""
                className="sticky bottom-0 z-20 -mx-1 mt-4 space-y-3 border-t border-white/10 bg-[#0f0e0d]/95 px-1 pb-1 pt-3 backdrop-blur-sm"
              >
                <div className="flex flex-col-reverse gap-2.5 md:flex-col">
                  {WAFFO_CHECKOUT_ENABLED && (
                    <WaffoPricingCheckout
                      productId={getWaffoBusinessProductId(
                        selectedDetails.productInfo.product_id,
                        selectedDetails.finalAmount,
                      )}
                      isAuthenticated={Boolean(user)}
                      onRequireLogin={() => openSignModal("payment_waffo_pricing")}
                      label={selectedPlan?.button_title}
                    />
                  )}
                  {STRIPE_CHECKOUT_ENABLED &&
                    isStripeCheckoutAllowedForInterval(selectedDetails.productInfo.interval) && (
                    <div className="flex w-full flex-col gap-1">
                      <Button
                        data-prehydration-checkout={buildPrehydrationCheckoutKey(
                          "stripe",
                          selectedDetails.productInfo.product_id,
                        )}
                        className="relative h-[52px] w-full overflow-hidden rounded-xl border border-amber-200/70 bg-gradient-to-r from-[#ff8a00] via-[#ffb000] to-[#ffd166] text-base font-black text-stone-950 shadow-[0_16px_34px_rgba(255,154,0,0.35)] ring-2 ring-amber-300/35 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_44px_rgba(255,154,0,0.46)] active:scale-95 md:h-[44px] md:border-white/20 md:bg-none md:bg-white/[0.06] md:text-sm md:font-bold md:text-[#f4efe7] md:shadow-none md:ring-0 md:hover:translate-y-0 md:hover:bg-white/[0.12] md:hover:shadow-none"
                        disabled={isLoading}
                        onClick={() => {
                          if (isLoading) return;
                          handleCheckout(activePlanIndex);
                        }}
                      >
                        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent,rgba(255,255,255,0.42),transparent)] opacity-60 md:hidden" />
                        {isSelectedStripeLoading && <Loader className="mr-2 h-4 w-4 animate-spin" />}
                        {!isSelectedStripeLoading && <Sparkles className="mr-2 h-4 w-4" />}
                        <span className="relative">
                          {WAFFO_CHECKOUT_ENABLED
                            ? `${selectedPlan?.button_title} · Apple Pay / Card`
                            : selectedPlan?.button_title}
                        </span>
                      </Button>
                      <p className="pointer-events-none select-none text-center text-[11px] font-medium leading-4 text-[#d8d0c4] md:hidden">
                        <span>Apple Pay · Google Pay · Card</span>
                      </p>
                    </div>
                  )}
                </div>
                {STRIPE_CHECKOUT_ENABLED && PAYPAL_CHECKOUT_ENABLED && (
                  <div
                    aria-hidden="true"
                    className="h-px w-full bg-gradient-to-r from-transparent via-[#3a3327] to-transparent"
                  />
                )}
                {PAYPAL_CHECKOUT_ENABLED && (
                  <PayPalPricingCheckout
                    mode={group === "one-time" ? "order" : "subscription"}
                    productId={selectedDetails.productInfo.product_id}
                    priceTier={selectedDetails.isSliderPlan ? customPrice[group] : undefined}
                    locale={locale}
                    isAuthenticated={Boolean(user)}
                    onRequireLogin={() => openSignModal("payment_paypal_pricing")}
                    onSuccess={refreshUserAfterPayPal}
                    analyticsContext={{
                      ...pricingModalContext,
                      source: pricingSource,
                      pricing_surface: pricingSurface,
                    }}
                    amountMinor={selectedDetails.finalAmount}
                    currency={selectedDetails.productInfo.currency}
                    pricingGroup={group}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </section>
      </PayPalPricingProvider>
    );
  }

  return (
    <PayPalPricingProvider
      locale={locale}
      mode={group === "one-time" ? "order" : "subscription"}
      enabled={PAYPAL_CHECKOUT_ENABLED && Boolean(user)}
    >
    <>
      <style jsx>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @media (prefers-reduced-motion: reduce) {
          * {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
        
        /* 移动端触摸优化 */
        @media (hover: none) and (pointer: coarse) {
          .pricing-card:hover {
            transform: none !important;
          }
          .pricing-card:active {
            transform: scale(0.98) !important;
          }
        }
        
        /* 价格滑块样式 */
        .slider-thumb::-webkit-slider-thumb {
          appearance: none;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: linear-gradient(135deg, #0f172a 0%, #0d9488 100%);
          cursor: pointer;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.25);
          transition: all 0.2s ease;
        }
        
        .slider-thumb::-webkit-slider-thumb:hover {
          transform: scale(1.15);
          box-shadow: 0 4px 12px rgba(13, 148, 136, 0.35);
        }
        
        .slider-thumb::-webkit-slider-thumb:active {
          transform: scale(1.05);
        }
        
        .slider-thumb::-moz-range-thumb {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: linear-gradient(135deg, #0f172a 0%, #0d9488 100%);
          cursor: pointer;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.25);
          transition: all 0.2s ease;
        }
        
        .slider-thumb::-moz-range-thumb:hover {
          transform: scale(1.15);
          box-shadow: 0 4px 12px rgba(13, 148, 136, 0.35);
        }
        
        .slider-thumb:focus {
          outline: none;
        }
        
        .slider-thumb:focus::-webkit-slider-thumb {
          box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.20);
        }
      `}</style>
    {PAYPAL_CHECKOUT_ENABLED && (
      <>
    <link rel="preconnect" href="https://www.paypal.com" />
    <link rel="preconnect" href="https://www.paypalobjects.com" />
    <link rel="dns-prefetch" href="https://www.paypal.com" />
      </>
    )}
    <section ref={sectionRef} id="pricing" className="pricing-theme relative overflow-hidden bg-[#0f0e0d] py-3 text-stone-100 md:py-5">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_10%,rgba(245,158,11,0.12),transparent_28%),radial-gradient(circle_at_12%_35%,rgba(89,83,65,0.18),transparent_26%),linear-gradient(180deg,#0f0e0d_0%,#14120f_52%,#0f0e0d_100%)]"></div>
      <div className="relative z-10 mx-auto w-full px-4 md:px-6 lg:px-8 xl:px-12">
        <div className="relative z-10 mx-auto mb-2.5 max-w-4xl text-center">
          <div className="mb-1.5 inline-flex rounded-full border border-amber-300/35 bg-[#181511] px-3 py-0.5 text-xs font-bold uppercase tracking-[0.16em] text-[#ffc44d] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            {t("eyebrow")}
          </div>
          <HeadingTag className="mb-1.5 break-words text-balance text-2xl font-black leading-tight text-[#f4efe7] [overflow-wrap:anywhere] md:text-4xl lg:text-[2.65rem]">
            {t('title')}
          </HeadingTag>
          {headingAs === "h1" && <h2 className="sr-only">{t("eyebrow")}</h2>}
          <p className="mx-auto max-w-5xl break-words text-sm font-medium text-[#b8b0a4] [overflow-wrap:anywhere] md:text-base">
            {t('description')}
          </p>
        </div>
        
        {/* Countdown Timer */}
        {/* 去除廉价虚假倒计时，提升定价可信度（对标 Suno 定价页） */}
        <div className="flex flex-col items-center gap-1.5">
          {groups && groups.length > 0 && (
            <div className="relative z-10 mx-auto mb-2 flex min-h-12 w-full max-w-xl items-center overflow-hidden rounded-2xl border border-[#3a3327] bg-[#171411]/95 p-1.5 shadow-[0_18px_46px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur md:max-w-3xl">
              {/* 滑动指示器 */}
              <div
                className="absolute z-0 h-[calc(100%-0.75rem)] rounded-xl border border-amber-300/25 bg-[#070706] transition-all duration-300 ease-out"
                style={{
                  left: `${indicatorStyle.left + 6}px`,
                  width: `${indicatorStyle.width}px`,
                  top: '6px',
                  boxShadow: '0 12px 28px rgba(0, 0, 0, 0.38)',
                }}
              />
              <RadioGroup
                value={group}
                className={"h-full grid grid-cols-3 w-full gap-1 md:gap-2 relative z-10"}
                onValueChange={(value) => {
                  selectGroup(value);
                }}
              >
                {groups.map((item: any, i: number) => {
                  return (
                    <div
                      key={i}
                      data-prehydration-tab={item.name}
                      ref={(el) => {
                        tabRefs.current[item.name] = el;
                      }}
                      className='h-full cursor-pointer touch-manipulation rounded-xl transition-all duration-200 hover:bg-white/5 active:scale-95'
                      onClick={() => selectGroup(item.name)}
                    >
                      <RadioGroupItem
                        value={item.name || ""}
                        id={item.name}
                        className="peer sr-only"
                      />
                      <Label
                        htmlFor={item.name}
                        className="relative z-10 flex h-full min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 text-[11px] font-black leading-tight text-[#b8b0a4] transition-all duration-200 hover:text-[#f4efe7] peer-data-[state=checked]:text-white sm:flex-row sm:gap-1.5 sm:px-3 sm:text-sm md:gap-2 md:px-4 lg:px-6 lg:text-base"
                        onClick={(e) => {
                          e.preventDefault();
                          selectGroup(item.name);
                        }}
                      >
                        <span className="whitespace-nowrap text-center leading-tight">
                          {item.title}
                        </span>
                        {item.label && item.name !== "monthly" && (
                          <Badge
                            variant="outline"
                            className="inline-flex shrink-0 items-center justify-center gap-0.5 whitespace-nowrap rounded-full border-amber-100/70 bg-gradient-to-r from-[#ff8a00] to-[#ffd166] px-1.5 py-0.5 text-[9px] font-black leading-none text-stone-950 shadow-[0_0_14px_rgba(255,176,0,0.36)] sm:px-2 sm:py-0.5 sm:text-xs sm:leading-4"
                          >
                            {renderDiscountBadgeContent(item.label)}
                          </Badge>
                        )}
                      </Label>
                    </div>
                  );
                })}
              </RadioGroup>
            </div>
          )}
          {/* Cancel anytime tip - only show for subscriptions */}
          {group !== "one-time" && (
            <div className="mb-3 relative z-10">
              <Badge className="bg-[#070706] px-3 py-1 text-xs font-bold text-white shadow-[0_12px_24px_rgba(0,0,0,0.28)]">
                <Icon name="RiCheckboxCircleFill" className="mr-2 size-3.5 text-white" />
                {t('cancel_anytime')}
              </Badge>
            </div>
          )}
          {/* One-time description - only show for one-time purchases */}
          {group === "one-time" && (
            <div className="mb-3 relative z-10">
              <div className="inline-flex items-center rounded-full border border-amber-300/35 bg-[#181511] px-4 py-1 text-xs font-bold text-[#ffc44d] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                <Icon name="RiCheckboxCircleFill" className="mr-2 size-3.5" />
                {t('one_time_description')}
              </div>
            </div>
          )}
          <div
            className={`mt-0 w-full ${
              group === "one-time" 
                ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 max-w-[75rem] mx-auto" 
                : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 max-w-[75rem] mx-auto"
            }`}
          >
            {currentPlans.map((plan: any, index: number) => {
              const productInfo = group === "monthly" ? productData.monthly[index] : 
                                group === "yearly" ? productData.yearly[index] : 
                                group === "weekly" ? productData.weekly[index] :
                                productData["one-time"][index];
              if (group === "one-time" && !showEnterprisePacks && index >= 3) {
                return null;
              }
              const planDetails = getPlanDetails(index);
              const rawDiscountPercent = getDiscountPercent(plan);
              // 避免月付出现高于年付的矛盾折扣角标；年付 lite_yearly 已同步修正为 $94.80/yr ($7.90/mo，实打实 20% OFF)
              const hideLiteDiscountBadge =
                productInfo?.product_id === "lite_monthly";
              const discountPercent = hideLiteDiscountBadge ? null : rawDiscountPercent;
              const displayPlanLabel = hideLiteDiscountBadge ? "" : plan.label;
              const originalPriceLabel =
                discountPercent && planDetails
                  ? getOriginalDisplayPrice(plan, planDetails.displayAmount)
                  : "";
              
              return (
                <div
                  key={index}
                  data-pricing-product-id={productInfo?.product_id}
                  data-pricing-interval={productInfo?.interval}
                  data-pricing-amount={planDetails?.finalAmount}
                  data-pricing-currency={productInfo?.currency}
                  onClick={(event) => {
                    if (productInfo?.is_free) return;
                    const target = event.target as HTMLElement | null;
                    if (
                      target?.closest(
                        "button, a, input, label, select, textarea, [role='button']",
                      )
                    ) {
                      return;
                    }
                    if (window.getSelection()?.toString()) return;
                    const cta = event.currentTarget.querySelector<HTMLButtonElement>(
                      "[data-pricing-cta-container] button:not(:disabled)",
                    );
                    if (cta) {
                      cta.scrollIntoView({ behavior: "smooth", block: "nearest" });
                      cta.focus({ preventScroll: true });
                    }
                  }}
                  className={`pricing-card relative w-full min-w-0 rounded-2xl border p-4 transition-all duration-500 ease-out hover:-translate-y-1 hover:shadow-[0_24px_58px_rgba(0,0,0,0.48)] md:p-5 ${
                    !productInfo?.is_free ? "cursor-pointer " : ""
                  }${
                    productInfo?.is_featured
                      ? "border-amber-300/45 bg-[#171411] shadow-[0_26px_70px_rgba(0,0,0,0.48)] ring-2 ring-amber-300/15"
                      : "border-[#3a3327] bg-[#171411] shadow-[0_18px_45px_rgba(0,0,0,0.34)] hover:border-amber-300/45"
                  } ${group === "one-time" ? "h-full" : "h-full"} ${getMobilePlanOrderClass(index)}`}
                  style={{
                    animation: 'fadeInUp 0.6s ease-out',
                    animationDelay: `${index * 0.1}s`,
                    animationFillMode: 'both'
                  }}
                >
                  {discountPercent && (
                    <span className="absolute -right-3 -top-3 rounded-full bg-teal-600 px-3 py-1 text-xs font-bold text-white shadow-lg">
                      {plan.label || `${discountPercent}% OFF`}
                    </span>
                  )}
                  <div className="flex h-full flex-col justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                        {plan.title && (
                          <h3 className="min-w-0 text-xl font-black leading-snug text-[#f4efe7]">
                            {plan.title}
                          </h3>
                        )}
                        {displayPlanLabel && !discountPercent && (
                          <Badge
                            variant="outline"
                            className="shrink-0 whitespace-nowrap border-amber-300/25 bg-[#070706] px-2.5 py-0.5 text-xs font-bold text-white"
                          >
                            {displayPlanLabel}
                          </Badge>
                        )}
                      </div>
                      {/* Professional 套餐显示动态价格滑块 */}
                      {productInfo?.is_slider && group !== "one-time" ? (
                        <div className="mb-4">
                          {/* Custom Price Label */}
                          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                            <span className="shrink-0 text-xs font-bold uppercase tracking-wide text-[#b8b0a4]">{t('custom_price_label')}</span>
                            <div className="flex min-w-0 flex-wrap items-baseline justify-end gap-x-1.5 gap-y-0.5">
                              {originalPriceLabel && (
                                <span className="text-xs font-semibold text-[#9f9689] line-through xl:text-sm">
                                  {originalPriceLabel}
                                </span>
                              )}
                              <span className="whitespace-nowrap text-2xl font-black tabular-nums text-[#f4efe7] xl:text-3xl">
                                ${(customPrice[group] / 100).toFixed(2)}
                              </span>
                              <span className="shrink-0 whitespace-nowrap text-xs font-bold text-[#b8b0a4] xl:text-sm">{plan.unit}</span>
                            </div>
                          </div>
                          
                          {/* Price Slider */}
                          <div className="relative py-4">
                            <input
                              type="range"
                              min={group === "monthly" ? "2990" : group === "yearly" ? "2390" : "799"}
                              max={group === "monthly" ? "6990" : group === "yearly" ? "5590" : "1699"}
                              step={group === "monthly" ? "1000" : group === "yearly" ? "800" : "300"}
                              value={customPrice[group]}
                              onChange={(e) => {
                                hasUserSelectedPricingRef.current = true;
                                setCustomPrice({
                                  ...customPrice,
                                  [group]: parseInt(e.target.value)
                                });
                              }}
                              className="w-full h-2 rounded-lg appearance-none cursor-pointer slider-thumb"
                              style={{
                                background: `linear-gradient(to right, #0f172a 0%, #0f172a ${((customPrice[group] - (group === "monthly" ? 2990 : group === "yearly" ? 2390 : 799)) / (group === "monthly" ? 4000 : group === "yearly" ? 3200 : 900)) * 100}%, #e5e7eb ${((customPrice[group] - (group === "monthly" ? 2990 : group === "yearly" ? 2390 : 799)) / (group === "monthly" ? 4000 : group === "yearly" ? 3200 : 900)) * 100}%, #e5e7eb 100%)`
                              }}
                            />
                            <div className="mt-2 flex justify-between text-xs font-semibold text-[#9f9689]">
                              <span>${group === "monthly" ? "29.90" : group === "yearly" ? "23.90" : "7.99"}</span>
                              <span>${group === "monthly" ? "69.90" : group === "yearly" ? "55.90" : "16.99"}</span>
                            </div>
                          </div>

                          {/* Credits and Songs Display */}
                          <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-amber-300/35 bg-[#080807] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_14px_34px_rgba(0,0,0,0.28)]">
                            <div className="min-w-0 text-center">
                              <div className="text-xl font-black leading-tight tabular-nums text-[#fff9ec] xl:text-2xl">
                                {(() => {
                                  const monthlyCredits = calculateCredits(customPrice[group], group as 'monthly' | 'yearly' | 'weekly');
                                  return group === "yearly" ? (monthlyCredits * 12).toLocaleString() : monthlyCredits.toLocaleString();
                                })()}
                              </div>
                              <div className="mt-1 text-[11px] font-black uppercase tracking-wide text-[#ffc44d]">
                                {t(group === "monthly" ? 'credits_per_month' : group === "yearly" ? 'credits_per_year' : 'credits_per_week')}
                              </div>
                            </div>
                            <div className="min-w-0 text-center">
                              <div className="text-xl font-black leading-tight tabular-nums text-[#fff9ec] xl:text-2xl">
                                {(() => {
                                  const monthlyCredits = calculateCredits(customPrice[group], group as 'monthly' | 'yearly' | 'weekly');
                                  const monthlySongs = Math.round(monthlyCredits / songCreditsDivisor);
                                  return group === "yearly" ? (monthlySongs * 12).toLocaleString() : monthlySongs.toLocaleString();
                                })()}
                              </div>
                              <div className="mt-1 text-[11px] font-black uppercase tracking-wide text-[#ffc44d]">
                                {t(group === "monthly" ? 'songs_per_month' : group === "yearly" ? 'songs_per_year' : 'songs_per_week')}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                      <div className={`mb-2.5 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 ${group === "one-time" ? "justify-center" : ""}`}>
                        {originalPriceLabel && (
                          <span className="text-base font-semibold text-slate-400 line-through xl:text-lg">
                            {originalPriceLabel}
                          </span>
                        )}
                        {plan.price && (
                          <span className="whitespace-nowrap text-2xl font-black tabular-nums text-[#f4efe7] xl:text-3xl">
                            {plan.price}
                          </span>
                        )}
                        {plan.unit && (
                          <span className="shrink-0 whitespace-nowrap text-xs font-bold text-[#b8b0a4] xl:text-sm">
                            {plan.unit}
                          </span>
                        )}
                      </div>
                      )}
                      {plan.description && (
                        <p className={`text-sm font-medium text-[#b8b0a4] ${group === "one-time" ? "text-center" : ""}`}>
                          {plan.description}
                        </p>
                      )}
                      {/* 只有非滑块且非免费套餐才显示固定积分胶囊，避免免费卡片误标 credits/month */}
                      {productInfo?.credits && !productInfo?.is_free && !(productInfo?.is_slider && group !== "one-time") ? (
                        <div className={`mt-1.5 mb-3 flex flex-wrap gap-2 ${group === "one-time" ? "justify-center" : ""}`}>
                          <span className="inline-flex items-center rounded-full border border-amber-300/50 bg-[#2a2114] px-3 py-1 text-xs font-black text-[#ffc44d] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                            {group === "yearly" 
                              ? t('yearly_credits', { count: productInfo.credits })
                              : group === "one-time"
                              ? t('credit_pack.credits', { count: productInfo.credits })
                              : `${productInfo.credits} credits/month`}
                          </span>
                          {group === "one-time" && (
                            <span className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-bold text-[#d8d0c4]">
                              {t('credit_pack.never_expires')}
                            </span>
                          )}
                          {productInfo?.product_id === "lite_yearly" && (
                            <span className="inline-flex items-center rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
                              1,000 credits/mo (+25% vs Lite Monthly)
                            </span>
                          )}
                        </div>
                      ) : null}
                      
                      {/* 购买按钮移到这里 - 紧接在积分信息下方 */}
                      {!productInfo?.is_free && (
                        <div className="mb-3 space-y-2" data-pricing-cta-container="">
                          <div className="flex flex-col-reverse gap-2.5 md:flex-col">
                            {WAFFO_CHECKOUT_ENABLED && (
                              <WaffoPricingCheckout
                                productId={getWaffoBusinessProductId(
                                  productInfo.product_id,
                                  planDetails?.finalAmount || productInfo.amount,
                                )}
                                isAuthenticated={Boolean(user)}
                                onRequireLogin={() => openSignModal("payment_waffo_pricing")}
                                label={plan.button_title}
                              />
                            )}
                            {STRIPE_CHECKOUT_ENABLED &&
                              isStripeCheckoutAllowedForInterval(productInfo.interval) && (
                              <div className="flex w-full flex-col gap-1">
                                <Button
                                  data-prehydration-checkout={buildPrehydrationCheckoutKey(
                                    "stripe",
                                    productInfo.product_id,
                                  )}
                                  className={`relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl border border-amber-200/70 bg-gradient-to-r from-[#ff8a00] via-[#ffb000] to-[#ffd166] py-4 text-sm font-black text-stone-950 shadow-[0_16px_34px_rgba(255,154,0,0.32)] ring-2 ring-amber-300/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_46px_rgba(255,154,0,0.46)] active:scale-95 md:scale-100 md:border-white/20 md:bg-none md:bg-white/[0.06] md:py-3 md:text-sm md:font-bold md:text-[#f4efe7] md:shadow-none md:ring-0 md:hover:translate-y-0 md:hover:bg-white/[0.12] md:hover:shadow-none ${
                                    productInfo?.is_featured
                                      ? "scale-[1.02]"
                                      : ""
                                  }`}
                                  disabled={isLoading}
                                  onClick={() => {
                                    if (isLoading) return;
                                    handleCheckout(index);
                                  }}
                                >
                                  <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent,rgba(255,255,255,0.42),transparent)] opacity-60 md:hidden" />
                                  {!isLoading && <Sparkles className="relative h-4 w-4" />}
                                  <span className="relative">
                                    {WAFFO_CHECKOUT_ENABLED
                                      ? `${plan.button_title} · Apple Pay / Card`
                                      : plan.button_title}
                                  </span>
                                  {isLoading && productId === productInfo?.product_id && (
                                    <Loader className="relative h-4 w-4 animate-spin" />
                                  )}
                                </Button>
                                <p className="pointer-events-none select-none text-center text-[11px] font-medium leading-4 text-[#d8d0c4] md:hidden">
                                  <span>Apple Pay · Google Pay · Card</span>
                                </p>
                              </div>
                            )}
                          </div>
                          {STRIPE_CHECKOUT_ENABLED && PAYPAL_CHECKOUT_ENABLED && (
                            <div
                              aria-hidden="true"
                              className="h-px w-full bg-gradient-to-r from-transparent via-[#3a3327] to-transparent"
                            />
                          )}

                          {PAYPAL_CHECKOUT_ENABLED && (
                            <PayPalPricingCheckout
                              mode={group === "one-time" ? "order" : "subscription"}
                              productId={productInfo.product_id}
                              priceTier={productInfo.is_slider && group !== "one-time" ? customPrice[group] : undefined}
                              locale={locale}
                              isAuthenticated={Boolean(user)}
                              onRequireLogin={() => openSignModal("payment_paypal_pricing")}
                              onSuccess={refreshUserAfterPayPal}
                              analyticsContext={{
                                ...pricingModalContext,
                                source: pricingSource,
                                pricing_surface: pricingSurface,
                              }}
                              amountMinor={planDetails?.finalAmount || productInfo.amount}
                              currency={productInfo.currency}
                              pricingGroup={group}
                            />
                          )}
                          {plan.tip && (
                            <p className="mt-2 text-sm font-medium text-[#b8b0a4]">
                              {plan.tip}
                            </p>
                          )}
                        </div>
                      )}

                      {/* 特性列表移到按钮下方 */}
                      {plan.features_title && (
                        <p className={`mb-3 text-lg font-black text-[#f4efe7] ${group === "one-time" ? "text-center" : ""}`}>
                          {plan.features_title}
                        </p>
                      )}
                      {plan.features && (
                        <ul className="flex flex-col gap-2 mb-4">
                          {plan.features.map((feature: string, fi: number) => {
                            // 如果是滑块套餐，动态替换积分和歌曲数量
                            let displayFeature = feature;
                            if (productInfo?.is_slider && group !== "one-time") {
                              const monthlyCredits = calculateCredits(customPrice[group], group as 'monthly' | 'yearly' | 'weekly');
                              const monthlySongs = Math.round(monthlyCredits / songCreditsDivisor);
                              // 年付需要显示年付总量（月付 × 12）
                              const currentCredits = group === "yearly" ? monthlyCredits * 12 : monthlyCredits;
                              const currentSongs = group === "yearly" ? monthlySongs * 12 : monthlySongs;
                              const period = group === "monthly" ? "month" : group === "yearly" ? "year" : "week";
                              
                              // 替换积分数量 - 只替换一次，使用更精确的匹配
                              // 匹配 "数字 credits per month/year/week" 格式
                              if (/\d+(?:,\d+)*\s*credits\s+per\s+(?:month|year|week)/i.test(displayFeature)) {
                                displayFeature = displayFeature.replace(
                                  /\d+(?:,\d+)*\s*credits\s+per\s+(?:month|year|week)/gi,
                                  `${currentCredits.toLocaleString()} credits per ${period}`
                                );
                              } else {
                                // 如果没有 "per month/year/week"，只替换数字和 credits
                                displayFeature = displayFeature.replace(
                                  /\d+(?:,\d+)*\s*credits/gi,
                                  `${currentCredits.toLocaleString()} credits`
                                );
                              }
                              
                              // 替换歌曲数量 - 同样的逻辑
                              if (/\d+(?:,\d+)*\s*songs\s+per\s+(?:month|year|week)/i.test(displayFeature)) {
                                displayFeature = displayFeature.replace(
                                  /\d+(?:,\d+)*\s*songs\s+per\s+(?:month|year|week)/gi,
                                  `${currentSongs.toLocaleString()} songs per ${period}`
                                );
                              } else {
                                displayFeature = displayFeature.replace(
                                  /\d+(?:,\d+)*\s*songs/gi,
                                  `${currentSongs.toLocaleString()} songs`
                                );
                              }
                            }
                            
                            return (
                              <li className="flex gap-3" key={`feature-${fi}`}>
                                <Check className="mt-0.5 size-5 shrink-0 text-teal-600" />
                                <span className="text-sm font-medium text-[#c9c0b2]">{displayFeature}</span>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                      
                      {/* Not included 列表 */}
                      {plan.not_included_title && plan.not_included && (
                        <>
                          <p className={`mb-3 text-lg font-black text-[#8f867a] ${group === "one-time" ? "text-center" : ""}`}>
                            {plan.not_included_title}
                          </p>
                          <ul className="flex flex-col gap-2">
                            {plan.not_included.map((feature: string, fi: number) => {
                              return (
                                <li className="flex gap-3" key={`not-feature-${fi}`}>
                                  <span className="mt-0.5 size-5 shrink-0 text-[#776f65]">✕</span>
                                  <span className="text-sm font-medium text-[#8f867a]">{feature}</span>
                                </li>
                              );
                            })}
                          </ul>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {group === "one-time" && currentPlans.length > 3 && (
            <div className="mt-5 flex justify-center relative z-10">
              <button
                type="button"
                onClick={() => setShowEnterprisePacks((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs sm:text-sm font-medium text-white/90 transition-colors hover:border-primary/70 hover:bg-white/15 hover:text-white"
              >
                <span>
                  {showEnterprisePacks
                    ? "Hide Business ($200) & Enterprise ($800) packs"
                    : "Need 20,000+ credits? Show Business ($200) & Enterprise ($800) packs"}
                </span>
              </button>
            </div>
          )}
          {/* Self-serve cancel reassurance (replaces scary email-only cancel notice) */}
          <div className="relative z-10 mt-8 flex items-center justify-center gap-2 text-center text-sm font-medium text-[#b8b0a4]">
            <ShieldCheck className="size-4 shrink-0 text-emerald-400" />
            <Link
              href={"/my-subscription" as any}
              className="text-[#c9c0b2] underline-offset-4 transition-colors hover:text-[#ffc44d] hover:underline"
            >
              <span>{t("cancel_anytime")}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
    </>
    </PayPalPricingProvider>
  );
}
