"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  PayPalCardFieldsProvider,
  PayPalCVVField,
  PayPalExpiryField,
  PayPalNameField,
  PayPalNumberField,
  usePayPalCardFields,
} from "@paypal/react-paypal-js";
import { CreditCard, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

interface PayPalCardFieldsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  createOrder: () => Promise<string>;
  onApprove: (data: { orderID: string }) => Promise<void>;
  onError: (error: unknown) => void;
  onUsePayPal: () => void;
}

const fieldClassName =
  "h-[58px] w-full overflow-hidden rounded-xl bg-transparent [&>iframe]:h-full [&>iframe]:w-full";

const fieldStyle = {
  input: {
    "background-color": "#ffffff",
    border: "1px solid #d6d3d1",
    "border-radius": "12px",
    "box-sizing": "border-box",
    color: "#171717",
    "font-family": "Arial, sans-serif",
    "font-size": "16px",
    "font-weight": "500",
    "line-height": "22px",
    margin: "0",
    outline: "none",
    padding: "16px",
    width: "100%",
  },
  ".invalid": {
    "border-color": "#d6d3d1",
    color: "#171717",
  },
  ":focus": {
    "border-color": "#e0a800",
    "box-shadow": "0 0 0 2px rgba(255, 196, 57, 0.22)",
    color: "#111827",
  },
};

const expectedCardFieldFrames = new Set([
  "paypal_card_number_field",
  "paypal_card_expiry_field",
  "paypal_card_cvv_field",
  "paypal_card_name_field",
]);

