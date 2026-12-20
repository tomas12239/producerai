"use client";

import { Link, usePathname } from "@/i18n/routing";
import {
  Plus, Home, Music, Disc3, Music2, Mail, X, Menu, Zap, Mic2, Wand2, AudioLines,
  FileText, AudioWaveform, Sliders, Sparkles, ChevronRight, Video, Layers3, Film,
  Image as ImageIcon, Wrench, CreditCard, FolderHeart,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuItem,
  SidebarMenuButton, SidebarGroup, SidebarGroupLabel, SidebarGroupContent, SidebarSeparator, useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useLocale, useTranslations } from "next-intl";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAppContext } from "@/contexts/app";
import { useEffect, useState } from "react";

type NavBadge = "HOT" | "NEW" | null;
type NavItem = { title: string; icon: any; href: any; badge?: NavBadge };

const CREATE_ITEMS: NavItem[] = [
  { title: "Home", icon: Home, href: "/" as any },
  { title: "AI Drill Beat Generator", icon: AudioWaveform, href: "/tools/ai-drill-beat-generator" as any, badge: "NEW" },
  { title: "AI Afrobeat Generator", icon: AudioLines, href: "/tools/ai-afrobeat-generator" as any, badge: "NEW" },
  { title: "AI Reggaeton Beat Generator", icon: Sliders, href: "/tools/ai-reggaeton-beat-generator" as any, badge: "NEW" },
  { title: "AI Trap Beat Generator", icon: Music, href: "/tools/ai-trap-beat-generator" as any },
  { title: "AI Hip Hop Beat Generator", icon: Music2, href: "/tools/ai-hip-hop-beat-generator" as any },
  { title: "AI Producer Tag Generator", icon: Mic2, href: "/tools/producer-tag-generator" as any },
  { title: "AI Lyrics Generator", icon: FileText, href: "/tools/ai-lyrics-generator" as any },
];
const EDITOR_ITEMS: NavItem[] = [

];
const VIDEO_ITEMS: NavItem[] = [

];
const MODEL_ITEMS: NavItem[] = [
  { title: "Udio Music", icon: Disc3, href: "/tools/udio-music" as any },
  { title: "Mureka AI", icon: Disc3, href: "/tools/mureka-ai" as any },
  { title: "ACE-Step AI", icon: Disc3, href: "/tools/ace-step-ai" as any },
  { title: "Flow Music", icon: Disc3, href: "/tools/flow-music" as any },
  { title: "Music GPT", icon: Disc3, href: "/tools/music-gpt" as any },
  { title: "AIVA Music", icon: Disc3, href: "/tools/aiva-music" as any },
];
const WORKSPACE_ITEMS: NavItem[] = [
  { title: "My Creations", icon: FolderHeart, href: "/creations" as any },
  { title: "More Tools", icon: Wrench, href: "/tools" as any },
  { title: "Pricing", icon: CreditCard, href: "/pricing" as any },
];

