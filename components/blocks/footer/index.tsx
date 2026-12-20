import { Footer as FooterType } from "@/types/blocks/footer";
import FooterLanguageLinks from "./footer-language-links";
import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import Image from "next/image";
import NextLink from "next/link";
import { Mail } from "lucide-react";

export default function Footer({ footer }: { footer: FooterType }) {
  const t = useTranslations();
  
  if (footer.disabled) {
    return null;
  }

  const aiToolLinks = [
    { href: "/tools", label: t("footer.all_ai_music_tools") },
    { href: "/tools/producer-tag-generator", label: "AI Producer Tag Generator", englishOnly: true },
    { href: "/tools/ai-trap-beat-generator", label: "AI Trap Beat Generator", englishOnly: true },
    { href: "/tools/ai-hip-hop-beat-generator", label: "AI Hip Hop Beat Generator", englishOnly: true },
    { href: "/tools/ai-drill-beat-generator", label: "AI Drill Beat Generator", englishOnly: true },
    { href: "/tools/ai-afrobeat-generator", label: "AI Afrobeat Generator", englishOnly: true },
    { href: "/tools/ai-reggaeton-beat-generator", label: "AI Reggaeton Beat Generator", englishOnly: true },
    { href: "/tools/ai-lyrics-generator", label: "AI Lyrics Generator" },
    { href: "/ai-vocal-remover", label: "AI Vocal Remover" },
    { href: "/ai-music-remixer", label: "AI Music Remixer" },
    { href: "/ai-cover-generator", label: "AI Cover Generator" },
    { href: "/add-vocals-to-music", label: "Add Vocals to Music" },
    { href: "/ai-instrumental-generator", label: "AI Instrumental Generator" },
    { href: "/ai-voice-changer", label: "AI Voice Changer" },
    { href: "/image-to-music", label: "AI Image to Music" },
    { href: "/ai-music-extender", label: "AI Music Extender" },
    { href: "/ai-stem-splitter", label: "AI Stem Splitter" },
    { href: "/hum-to-song", label: "Hum to Song AI" },
    { href: "/audio-cutter", label: "Audio Cutter" },
    { href: "/key-bpm-finder", label: "Key & BPM Finder" },
    { href: "/slowed-and-reverb-generator", label: "Slowed & Reverb Generator" },
    { href: "/tools/tad-ai", label: "Tad AI" },
    { href: "/tools/mureka-ai", label: "Mureka AI" },
    { href: "/tools/loudly-ai", label: "Loudly AI" },
    { href: "/tools/soniva-music-ai", label: "Soniva Music AI" },
    { href: "/tools/flow-music", label: "Flow Music" },
    { href: "/tools/music-gpt", label: "Music GPT" },
    { href: "/tools/boomy-ai", label: "Boomy AI" },
    { href: "/tools/ace-step-ai", label: "ACE-Step AI" },
    { href: "/tools/soundraw-ai", label: "Soundraw AI" },    { href: "/tools/udio-music", label: "Udio Music" },    { href: "/tools/mubert-music", label: "Mubert Music" },    { href: "/tools/brev-ai", label: "Brev AI" },    { href: "/tools/sonauto-ai", label: "Sonauto AI" },    { href: "/tools/aiva-music", label: "AIVA Music" },    { href: "/tools/fadr-ai", label: "Fadr AI" },    { href: "/tools/insmelo-ai", label: "Insmelo AI" },    { href: "/tools/zona-ai-music", label: "Zona AI Music" },    { href: "/tools/mozart-ai-music", label: "Mozart AI Music" },    { href: "/tools/beatoven-ai", label: "Beatoven AI" },
    { href: "/tools/seedmusic-1-0", label: "SeedMusic 1.0" },
  ];


  return (
    <section id={footer.name} className="py-8 pb-12 relative overflow-hidden">
      {/* Dark studio gradient backdrop */}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-900 via-slate-800/20 to-slate-700/20"></div>
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900/70 via-transparent to-slate-800/15"></div>
      
      {/* 微妙的装饰效果 */}
      <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-gradient-to-r from-slate-500/4 to-slate-400/4 rounded-full blur-3xl"></div>
      <div className="absolute top-0 right-1/3 w-96 h-96 bg-gradient-to-r from-slate-400/3 to-slate-300/3 rounded-full blur-3xl"></div>
      
      <div className="w-full mx-auto px-3 sm:px-4 md:px-6 lg:px-8 max-w-[1600px] relative z-10">
        <footer>
          <div className="flex flex-col items-start justify-between gap-8 lg:flex-row">
            {/* Left Section - Brand and Description */}
            <div className="flex w-full max-w-96 shrink flex-col items-start justify-between gap-4">
              {footer.brand && (
                <div>
                  <div className="flex items-center gap-2">
                    {footer.brand.logo && footer.brand.logo.src && (
                      <Image
                        src={footer.brand.logo.src}
                        alt={footer.brand.logo.alt || footer.brand.title || "Producer AI Logo"}
                        width={40}
                        height={40}
                        className="h-10"
                        loading="lazy"
                      />
                    )}
                    {footer.brand.title && (
                      <p className="text-2xl font-semibold text-white">
                        {footer.brand.title}
                      </p>
                    )}
                  </div>
                  {footer.brand.description && (
                    <p className="mt-4 text-sm text-muted-foreground">
                      {footer.brand.description}
                    </p>
                  )}
                  {/* Email Address with Icon */}
                  <div className="mt-4 flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <a href="mailto:support@producerai.art" className="text-muted-foreground hover:text-foreground transition-colors">
                      support@producerai.art
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Right Section - Links */}
            <div className="flex flex-col lg:flex-row gap-8 lg:gap-16 lg:ml-20">

              {/* PRODUCT Column */}
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-bold text-white uppercase tracking-wide">{t('footer.product')}</h3>
                <ul className="flex flex-col gap-2">
                  <li>
                    <a href="#feature" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      {t('footer.features')}
                    </a>
                  </li>
                  <li>
                    <a href="#faq" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      {t('footer.faq')}
                    </a>
                  </li>
                  <li>
                    <a href="#pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      {t('footer.pricing')}
                    </a>
                  </li>
                </ul>
              </div>

              {/* AI Tools Column */}
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-bold text-white uppercase tracking-wide">{t("footer.ai_tools")}</h3>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  {aiToolLinks.map((tool) => (
                    <li key={tool.href}>
                      {tool.englishOnly ? (
                        <NextLink href={tool.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                          {tool.label}
                        </NextLink>
                      ) : (
                        <Link href={tool.href as any} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                          {tool.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>

              {/* RESOURCES Column */}
              <div className="flex flex-col gap-3">
                <h3 className="text-sm font-bold text-white uppercase tracking-wide">{t('footer.resources')}</h3>
                <ul className="flex flex-col gap-2">
                  <li>
                    <Link href={"/showcase" as any} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      {t('footer.examples')}
                    </Link>
                  </li>
                  <li>
                    <Link href={"/about" as any} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      {t('footer.about')}
                    </Link>
                  </li>
                  <li>
                    <NextLink href="/commercial-license" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      Commercial License
                    </NextLink>
                  </li>
                  <li>
                    <NextLink href="/use-cases/youtube-music" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      AI Music for YouTube
                    </NextLink>
                  </li>
                  <li>
                    <NextLink href="/guides/producer-ai-vs-suno" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      Producer AI vs Suno
                    </NextLink>
                  </li>
                  <li>
                    <Link href={"/featured-on" as any} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      {t("featured_on_page.eyebrow")}
                    </Link>
                  </li>
                  <li>
                    <NextLink href="/privacy-policy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      {t('footer.privacy_policy')}
                    </NextLink>
                  </li>
                  <li>
                    <NextLink href="/refund-policy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      {t("footer.refund_policy")}
                    </NextLink>
                  </li>
                  <li>
                    <NextLink href="/terms-of-service" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      {t('footer.terms_of_service')}
                    </NextLink>
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <div className="mt-6 flex flex-col justify-center gap-4 border-t border-border pt-6 text-center text-sm font-medium text-muted-foreground">
            {footer.copyright && (
              <p>
                {footer.copyright}
              </p>
            )}
          </div>
          <FooterLanguageLinks />
          <div className="mt-6 border-t border-white/10 pt-5 text-center">
            <p className="text-sm font-medium leading-relaxed text-slate-300">
              Producer AI is independently operated and is not affiliated with,
              endorsed by, sponsored by, or managed by Google.
            </p>
          </div>
        </footer>
      </div>
    </section>
  );
}
