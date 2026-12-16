# 定价页面FAQ功能实现指南

本文档详细记录了在Next.js + next-intl项目中为定价页面添加常见问题(FAQ)功能的完整实现方案。

## 1. 文件创建和修改清单

### 新建文件
- `components/blocks/pricing-faq/index.tsx` - FAQ组件主文件

### 修改文件
- `i18n/messages/en.json` - 添加FAQ翻译文案
- `app/[locale]/(default)/pricing/page.tsx` - 集成FAQ组件到定价页面

## 2. 详细实现步骤

### 2.1 创建FAQ组件

创建文件：`components/blocks/pricing-faq/index.tsx`

```tsx
"use client";

import { ChevronDown, ChevronUp, Copy, Check } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

interface FAQItem {
  question: string;
  answer: string;
}

export default function PricingFAQ() {
  const t = useTranslations('pricing_faq');
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const supportEmail = "support@producerai.art";

  const faqs: FAQItem[] = t.raw('questions') || [];

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(supportEmail);
      setCopied(true);
      toast.success("Email copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error("Failed to copy email");
    }
  };

  if (!faqs || faqs.length === 0) {
    return null;
  }

  return (
    <section className="py-16 bg-white">
      <div className="container">
        <div className="mx-auto mb-12 text-center max-w-3xl">
          <h2 className="mb-4 text-3xl md:text-4xl lg:text-5xl font-bold text-slate-800">
            {t('title')}
          </h2>
          <p className="text-slate-600 text-lg lg:text-xl leading-relaxed">
            {t('description')}
          </p>
        </div>
        
        <div className="max-w-4xl mx-auto">
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="border border-slate-200 rounded-lg overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow duration-200"
              >
                <button
                  className="w-full px-6 py-4 text-left flex justify-between items-center hover:bg-slate-50 transition-colors duration-200"
                  onClick={() => toggleFAQ(index)}
                  aria-expanded={openIndex === index}
                  aria-controls={`faq-answer-${index}`}
                >
                  <h3 className="text-lg font-semibold text-slate-800 pr-4">
                    {faq.question}
                  </h3>
                  <div className="flex-shrink-0">
                    {openIndex === index ? (
                      <ChevronUp className="h-5 w-5 text-slate-600" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-slate-600" />
                    )}
                  </div>
                </button>
                
                {openIndex === index && (
                  <div
                    id={`faq-answer-${index}`}
                    className="px-6 pb-4 pt-0"
                  >
                    <div className="prose prose-slate max-w-none">
                      <p className="text-slate-600 leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Contact Support Section */}
        <div className="max-w-4xl mx-auto mt-12 text-center">
          <div className="bg-slate-50 rounded-xl p-8 border border-slate-200">
            <h3 className="text-xl font-semibold text-slate-800 mb-2">
              {t('support.title')}
            </h3>
            <p className="text-slate-600 mb-4">
              {t('support.description')}
            </p>
            <div className="flex items-center justify-center gap-4 flex-wrap">
              <div className="inline-flex items-center gap-3 bg-white px-4 py-3 rounded-lg border border-slate-300 text-slate-700 font-mono text-lg">
                {supportEmail}
              </div>
              <button
                onClick={copyEmail}
                className="inline-flex items-center gap-2 px-4 py-3 bg-primary text-white font-semibold rounded-lg hover:bg-primary/90 transition-colors duration-200"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
```

### 2.2 添加翻译文案

在 `i18n/messages/en.json` 文件末尾的 `}` 前添加：

```json
  "pricing_faq": {
    "title": "Frequently Asked Questions",
    "description": "Get answers to common questions about our pricing plans and credits system",
    "support": {
      "title": "Have more questions? We're here to help",
      "description": "Can't find the answer you're looking for? Our support team is ready to assist you."
    },
    "questions": [
      {
        "question": "What are credits and how do they work?",
        "answer": "10 credits generate 1 high-quality image. Credits are automatically refilled at the start of each billing cycle - monthly for monthly plans, all at once for yearly plans. One-time credit packs never expire."
      },
      {
        "question": "Can I change my plan anytime?",
        "answer": "Yes, you can upgrade or downgrade your plan at any time. Upgrades take effect immediately, while downgrades take effect at the next billing cycle. Your current credits will remain available."
      },
      {
        "question": "Do unused credits roll over?",
        "answer": "Monthly plan credits do not roll over to the next month. Yearly plan credits are valid for the entire subscription period. One-time credit packs never expire. We recommend choosing a plan based on your actual usage needs."
      },
      {
        "question": "What payment methods are supported?",
        "answer": "We support credit cards, debit cards, and various other payment methods through Stripe. All payments are processed securely through our trusted payment partners."
      },
      {
        "question": "Can I cancel my subscription anytime?",
        "answer": "Yes, you can cancel your subscription at any time. You'll continue to have access to your plan benefits until the end of your current billing period. For assistance with cancellation, please contact our support team."
      },
      {
        "question": "What's the difference between monthly and yearly plans?",
        "answer": "Yearly plans offer significant savings - up to 20% off compared to monthly billing. Monthly plans give you flexibility with month-to-month commitment, while yearly plans provide better value for long-term users."
      },
      {
        "question": "How do one-time credit packs work?",
        "answer": "One-time credit packs are perfect if you don't need regular monthly credits. You pay once and get credits that never expire. These are ideal for occasional users or those who want to try our service without a subscription."
      },
      {
        "question": "What happens if I run out of credits?",
        "answer": "If you run out of credits, you can either wait for your next billing cycle (for subscription plans) or purchase additional one-time credit packs. You can also upgrade your plan to get more monthly credits."
      },
      {
        "question": "Are there any hidden fees?",
        "answer": "No, there are no hidden fees. The price you see is exactly what you'll pay. All taxes and processing fees are clearly shown during checkout before you complete your purchase."
      },
      {
        "question": "Can I use generated images commercially?",
        "answer": "Yes, all our paid plans include commercial usage rights. You can use the AI-generated images for business purposes, marketing, social media, and other commercial applications. Free trial images may have usage restrictions."
      }
    ]
  }
```