export function MusicSidebar() {
  const pathname = usePathname();
  const locale = useLocale();
  const isRtl = locale.startsWith("ar");
  const { state, toggleSidebar, setOpenMobile } = useSidebar();
  const isCollapsed = state === "collapsed";
  const t = useTranslations("sidebar");
  const isMobile = useIsMobile();
  const { user } = useAppContext();
  const [credits, setCredits] = useState<number>(0);
  const [isPaidUser, setIsPaidUser] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchCredits = async () => {
      if (!user) { setLoading(false); setIsPaidUser(false); return; }
      try {
        const response = await fetch("/api/get-user-credits", { method: "POST", headers: { "Content-Type": "application/json" } });
        if (response.ok) {
          const result = await response.json();
          if (result.code === 0 && result.data) {
            setCredits(result.data.left_credits || 0);
            setIsPaidUser(result.data.is_recharged || false);
          }
        }
      } catch (error) { console.error("Failed to fetch credits:", error); } finally { setLoading(false); }
    };
    fetchCredits();
  }, [user]);

  const renderItems = (items: NavItem[], showChevronOnMore = false) =>
    items.map((item) => {
      const isActive = pathname === item.href;
      return (
        <SidebarMenuItem key={String(item.href)}>
          <SidebarMenuButton asChild isActive={isActive} tooltip={item.title}
            className="h-9 rounded-lg px-2.5 text-[13.5px] font-medium text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white data-[active=true]:bg-orange-500/15 data-[active=true]:text-orange-200 data-[active=true]:font-semibold">
            <Link href={item.href} className="flex items-center gap-2.5 min-w-0">
              <item.icon className="size-4 shrink-0 opacity-85" />
              <span className="truncate">{item.title}</span>
              {item.badge === "HOT" && <span className="ml-auto shrink-0 rounded-full border border-amber-400/35 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold leading-none text-amber-200"><span>HOT</span></span>}
              {item.badge === "NEW" && <span className="ml-auto shrink-0 rounded-full border border-orange-400/35 bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-bold leading-none text-orange-300"><span>NEW</span></span>}
              {showChevronOnMore && item.href === "/tools" && <ChevronRight className="ml-auto size-3.5 shrink-0 text-slate-500" />}
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    });

  return (
    <Sidebar
      side={isRtl ? "right" : "left"}
      collapsible={isMobile ? "offcanvas" : "icon"}
      className={`${isRtl ? "border-l" : "border-r"} border-white/[0.07] bg-[#140f0c]`}
    >
      <SidebarHeader className="px-3 pt-3 pb-2">
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5 min-w-0 group-data-[collapsible=icon]:hidden">
            <img src="/logo.svg" alt="Producer AI Logo" className="size-7 shrink-0" />
            <span className="truncate text-[15px] font-bold tracking-tight text-white">Producer AI</span>
          </Link>
          <Button variant="ghost" size="icon" className="size-8 shrink-0 text-slate-400 hover:bg-white/[0.06] hover:text-white" onClick={toggleSidebar} aria-label="Toggle Sidebar">
            {isCollapsed ? <Menu className="size-4" /> : <X className="size-4" />}
          </Button>
        </div>
        <div className="mt-3 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
          <Link
            href="/"
            onClick={(event) => {
              if (isMobile) setOpenMobile(false);
              if (pathname === "/") {
                event.preventDefault();
                const promptInput = document.querySelector<HTMLTextAreaElement>(
                  "main textarea, textarea",
                );
                if (promptInput) {
                  promptInput.scrollIntoView({ behavior: "smooth", block: "center" });
                  promptInput.focus({ preventScroll: true });
                } else {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }
            }}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 via-orange-400 to-amber-400 px-3 text-sm font-black text-slate-950 shadow-lg shadow-orange-500/15 transition hover:brightness-110 group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:px-0"
            title="Create Song"
          >
            <Plus className="size-4 shrink-0 stroke-[2.75]" />
            <span className="group-data-[collapsible=icon]:hidden">Create Song</span>
          </Link>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-2 py-1">
        <SidebarGroup className="py-1.5">
          <SidebarGroupLabel className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500"><span>Music AI</span></SidebarGroupLabel>
          <SidebarGroupContent><SidebarMenu className="gap-0.5">{renderItems(CREATE_ITEMS)}</SidebarMenu></SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup className="py-1.5">
          <SidebarGroupLabel className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500"><span>AI Models</span></SidebarGroupLabel>
          <SidebarGroupContent><SidebarMenu className="gap-0.5">{renderItems(MODEL_ITEMS)}</SidebarMenu></SidebarGroupContent>
        </SidebarGroup>
        <SidebarSeparator className="my-2 bg-white/[0.07]" />
        <SidebarGroup className="py-1"><SidebarGroupContent><SidebarMenu className="gap-0.5">{renderItems(WORKSPACE_ITEMS, true)}</SidebarMenu></SidebarGroupContent></SidebarGroup>
        <SidebarGroup className="mt-auto py-2">
          <SidebarGroupContent>
            <div className="px-1 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:justify-center">
              <Link href="/pricing" className="block w-full group-data-[collapsible=icon]:w-auto">
                <div className="rounded-xl border border-orange-500/30 bg-gradient-to-br from-[#221912] to-[#140f0c] p-3.5 transition hover:border-orange-400/50 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:size-10 group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:rounded-full group-data-[collapsible=icon]:p-0">
                  <div className="space-y-2 group-data-[collapsible=icon]:hidden">
                    <div className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2 py-0.5 text-[11px] font-bold text-orange-300">
                      <Zap className="size-3 text-orange-400" />
                      <span>{isPaidUser ? (loading ? "..." : t("credits_remaining", { count: credits })) : t("upgrade_card_discount")}</span>
                    </div>
                    <div className="text-sm font-bold text-white"><span>{isPaidUser ? t("credits_card_title") : t("upgrade_card_title")}</span></div>
                    <div className="rounded-lg bg-gradient-to-r from-orange-500 to-amber-400 py-1.5 text-center text-xs font-black text-slate-950"><span>{isPaidUser ? t("credits_card_button") : t("upgrade_card_button")}</span></div>
                  </div>
                  <Zap className="hidden size-4 text-orange-400 group-data-[collapsible=icon]:block" />
                </div>
              </Link>
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-white/[0.06] px-2 py-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Support Email" className="h-8 text-xs text-slate-400 hover:text-white">
              <a href="mailto:support@producerai.art"><Mail className="size-3.5" /><span>support@producerai.art</span></a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
