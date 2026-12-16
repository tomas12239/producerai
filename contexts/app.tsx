"use client";

import {
  clearPendingWaffoReturn,
  hasWaffoPaymentCredited,
  parseWaffoPaymentReturn,
  readPendingWaffoReturn,
  stripWaffoReturnParams,
  WAFFO_RETURN_FALLBACK_POLL_DELAYS_MS,
  WAFFO_RETURN_POLL_DELAYS_MS,
} from "@/lib/payment/waffo-return";
import { ReactNode, createContext, useContext, useEffect, useState, useRef } from "react";
import { cacheGet, cacheRemove } from "@/lib/cache";

import { CacheKey } from "@/services/constant";
import { ContextValue } from "@/types/context";
import { User } from "@/types/user";
import { collectDeviceInfo } from "@/lib/device-info";
import moment from "moment";
import useOneTapLogin from "@/hooks/useOneTapLogin";
import { useSession } from "next-auth/react";
import { captureFirstTouchAttribution } from "@/lib/first-touch-attribution";
import {
  createCheckoutAnalyticsContext,
  rememberAuthSource,
  trackAnalyticsEvent,
  trackSignUpCompletedOnce,
  type CheckoutAnalyticsContext,
} from "@/lib/analytics";

const AppContext = createContext({} as ContextValue);

export const useAppContext = () => useContext(AppContext);

