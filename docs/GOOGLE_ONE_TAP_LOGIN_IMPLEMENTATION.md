# Google One Tap 一键登录实现文档

## 概述
本文档详细说明了网站中Google One Tap一键登录功能的实现方式，包括前端交互、后端认证、数据库处理等完整流程。

## 技术栈
- **前端**: React + Next.js 15
- **认证框架**: NextAuth.js 5.0.0-beta.25
- **Google服务**: Google One Tap (google-one-tap 1.0.6)
- **数据库**: Supabase (PostgreSQL)
- **状态管理**: React Context

## 核心实现文件

### 1. 前端实现

#### `hooks/useOneTapLogin.tsx` - 一键登录核心逻辑
**功能**: 处理Google One Tap的触发、配置和回调

**关键代码段**:
```typescript
// 等待Google Identity Services脚本加载
const waitReady = async () => {
  const start = Date.now();
  while (Date.now() - start < 2000) {
    if ((globalThis as any).google?.accounts?.id) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
};

// Google One Tap配置
const options = {
  client_id: process.env.NEXT_PUBLIC_AUTH_GOOGLE_ID,
  auto_select: true,           // 自动选择账户
  cancel_on_tap_outside: true, // 点击外部取消
  context: "signin",           // 登录上下文
};

// 登录成功回调
googleOneTap(options, (response: any) => {
  console.log("onetap login ok", response);
  handleLogin(response.credential);
});

// NextAuth登录处理
const handleLogin = async function (credentials: string) {
  const res = await signIn("google-one-tap", {
    credential: credentials,
    redirect: false,
  });
  // 关闭并禁用后续自动弹出
  (globalThis as any).google?.accounts?.id?.cancel?.();
  (globalThis as any).google?.accounts?.id?.disableAutoSelect?.();
  setDismissCookie();
};
```

**触发条件**:
- 用户未登录 (`status === "unauthenticated"`)
- 未被用户关闭过 (`!isDismissed()`)
- 只触发一次 (`!triggeredRef.current`)

#### `contexts/app.tsx` - 全局状态管理
**功能**: 管理用户状态、启用One Tap、处理登录后逻辑

**关键代码段**:
```typescript
// 条件性启用Google One Tap
if (
  process.env.NEXT_PUBLIC_AUTH_GOOGLE_ONE_TAP_ENABLED === "true" &&
  process.env.NEXT_PUBLIC_AUTH_GOOGLE_ID
) {
  useOneTapLogin();
}

// 登录后获取用户信息
useEffect(() => {
  if (session && session.user) {
    fetchUserInfo();
    reportUtmSourceIfNeed();
  }
}, [session]);
```

#### `components/sign/form.tsx` - 登录表单UI
**功能**: 提供传统登录按钮作为备选方案

**关键代码段**:
```typescript
{process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true" && (
  <Button
    variant="outline"
    className="w-full"
    onClick={() => signIn("google")}
  >
    <SiGoogle className="w-4 h-4" />
    {t("sign_modal.google_sign_in")}
  </Button>
)}
```

### 2. 后端配置

#### `auth/config.ts` - NextAuth配置
**功能**: 配置Google One Tap Provider、Token验证、用户数据处理

**关键代码段**:
```typescript
// Google One Tap Provider配置
providers.push(
  CredentialsProvider({
    id: "google-one-tap",
    name: "google-one-tap",
    credentials: {
      credential: { type: "text" },
    },
    async authorize(credentials, req) {
      const token = credentials!.credential;
      
      // 验证Google ID Token
      const response = await fetch(
        "https://oauth2.googleapis.com/tokeninfo?id_token=" + token
      );
      const payload = await response.json();
      
      // 提取用户信息
      const {
        email, sub, given_name, family_name, 
        email_verified, picture: image
      } = payload;
      
      return {
        id: sub,
        name: [given_name, family_name].join(" "),
        email,
        image,
        emailVerified: email_verified ? new Date() : null,
      };
    },
  })
);
```

**JWT回调处理**:
```typescript
async jwt({ token, user, account }) {
  if (user && user.email && account) {
    // 规范化邮箱地址（防Gmail别名薅羊毛）
    const canonicalEmail = canonicalizeEmailForUniqueness(user.email);
    
    // 确定OpenID
    let signinOpenid = account.providerAccountId || user.id || "";
    
    const dbUser: User = {
      uuid: getUuid(),
      email: canonicalEmail,
      nickname: user.name || "",
      avatar_url: user.image || "",
      signin_type: account.type,
      signin_provider: account.provider,
      signin_openid: signinOpenid,
      created_at: getIsoTimestr(),
      signin_ip: await getClientIp(),
    };
    
    const savedUser = await saveUser(dbUser);
    token.user = {
      uuid: savedUser.uuid,
      email: savedUser.email,
      nickname: savedUser.nickname,
      avatar_url: savedUser.avatar_url,
      created_at: savedUser.created_at,
    };
  }
  return token;
}
```

