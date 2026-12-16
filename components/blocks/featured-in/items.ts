export type FeaturedItem = {
  href: string;
  label: string;
  title?: string;
  imageSrc?: string;
  imageAlt?: string;
  imageClassName?: string;
};

export const coreItems: FeaturedItem[] = [
  { href: "https://aidirs.best", label: "Aidirs", imageSrc: "https://aidirs.best/light.svg", imageAlt: "Featured on Aidirs", imageClassName: "h-[18px] w-auto" },
  { href: "https://showmebest.ai", label: "ShowMeBest.ai", imageSrc: "https://showmebest.ai/badge/feature-badge-white.webp", imageAlt: "Featured on ShowMeBestAI", imageClassName: "h-[18px] w-auto" },
  { href: "https://aifinderplus.com", label: "AI Finder Plus", imageSrc: "https://aifinderplus.com/badge.svg", imageAlt: "Featured on AI Finder Plus", imageClassName: "h-[18px] w-auto" },
  { href: "https://startupfa.st", label: "Startup Fast", title: "Powered by Startup Fast", imageSrc: "https://startupfa.st/images/badges/powered-by-light.svg", imageAlt: "Powered by Startup Fast", imageClassName: "h-[18px] w-auto" },
  { href: "https://www.freeai.run", label: "FreeAI.run", imageSrc: "https://www.freeai.run/badge/badge_dark.svg", imageAlt: "Featured on FreeAI.run", imageClassName: "h-[18px] w-auto" },
  { href: "https://dofollow.tools", label: "Dofollow.Tools", imageSrc: "https://dofollow.tools/badge/badge_dark.svg", imageAlt: "Featured on Dofollow.Tools", imageClassName: "h-[18px] w-auto" },
  { href: "https://www.aitoolzdir.com", label: "AI Toolz Dir" },
  { href: "https://aihustle.tools", label: "AI Hustle" },
];