### 2.3 集成到定价页面

修改 `app/[locale]/(default)/pricing/page.tsx`：

1. **添加导入语句**：
```tsx
import PricingI18n from "@/components/blocks/pricing-i18n";
import PricingFAQ from "@/components/blocks/pricing-faq";  // 新增
import { getTranslations } from "next-intl/server";
import { buildCanonical, buildHreflang } from "@/lib/seo";
```

2. **添加FAQ结构化数据（在breadcrumbLd后）**：
```tsx
  // FAQ Structured Data for SEO
  const faqStructuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "What are credits and how do they work?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "10 credits generate 1 high-quality image. Credits are automatically refilled at the start of each billing cycle - monthly for monthly plans, all at once for yearly plans. One-time credit packs never expire."
        }
      },
      {
        "@type": "Question",
        "name": "Can I change my plan anytime?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, you can upgrade or downgrade your plan at any time. Upgrades take effect immediately, while downgrades take effect at the next billing cycle. Your current credits will remain available."
        }
      },
      {
        "@type": "Question",
        "name": "Do unused credits roll over?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Monthly plan credits do not roll over to the next month. Yearly plan credits are valid for the entire subscription period. One-time credit packs never expire. We recommend choosing a plan based on your actual usage needs."
        }
      },
      {
        "@type": "Question",
        "name": "What payment methods are supported?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "We support credit cards, debit cards, and various other payment methods through Stripe. All payments are processed securely through our trusted payment partners."
        }
      },
      {
        "@type": "Question",
        "name": "Can I cancel my subscription anytime?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, you can cancel your subscription at any time. You'll continue to have access to your plan benefits until the end of your current billing period. For assistance with cancellation, please contact our support team."
        }
      }
    ]
  };
```

3. **添加FAQ结构化数据脚本**：
```tsx
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqStructuredData) }}
      />
```

4. **添加FAQ组件到页面**：
```tsx
      <div className="pt-20">
        <PricingI18n />
        <PricingFAQ />  {/* 新增 */}
      </div>
```

## 3. 功能特性

### 3.1 核心功能
- ✅ 手风琴式FAQ展示
- ✅ 点击展开/折叠问题答案
- ✅ 邮箱地址显示和复制功能
- ✅ 复制成功反馈（toast提示 + 按钮状态变化）

### 3.2 多语言支持
- ✅ 使用next-intl实现完整多语言支持
- ✅ 所有文案存储在翻译文件中
- ✅ 易于添加新语言（只需添加对应语言的JSON文件）

### 3.3 SEO优化
- ✅ FAQ页面结构化数据（Schema.org FAQPage）
- ✅ 语义化HTML结构
- ✅ 无障碍访问支持（aria-expanded, aria-controls）

### 3.4 响应式设计
- ✅ 移动端友好的布局
- ✅ Tailwind CSS响应式类名
- ✅ 触摸友好的交互区域

## 4. 依赖项

确保项目中已安装以下依赖：
- `next-intl` - 国际化支持
- `lucide-react` - 图标组件
- `sonner` - Toast通知
- `tailwindcss` - 样式框架

## 5. 自定义配置

### 5.1 修改邮箱地址
在 `components/blocks/pricing-faq/index.tsx` 中修改：
```tsx
const supportEmail = "your-support@email.com";  // 修改为您的邮箱
```

### 5.2 修改FAQ问题
在 `i18n/messages/en.json` 的 `pricing_faq.questions` 数组中添加/修改问题。

### 5.3 添加其他语言
1. 创建新的语言文件（如 `i18n/messages/es.json`）
2. 复制英文版本的 `pricing_faq` 部分并翻译
3. 在 `i18n/locale.ts` 中添加新语言代码

## 6. 注意事项

1. **邮箱地址同步**：确保FAQ中的邮箱地址与实际支持邮箱一致
2. **积分信息同步**：FAQ中的积分消耗信息应与实际产品配置一致
3. **结构化数据更新**：如果修改FAQ问题，记得同步更新结构化数据
4. **移动端测试**：确保在不同设备上测试复制功能和展开/折叠效果

## 7. 扩展建议

1. **搜索功能**：可以添加FAQ搜索框
2. **分类功能**：将FAQ按主题分类
3. **动态加载**：从CMS或数据库动态加载FAQ内容
4. **统计功能**：跟踪最常查看的FAQ问题

通过这个实现方案，您可以在其他Next.js项目中快速复用定价页面FAQ功能。