#### `services/user.ts` - 用户服务
**功能**: 用户数据保存、防重复逻辑、Gmail别名处理

**关键代码段**:
```typescript
export async function saveUser(user: User) {
  // 步骤1: 优先用OpenID认人（同一个Google账户唯一）
  if (user.signin_provider && user.signin_openid) {
    const existUserByOpenid = await findUserBySigninProviderOpenid(
      user.signin_provider,
      user.signin_openid
    );
    
    if (existUserByOpenid) {
      // 找到相同OpenID的用户，直接复用
      console.log(`Gmail防薅羊毛: 通过OpenID找到已存在用户 ${existUserByOpenid.email} -> ${user.email}`);
      user.id = existUserByOpenid.id;
      user.uuid = existUserByOpenid.uuid;
      user.created_at = existUserByOpenid.created_at;
      return user;
    }
  }

  // 步骤2: 用规范化邮箱合并Gmail别名
  const canonicalEmail = canonicalizeEmailForUniqueness(user.email);
  const existUserByEmail = await findUserByEmail(canonicalEmail);
  
  if (existUserByEmail) {
    // 找到规范化邮箱对应的用户，合并登录
    if (canonicalEmail !== user.email) {
      console.log(`Gmail防薅羊毛: 检测到Gmail别名 ${user.email} -> ${canonicalEmail}，已合并登录`);
    }
    user.id = existUserByEmail.id;
    user.uuid = existUserByEmail.uuid;
    user.created_at = existUserByEmail.created_at;
    return user;
  }

  // 步骤3: 都没有命中，新建用户
  const userToInsert = { ...user };
  userToInsert.email = canonicalEmail;
  
  await insertUser(userToInsert);
  
  // 仅首次新建时发放新用户初始额度
  await increaseCredits({
    user_uuid: user.uuid || "",
    trans_type: CreditsTransType.NewUser,
    credits: CreditsAmount.NewUserGet,
    expired_at: getOneYearLaterTimestr(),
  });
  
  return user;
}
```

#### `lib/utils.ts` - Gmail别名规范化
**功能**: 防止用户通过Gmail别名薅羊毛

**关键代码段**:
```typescript
export function canonicalizeEmailForUniqueness(email: string): string {
  if (!email || typeof email !== 'string') {
    return email;
  }

  const lowerEmail = email.toLowerCase();
  const atIndex = lowerEmail.indexOf('@');
  if (atIndex === -1) {
    return email;
  }
  
  const localPart = lowerEmail.substring(0, atIndex);
  const domain = lowerEmail.substring(atIndex + 1);
  
  // 仅对Gmail/Googlemail进行规范化
  if (domain !== 'gmail.com' && domain !== 'googlemail.com') {
    return lowerEmail;
  }
  
  // Gmail规范化处理
  let canonicalLocal = localPart;
  
  // 1. 去掉"+"及其后缀
  const plusIndex = canonicalLocal.indexOf('+');
  if (plusIndex !== -1) {
    canonicalLocal = canonicalLocal.substring(0, plusIndex);
  }
  
  // 2. 删除所有"."
  canonicalLocal = canonicalLocal.replace(/\./g, '');
  
  // 3. 域名统一为gmail.com
  return `${canonicalLocal}@gmail.com`;
}
```

### 3. 数据库模型

#### `models/user.ts` - 用户数据操作
**功能**: 用户CRUD操作、按不同条件查询

**关键函数**:
- `insertUser(user: User)` - 插入新用户
- `findUserByEmail(email: string)` - 按邮箱查询
- `findUserByUuid(uuid: string)` - 按UUID查询
- `findUserBySigninProviderOpenid(provider: string, openid: string)` - 按OpenID查询

#### `types/user.d.ts` - 用户类型定义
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
}
```

### 4. 布局和集成

#### `app/[locale]/layout.tsx` - 根布局
**功能**: 加载Google Identity Services脚本、提供者组件嵌套

**关键代码段**:
```typescript
// Google Identity Services脚本加载
<Script
  src="https://accounts.google.com/gsi/client"
  strategy="afterInteractive"
/>

// 提供者组件嵌套
<NextIntlClientProvider messages={messages}>
  <NextAuthSessionProvider>
    <AppContextProvider>
      <ThemeProvider attribute="class" disableTransitionOnChange>
        <ClientLayout>
          {children}
        </ClientLayout>
      </ThemeProvider>
    </AppContextProvider>
  </NextAuthSessionProvider>