function CardFieldsForm({
  onReady,
}: {
  onReady: () => void;
}) {
  const t = useTranslations("pricing.payment.paypal");
  const { cardFieldsForm } = usePayPalCardFields();
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const form = formRef.current;
    if (!cardFieldsForm || !form) return;

    const watchedFrames = new WeakSet<HTMLIFrameElement>();
    const loadedFrames = new WeakSet<HTMLIFrameElement>();

    const reportReady = () => {
      const loadedTitles = new Set(
        Array.from(form.querySelectorAll("iframe"))
          .filter((frame) => loadedFrames.has(frame))
          .map((frame) => frame.title)
      );
      if ([...expectedCardFieldFrames].every((title) => loadedTitles.has(title))) {
        onReady();
      }
    };

    const watchFrames = () => {
      for (const frame of form.querySelectorAll("iframe")) {
        if (watchedFrames.has(frame)) continue;
        watchedFrames.add(frame);
        frame.addEventListener(
          "load",
          () => {
            loadedFrames.add(frame);
            reportReady();
          },
          { once: true }
        );
      }
    };

    const observer = new MutationObserver(watchFrames);
    observer.observe(form, { childList: true, subtree: true });
    watchFrames();
    return () => observer.disconnect();
  }, [cardFieldsForm, onReady]);

  const submit = async () => {
    if (!cardFieldsForm || submitting) return;

    setSubmitting(true);
    try {
      const state = await cardFieldsForm.getState();
      if (!state.isFormValid) {
        toast.error(t("card_invalid"));
        return;
      }
      await cardFieldsForm.submit();
    } catch {
      toast.error(t("capture_failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={formRef} className="space-y-5">
      <div className="space-y-2">
        <label className="text-sm font-semibold text-stone-200">
          {t("card_number")}
        </label>
        <PayPalNumberField
          className={fieldClassName}
          placeholder={t("card_number_placeholder")}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
        <div className="space-y-2">
          <label className="text-sm font-semibold text-stone-200">
            {t("expiry")}
          </label>
          <PayPalExpiryField
            className={fieldClassName}
            placeholder={t("expiry_placeholder")}
          />
        </div>
        <div className="space-y-2">
          <label className="text-sm font-semibold text-stone-200">
            {t("security_code")}
          </label>
          <PayPalCVVField
            className={fieldClassName}
            placeholder={t("security_code_placeholder")}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-semibold text-stone-200">
          {t("cardholder_name")}
        </label>
        <PayPalNameField
          className={fieldClassName}
          placeholder={t("cardholder_placeholder")}
        />
      </div>

      <Button
        type="button"
        disabled={!cardFieldsForm || submitting}
        onClick={submit}
        className="h-auto min-h-14 w-full whitespace-normal rounded-xl bg-[#ffc439] px-4 py-3 text-sm font-extrabold leading-tight text-[#111820] shadow-[0_10px_30px_rgba(255,196,57,0.18)] hover:bg-[#f4b931] disabled:opacity-60 sm:text-base"
      >
        {submitting ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>{t("processing_card")}</span>
          </>
        ) : (
          <>
            <LockKeyhole className="h-5 w-5" />
            <span>{t("pay_by_card")}</span>
          </>
        )}
      </Button>
    </div>
  );
}

export function PayPalCardFieldsModal({
  open,
  onOpenChange,
  createOrder,
  onApprove,
  onError,
  onUsePayPal,
}: PayPalCardFieldsModalProps) {
  const t = useTranslations("pricing.payment.paypal");
  const [fieldsReady, setFieldsReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  const markFieldsReady = useCallback(() => {
    setFieldsReady(true);
    setUnavailable(false);
  }, []);

  useEffect(() => {
    if (!open) {
      setFieldsReady(false);
      setUnavailable(false);
      return;
    }

    const timer = window.setTimeout(() => {
      if (!fieldsReady) setUnavailable(true);
    }, 12000);

    return () => window.clearTimeout(timer);
  }, [fieldsReady, open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        overlayClassName="!z-[10010]"
        className="!z-[10011] max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-xl overflow-y-auto rounded-2xl border-[#4a3920] bg-[#11100e] p-0 text-stone-100 shadow-[0_30px_90px_rgba(0,0,0,0.65)] sm:max-h-[92vh] sm:w-full"
      >
        <div className="border-b border-white/10 bg-[radial-gradient(circle_at_top_right,rgba(255,196,57,0.16),transparent_45%)] px-4 pb-5 pt-5 sm:px-8 sm:pt-6">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-[#ffc439]/30 bg-[#ffc439]/10 text-[#ffc439]">
            <CreditCard className="h-5 w-5" />
          </div>
          <DialogHeader>
            <DialogTitle className="text-2xl font-extrabold tracking-tight">
              {t("card_title")}
            </DialogTitle>
            <DialogDescription className="mt-2 text-sm leading-6 text-stone-400">
              {t("card_description")}
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="px-4 pb-5 pt-5 sm:px-8 sm:pb-7 sm:pt-6">
          <div className="relative min-h-80" aria-busy={!fieldsReady}>
            <div className={fieldsReady ? "" : "pointer-events-none opacity-0"}>
              <PayPalCardFieldsProvider
                createOrder={createOrder}
                onApprove={async (data) => {
                  await onApprove({ orderID: data.orderID });
                }}
                onError={onError}
                style={fieldStyle}
              >
                <CardFieldsForm onReady={markFieldsReady} />
              </PayPalCardFieldsProvider>
            </div>

            {!fieldsReady && (
              <div className="absolute inset-0 flex min-h-80 items-center justify-center">
                {unavailable ? (
                  <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-5 text-center">
                    <ShieldCheck className="mx-auto h-7 w-7 text-[#ffc439]" />
                    <p className="mt-3 text-sm leading-6 text-stone-300">
                      {t("card_unavailable")}
                    </p>
                    <Button
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        onUsePayPal();
                      }}
                      className="mt-4 h-auto min-h-12 w-full whitespace-normal rounded-xl bg-[#ffc439] px-4 py-3 font-extrabold leading-tight text-[#111820] hover:bg-[#f4b931]"
                    >
                      <span>PayPal</span>
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 text-sm font-semibold text-stone-400">
                    <Loader2 className="h-5 w-5 animate-spin text-[#ffc439]" />
                    <span>{t("card_loading")}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-stone-500">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>{t("powered_by")}</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
