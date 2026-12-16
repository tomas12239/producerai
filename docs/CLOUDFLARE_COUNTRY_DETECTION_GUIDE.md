# Cloudflare 用户国家检测技术方案

## 概述

基于 Cloudflare CDN 的 `CF-IPCountry` 头实现用户国家自动检测，无需第三方 API，零成本，高准确性。

## 技术原理

Cloudflare 会自动为每个请求添加 `CF-IPCountry` 头，包含访问者的两位国家代码（如 CN、US、JP）。我们通过读取这个头来识别用户来源国家。

## 方案优势

- ✅ **零成本**：完全免费，无需第三方 API
- ✅ **高准确**：基于 IP 地理位置，比浏览器语言检测更准确
- ✅ **简单可靠**：Cloudflare 自动处理，无需维护
- ✅ **即时生效**：用户访问时自动检测

## 实现步骤

### 1. 数据库修改

#### 1.1 添加国家字段

在用户表中添加国家相关字段：

```sql
-- 为users表添加国家相关字段
ALTER TABLE public.users ADD COLUMN country_code character varying(2);
ALTER TABLE public.users ADD COLUMN country_name character varying(100);

-- 添加索引以提高查询性能
CREATE INDEX idx_users_country_code ON public.users(country_code);
```

#### 1.2 字段说明

- `country_code`: 两位国家代码（ISO 3166-1 alpha-2），如 CN、US、JP
- `country_name`: 国家中文名称，如 中国、美国、日本

### 2. 类型定义更新

#### 2.1 更新用户类型

**文件**: `types/user.d.ts`

```typescript
export interface User {
  id?: number;
  uuid?: string;
  email: string;
  created_at?: string;
  nickname: string;
  avatar_url: string;
  locale?: string;
  signin_type?: string;
  signin_ip?: string;
  signin_provider?: string;
  signin_openid?: string;
  credits?: UserCredits;
  invite_code?: string;
  invited_by?: string;
  is_affiliate?: boolean;
  utm_source?: string;
  // 新增国家字段
  country_code?: string;
  country_name?: string;
}
```

### 3. 核心检测工具

#### 3.1 创建 Cloudflare 国家检测工具

**文件**: `lib/cloudflare-country.ts`

```typescript
"use server";

import { headers } from "next/headers";

/**
 * 基于 Cloudflare CF-IPCountry 头检测用户国家
 * 这是最简单可靠的国家检测方案
 */
export async function getCountryFromCloudflare(): Promise<{
  country_code: string;
  country_name: string;
} | null> {
  try {
    const headersList = await headers();
    const countryCode = headersList.get("cf-ipcountry");
    
    if (!countryCode || countryCode === "XX") {
      return null;
    }

    // 国家代码到中文名称的映射
    const countryNames: Record<string, string> = {
      'CN': '中国',
      'US': '美国', 
      'JP': '日本',
      'KR': '韩国',
      'RU': '俄罗斯',
      'GB': '英国',
      'DE': '德国',
      'FR': '法国',
      'CA': '加拿大',
      'AU': '澳大利亚',
      'IN': '印度',
      'BR': '巴西',
      'IT': '意大利',
      'ES': '西班牙',
      'NL': '荷兰',
      'SE': '瑞典',
      'NO': '挪威',
      'DK': '丹麦',
      'FI': '芬兰',
      'CH': '瑞士',
      'AT': '奥地利',
      'BE': '比利时',
      'PL': '波兰',
      'CZ': '捷克',
      'HU': '匈牙利',
      'RO': '罗马尼亚',
      'BG': '保加利亚',
      'HR': '克罗地亚',
      'SI': '斯洛文尼亚',
      'SK': '斯洛伐克',
      'LT': '立陶宛',
      'LV': '拉脱维亚',
      'EE': '爱沙尼亚',
      'IE': '爱尔兰',
      'PT': '葡萄牙',
      'GR': '希腊',
      'CY': '塞浦路斯',
      'MT': '马耳他',
      'LU': '卢森堡',
      'SG': '新加坡',
      'MY': '马来西亚',
      'TH': '泰国',
      'VN': '越南',
      'ID': '印度尼西亚',
      'PH': '菲律宾',
      'TW': '台湾',
      'HK': '香港',
      'MO': '澳门',
      'XX': '未知'
    };

    return {
      country_code: countryCode,
      country_name: countryNames[countryCode] || countryCode
    };
  } catch (error) {
    console.error('Cloudflare国家检测失败:', error);
    return null;
  }
}

/**
 * 检查是否在Cloudflare环境中
 */
export async function isCloudflareEnvironment(): Promise<boolean> {
  try {
    const headersList = await headers();
    return headersList.get("cf-ipcountry") !== null;
  } catch {
    return false;
  }
}
```