export const partnerItems: FeaturedItem[] = [
  { href: "https://fazier.com/launches/www.producerai.art", label: "Fazier", imageSrc: "https://fazier.com/api/v1//public/badges/launch_badges.svg?badge_type=launched&theme=light", imageAlt: "Fazier badge", imageClassName: "h-5 w-auto" },
  { href: "https://twelve.tools", label: "Twelve Tools", imageSrc: "https://twelve.tools/badge0-white.svg", imageAlt: "Featured on Twelve Tools", imageClassName: "h-5 w-auto" },
  { href: "https://wired.business", label: "Wired Business", imageSrc: "https://wired.business/badge0-white.svg", imageAlt: "Featured on Wired Business", imageClassName: "h-[18px] w-auto" },
  { href: "https://turbo0.com", label: "Turbo0", imageSrc: "https://img.turbo0.com/badge-listed-light.svg", imageAlt: "Listed on Turbo0", imageClassName: "h-[18px] w-auto" },
  { href: "https://startupfa.me?utm_source=www.producerai.art", label: "Startup Fame", imageSrc: "https://startupfa.me/badges/featured-badge-small.webp", imageAlt: "Featured on Startup Fame", imageClassName: "h-5 w-auto" },
  { href: "https://findly.tools?utm_source=www.producerai.art", label: "Findly.tools", imageSrc: "https://findly.tools/badges/findly-tools-badge-light.svg", imageAlt: "Featured on Findly.tools", imageClassName: "h-[18px] w-auto" },
  { href: "https://www.showmysites.com", label: "ShowMySites", imageSrc: "https://www.showmysites.com/static/backlink/logo.webp", imageAlt: "ShowMySites Badge", imageClassName: "h-[18px] w-auto" },
  { href: "https://submitaitools.org", label: "SubmitAITools.org", imageSrc: "https://submitaitools.org/static_submitaitools/images/submitaitools.png", imageAlt: "Submit AI Tools", imageClassName: "h-[18px] w-auto rounded-sm" },
  { href: "https://auraplusplus.com", label: "Aura++", imageSrc: "https://auraplusplus.com/images/badges/featured-on-light.svg", imageAlt: "Featured on Aura++", imageClassName: "h-[18px] w-auto" },
  { href: "https://open-launch.com", label: "Open-Launch", imageSrc: "https://open-launch.com/api/badge/c0c7d6b7-e7c6-4dce-ba85-6442e924ce05/featured-light.svg", imageAlt: "Featured on Open-Launch", imageClassName: "h-[18px] w-auto" },
  { href: "https://code.market?code.market=verified", label: "code.market", imageSrc: "https://code.market/assets/manage-product/featured-logo-bright.svg", imageAlt: "code.market", imageClassName: "h-5 w-auto" },
  { href: "https://goodaitools.com", label: "Good AI Tools", imageSrc: "https://goodaitools.com/assets/images/badge.png", imageAlt: "Good AI Tools", imageClassName: "h-5 w-auto" },
  { href: "https://unitelist.com", label: "Unite List", imageSrc: "https://unitelist.com/assets/images/badge.png", imageAlt: "Unite List", imageClassName: "h-5 w-auto" },
  { href: "https://productwing.com", label: "Product Wing", imageSrc: "https://productwing.com/assets/images/badge.png", imageAlt: "Product Wing", imageClassName: "h-5 w-auto" },
  { href: "https://toolsfine.com/", label: "ToolsFine", imageSrc: "https://toolsfine.com/assets/images/badge.png", imageAlt: "ToolsFine", imageClassName: "h-5 w-auto" },
  { href: "https://www.ai138.com", label: "AI Tools China", imageSrc: "https://www.ai138.com/assets/images/badge.png", imageAlt: "AI Tools China", imageClassName: "h-5 w-auto" },
  { href: "https://navs.site", label: "AI Nav Site", title: "AI Sites | 2025", imageSrc: "https://navs.site/assets/images/badge.png", imageAlt: "AI Nav Site", imageClassName: "h-5 w-auto" },
  { href: "https://www.seewhatnewai.com", label: "See What New AI", imageSrc: "https://www.seewhatnewai.com/assets/images/badge.png", imageAlt: "See What New AI", imageClassName: "h-5 w-auto" },
  { href: "https://www.aitoolzdir.com", label: "AI Toolz Dir", imageSrc: "https://www.aitoolzdir.com/assets/images/badge.png", imageAlt: "AI Toolz Dir", imageClassName: "h-5 w-auto" },
  { href: "https://www.agenthunter.io?utm_source=badge&utm_medium=embed&utm_campaign=song%20maker%20ai", label: "AgentHunter", imageSrc: "https://www.agenthunter.io/logo-light.svg", imageAlt: "AgentHunter Badge", imageClassName: "h-5 w-auto" },
  { href: "https://dang.ai/", label: "Dang.ai", imageSrc: "https://cdn.prod.website-files.com/63d8afd87da01fb58ea3fbcb/6487e2868c6c8f93b4828827_dang-badge.png", imageAlt: "Dang.ai", imageClassName: "h-5 w-auto" },
  { href: "https://acidtools.com", label: "Acid Tools", imageSrc: "https://acidtools.com/assets/images/badge.png", imageAlt: "Acid Tools", imageClassName: "h-5 w-auto" },
  { href: "https://similarlabs.com/?ref=embed", label: "SimilarLabs", imageSrc: "https://similarlabs.com/similarlabs-embed-badge-light.svg", imageAlt: "SimilarLabs", imageClassName: "h-5 w-auto" },
  { href: "https://dayslaunch.com", label: "Days Launch", imageSrc: "https://dayslaunch.com/badages-awards.svg", imageAlt: "Featured on Days Launch", imageClassName: "h-5 w-auto" },
  { href: "https://theonestartup.com", label: "The One Startup", imageSrc: "https://theonestartup.com/badages-awards.svg", imageAlt: "Featured on The One Startup", imageClassName: "h-5 w-auto" },
  { href: "https://z-image.net/", label: "Z-Image" },
  { href: "https://fast-wan.com/", label: "Fast Wan" },
  { href: "https://aistage.net", label: "AIStage", title: "AIStage" },
  { href: "https://tipseason.com", label: "tipseason.com" },
  { href: "https://mossai.org", label: "MossAI Tools", title: "MossAI Tools" },
  { href: "https://AIToolly.com/", label: "AIToolly", title: "AIToolly AI Tools Directory" },
  { href: "https://www.meoai.net/", label: "meoai.net" },
  { href: "https://right-ai.com/", label: "RightAI Tools Directory", title: "RightAI Tools Directory" },
  { href: "https://www.kdjingpai.com/", label: "AI TOOL" },
  { href: "https://openi.cn/", label: "OpenI" },
  { href: "https://describepicture.cc/", label: "AI Image Describer", title: "AI Image Describer" },
];

export const featuredItems = [...coreItems, ...partnerItems];
