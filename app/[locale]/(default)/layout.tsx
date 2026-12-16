import { MusicSidebar } from "@/components/music/sidebar";
import { TopNav } from "@/components/music/top-nav";
import { DailyMusicAllowanceNotice } from "@/components/music/daily-music-allowance-notice";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import Footer from "@/components/blocks/footer";
import { ReactNode } from "react";
import { Footer as FooterType } from "@/types/blocks/footer";
import { getTranslations } from "next-intl/server";


export default async function DefaultLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale });

  // Footer data
  const footerData: FooterType = {
    name: "footer",
    disabled: false,
    brand: {
      title: "Producer AI",
      description: t("footer.brand_description"),
      logo: {
        src: "/logo.svg",
        alt: "Producer AI Logo",
      },
      url: "/",
    },
    copyright: t("footer.copyright"),
    nav: {
      items: [],
    },
    social: {
      items: [],
    },
    agreement: {
      items: [
        {
          title: "Privacy Policy",
          url: "/privacy-policy",
        },
        {
          title: "Terms of Service",
          url: "/terms-of-service",
        },
      ],
    },
  };

  return (
    <div className="flex min-h-screen flex-1 bg-[#0f0e0d] text-zinc-100">
      <SidebarProvider defaultOpen={true} className="flex min-h-screen w-full flex-1">
        <MusicSidebar />
        <SidebarInset className="flex min-w-0 flex-1 flex-col bg-[#0f0e0d]">
          <TopNav />
          <DailyMusicAllowanceNotice />
          <main className="w-full flex-1 overflow-auto bg-[#0f0e0d]">
            {children}
          </main>
          <Footer footer={footerData} />
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
