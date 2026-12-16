import bundleAnalyzer from "@next/bundle-analyzer";
import createNextIntlPlugin from "next-intl/plugin";
import mdx from "@next/mdx";

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const withNextIntl = createNextIntlPlugin();

const withMDX = mdx({
  options: {
    remarkPlugins: [],
    rehypePlugins: [],
  },
});

/** @type {import('next').Config} */
const nextConfig = {
  // OpenNext Worker 构建需要 standalone；Pages 部署时勿开（易触发 JSON 解析错误）
  ...(process.env.BUILD_FOR_WORKER === "1" ? { output: "standalone" } : {}),
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  pageExtensions: ["ts", "tsx", "js", "jsx", "md", "mdx"],
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*",
      },
    ],
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 31536000, // 1 year for better performance
  },
  async redirects() {
    return [
      // Normalize regional locale variants to the URL scheme used by next-intl.
      {
        source: '/:locale(en-US|en-GB)/:path*',
        destination: '/:path*',
        permanent: true,
      },
      {
        source: '/:locale(pt|pt-PT)/:path*',
        destination: '/pt-BR/:path*',
        permanent: true,
      },
      {
        source: '/:locale(nl-NL)/:path*',
        destination: '/nl/:path*',
        permanent: true,
      },
      {
        source: '/:locale(ko-KR)/:path*',
        destination: '/ko/:path*',
        permanent: true,
      },
      {
        source: '/:locale(de-DE|de-AT|de-CH)/:path*',
        destination: '/de/:path*',
        permanent: true,
      },
      {
        source: '/:locale(th-TH)/:path*',
        destination: '/th/:path*',
        permanent: true,
      },
      {
        source: '/:locale(es-ES|es-MX)/:path*',
        destination: '/es/:path*',
        permanent: true,
      },
      {
        source: '/:locale(fr-FR|fr-CA|fr-BE|fr-CH)/:path*',
        destination: '/fr/:path*',
        permanent: true,
      },
      {
        source: '/:locale(it-IT)/:path*',
        destination: '/it/:path*',
        permanent: true,
      },
      {
        source: '/:locale(ja-JP)/:path*',
        destination: '/ja/:path*',
        permanent: true,
      },
      {
        source: '/:locale(ar-SA|ar-AE|ar-EG)/:path*',
        destination: '/ar/:path*',
        permanent: true,
      },
      // Preserve old indexed Chinese links without causing self-redirects.
      {
        source: '/:locale(zh|zh-CN|zh-TW|zh-HK)',
        destination: '/',
        permanent: true,
      },
      {
        source: '/:locale(zh|zh-CN|zh-TW|zh-HK)/:path+',
        destination: '/:path+',
        permanent: true,
      },
      // /ai-tools duplicated /tools; keep one canonical public URL.
      {
        source: '/ai-tools',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/en/ai-tools',
        destination: '/tools',
        permanent: true,
      },
      {
        source: '/:locale(pt-BR|nl|ko|de|th|es|fr|it|ja|ar)/ai-tools',
        destination: '/:locale/tools',
        permanent: true,
      },
      {
        source: '/:path(chat|extend|cover|add-tracks|vocal-remover|voice-cloning|explore)',
        destination: '/',
        permanent: true,
      },
      {
        source: '/:locale(en|pt-BR|nl|ko|de|th|es|fr|it|ja|ar)/:path(chat|extend|cover|add-tracks|vocal-remover|voice-cloning|explore)',
        destination: '/:locale',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
      {
        source: '/api/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
      {
        source: '/imgs/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
  experimental: {
    // 回归基础：只优化最关键的2个包
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
    optimizeCss: true,
    optimizeServerReact: true,
    cssChunking: true,
  },

  // 简化的 Webpack 配置（像视频项目一样）
  webpack: (config, { dev, isServer }) => {
    if (!dev && !isServer) {
      config.optimization.splitChunks = {
        chunks: 'all',
        cacheGroups: {
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            chunks: 'all',
            priority: 10,
          },
          common: {
            name: 'common',
            minChunks: 2,
            chunks: 'all',
            priority: 5,
          },
        },
      };
    }
    return config;
  },
};

// Make sure experimental mdx flag is enabled
const configWithMDX = {
  ...nextConfig,
  experimental: {
    ...nextConfig.experimental,
    mdxRs: true,
  },
};

// OpenNext Cloudflare：本地 dev 时可用 bindings
try {
  const { initOpenNextCloudflareForDev } = await import("@opennextjs/cloudflare");
  initOpenNextCloudflareForDev();
} catch (_) {}

export default withBundleAnalyzer(withNextIntl(withMDX(configWithMDX)));
