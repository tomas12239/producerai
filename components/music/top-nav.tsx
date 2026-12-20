"use client";

import LocaleToggle from "@/components/locale/toggle";
import SignToggle from "@/components/sign/toggle";
import CreditsDisplay from "@/components/blocks/credits-display";
import FreeCreditsCta from "@/components/blocks/free-credits-cta";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { useAppContext } from "@/contexts/app";
import { Link } from "@/i18n/routing";
import { Menu } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useTranslations } from "next-intl";

export function TopNav() {
  const { user, openSignModal } = useAppContext();
  const { state: sidebarState } = useSidebar();
  const t = useTranslations();

  return (
    <nav 
      className="flex h-[64px] items-center justify-between gap-2 border-b border-white/[0.04] bg-[#0f0e0d] px-4 py-2 md:px-9"
      aria-label={t("top_nav.secondary_navigation")}
    >
      {/* Brand: hide duplicate brand on desktop when sidebar is already expanded */}
      <Link
        href={"/" as any}
        className={`flex items-center gap-2 shrink-0 ${sidebarState === "expanded" ? "md:hidden" : ""}`}
      >
        <img
          src="/logo.svg"
          alt="Producer AI"
          className="h-9 w-9 md:h-10 md:w-10"
        />
        <span className="whitespace-nowrap text-base font-extrabold leading-none text-[#7fff19] md:text-lg">
          Producer AI
        </span>
      </Link>

      <div className="ml-auto flex items-center justify-end gap-1.5 sm:gap-2 md:gap-3 min-w-0">
        {/* Free Credits CTA - desktop only */}
        <div className="hidden md:block">
          <FreeCreditsCta />
        </div>

        {/* Language Selector */}
        <div className="flex items-center">
          <LocaleToggle />
        </div>

        {/* Credits Display - hide on mobile to keep compact */}
        <div className="hidden sm:block">
          <CreditsDisplay />
        </div>

        {/* Authentication */}
        {!user ? (
          <Button
            variant="default"
            className="h-10 rounded-xl bg-[#49c900] px-4 text-sm font-black text-white shadow-none hover:bg-[#58df08] sm:text-base md:h-11 md:px-5"
            onClick={() => openSignModal("music_top_nav_sign_in")}
            aria-label={t("sign_modal.sign_in_description")}
          >
            <span>{t("user.sign_in")}</span>
          </Button>
        ) : (
          <SignToggle />
        )}

        {/* Mobile menu (hamburger) */}
        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 rounded-xl border-white/15 bg-transparent text-stone-100 hover:bg-white/10 sm:h-11 sm:w-11"
              aria-label={t("top_nav.open_menu")}
            >
              <Menu className="h-4 w-4" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="overflow-y-auto">
            <SheetHeader>
              <SheetTitle>
                <div className="flex items-center gap-2">
                  <img src="/logo.svg" alt="Producer AI" className="w-8 h-8" />
                  <span className="text-base font-bold text-primary leading-none">
                    Producer AI
                  </span>
                </div>
              </SheetTitle>
            </SheetHeader>

            <div className="mt-6 flex flex-col gap-2">
              <Link href={"/" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>{t("header.home")}</span>
              </Link>
              <Link href={"/pricing" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>{t("footer.pricing")}</span>
              </Link>
              <Link href={"/creations" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>{t("header.my_creations")}</span>
              </Link>
              <Link href={"/tools" as any} className="rounded-md px-3 py-2 font-semibold text-amber-400 hover:bg-accent">
                <span>All AI Music Tools</span>
              </Link>
              <p className="mt-2 px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"><span>Create</span></p>
              <Link href={"/tools/ai-lyrics-generator" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Lyrics Generator</span></Link>
              <Link href={"/hum-to-song" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>Hum to Song AI</span></Link>
              <Link href={"/ai-instrumental-generator" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Instrumental Generator</span></Link>
              <Link href={"/image-to-music" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Image to Music</span></Link>
              <Link href={"/tools/ai-trap-beat-generator" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Trap Beat Generator</span></Link>
              <Link href={"/tools/ai-hip-hop-beat-generator" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Hip Hop Beat Generator</span></Link>
              <Link href={"/tools/ai-drill-beat-generator" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Drill Beat Generator</span></Link>
              <Link href={"/tools/ai-afrobeat-generator" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Afrobeat Generator</span></Link>
              <Link href={"/tools/ai-reggaeton-beat-generator" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Reggaeton Beat Generator</span></Link>
              <Link href={"/tools/producer-tag-generator" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>Producer Tag Generator</span></Link>
              <p className="mt-2 px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"><span>Edit &amp; Remix</span></p>
              <Link href={"/ai-music-extender" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Music Extender</span></Link>
              <Link href={"/ai-vocal-remover" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Vocal Remover</span></Link>
              <Link href={"/ai-stem-splitter" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Stem Splitter</span></Link>
              <Link href={"/ai-music-remixer" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Music Remixer</span></Link>
              <Link href={"/ai-cover-generator" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Cover Generator</span></Link>
              <Link href={"/add-vocals-to-music" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>Add Vocals to Music</span></Link>
              <Link href={"/ai-voice-changer" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>AI Voice Changer</span></Link>
              <p className="mt-2 px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"><span>Audio Utilities</span></p>
              <Link href={"/audio-cutter" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>Audio Cutter</span></Link>
              <Link href={"/key-bpm-finder" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>Key &amp; BPM Finder</span></Link>
              <Link href={"/slowed-and-reverb-generator" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>Slowed &amp; Reverb</span></Link>
              <p className="mt-2 px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"><span>Studio Guides</span></p>
              <Link href={"/use-cases/youtube-music" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>YouTube AI Music</span></Link>
              <Link href={"/commercial-license" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>Commercial License</span></Link>
              <Link href={"/guides/producer-ai-vs-suno" as any} className="rounded-md px-3 py-1.5 text-sm font-semibold hover:bg-accent"><span>Producer AI vs Suno</span></Link>
              <p className="mt-2 px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"><span>More Models</span></p>
              <Link href={"/tools/tad-ai" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Tad AI</span>
              </Link>
              <Link href={"/tools/mureka-ai" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Mureka AI</span>
              </Link>
              <Link href={"/tools/loudly-ai" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Loudly AI</span>
              </Link>
              <Link href={"/tools/soniva-music-ai" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Soniva Music AI</span>
              </Link>
              <Link href={"/tools/flow-music" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Flow Music</span>
              </Link>
              <Link href={"/tools/music-gpt" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Music GPT</span>
              </Link>
              <Link href={"/tools/boomy-ai" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Boomy AI</span>
              </Link>
              <Link href={"/tools/ace-step-ai" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>ACE-Step AI</span>
              </Link>
              <Link href={"/tools/soundraw-ai" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Soundraw AI</span>
              </Link>
              <Link href={"/tools/udio-music" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Udio Music</span>
              </Link>
              <Link href={"/tools/mubert-music" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Mubert Music</span>
              </Link>
              <Link href={"/tools/brev-ai" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Brev AI</span>
              </Link>
              <Link href={"/tools/sonauto-ai" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Sonauto AI</span>
              </Link>
              <Link href={"/tools/aiva-music" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>AIVA Music</span>
              </Link>
              <Link href={"/tools/fadr-ai" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Fadr AI</span>
              </Link>
              <Link href={"/tools/insmelo-ai" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Insmelo AI</span>
              </Link>
              <Link href={"/tools/zona-ai-music" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Zona AI Music</span>
              </Link>
              <Link href={"/tools/mozart-ai-music" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Mozart AI Music</span>
              </Link>
              <Link href={"/tools/beatoven-ai" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>Beatoven AI</span>
              </Link>
              <Link href={"/tools/seedmusic-1-0" as any} className="rounded-md px-3 py-2 font-semibold hover:bg-accent">
                <span>SeedMusic 1.0</span>
              </Link>

            </div>

            {user && (
              <div className="mt-6 border-t pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{t("user.credits")}</span>
                  <CreditsDisplay />
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