### 4. 认证配置更新

#### 4.1 更新 NextAuth 配置

**文件**: `auth/config.ts`

```typescript
// 在文件顶部添加导入
import { getCountryFromCloudflare } from "@/lib/cloudflare-country";

// 在 jwt callback 中修改用户创建逻辑
async jwt({ token, user, account }) {
  try {
    if (user && user.email && account) {
      // 规范化邮箱地址（用于存储和显示）
      const canonicalEmail = canonicalizeEmailForUniqueness(user.email);
      
      // 确定OpenID：优先使用providerAccountId，One Tap时用user.id兜底
      let signinOpenid = account.providerAccountId || user.id || "";
      
      // 使用Cloudflare检测用户国家
      const countryInfo = await getCountryFromCloudflare();
      
      const dbUser: User = {
        uuid: getUuid(),
        email: canonicalEmail, // 存储规范化后的邮箱
        nickname: user.name || "",
        avatar_url: user.image || "",
        signin_type: account.type,
        signin_provider: account.provider,
        signin_openid: signinOpenid, // Google的唯一ID
        created_at: getIsoTimestr(),
        signin_ip: await getClientIp(),
        // 新增国家信息
        country_code: countryInfo?.country_code,
        country_name: countryInfo?.country_name,
      };

      try {
        const savedUser = await saveUser(dbUser);
        // ... 其余代码保持不变
      } catch (e) {
        console.error("save user failed:", e);
      }
    }
    return token;
  } catch (e) {
    console.error("jwt callback error:", e);
    return token;
  }
}
```

### 5. 测试工具

#### 5.1 创建测试 API

**文件**: `app/api/test-country/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getCountryFromCloudflare, isCloudflareEnvironment } from "@/lib/cloudflare-country";
import { getClientIp } from "@/lib/ip";

export async function GET(request: NextRequest) {
  try {
    const isCloudflare = await isCloudflareEnvironment();
    const clientIp = await getClientIp();
    const countryInfo = await getCountryFromCloudflare();
    
    // 本地测试：如果没有Cloudflare头，提供手动测试选项
    const testCountries = [
      { code: 'CN', name: '中国' },
      { code: 'US', name: '美国' },
      { code: 'JP', name: '日本' },
      { code: 'RU', name: '俄罗斯' },
      { code: 'GB', name: '英国' }
    ];
    
    return NextResponse.json({
      is_cloudflare: isCloudflare,
      client_ip: clientIp,
      country: countryInfo,
      message: isCloudflare 
        ? "Cloudflare环境检测成功" 
        : "非Cloudflare环境，无法使用CF-IPCountry头",
      local_test: !isCloudflare ? {
        message: "本地测试：您可以手动设置CF-IPCountry头来测试",
        test_countries: testCountries,
        curl_example: "curl -H 'CF-IPCountry: CN' http://localhost:3000/api/test-country"
      } : null
    });
  } catch (error) {
    console.error("国家检测测试失败:", error);
    return NextResponse.json({ 
      error: "检测失败",
      details: error instanceof Error ? error.message : "未知错误"
    }, { status: 500 });
  }
}
```

### 6. 显示组件

#### 6.1 创建国家徽章组件

**文件**: `components/country-badge.tsx`

