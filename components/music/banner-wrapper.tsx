"use client";

import { useEffect, useState, useRef } from "react";
import TopBannerCta from "@/components/blocks/top-banner-cta";

const BANNER_HEIGHT = 48; // h-12 = 48px

export function BannerWrapper({ children }: { children: React.ReactNode }) {
  const [bannerHeight, setBannerHeight] = useState(0);
  const bannerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check if banner has visible content and update sidebar position
    const checkBanner = () => {
      if (bannerRef.current) {
        // Check if there's any visible content inside (height > 0)
        const hasVisibleContent = bannerRef.current.offsetHeight > 0;
        const height = hasVisibleContent ? BANNER_HEIGHT : 0;
        setBannerHeight(height);
        
        // Set CSS variable for sidebar positioning
        document.documentElement.style.setProperty(
          '--banner-height',
          `${height}px`
        );

        // Directly find and update sidebar container
        // Find the div with fixed inset-y-0 that contains [data-sidebar="sidebar"]
        const sidebarContainer = document.querySelector(
          'div[class*="fixed"][class*="inset-y-0"]:has([data-sidebar="sidebar"])'
        ) as HTMLElement;

        if (sidebarContainer) {
          sidebarContainer.style.top = `${height}px`;
          sidebarContainer.style.bottom = 'auto';
          sidebarContainer.style.height = `calc(100vh - ${height}px)`;
        }

        // Alternative: find by checking parent-child relationship
        const sidebarElement = document.querySelector('[data-sidebar="sidebar"]');
        if (sidebarElement) {
          let parent = sidebarElement.parentElement;
          while (parent) {
            if (
              parent.classList.contains('fixed') ||
              parent.classList.toString().includes('fixed') ||
              parent.classList.toString().includes('inset-y-0')
            ) {
              parent.style.top = `${height}px`;
              parent.style.bottom = 'auto';
              parent.style.height = `calc(100vh - ${height}px)`;
              break;
            }
            parent = parent.parentElement;
          }
        }
      }
    };

    // Initial check after mount
    const timer = setTimeout(checkBanner, 100);

    // Watch for DOM changes
    const observer = new MutationObserver(checkBanner);
    if (bannerRef.current) {
      observer.observe(bannerRef.current, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class'],
      });
    }

    // Watch for sidebar changes
    const sidebarObserver = new MutationObserver(checkBanner);
    sidebarObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    // Also check on resize (for mobile/desktop switch)
    window.addEventListener('resize', checkBanner);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
      sidebarObserver.disconnect();
      window.removeEventListener('resize', checkBanner);
    };
  }, []);

  return (
    <div className="flex flex-col min-h-screen">
      {/* Global Banner - Sticky at top, spans full screen width */}
      {/* Sticky positioning allows it to stick at top when scrolling */}
      <div ref={bannerRef} className="sticky top-0 z-50 w-full shrink-0">
        <TopBannerCta />
      </div>
      
      {/* Sidebar and content - Naturally flows below banner */}
      <div className="flex-1 flex">
        {children}
      </div>
    </div>
  );
}

