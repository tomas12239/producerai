"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "@/i18n/routing";
import { locales, type Locale } from "@/i18n/locale";
import { Button } from "@/components/ui/button";
// Language detection mapping
const languageMapping: Record<string, Locale> = {
  'en': 'en',
  'en-US': 'en',
  'en-GB': 'en',
  'ko': 'ko',
  'ko-KR': 'ko',
  'es': 'es',
  'es-ES': 'es',
  'de': 'de',
  'de-DE': 'de',
  'pt': 'pt-BR',
  'pt-BR': 'pt-BR',
  'nl': 'nl',
  'nl-NL': 'nl',
  'th': 'th',
  'th-TH': 'th',
  'fr': 'fr',
  'fr-FR': 'fr',
  'fr-CA': 'fr',
  'fr-BE': 'fr',
  'fr-CH': 'fr',
  'it': 'it',
  'it-IT': 'it',
  'ja': 'ja',
  'ja-JP': 'ja',
  'ar': 'ar',
  'ar-SA': 'ar',
  'ar-AE': 'ar',
  'ar-EG': 'ar',
};

// Prompt messages in different languages
const promptMessages: Record<Locale, {
  title: string;
  description: string;
  confirm: string;
  cancel: string;
}> = {
  en: {
    title: "Switch to English?",
    description: "We detected that you might prefer English. Would you like to switch to English?",
    confirm: "Yes",
    cancel: "No",
  },
  ko: {
    title: "한국어로 전환하시겠습니까?",
    description: "한국어 사용을 선호하실 것으로 감지되었습니다. 한국어 버전으로 전환하시겠습니까?",
    confirm: "예",
    cancel: "아니요",
  },
  es: {
    title: "¿Cambiar a español?",
    description: "Detectamos que podrías preferir el español. ¿Te gustaría cambiar al español?",
    confirm: "Sí",
    cancel: "No",
  },
  de: {
    title: "Auf Deutsch wechseln?",
    description: "Wir haben erkannt, dass Sie möglicherweise Deutsch bevorzugen. Möchten Sie zu Deutsch wechseln?",
    confirm: "Ja",
    cancel: "Nein",
  },
  "pt-BR": {
    title: "Mudar para português do Brasil?",
    description: "Detectamos que você talvez prefira português do Brasil. Deseja mudar o idioma?",
    confirm: "Sim",
    cancel: "Não",
  },
  nl: {
    title: "Overschakelen naar Nederlands?",
    description: "We denken dat je Nederlands verkiest. Wil je de Nederlandse versie gebruiken?",
    confirm: "Ja",
    cancel: "Nee",
  },
  th: {
    title: "เปลี่ยนเป็นภาษาไทยไหม?",
    description: "เราตรวจพบว่าคุณอาจต้องการใช้ภาษาไทย ต้องการเปลี่ยนเป็นเวอร์ชันภาษาไทยไหม?",
    confirm: "ใช่",
    cancel: "ไม่",
  },
  fr: {
    title: "Passer en français ?",
    description: "Nous avons détecté que vous préférez peut-être le français. Voulez-vous afficher la version française ?",
    confirm: "Oui",
    cancel: "Non",
  },
  it: {
    title: "Passare all'italiano?",
    description: "Abbiamo rilevato che potresti preferire l'italiano. Vuoi passare alla versione italiana?",
    confirm: "Sì",
    cancel: "No",
  },
  ja: {
    title: "日本語に切り替えますか？",
    description: "お使いのブラウザ設定から日本語を優先されているようです。日本語版に切り替えますか？",
    confirm: "はい",
    cancel: "いいえ",
  },
  ar: {
    title: "هل تريد التبديل إلى العربية؟",
    description: "لاحظنا أنك قد تفضل اللغة العربية. هل ترغب في الانتقال إلى النسخة العربية؟",
    confirm: "نعم",
    cancel: "لا",
  },
};

const COOKIE_NAME = "language-prompt-dismissed";
const COOKIE_EXPIRY_DAYS = 30;

export default function LanguageSwitcherPrompt({
  currentLocale,
}: {
  currentLocale: string;
}) {
  const [open, setOpen] = useState(false);
  const [suggestedLocale, setSuggestedLocale] = useState<Locale | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Check if user has already dismissed the prompt
    const dismissed = document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${COOKIE_NAME}=`));

    if (dismissed) {
      return;
    }

    // Detect browser language
    const browserLang = navigator.language || (navigator as any).userLanguage;
    const baseLanguage = browserLang.split("-")[0];
    const detectedLang =
      languageMapping[browserLang] || languageMapping[baseLanguage];

    // Avoid interrupting visitors who are actively typing a music prompt or lyrics.
    const activeEl = document.activeElement;
    if (
      activeEl &&
      (activeEl.tagName === "TEXTAREA" || activeEl.tagName === "INPUT")
    ) {
      return;
    }

    // Check if detected language is supported and different from current
    if (
      detectedLang &&
      detectedLang !== currentLocale &&
      locales.includes(detectedLang) &&
      promptMessages[detectedLang]
    ) {
      setSuggestedLocale(detectedLang);
      setOpen(true);
    }
  }, [currentLocale]);

  const handleSwitch = () => {
    if (suggestedLocale) {
      setOpen(false);
      // Set cookie to remember user's choice
      const expiryDate = new Date();
      expiryDate.setDate(expiryDate.getDate() + COOKIE_EXPIRY_DAYS);
      document.cookie = `${COOKIE_NAME}=true; expires=${expiryDate.toUTCString()}; path=/`;
      
      // Navigate to the suggested locale
      router.push(pathname as any, { locale: suggestedLocale });
    }
  };

  const handleDismiss = () => {
    setOpen(false);
    // Set cookie to remember user dismissed the prompt
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + COOKIE_EXPIRY_DAYS);
    document.cookie = `${COOKIE_NAME}=true; expires=${expiryDate.toUTCString()}; path=/`;
  };

  if (!suggestedLocale || !promptMessages[suggestedLocale]) {
    return null;
  }

  const messages = promptMessages[suggestedLocale];

  if (!open) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label={messages.title}
      style={{ contain: "layout style" }}
      className="fixed bottom-4 inset-x-3 sm:bottom-5 sm:right-5 sm:left-auto z-40 mx-auto sm:mx-0 max-w-md rounded-xl border border-amber-500/30 bg-zinc-950/95 px-4 py-3 text-white shadow-xl backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight text-white">
            {messages.title}
          </p>
          <p className="mt-0.5 text-xs text-zinc-300 line-clamp-2">
            {messages.description}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            size="sm"
            onClick={handleSwitch}
            className="h-8 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-black font-semibold px-3"
          >
            <span>{messages.confirm}</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleDismiss}
            aria-label={messages.cancel}
            className="h-8 w-8 p-0 text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <span>✕</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