```typescript
"use client";

import { Badge } from "@/components/ui/badge";

interface CountryBadgeProps {
  countryCode?: string;
  countryName?: string;
  showFlag?: boolean;
}

export function CountryBadge({ 
  countryCode, 
  countryName, 
  showFlag = false 
}: CountryBadgeProps) {
  if (!countryCode) {
    return <Badge variant="outline">未知</Badge>;
  }

  // 简单的国旗emoji映射
  const flagEmojis: Record<string, string> = {
    'CN': '🇨🇳',
    'US': '🇺🇸', 
    'JP': '🇯🇵',
    'KR': '🇰🇷',
    'RU': '🇷🇺',
    'GB': '🇬🇧',
    'DE': '🇩🇪',
    'FR': '🇫🇷',
    'CA': '🇨🇦',
    'AU': '🇦🇺',
    'IN': '🇮🇳',
    'BR': '🇧🇷',
    'IT': '🇮🇹',
    'ES': '🇪🇸',
    'NL': '🇳🇱',
    'SE': '🇸🇪',
    'NO': '🇳🇴',
    'DK': '🇩🇰',
    'FI': '🇫🇮',
    'CH': '🇨🇭',
    'AT': '🇦🇹',
    'BE': '🇧🇪',
    'PL': '🇵🇱',
    'CZ': '🇨🇿',
    'HU': '🇭🇺',
    'RO': '🇷🇴',
    'BG': '🇧🇬',
    'HR': '🇭🇷',
    'SI': '🇸🇮',
    'SK': '🇸🇰',
    'LT': '🇱🇹',
    'LV': '🇱🇻',
    'EE': '🇪🇪',
    'IE': '🇮🇪',
    'PT': '🇵🇹',
    'GR': '🇬🇷',
    'CY': '🇨🇾',
    'MT': '🇲🇹',
    'LU': '🇱🇺',
    'SG': '🇸🇬',
    'MY': '🇲🇾',
    'TH': '🇹🇭',
    'VN': '🇻🇳',
    'ID': '🇮🇩',
    'PH': '🇵🇭',
    'TW': '🇹🇼',
    'HK': '🇭🇰',
    'MO': '🇲🇴',
  };

  const flag = showFlag ? (flagEmojis[countryCode] || '🌍') : '';
  const displayName = countryName || countryCode;

  return (
    <Badge variant="outline" className="flex items-center gap-1">
      {flag}
      <span>{displayName}</span>
    </Badge>
  );
}
```

## 使用方法

### 1. 数据库迁移

在 Supabase 中执行 SQL：

```sql
ALTER TABLE public.users ADD COLUMN country_code character varying(2);
ALTER TABLE public.users ADD COLUMN country_name character varying(100);
CREATE INDEX idx_users_country_code ON public.users(country_code);
```

### 2. 本地测试

#### 2.1 启动开发服务器

```bash
npm run dev
```

#### 2.2 测试基础功能

访问：`http://localhost:3000/api/test-country`

#### 2.3 测试国家检测

```bash
# 测试中国用户
curl -H "CF-IPCountry: CN" http://localhost:3000/api/test-country

# 测试美国用户
curl -H "CF-IPCountry: US" http://localhost:3000/api/test-country

# 测试日本用户
curl -H "CF-IPCountry: JP" http://localhost:3000/api/test-country
```

### 3. 显示用户国家

```tsx
import { CountryBadge } from "@/components/country-badge";

// 在用户信息中显示
<CountryBadge 
  countryCode={user.country_code} 
  countryName={user.country_name}
  showFlag={true}
/>
```

## 部署注意事项

### 1. Cloudflare 配置

确保您的域名已配置 Cloudflare CDN，并且启用了 IP Geolocation 功能（默认启用）。

### 2. 环境变量

无需额外环境变量，完全基于 Cloudflare 头信息。

### 3. 生产环境测试

部署后访问：`https://您的域名/api/test-country`

应该显示：
- `"is_cloudflare": true`
- 真实的用户 IP
- 检测到的国家信息

## 故障排除

### 1. 本地测试失败

**问题**：本地环境无法检测到国家
**解决**：使用 curl 命令手动设置 `CF-IPCountry` 头进行测试

### 2. 生产环境检测失败

**问题**：部署后仍然检测不到国家
**解决**：
1. 确认域名已配置 Cloudflare CDN
2. 检查 Cloudflare 控制台是否启用了 IP Geolocation
3. 确认请求头中包含 `cf-ipcountry`

### 3. 国家代码映射错误

**问题**：检测到的国家代码无法正确映射
**解决**：在 `lib/cloudflare-country.ts` 中的 `countryNames` 对象中添加新的国家映射

## 扩展功能

### 1. 国家统计

可以基于 `country_code` 字段进行用户来源国家统计：

```sql
SELECT 
  country_code,
  country_name,
  COUNT(*) as user_count
FROM users 
WHERE country_code IS NOT NULL
GROUP BY country_code, country_name
ORDER BY user_count DESC;
```

### 2. 基于国家的功能

可以根据用户国家提供不同的功能或内容：

```typescript
const isChineseUser = user.country_code === 'CN';
const isAmericanUser = user.country_code === 'US';

if (isChineseUser) {
  // 为中国用户提供特殊功能
} else if (isAmericanUser) {
  // 为美国用户提供特殊功能
}
```

## 总结

这个方案提供了最简单、最可靠、零成本的用户国家检测功能。通过 Cloudflare 的 `CF-IPCountry` 头，我们可以准确识别用户来源国家，为后续的个性化功能提供基础数据支持。