</NextIntlClientProvider>
```

### 5. API路由

#### `app/api/get-user-info/route.ts` - 用户信息API
**功能**: 获取当前登录用户的完整信息

#### `app/api/update-user-source/route.ts` - 用户来源更新API
**功能**: 更新用户的UTM来源信息

#### `app/api/update-invite/route.ts` - 邀请关系API
**功能**: 处理用户邀请关系

## 环境变量配置

### 必需的环境变量
```bash
# Google One Tap配置
NEXT_PUBLIC_AUTH_GOOGLE_ONE_TAP_ENABLED=true
NEXT_PUBLIC_AUTH_GOOGLE_ID=<REDACTED_SET_IN_ENV>

# 传统Google OAuth配置（可选）
NEXT_PUBLIC_AUTH_GOOGLE_ENABLED=true
AUTH_GOOGLE_ID=<REDACTED_SET_IN_ENV>
AUTH_GOOGLE_SECRET=<REDACTED_SET_IN_ENV>

# GitHub OAuth配置（可选）
NEXT_PUBLIC_AUTH_GITHUB_ENABLED=true
AUTH_GITHUB_ID=your_github_client_id
AUTH_GITHUB_SECRET=<REDACTED_SET_IN_ENV>
```

## 实现流程

### 1. 页面加载流程
```
页面加载 → 加载Google Identity Services脚本 → 
检查环境变量 → 启用useOneTapLogin Hook
```

### 2. 登录触发流程
```
用户访问页面 → 检查登录状态 → 
检查是否已关闭 → 等待Google脚本加载 → 
配置One Tap选项 → 显示登录提示
```

### 3. 用户选择流程
```
用户点击登录 → Google验证身份 → 
返回ID Token → 后端验证Token → 
提取用户信息 → 保存到数据库 → 
创建NextAuth会话 → 更新前端状态
```

### 4. 防重复机制
```
检查OpenID → 检查规范化邮箱 → 
合并现有用户 OR 创建新用户 → 
发放新用户积分（仅首次）
```

## 核心特性

### 1. 智能触发
- ✅ 仅在用户未登录时触发
- ✅ 用户关闭后24小时内不再弹出
- ✅ 登录成功后自动关闭提示
- ✅ 防止重复触发

### 2. 用户体验优化
- ✅ 自动选择Google账户
- ✅ 点击外部区域可取消
- ✅ 无页面跳转的流畅体验
- ✅ 国际化支持

### 3. 安全防护
- ✅ 后端验证Google ID Token
- ✅ Gmail别名规范化防薅羊毛
- ✅ OpenID唯一性检查
- ✅ 用户数据加密存储

### 4. 数据完整性
- ✅ 首次来源原则（UTM追踪）
- ✅ 邀请关系处理
- ✅ 用户积分管理
- ✅ 多语言支持

## 依赖包

### 核心依赖
```json
{
  "google-one-tap": "^1.0.6",
  "next-auth": "5.0.0-beta.25"
}
```

### 相关依赖
```json
{
  "@supabase/supabase-js": "^2.x.x",
  "next": "^15.x.x",
  "react": "^18.x.x"
}
```

## 故障排除

### 常见问题

1. **Google One Tap不显示**
   - 检查环境变量配置
   - 确认Google Client ID有效
   - 检查域名是否在Google Console中配置

2. **登录后用户信息不更新**
   - 检查NextAuth配置
   - 确认数据库连接正常
   - 查看控制台错误信息

3. **Gmail别名处理异常**
   - 检查`canonicalizeEmailForUniqueness`函数
   - 确认邮箱格式正确
   - 查看规范化日志

### 调试方法

1. **启用详细日志**
```typescript
// 在useOneTapLogin.tsx中
console.log("onetap login trigger", options);
console.log("onetap login ok", response);
```

2. **检查用户数据**
```typescript
// 在saveUser函数中
console.log(`Gmail防薅羊毛: 通过OpenID找到已存在用户 ${existUserByOpenid.email} -> ${user.email}`);
console.log(`Gmail防薅羊毛: 检测到Gmail别名 ${user.email} -> ${canonicalEmail}，已合并登录`);
```

## 总结

本实现提供了一个完整的Google One Tap一键登录解决方案，具有以下优势：

1. **用户体验优秀**: 无页面跳转、自动选择账户
2. **安全性高**: 后端Token验证、防重复机制
3. **可维护性强**: 模块化设计、清晰的代码结构
4. **功能完整**: 支持用户管理、积分系统、邀请关系等

通过这个实现，用户可以享受到Google One Tap带来的便捷登录体验，同时保证了数据的安全性和系统的稳定性。
