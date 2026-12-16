"use client";

import { useTranslations } from "next-intl";
import { Lock, Shield } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

type PaymentMethodItem =
  | { name: string; kind: "image"; logo: string }
  | { name: string; kind: "badge"; label: string; accent: string };

// Reflect the payment methods actually accepted on live checkout (Waffo: Card, Apple Pay, Google Pay, Alipay/WeChat).
const paymentMethods: PaymentMethodItem[] = [
  { name: "VISA", kind: "badge", label: "VISA", accent: "text-[#1a56db] tracking-[0.08em] italic font-black" },
  { name: "Mastercard", kind: "image", logo: "/imgs/pay/10.webp" },
  { name: "Apple Pay", kind: "badge", label: " Pay", accent: "text-foreground font-semibold tracking-tight" },
  { name: "Google Pay", kind: "image", logo: "/imgs/pay/2.webp" },
  { name: "AMERICAN EXPRESS", kind: "badge", label: "AMEX", accent: "text-[#0ea5e9] font-black tracking-wider" },
  { name: "UnionPay", kind: "image", logo: "/imgs/pay/1.webp" },
  { name: "JCB", kind: "image", logo: "/imgs/pay/4.webp" },
  { name: "DISCOVER", kind: "image", logo: "/imgs/pay/5.webp" },
];

export default function PricingPaymentMethods() {
  const t = useTranslations("pricing.payment");

  return (
    <section className="py-8 md:py-12 relative overflow-hidden">
      <div className="container mx-auto px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 md:gap-4 mb-6 md:mb-10">
            <Shield className="w-5 h-5 md:w-6 md:h-6 text-primary flex-shrink-0" />
            <h3 className="text-base md:text-lg lg:text-xl font-semibold text-foreground text-center flex flex-wrap items-center justify-center gap-2">
              <span>{t("title_prefix")}</span>
              <span
                translate="no"
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-0.5 text-sm font-bold text-emerald-400"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>SSL Encrypted Checkout</span>
              </span>
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-8 gap-2 md:gap-3">
            {paymentMethods.map((method, index) =>
              method.kind === "image" ? (
                <PaymentMethodLogo key={index} logo={method.logo} name={method.name} />
              ) : (
                <div
                  key={index}
                  aria-label={method.name}
                  className="flex items-center justify-center p-2 sm:p-3 bg-card border border-border rounded-lg hover:border-primary/50 hover:shadow-sm transition-all duration-200 min-h-[52px] sm:min-h-[60px] md:min-h-[70px]"
                >
                  <span translate="no" className={`text-base sm:text-lg ${method.accent}`}>
                    {method.label}
                  </span>
                </div>
              ),
            )}
          </div>

          <div className="mt-4 md:mt-6 text-center">
            <div className="inline-flex items-center justify-center p-2 md:p-3 bg-card border border-border rounded-lg">
              <span className="text-xs md:text-sm text-muted-foreground">{t("more")}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PaymentMethodLogo({ logo, name }: { logo: string; name: string }) {
  const [imgError, setImgError] = useState(false);

  if (!logo || imgError) return null;

  return (
    <div className="flex items-center justify-center p-2 sm:p-3 md:p-4 bg-card border border-border rounded-lg hover:border-primary/50 hover:shadow-sm transition-all duration-200 min-h-[52px] sm:min-h-[60px] md:min-h-[70px]">
      <div className="relative w-full h-6 sm:h-8 md:h-10 flex items-center justify-center">
        <Image
          src={logo}
          alt={name}
          width={60}
          height={40}
          className="object-contain w-auto h-full"
          onError={() => setImgError(true)}
          unoptimized
        />
      </div>
    </div>
  );
}