export const AppContextProvider = ({ children }: { children: ReactNode }) => {
  if (
    process.env.NEXT_PUBLIC_AUTH_GOOGLE_ONE_TAP_ENABLED === "true" &&
    process.env.NEXT_PUBLIC_AUTH_GOOGLE_ID
  ) {
    useOneTapLogin();
  }

  const { data: session } = useSession();

  const [theme, setTheme] = useState<string>(() => {
    return process.env.NEXT_PUBLIC_DEFAULT_THEME || "";
  });

  const [showSignModal, setShowSignModal] = useState<boolean>(false);
  const [signModalSource, setSignModalSource] = useState<string>("unknown");
  const [showPricingModal, setShowPricingModal] = useState<boolean>(false);
  const [pricingModalReason, setPricingModalReason] = useState<string | null>(
    null,
  );
  const [pricingModalContext, setPricingModalContext] =
    useState<CheckoutAnalyticsContext | null>(null);
  const [showLyricsFallbackModal, setShowLyricsFallbackModal] =
    useState<boolean>(false);
  const [user, setUser] = useState<User | null>(null);
  const [isUserLoading, setIsUserLoading] = useState<boolean>(true);

  const [showFeedback, setShowFeedback] = useState<boolean>(false);

  const fetchUserInfo = async function () {
    try {
      const resp = await fetch("/api/get-user-info", {
        method: "POST",
      });

      if (!resp.ok) {
        throw new Error("fetch user info failed with status: " + resp.status);
      }

      const { code, message, data } = await resp.json();
      if (code !== 0) {
        throw new Error(message);
      }

      setUser(data);
      trackSignUpCompletedOnce(data);
      updateInvite(data);
    } catch (e) {
      console.log("fetch user info failed");
    } finally {
      setIsUserLoading(false);
    }
  };

  const reportUtmSourceIfNeed = async function () {
    try {
      const attribution = captureFirstTouchAttribution();
      const resp = await fetch("/api/update-user-source", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          attribution,
          device_info: collectDeviceInfo(),
        }),
      });
      // 不关心结果，只要触发一次即可
    } catch (e) {
      // ignore
    }
  };

  const updateInvite = async (user: User) => {
    try {
      if (user.invited_by) {
        // user already been invited
        console.log("user already been invited", user.invited_by);
        return;
      }

      const inviteCode = cacheGet(CacheKey.InviteCode);
      if (!inviteCode) {
        // no invite code
        return;
      }

      const userCreatedAt = moment(user.created_at).unix();
      const currentTime = moment().unix();
      const timeDiff = Number(currentTime - userCreatedAt);

      if (timeDiff <= 0 || timeDiff > 7200) {
        // user created more than 2 hours
        console.log("user created more than 2 hours");
        return;
      }

      // update invite relation
      console.log("update invite", inviteCode, user.uuid);
      const req = {
        invite_code: inviteCode,
        user_uuid: user.uuid,
      };
      const resp = await fetch("/api/update-invite", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(req),
      });
      if (!resp.ok) {
        throw new Error("update invite failed with status: " + resp.status);
      }
      const { code, message, data } = await resp.json();
      if (code !== 0) {
        throw new Error(message);
      }

      setUser(data);
      cacheRemove(CacheKey.InviteCode);
    } catch (e) {
      console.log("update invite failed: ", e);
    }
  };

  // Google Ads 注册转化跟踪
  const trackGoogleAdsConversion = () => {
    // 防止重复触发（每次会话只触发一次）
    if (typeof window === 'undefined') return;
    if (sessionStorage.getItem('google_ads_registration_conversion_tracked')) {
      console.log('Google Ads 注册转化已触发过，跳过重复触发');
      return;
    }

    // 触发 Google Ads 转化事件
    if (typeof (window as any).gtag === 'function') {
      (window as any).gtag('event', 'conversion', {
        'send_to': 'AW-17710711082/vWOlCITHh74bEKqCkP1B'
      });
      sessionStorage.setItem('google_ads_registration_conversion_tracked', 'true');
      console.log('✅ Google Ads 注册转化跟踪已触发');
    } else {
      console.warn('⚠️ Google Ads gtag 函数未加载');
    }
  };

  useEffect(() => {
    fetchUserInfo();
    if (session && session.user) {
      reportUtmSourceIfNeed();
      
      // 检测是否为新用户注册，触发 Google Ads 转化跟踪
      const isNewUser = (session as any).isNewUser;
      if (isNewUser === true) {
        console.log('🎉 检测到新用户注册，准备触发 Google Ads 转化跟踪');
        // 延迟 500ms 确保 gtag 已加载
        setTimeout(() => {
          trackGoogleAdsConversion();
        }, 500);
      }
    }
  }, [session]);

  /**
   * Google Ads 订阅转化跟踪
   * 检测 URL 参数中的支付成功信息并上报实际付款金额
   */
  const trackSubscriptionConversion = () => {
    if (typeof window === 'undefined') return;

    // 检查 URL 参数中是否有支付成功信息
    const urlParams = new URLSearchParams(window.location.search);
    const paymentSuccess = urlParams.get('payment_success');
    const amount = urlParams.get('amount');
    const currency = urlParams.get('currency');

    // 添加调试日志
    console.log('🔍 检测支付成功参数:', { paymentSuccess, amount, currency, url: window.location.href });

    if (paymentSuccess === 'true' && amount && currency) {
      console.log('💰 开始跟踪订阅转化事件', { amount, currency });

      // 等待 gtag 加载，最多重试 10 次（5秒）
      const maxRetries = 10;
      let retries = 0;
      
      const tryTrack = () => {
        if ((window as any).gtag && typeof (window as any).gtag === 'function') {
          // 将金额从分转换为元/美元
          const value = parseFloat(amount) / 100;
          console.log('✅ 触发订阅转化事件', { 
            value, 
            currency, 
            amount, 
            send_to: 'AW-17710711082/iB3WCN6ek74bEKqCkP1B' 
          });
          
          (window as any).gtag('event', 'conversion', {
            'send_to': 'AW-17710711082/iB3WCN6ek74bEKqCkP1B',
            'value': value,
            'currency': currency.toUpperCase()
          });

          // 清除 URL 参数，避免重复触发
          const newUrl = window.location.pathname;
          window.history.replaceState({}, '', newUrl);
          console.log('✅ URL 参数已清除，已重定向到:', newUrl);
        } else {
          // gtag 还没加载，重试
          retries++;
          console.log(`⏳ 等待 gtag 加载... (${retries}/${maxRetries})`, { gtag: !!(window as any).gtag });
          if (retries < maxRetries) {
            setTimeout(tryTrack, 500);
          } else {
            console.warn('❌ Google Ads gtag 未加载，无法触发转化跟踪');
          }
        }
      };

      // 延迟一下确保页面完全加载
      setTimeout(tryTrack, 500);
    } else {
      console.log('ℹ️  未检测到支付成功参数或参数不完整', { paymentSuccess, amount, currency });
    }
  };

  // 检测订阅转化（独立于用户登录状态）
  useEffect(() => {
    // 延迟一下确保 gtag 代码已加载
    setTimeout(() => {
      trackSubscriptionConversion();
    }, 500);
  }, []);

  const openPricingModal = (
    source: string,
    context: Omit<CheckoutAnalyticsContext, "source" | "pricing_surface"> = {},
  ) => {
    const nextContext = createCheckoutAnalyticsContext({
      ...context,
      source,
      pricing_surface: "modal",
    });
    setPricingModalContext(nextContext);
    setPricingModalReason(nextContext.reason || null);
    trackAnalyticsEvent("PricingModalOpened", {
      ...nextContext,
      is_paid: Boolean(user?.credits?.is_recharged),
    });
    setShowPricingModal(true);
  };

  const openSignModal = (source: string) => {
    setSignModalSource(source);
    rememberAuthSource(source);
    trackAnalyticsEvent("SignModalOpened", { source });
    setShowSignModal(true);
  };

  const waffoReturnPolledRef = useRef(false);
  useEffect(() => {
    if (typeof window === "undefined" || waffoReturnPolledRef.current) return;
    const waffoReturn = parseWaffoPaymentReturn(window.location.search);
    if (!waffoReturn) return;
    waffoReturnPolledRef.current = true;

    let cancelled = false;
    const cleanupUrl = () => {
      clearPendingWaffoReturn();
      try {
        const cleaned = stripWaffoReturnParams(window.location.href);
        window.history.replaceState(window.history.state, "", cleaned);
      } catch {}
    };

    const run = async () => {
      const pending = readPendingWaffoReturn(waffoReturn.orderNo);
      const baseline = pending
        ? { previousLeftCredits: pending.previousLeftCredits, wasRecharged: pending.wasRecharged }
        : { previousLeftCredits: user?.credits?.left_credits ?? 0, wasRecharged: Boolean(user?.credits?.is_recharged) };

      if (pending && hasWaffoPaymentCredited(user, baseline)) {
        cleanupUrl();
        return;
      }

      const delays = pending ? WAFFO_RETURN_POLL_DELAYS_MS : WAFFO_RETURN_FALLBACK_POLL_DELAYS_MS;
      for (const delay of delays) {
        await new Promise((r) => setTimeout(r, delay));
        if (cancelled) return;
        try {
          const resp = await fetch("/api/get-user-info", { method: "POST" });
          if (!resp.ok) continue;
          const json = await resp.json();
          if (json?.code === 0 && json?.data) {
            setUser(json.data);
            if (hasWaffoPaymentCredited(json.data, baseline)) {
              cleanupUrl();
              return;
            }
          }
        } catch {
          // Keep polling remaining attempts on transient network errors.
        }
      }
      cleanupUrl();
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [user]);


  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        showSignModal,
        setShowSignModal,
        signModalSource,
        setSignModalSource,
        openSignModal,
        showPricingModal,
        setShowPricingModal,
        openPricingModal,
        pricingModalReason,
        setPricingModalReason,
        pricingModalContext,
        setPricingModalContext,
        showLyricsFallbackModal,
        setShowLyricsFallbackModal,
        user,
        setUser,
        isUserLoading,
        showFeedback,
        setShowFeedback,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
