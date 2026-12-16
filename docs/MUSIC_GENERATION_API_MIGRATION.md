# 音乐生成接口迁移技术方案

> **文档版本**: v1.0  
> **创建日期**: 2025-11-03  
> **目标**: 将音乐生成功能从现有架构迁移到 Suno API，复用图片生成的成熟架构

---

## 📋 目录

1. [现状分析](#1-现状分析)
2. [新接口分析](#2-新接口分析)
3. [技术方案设计](#3-技术方案设计)
4. [数据库设计](#4-数据库设计)
5. [API 路由实现](#5-api-路由实现)
6. [数据模型层](#6-数据模型层)
7. [服务层更新](#7-服务层更新)
8. [前端组件改造](#8-前端组件改造)
9. [环境变量配置](#9-环境变量配置)
10. [实施步骤](#10-实施步骤)
11. [测试方案](#11-测试方案)
12. [风险控制](#12-风险控制)
13. [后续优化](#13-后续优化)

---

## 1. 现状分析

### 1.1 现有图片生成架构（参考模板）

我们已有一套成熟的**异步图片生成架构**，核心流程如下：

```
用户提交请求
    ↓
检查积分 (10 credits)
    ↓
立即扣减积分（防薅羊毛）
    ↓
调用第三方 API (KIE.ai)
    ↓
返回 task_id
    ↓
保存数据库记录 (image_generations 表)
    ├─→ 前端轮询查询 (/api/task-status) 每2秒
    └─→ Webhook 回调 (/api/kie-webhook)
            ↓
        成功：下载图片 → 上传 R2 → 更新数据库
        失败：退还积分 → 更新状态
```

### 1.2 关键组件清单

| 组件类型 | 文件路径 | 功能 |
|---------|---------|------|
| **API 路由** | `app/api/generate/route.ts` | 提交生成任务 |
| | `app/api/task-status/route.ts` | 查询任务状态 |
| | `app/api/kie-webhook/route.ts` | Webhook 回调处理 |
| **数据模型** | `models/image-generation.ts` | 数据库 CRUD 操作 |
| | `types/image-generation.d.ts` | TypeScript 类型定义 |
| **服务层** | `services/credit.ts` | 积分管理（扣减/退还） |
| **前端组件** | `components/blocks/upload-section/index.tsx` | UI + 轮询逻辑 |
| **数据库表** | `image_generations` | 存储生成记录 |

### 1.3 核心逻辑要点

#### ✅ 积分管理
```typescript
// 1. 提交前检查
if (userCredits.left_credits < CreditsAmount.GenerateCost) {
  return { success: false, error: "insufficient_credits" };
}

// 2. 立即扣减（防薅羊毛）
await decreaseCredits({
  user_uuid,
  trans_type: CreditsTransType.Generate,
  credits: CreditsAmount.GenerateCost, // 10
});

// 3. API 调用失败 → 立即退款
if (!response.ok) {
  await increaseCredits({
    user_uuid,
    trans_type: CreditsTransType.Refund,
    credits: CreditsAmount.GenerateCost,
    expired_at: getOneYearLaterTimestr(),
  });
}

// 4. Webhook 回调失败 → 退款
if (state === "failed") {
  await increaseCredits({ /* ... */ });
}
```

#### ✅ 异步任务流程
```typescript
// 前端：提交任务
const response = await fetch('/api/generate', {
  method: 'POST',
  body: JSON.stringify({ prompt, ... }),
});
const { generation_id } = await response.json();

// 前端：轮询查询
const poll = async () => {
  const res = await fetch(`/api/task-status?generation_id=${generation_id}`);
  const data = await res.json();
  
  if (data.data.status === 'completed') {
    // 显示结果
  } else if (data.data.status === 'failed') {
    // 显示错误
  } else {
    // 继续轮询
    setTimeout(poll, 2000);
  }
};
```

#### ✅ Webhook 处理
```typescript
// 后端：接收 Webhook
export async function POST(req: NextRequest) {
  const { taskId, state, resultJson } = await req.json();
  
  const record = await findImageGenerationByKieTaskId(taskId);
  
  if (state === "success") {
    // 1. 下载图片
    const imageBuffer = await fetch(resultUrls[0]).then(r => r.arrayBuffer());
    
    // 2. 上传到 R2
    const storage = newStorage();
    const uploadResult = await storage.uploadFile({
      body: Buffer.from(imageBuffer),
      key: `generated-images/${user_uuid}/${getUuid()}.png`,
      contentType: "image/png",
    });
    
    // 3. 更新数据库
    await updateImageGeneration(record.uuid, {
      status: ImageGenerationStatus.Completed,
      generated_image_url: uploadResult.url,
    });
  } else if (state === "failed") {
    // 退款 + 更新状态
    await increaseCredits({ /* ... */ });
    await updateImageGeneration(record.uuid, {
      status: ImageGenerationStatus.Failed,
    });
  }
}
```

---

## 2. 新接口分析

### 2.1 Suno API 接口文档

**API 基础信息**
- **文档地址**: https://apiai.apifox.cn/api-291882848
- **接口类型**: 异步（Async）
- **支持 Webhook**: ✅ 是（`notify_hook` 参数）
- **适用 Cloudflare**: ✅ 是（立即返回 task_id）

### 2.2 核心接口

#### 接口 1: 提交音乐生成任务

**端点**: `POST /suno/submit/music`

**请求头**:
```http
Content-Type: application/json
Authorization: Bearer {{YOUR_API_KEY}}
```

**请求体**:
```json
{
  "prompt": "[Verse]\\nWalking down the streets...",  // 必需，歌词（5000字符）
  "tags": "emotional punk",                            // 可选，风格标签（1000字符）
  "mv": "chirp-v4",                                    // 可选，模型版本
  "title": "City Lights",                              // 可选，标题
  "make_instrumental": false,                          // 必需，是否纯音乐
  "notify_hook": "https://www.producerai.art/webhook"      // 可选，回调地址 ✅
}
```

**模型版本 (mv)**:
- `chirp-v3-5` / `chirp-v4`: prompt 3000字符, tags 200字符
- `chirp-auk` / `chirp-bluejay` / `chirp-crow`: prompt 5000字符, tags 1000字符

**响应**:
```json
{
  "code": "success",
  "message": "",
  "data": "736a6f88-bd29-4b1e-b110-37132a5325ac"  // ✅ task_id
}
```

#### 接口 2: 查询任务状态

**端点**: `GET /v1/task/{task_id}`

**请求头**:
```http
Authorization: Bearer {{YOUR_API_KEY}}
```

**响应**:
```json
{
  "data": {
    "progress": "100%",
    "updated_at": 1760108718,
    "task_result": [
      "https://dashscope-result-sh.oss-accelerate.aliyuncs.com/.../xxx.mp4"
    ],
    "task_status": "SUCCESS"  // SUCCESS | FAILED | PROCESSING
  }
}
```

### 2.3 与现有架构的契合度分析

| 特性 | 现有架构（KIE.ai） | Suno API | 兼容性 |
|------|-------------------|----------|--------|
| **异步模式** | ✅ 立即返回 taskId | ✅ 立即返回 task_id | ✅ 完美兼容 |
| **Webhook** | ✅ callBackUrl | ✅ notify_hook | ✅ 完美兼容 |
| **轮询查询** | ✅ GET /api/task-status | ✅ GET /v1/task/{task_id} | ✅ 完美兼容 |
| **失败重试** | ✅ 支持 | ✅ 支持 | ✅ 完美兼容 |
| **结果格式** | JSON.resultUrls[] | JSON.task_result[] | ✅ 结构相同 |
| **状态枚举** | success/failed | SUCCESS/FAILED | ⚠️ 需转换大小写 |

**结论**: Suno API 与现有架构**高度兼容**，可直接复用 90% 的代码逻辑！

---

## 3. 技术方案设计

### 3.1 核心设计原则

1. **最小改动原则**: 只替换 API 调用，其他逻辑 100% 复用
2. **架构一致性**: 数据库、积分、Webhook、轮询逻辑与图片生成完全一致
3. **代码复用性**: 新建文件复制现有代码，调整细节即可
4. **易于维护**: 相同的架构模式，降低理解成本

### 3.2 整体架构图

```
┌─────────────────────────────────────────────────────────────┐
│                      前端组件层                              │
│  components/music/generator-form.tsx                        │
│  - 表单输入 (歌词/风格/模型)                                  │
│  - 提交生成请求                                              │
│  - 轮询任务状态 (pollTaskStatus)                             │
│  - 显示音乐播放器                                            │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                      API 路由层                              │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────┐│
│  │ /api/generate-   │  │ /api/music-task- │  │ /api/suno- ││
│  │ music            │  │ status           │  │ webhook    ││
│  │                  │  │                  │  │            ││
│  │ 1. 检查积分      │  │ 1. 查询数据库    │  │ 1. 解析回调││
│  │ 2. 扣减积分      │  │ 2. 查询Suno API  │  │ 2. 下载音频││
│  │ 3. 调用Suno API  │  │ 3. 更新数据库    │  │ 3. 上传R2  ││
│  │ 4. 保存数据库    │  │ 4. 返回最新状态  │  │ 4. 更新DB  ││
│  │ 5. 返回task_id   │  │                  │  │ 5. 退款处理││
│  └──────────────────┘  └──────────────────┘  └────────────┘│
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                    数据模型层 (Models)                       │
│  models/music-generation.ts                                 │
│  - insertMusicGeneration()                                  │
│  - findMusicGenerationByUuid()                              │
│  - findMusicGenerationBySunoTaskId()                        │
│  - updateMusicGeneration()                                  │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                    服务层 (Services)                         │
│  services/credit.ts                                         │
│  - getUserCredits()                                         │
│  - decreaseCredits() [新增 GenerateMusic 类型]              │
│  - increaseCredits() [失败退款]                              │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                    数据存储层                                │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────┐│
│  │ PostgreSQL       │  │ Cloudflare R2    │  │ Suno API   ││
│  │ (Supabase)       │  │ (音频存储)        │  │ (第三方)   ││
│  │                  │  │                  │  │            ││
│  │ music_generations│  │ /generated-music/│  │ 异步生成   ││
│  │ 表                │  │ {user_uuid}/     │  │            ││
│  └──────────────────┘  └──────────────────┘  └────────────┘│
└─────────────────────────────────────────────────────────────┘
```

### 3.3 数据流向

#### 场景 1: 用户提交生成请求
```
用户点击"Generate Music"
    ↓
POST /api/generate-music
    ├─ 1. 检查登录状态
    ├─ 2. 检查积分余额 (>=10)
    ├─ 3. 立即扣减 10 积分
    ├─ 4. 调用 Suno API
    │      POST /suno/submit/music
    │      { prompt, tags, notify_hook, ... }
    │      ← 返回 task_id
    ├─ 5. 保存到 music_generations 表
    │      { uuid, user_uuid, suno_task_id, status: 'processing', ... }
    └─ 6. 返回 generation_id
           { success: true, generation_id: "xxx" }
              ↓
前端开始轮询
```

#### 场景 2: 前端轮询查询状态
```
每 2 秒执行一次
    ↓
GET /api/music-task-status?generation_id=xxx
    ├─ 1. 查询 music_generations 表
    ├─ 2. 如果 status='processing'
    │      └─ 调用 Suno API 查询最新状态
    │         GET /v1/task/{task_id}
    │         ← { task_status: "SUCCESS", task_result: ["url"] }
    ├─ 3. 如果 task_status='SUCCESS'
    │      ├─ 下载音频文件
    │      ├─ 上传到 R2
    │      └─ 更新数据库 { status: 'completed', generated_music_url: "r2_url" }
    ├─ 4. 如果 task_status='FAILED'
    │      ├─ 退还 10 积分
    │      └─ 更新数据库 { status: 'failed', error_message: "..." }
    └─ 5. 返回最新状态
           { success: true, data: { status, generated_music_url, ... } }
              ↓
前端收到 'completed' → 显示音乐播放器
前端收到 'failed' → 显示错误提示
前端收到 'processing' → 继续轮询
```

#### 场景 3: Webhook 回调（备用方案）
```
Suno API 完成任务
    ↓
POST /api/suno-webhook
    body: { task_id, task_status, task_result, ... }
    ↓
    ├─ 1. 根据 task_id 查询 music_generations 表
    ├─ 2. 如果 task_status='SUCCESS'
    │      ├─ 下载音频
    │      ├─ 上传 R2
    │      └─ 更新数据库 { status: 'completed', generated_music_url }
    ├─ 3. 如果 task_status='FAILED'
    │      ├─ 退还积分
    │      └─ 更新数据库 { status: 'failed', error_message }
    └─ 4. 返回 { success: true }
```

---

## 4. 数据库设计

### 4.1 新建表: `music_generations`

**设计思路**: 完全参考 `image_generations` 表结构，保持一致性。

```sql
CREATE TABLE music_generations (
    -- 主键
    id SERIAL PRIMARY KEY,
    uuid VARCHAR(255) UNIQUE NOT NULL,
    user_uuid VARCHAR(255) NOT NULL,
    
    -- 用户输入参数
    prompt TEXT,                        -- 歌词/描述（最长5000字符）
    tags VARCHAR(1000),                 -- 风格标签
    title VARCHAR(255),                 -- 歌曲标题
    mv VARCHAR(50),                     -- 模型版本 (chirp-v4, chirp-auk等)
    make_instrumental BOOLEAN DEFAULT false,  -- 是否纯音乐
    
    -- 生成结果
    generated_music_url TEXT,           -- R2 最终 URL（供前端播放）
    original_music_url TEXT,            -- Suno 原始 URL（备用）
    duration INT,                       -- 时长（秒）
    
    -- 任务状态
    status VARCHAR(50) NOT NULL DEFAULT 'processing',
        -- 'pending'     初始状态（未提交）
        -- 'processing'  正在生成中
        -- 'completed'   生成成功
        -- 'failed'      生成失败
    
    suno_task_id VARCHAR(255),          -- Suno API 返回的 task_id
    error_message TEXT,                 -- 失败原因
    cost_time INT,                      -- 耗时（毫秒）
    
    -- 积分消耗
    credits_used INT NOT NULL DEFAULT 10,
    
    -- 时间戳
    created_at timestamptz DEFAULT NOW(),
    updated_at timestamptz DEFAULT NOW(),
    
    -- 元数据
    provider VARCHAR(50) DEFAULT 'suno',
    model VARCHAR(50),                  -- 实际使用的模型
    metadata JSONB DEFAULT '{}'::jsonb, -- 扩展字段（JSON格式）
    
    -- 外键约束
    CONSTRAINT music_generations_user_uuid_fkey 
        FOREIGN KEY (user_uuid) REFERENCES users(uuid)
);

-- 索引优化
CREATE INDEX idx_music_generations_user_uuid ON music_generations(user_uuid);
CREATE INDEX idx_music_generations_suno_task_id ON music_generations(suno_task_id);
CREATE INDEX idx_music_generations_status ON music_generations(status);
CREATE INDEX idx_music_generations_created_at ON music_generations(created_at DESC);

-- 添加注释
COMMENT ON TABLE music_generations IS '音乐生成记录表';
COMMENT ON COLUMN music_generations.uuid IS '任务唯一标识（用于前端查询）';
COMMENT ON COLUMN music_generations.suno_task_id IS 'Suno API 返回的任务ID';
COMMENT ON COLUMN music_generations.generated_music_url IS 'R2存储的最终音频URL';
COMMENT ON COLUMN music_generations.original_music_url IS 'Suno原始URL（降级备用）';
```

### 4.2 迁移脚本

创建 `data/migrate_add_music_generations.sql`:

```sql
-- 音乐生成表迁移脚本
-- 执行时间: 2025-11-03
-- 描述: 新增 music_generations 表，用于音乐生成功能

BEGIN;

-- 创建表
CREATE TABLE IF NOT EXISTS music_generations (
    id SERIAL PRIMARY KEY,
    uuid VARCHAR(255) UNIQUE NOT NULL,
    user_uuid VARCHAR(255) NOT NULL,
    prompt TEXT,
    tags VARCHAR(1000),
    title VARCHAR(255),
    mv VARCHAR(50),
    make_instrumental BOOLEAN DEFAULT false,
    generated_music_url TEXT,
    original_music_url TEXT,
    duration INT,
    status VARCHAR(50) NOT NULL DEFAULT 'processing',
    suno_task_id VARCHAR(255),
    error_message TEXT,
    cost_time INT,
    credits_used INT NOT NULL DEFAULT 10,
    created_at timestamptz DEFAULT NOW(),
    updated_at timestamptz DEFAULT NOW(),
    provider VARCHAR(50) DEFAULT 'suno',
    model VARCHAR(50),
    metadata JSONB DEFAULT '{}'::jsonb
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_music_generations_user_uuid 
    ON music_generations(user_uuid);
CREATE INDEX IF NOT EXISTS idx_music_generations_suno_task_id 
    ON music_generations(suno_task_id);
CREATE INDEX IF NOT EXISTS idx_music_generations_status 
    ON music_generations(status);
CREATE INDEX IF NOT EXISTS idx_music_generations_created_at 
    ON music_generations(created_at DESC);

-- 添加外键约束（如果 users 表存在）
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') THEN
        ALTER TABLE music_generations
            ADD CONSTRAINT music_generations_user_uuid_fkey
            FOREIGN KEY (user_uuid) REFERENCES users(uuid);
    END IF;
END $$;

COMMIT;
```

### 4.3 字段说明对比

| 字段名 | image_generations | music_generations | 说明 |
|-------|------------------|-------------------|------|
| `uuid` | ✅ | ✅ | 任务唯一ID |
| `user_uuid` | ✅ | ✅ | 用户ID |
| `status` | ✅ | ✅ | 任务状态 |
| `credits_used` | ✅ | ✅ | 消耗积分 |
| `created_at` | ✅ | ✅ | 创建时间 |
| `updated_at` | ✅ | ✅ | 更新时间 |
| `kie_task_id` | ✅ | - | KIE任务ID |
| `suno_task_id` | - | ✅ | Suno任务ID |
| `generated_image_url` | ✅ | - | 图片URL |
| `generated_music_url` | - | ✅ | 音频URL |
| `prompt` | ✅ (元素) | ✅ (歌词) | 输入内容 |
| `tags` | - | ✅ | 风格标签 |
| `duration` | - | ✅ | 音频时长 |

---

## 5. API 路由实现

### 5.1 提交生成任务

**文件**: `app/api/generate-music/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getUserUuid } from "@/services/user";
import { 
  getUserCredits, 
  decreaseCredits, 
  increaseCredits, 
  CreditsTransType, 
  CreditsAmount 
} from "@/services/credit";
import { insertMusicGeneration, MusicGenerationStatus } from "@/models/music-generation";
import { getUuid } from "@/lib/hash";
import { getOneYearLaterTimestr } from "@/lib/time";

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    // ✅ 1. 用户认证
    const user_uuid = await getUserUuid();
    
    if (user_uuid) {
      // ✅ 2. 积分检查
      const userCredits = await getUserCredits(user_uuid);
      if (userCredits.left_credits < CreditsAmount.MusicGenerateCost) {
        return NextResponse.json(
          { success: false, error: "insufficient_credits" },
          { status: 402 }
        );
      }
    }

    // ✅ 3. 解析请求参数
    const { 
      prompt, 
      tags, 
      title, 
      mv, 
      make_instrumental 
    } = await req.json();

    // 参数验证
    if (!prompt || !prompt.trim()) {
      return NextResponse.json(
        { success: false, error: "prompt_required" },
        { status: 400 }
      );
    }

    // ✅ 4. 检查环境变量
    const sunoApiKey = process.env.SUNO_API_KEY;
    const sunoWebhookUrl = process.env.SUNO_WEBHOOK_URL;
    
    if (!sunoApiKey) {
      throw new Error('suno_api_key_missing');
    }
    if (!sunoWebhookUrl) {
      throw new Error('suno_webhook_url_missing');
    }

    // ✅ 5. 立即扣减积分（防薅羊毛）
    if (user_uuid) {
      await decreaseCredits({
        user_uuid,
        trans_type: CreditsTransType.GenerateMusic,
        credits: CreditsAmount.MusicGenerateCost,
      });
    }

    // ✅ 6. 调用 Suno API
    const sunoRequestBody = {
      prompt,
      tags: tags || "",
      title: title || "",
      mv: mv || "chirp-v4",
      make_instrumental: make_instrumental || false,
      notify_hook: sunoWebhookUrl, // ✅ Webhook 回调
    };

    console.log("Calling Suno API:", JSON.stringify(sunoRequestBody, null, 2));

    const response = await fetch("https://apiai.apifox.cn/suno/submit/music", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${sunoApiKey}`,
      },
      body: JSON.stringify(sunoRequestBody),
    });

    // ✅ 7. API 调用失败 → 立即退款
    if (!response.ok) {
      const errorText = await response.text();
      console.error("Suno API error:", response.status, errorText);
      
      if (user_uuid) {
        await increaseCredits({
          user_uuid,
          trans_type: CreditsTransType.Refund,
          credits: CreditsAmount.MusicGenerateCost,
          expired_at: getOneYearLaterTimestr(),
        });
      }
      
      throw new Error(`suno_api_error: ${response.status} ${errorText}`);
    }

    const sunoResponse = await response.json();
    console.log("Suno API response:", JSON.stringify(sunoResponse, null, 2));

    // ✅ 8. 提取 task_id
    const sunoTaskId = sunoResponse.data; // 直接返回字符串
    if (!sunoTaskId) {
      console.error("No task_id in Suno response:", sunoResponse);
      if (user_uuid) {
        await increaseCredits({
          user_uuid,
          trans_type: CreditsTransType.Refund,
          credits: CreditsAmount.MusicGenerateCost,
          expired_at: getOneYearLaterTimestr(),
        });
      }
      throw new Error("suno_api_error: No task_id returned");
    }

    // ✅ 9. 保存数据库记录
    const generationId = getUuid();
    if (user_uuid) {
      await insertMusicGeneration({
        uuid: generationId,
        user_uuid,
        prompt,
        tags,
        title,
        mv: mv || "chirp-v4",
        make_instrumental: make_instrumental || false,
        generated_music_url: "", // 暂时为空，轮询/Webhook 会更新
        status: MusicGenerationStatus.Processing,
        suno_task_id: sunoTaskId,
        credits_used: CreditsAmount.MusicGenerateCost,
        provider: 'suno',
        model: mv || "chirp-v4",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }

    // ✅ 10. 返回 generation_id（前端轮询用）
    return NextResponse.json({
      success: true,
      generation_id: generationId,
      task_id: sunoTaskId,
    });

  } catch (error) {
    console.error("Generate music error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "generation_failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
```

### 5.2 查询任务状态

**文件**: `app/api/music-task-status/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { 
  findMusicGenerationByUuid, 
  updateMusicGeneration, 
  MusicGenerationStatus 
} from "@/models/music-generation";
import { increaseCredits, CreditsTransType, CreditsAmount } from "@/services/credit";
import { newStorage } from "@/lib/storage";
import { getUuid } from "@/lib/hash";
import { getOneYearLaterTimestr } from "@/lib/time";

export const runtime = 'edge';

export async function GET(req: NextRequest) {
  try {
    // ✅ 1. 解析参数
    const { searchParams } = new URL(req.url);
    const generationId = searchParams.get("generation_id");

    if (!generationId) {
      return NextResponse.json(
        { success: false, error: "missing_generation_id" },
        { status: 400 }
      );
    }

    // ✅ 2. 查询数据库
    const record = await findMusicGenerationByUuid(generationId);
    
    if (!record) {
      return NextResponse.json(
        { success: false, error: "record_not_found" },
        { status: 404 }
      );
    }

    // ✅ 3. 如果还在处理中，查询 Suno API 最新状态
    if (record.status === MusicGenerationStatus.Processing && record.suno_task_id) {
      console.log(`🔍 查询 Suno API - 任务ID: ${record.suno_task_id}`);
      
      try {
        const sunoApiKey = process.env.SUNO_API_KEY;
        if (!sunoApiKey) {
          throw new Error('suno_api_key_missing');
        }

        // 查询 Suno API
        const response = await fetch(
          `https://apiai.apifox.cn/v1/task/${record.suno_task_id}`,
          {
            headers: {
              "Authorization": `Bearer ${sunoApiKey}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          console.log("Suno API 状态:", JSON.stringify(data, null, 2));

          const { task_status, task_result, progress } = data.data;

          // ✅ 成功：下载 + 上传 R2 + 更新数据库
          if (task_status === 'SUCCESS' && task_result && task_result.length > 0) {
            const musicUrl = task_result[0];
            console.log("✅ 生成成功，音频URL:", musicUrl);

            try {
              // 下载音频文件
              const musicResponse = await fetch(musicUrl);
              if (!musicResponse.ok) {
                throw new Error("Failed to download music");
              }
              
              const musicBuffer = await musicResponse.arrayBuffer();
              const contentType = musicResponse.headers.get("content-type") || "audio/mpeg";

              // 上传到 R2
              const storage = newStorage();
              const fileExt = contentType.includes("wav") ? "wav" : "mp3";
              const uploadResult = await storage.uploadFile({
                body: Buffer.from(musicBuffer),
                key: `generated-music/${record.user_uuid}/${getUuid()}.${fileExt}`,
                contentType,
              });

              console.log("R2 上传成功:", uploadResult.url);

              if (!uploadResult?.url) {
                throw new Error("Failed to upload to R2");
              }

              // 更新数据库
              await updateMusicGeneration(record.uuid, {
                status: MusicGenerationStatus.Completed,
                generated_music_url: uploadResult.url,
                original_music_url: musicUrl,
              });

              // 更新内存中的 record
              record.status = MusicGenerationStatus.Completed;
              record.generated_music_url = uploadResult.url;
              record.original_music_url = musicUrl;

            } catch (uploadError) {
              console.error("上传 R2 失败:", uploadError);
              // 降级方案：直接使用原始 URL
              await updateMusicGeneration(record.uuid, {
                status: MusicGenerationStatus.Completed,
                generated_music_url: musicUrl,
                original_music_url: musicUrl,
              });
              record.status = MusicGenerationStatus.Completed;
              record.generated_music_url = musicUrl;
              record.original_music_url = musicUrl;
            }
          }

          // ✅ 失败：退款 + 更新状态
          if (task_status === 'FAILED') {
            console.log("❌ 生成失败，退还积分");

            // 退还积分
            await increaseCredits({
              user_uuid: record.user_uuid,
              trans_type: CreditsTransType.Refund,
              credits: CreditsAmount.MusicGenerateCost,
              expired_at: getOneYearLaterTimestr(),
            });

            // 更新数据库
            await updateMusicGeneration(record.uuid, {
              status: MusicGenerationStatus.Failed,
              error_message: data.error_message || "Music generation failed",
            });

            record.status = MusicGenerationStatus.Failed;
            record.error_message = data.error_message || "Music generation failed";
          }
        }

      } catch (error) {
        console.error("查询 Suno API 失败:", error);
        // 继续返回数据库中的状态
      }
    }

    // ✅ 4. 返回最新状态
    return NextResponse.json({
      success: true,
      data: {
        generation_id: record.uuid,
        task_id: record.suno_task_id,
        status: record.status,
        generated_music_url: record.generated_music_url,
        original_music_url: record.original_music_url,
        error_message: record.error_message,
        duration: record.duration,
        created_at: record.created_at,
        updated_at: record.updated_at,
        provider: record.provider,
        model: record.model,
      },
    });

  } catch (error) {
    console.error("Music task status query error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "query_failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
```

### 5.3 Webhook 回调处理

**文件**: `app/api/suno-webhook/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { 
  findMusicGenerationBySunoTaskId, 
  updateMusicGeneration, 
  MusicGenerationStatus 
} from "@/models/music-generation";
import { increaseCredits, CreditsTransType, CreditsAmount } from "@/services/credit";
import { newStorage } from "@/lib/storage";
import { getUuid } from "@/lib/hash";
import { getOneYearLaterTimestr } from "@/lib/time";

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    console.log("Suno webhook received:", JSON.stringify(body, null, 2));

    // ✅ 1. 解析回调数据（根据实际格式调整）
    // 假设格式: { data: { task_id, task_status, task_result, ... } }
    const { task_id, task_status, task_result } = body.data || body;

    if (!task_id) {
      return NextResponse.json(
        { success: false, error: "missing_task_id" },
        { status: 400 }
      );
    }

    // ✅ 2. 查找数据库记录
    const record = await findMusicGenerationBySunoTaskId(task_id);
    if (!record) {
      console.error("Record not found for task_id:", task_id);
      return NextResponse.json(
        { success: false, error: "record_not_found" },
        { status: 404 }
      );
    }

    // ✅ 3. 成功：下载 + 上传 R2 + 更新数据库
    if (task_status === 'SUCCESS' && task_result && task_result.length > 0) {
      try {
        const musicUrl = task_result[0];
        console.log("音频URL:", musicUrl);

        // 下载音频
        const musicResponse = await fetch(musicUrl);
        if (!musicResponse.ok) {
          throw new Error("Failed to download music");
        }
        
        const musicBuffer = await musicResponse.arrayBuffer();
        const contentType = musicResponse.headers.get("content-type") || "audio/mpeg";

        // 上传到 R2
        const storage = newStorage();
        const fileExt = contentType.includes("wav") ? "wav" : "mp3";
        const uploadResult = await storage.uploadFile({
          body: Buffer.from(musicBuffer),
          key: `generated-music/${record.user_uuid}/${getUuid()}.${fileExt}`,
          contentType,
        });

        console.log("R2 upload result:", JSON.stringify(uploadResult, null, 2));

        if (!uploadResult?.url) {
          throw new Error("Failed to upload to R2");
        }

        // 更新数据库
        await updateMusicGeneration(record.uuid, {
          status: MusicGenerationStatus.Completed,
          generated_music_url: uploadResult.url,
          original_music_url: musicUrl,
          cost_time: body.costTime || body.cost_time,
        });

        console.log("Processed successful Suno webhook for task_id:", task_id);
        return NextResponse.json({ success: true });

      } catch (error) {
        console.error("处理成功回调时出错:", error);
        // 降级方案：使用原始URL
        await updateMusicGeneration(record.uuid, {
          status: MusicGenerationStatus.Completed,
          generated_music_url: task_result[0],
          original_music_url: task_result[0],
        });
        return NextResponse.json({ success: true });
      }
    }

    // ✅ 4. 失败：退款 + 更新状态
    if (task_status === 'FAILED') {
      // 退还积分
      await increaseCredits({
        user_uuid: record.user_uuid,
        trans_type: CreditsTransType.Refund,
        credits: CreditsAmount.MusicGenerateCost,
        expired_at: getOneYearLaterTimestr(),
      });

      // 更新状态
      await updateMusicGeneration(record.uuid, {
        status: MusicGenerationStatus.Failed,
        error_message: body.message || body.msg || "Music generation failed",
        cost_time: body.costTime || body.cost_time,
      });

      console.log("Processed failed Suno webhook for task_id:", task_id);
      return NextResponse.json({ success: true });
    }

    // 其他状态
    console.log("Unknown webhook status:", task_status);
    return NextResponse.json(
      { success: false, error: "unknown_status" },
      { status: 400 }
    );

  } catch (error) {
    console.error("Suno webhook error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "webhook_processing_failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
```

---

## 6. 数据模型层

### 6.1 模型文件

**文件**: `models/music-generation.ts`

```typescript
import { MusicGeneration } from "@/types/music-generation";
import { getSupabaseClient } from "@/models/db";

export enum MusicGenerationStatus {
  Pending = "pending",
  Processing = "processing",
  Completed = "completed",
  Failed = "failed",
}

/**
 * 插入新的音乐生成记录
 */
export async function insertMusicGeneration(musicGeneration: MusicGeneration) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("music_generations")
    .insert(musicGeneration);

  if (error) {
    throw error;
  }

  return data;
}

/**
 * 根据 UUID 查询音乐生成记录
 */
export async function findMusicGenerationByUuid(
  uuid: string
): Promise<MusicGeneration | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("music_generations")
    .select("*")
    .eq("uuid", uuid)
    .single();

  if (error) {
    return undefined;
  }

  return data;
}

/**
 * 根据 Suno Task ID 查询音乐生成记录
 */
export async function findMusicGenerationBySunoTaskId(
  suno_task_id: string
): Promise<MusicGeneration | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("music_generations")
    .select("*")
    .eq("suno_task_id", suno_task_id)
    .single();

  if (error) {
    return undefined;
  }

  return data;
}

/**
 * 更新音乐生成记录
 */
export async function updateMusicGeneration(
  uuid: string,
  updates: Partial<MusicGeneration>
) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("music_generations")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("uuid", uuid);

  if (error) throw error;
  return data;
}

/**
 * 更新音乐生成状态
 */
export async function updateMusicGenerationStatus(
  uuid: string,
  status: MusicGenerationStatus
) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("music_generations")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("uuid", uuid);

  if (error) {
    throw error;
  }

  return data;
}

/**
 * 获取用户的音乐生成记录列表
 */
export async function getMusicGenerationsByUserUuid(
  user_uuid: string,
  page: number = 1,
  limit: number = 50
): Promise<MusicGeneration[] | undefined> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("music_generations")
    .select("*")
    .eq("user_uuid", user_uuid)
    .order("created_at", { ascending: false })
    .range((page - 1) * limit, page * limit - 1);

  if (error) {
    return undefined;
  }

  return data;
}

/**
 * 删除音乐生成记录
 */
export async function deleteMusicGeneration(uuid: string) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("music_generations")
    .delete()
    .eq("uuid", uuid);

  if (error) {
    throw error;
  }

  return data;
}
```

### 6.2 类型定义

**文件**: `types/music-generation.d.ts`

```typescript
export interface MusicGeneration {
  uuid: string;
  user_uuid: string;
  
  // 输入参数
  prompt?: string;
  tags?: string;
  title?: string;
  mv?: string;
  make_instrumental?: boolean;
  
  // 生成结果
  generated_music_url: string;
  original_music_url?: string;
  duration?: number;
  
  // 任务状态
  status: string; // 'pending' | 'processing' | 'completed' | 'failed'
  suno_task_id?: string;
  error_message?: string;
  cost_time?: number;
  
  // 积分
  credits_used: number;
  
  // 时间戳
  created_at: string;
  updated_at: string;
  
  // 元数据
  provider?: string;
  model?: string;
  metadata?: Record<string, any>;
}
```

---

## 7. 服务层更新

### 7.1 更新积分服务

**文件**: `services/credit.ts`

```typescript
// 在现有文件中添加新的枚举值

export enum CreditsTransType {
  NewUser = "new_user",
  OrderPay = "order_pay",
  SystemAdd = "system_add",
  Ping = "ping",
  Generate = "generate",           // 图片生成
  GenerateMusic = "generate_music", // ✅ 新增：音乐生成
  Refund = "refund",
}

export enum CreditsAmount {
  NewUserGet = 10,
  PingCost = 10,
  GenerateCost = 10,               // 图片生成消耗
  MusicGenerateCost = 10,          // ✅ 新增：音乐生成消耗（可调整）
}

// 其他函数保持不变，完全复用
```

---

## 8. 前端组件改造

### 8.1 更新音乐生成表单

**文件**: `components/music/generator-form.tsx`

```typescript
"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Shuffle, Sparkles, Loader2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { useAppContext } from "@/contexts/app";

export function GeneratorForm() {
  const { data: session } = useSession();
  const { setShowSignModal, setShowPricingModal } = useAppContext();
  
  // 表单状态
  const [lyrics, setLyrics] = useState("");
  const [prompt, setPrompt] = useState("");
  const [title, setTitle] = useState("");
  const [musicStyles, setMusicStyles] = useState("");
  const [instrumental, setInstrumental] = useState(false);
  const [activeTab, setActiveTab] = useState("text");
  const [selectedModel, setSelectedModel] = useState("chirp-v4");
  
  // 生成状态
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState("");
  const [progressPercent, setProgressPercent] = useState(0);
  const [generatedMusicUrl, setGeneratedMusicUrl] = useState<string | null>(null);
  
  const isGeneratingRef = useRef<boolean>(false);

  /**
   * ✅ 轮询函数（复用图片生成逻辑）
   */
  const pollTaskStatus = async (generationId: string) => {
    const maxAttempts = 300; // 最多轮询300次（10分钟）
    let attempts = 0;

    const poll = async () => {
      attempts++;
      
      // 设置进度
      const baseProgress = 5;
      const maxProgress = 85;
      const progress = Math.min(
        baseProgress + (attempts / maxAttempts) * (maxProgress - baseProgress), 
        maxProgress
      );
      setProgressPercent(progress);
      
      // 根据不同阶段显示不同的进度信息
      if (attempts < 10) {
        setGenerationProgress("🎵 Initializing music generation...");
      } else if (attempts < 30) {
        setGenerationProgress("🎼 Composing melody...");
      } else if (attempts < 60) {
        setGenerationProgress("🎹 Adding instruments...");
      } else if (attempts < 120) {
        setGenerationProgress("🎤 Almost done...");
      } else {
        setGenerationProgress("✨ Creating your masterpiece...");
      }

      try {
        // ✅ 调用音乐任务状态查询接口
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        
        const response = await fetch(`/api/music-task-status?generation_id=${generationId}`, {
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        
        const data = await response.json();

        if (data.success && data.data) {
          const { status, generated_music_url, error_message } = data.data;

          // ✅ 完成
          if (status === 'completed') {
            setProgressPercent(100);
            setGenerationProgress("✅ Music generated successfully!");
            setTimeout(() => {
              setGeneratedMusicUrl(generated_music_url);
              toast.success("🎉 Your music is ready!");
              setIsGenerating(false);
              isGeneratingRef.current = false;
            }, 500);
            return;
          }

          // ✅ 失败
          if (status === 'failed') {
            toast.error(error_message || "Music generation failed");
            setIsGenerating(false);
            isGeneratingRef.current = false;
            setProgressPercent(0);
            setGenerationProgress("");
            return;
          }
        }

        // 继续轮询
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000);
        } else {
          toast.error("Generation timeout. Please try again.");
          setIsGenerating(false);
          isGeneratingRef.current = false;
          setProgressPercent(0);
          setGenerationProgress("");
        }
      } catch (error) {
        console.error("轮询失败:", error);
        
        if (error instanceof Error && error.name === 'AbortError') {
          console.log("请求超时，继续轮询...");
          if (attempts < maxAttempts) {
            setTimeout(poll, 2000);
          } else {
            toast.error("Generation timeout");
            setIsGenerating(false);
            isGeneratingRef.current = false;
            setProgressPercent(0);
            setGenerationProgress("");
          }
          return;
        }
        
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000);
        } else {
          toast.error("Generation timeout");
          setIsGenerating(false);
          isGeneratingRef.current = false;
          setProgressPercent(0);
          setGenerationProgress("");
        }
      }
    };

    setIsGenerating(true);
    isGeneratingRef.current = true;
    setProgressPercent(0);
    setGenerationProgress("🎵 Starting...");
    
    poll();
  };

  /**
   * ✅ 提交生成请求
   */
  const handleGenerate = async () => {
    // 检查登录
    if (!session?.user) {
      setShowSignModal(true);
      toast.error("Please sign in to generate music");
      return;
    }

    // 参数验证
    const currentPrompt = activeTab === 'text' ? prompt : lyrics;
    if (!currentPrompt || !currentPrompt.trim()) {
      toast.error(activeTab === 'text' ? "Please enter a prompt" : "Please enter lyrics");
      return;
    }

    setIsGenerating(true);
    setProgressPercent(5);
    setGenerationProgress("🎵 Preparing your request...");

    try {
      // ✅ 调用音乐生成接口
      const response = await fetch('/api/generate-music', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: currentPrompt,
          tags: musicStyles,
          title,
          mv: selectedModel,
          make_instrumental: instrumental,
        }),
      });

      const result = await response.json();

      if (result.success) {
        // ✅ 开始轮询
        pollTaskStatus(result.generation_id);
      } else {
        // 处理错误
        const errorKey = result.error || "generation_failed";
        if (errorKey === "insufficient_credits") {
          toast.error("Insufficient credits");
          setShowPricingModal(true);
        } else {
          toast.error(result.error || "Generation failed");
        }
        setIsGenerating(false);
      }
    } catch (error) {
      console.error("Error generating music:", error);
      toast.error("Generation failed, please try again");
      setIsGenerating(false);
      setProgressPercent(0);
      setGenerationProgress("");
    }
  };

  const handleRandomPrompt = () => {
    const prompts = [
      "A peaceful acoustic guitar melody with soft percussion, perfect for studying or relaxation.",
      "Upbeat electronic dance music with energetic synths and driving beats.",
      "Melancholic piano ballad with emotional strings and subtle vocals.",
      "Funky bass-driven groove with brass section and rhythmic drums.",
    ];
    setPrompt(prompts[Math.floor(Math.random() * prompts.length)]);
  };

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="text">Text to Music</TabsTrigger>
          <TabsTrigger value="lyrics">Lyrics to Music</TabsTrigger>
        </TabsList>

        <TabsContent value="text" className="space-y-6 mt-6">
          {/* AI 模型选择 */}
          <div className="space-y-2">
            <Label>AI Model</Label>
            <Select value={selectedModel} onValueChange={setSelectedModel}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="chirp-v4">Chirp V4 (Recommended)</SelectItem>
                <SelectItem value="chirp-auk">Chirp Auk (5000 chars)</SelectItem>
                <SelectItem value="chirp-bluejay">Chirp Bluejay (Latest)</SelectItem>
                <SelectItem value="chirp-crow">Chirp Crow (V5)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 纯音乐开关 */}
          <div className="flex items-center justify-between rounded-lg border p-4">
            <Label htmlFor="instrumental-text" className="cursor-pointer">
              Instrumental
            </Label>
            <Switch
              id="instrumental-text"
              checked={instrumental}
              onCheckedChange={setInstrumental}
            />
          </div>

          {/* Prompt 输入 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Prompt</Label>
              <div className="text-xs text-muted-foreground">
                {prompt.length}/400
              </div>
            </div>
            <Textarea
              placeholder="A peaceful acoustic guitar melody with soft percussion, perfect for studying or relaxation."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="min-h-[120px] resize-none"
              maxLength={400}
              disabled={isGenerating}
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRandomPrompt}
                className="flex-1"
                disabled={isGenerating}
              >
                <Shuffle className="mr-2 size-4" />
                Random
              </Button>
            </div>
          </div>

          {/* 歌曲标题 */}
          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              placeholder="Optional: Enter song title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isGenerating}
            />
          </div>

          {/* 音乐风格 */}
          <div className="space-y-2">
            <Label>Music Styles</Label>
            <Textarea
              placeholder="e.g., pop, rock, jazz, electronic..."
              value={musicStyles}
              onChange={(e) => setMusicStyles(e.target.value)}
              className="min-h-[80px] resize-none"
              disabled={isGenerating}
            />
          </div>

          {/* Credits 显示 */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Wallet className="size-4" />
            <span>10 credits per generation</span>
          </div>

          {/* 生成按钮 */}
          <Button 
            className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-semibold shadow-md" 
            size="lg"
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 size-5 animate-spin" />
                {generationProgress || "Generating..."}
              </>
            ) : (
              <>
                <Sparkles className="mr-2 size-5" />
                Generate Music
              </>
            )}
          </Button>

          {/* 进度条 */}
          {isGenerating && (
            <div className="space-y-2">
              <div className="w-full bg-muted rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-amber-500 to-yellow-500 h-2 rounded-full transition-all duration-1000"
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>
              <p className="text-sm text-muted-foreground text-center">
                {generationProgress}
              </p>
            </div>
          )}

          {/* 音乐播放器 */}
          {generatedMusicUrl && !isGenerating && (
            <div className="space-y-4 p-4 border rounded-lg bg-card">
              <h3 className="font-semibold">🎵 Your Generated Music</h3>
              <audio 
                controls 
                src={generatedMusicUrl} 
                className="w-full"
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(generatedMusicUrl, '_blank')}
                  className="flex-1"
                >
                  Download
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setGeneratedMusicUrl(null);
                    setPrompt("");
                    setTitle("");
                    setMusicStyles("");
                  }}
                  className="flex-1"
                >
                  Generate Another
                </Button>
              </div>
            </div>
          )}

          {/* 社区准则文字 */}
          <p className="text-xs text-muted-foreground text-center">
            Please ensure your content follows our community guidelines and terms of service
          </p>
        </TabsContent>

        <TabsContent value="lyrics" className="space-y-6 mt-6">
          {/* 歌词模式内容 - 类似结构 */}
          {/* ... 省略，结构相同 ... */}
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

---

## 9. 环境变量配置

### 9.1 开发环境

**文件**: `.env.development`

```bash
# ============================================
# Suno Music Generation API
# ============================================
SUNO_API_KEY=<REDACTED_SET_IN_ENV>
SUNO_WEBHOOK_URL=https://www.producerai.art/api/suno-webhook

# 或者如果使用同一个 API 网关
# SUNO_API_BASE_URL=https://apiai.apifox.cn
```

### 9.2 生产环境

**文件**: `.env.production`

```bash
SUNO_API_KEY=<REDACTED_SET_IN_ENV>
SUNO_WEBHOOK_URL=https://www.producerai.art/api/suno-webhook
```

### 9.3 Vercel/Cloudflare 环境变量

在部署平台控制台添加：
- `SUNO_API_KEY`
- `SUNO_WEBHOOK_URL`

---

## 10. 实施步骤

### Phase 1: 数据库 & 模型层（1天）

- [x] **Step 1.1**: 执行 SQL 创建 `music_generations` 表
  ```bash
  psql -U postgres -d your_database -f data/migrate_add_music_generations.sql
  ```

- [x] **Step 1.2**: 创建 `models/music-generation.ts`
  - 复制 `image-generation.ts` 并调整字段名
  
- [x] **Step 1.3**: 创建 `types/music-generation.d.ts`
  - 定义 `MusicGeneration` 接口
  
- [x] **Step 1.4**: 更新 `services/credit.ts`
  - 添加 `GenerateMusic` 枚举
  - 添加 `MusicGenerateCost` 常量

### Phase 2: API 路由层（1天）

- [x] **Step 2.1**: 创建 `app/api/generate-music/route.ts`
  - 复制 `generate/route.ts`
  - 替换 API 调用为 Suno
  - 调整参数映射
  
- [x] **Step 2.2**: 创建 `app/api/music-task-status/route.ts`
  - 复制 `task-status/route.ts`
  - 调整查询逻辑
  
- [x] **Step 2.3**: 创建 `app/api/suno-webhook/route.ts`
  - 复制 `kie-webhook/route.ts`
  - 调整回调数据解析
  
- [x] **Step 2.4**: 配置环境变量
  - 添加 `SUNO_API_KEY`
  - 添加 `SUNO_WEBHOOK_URL`

### Phase 3: 前端组件（0.5天）

- [x] **Step 3.1**: 更新 `components/music/generator-form.tsx`
  - 添加 `pollTaskStatus` 函数
  - 添加 `handleGenerate` 函数
  - 添加进度条显示
  - 添加音乐播放器
  
- [x] **Step 3.2**: 添加错误处理
  - 积分不足提示
  - 生成失败提示
  - 超时提示

### Phase 4: 测试 & 部署（0.5天）

- [x] **Step 4.1**: 本地测试完整流程
  - 提交生成 → 轮询 → 显示结果
  - 积分扣减 → 生成失败 → 退款
  
- [x] **Step 4.2**: 测试 Webhook 回调
  - 使用 ngrok 暴露本地端点
  - 验证回调数据解析
  
- [x] **Step 4.3**: 部署到生产环境
  - 部署数据库迁移
  - 部署代码更新
  - 配置环境变量

---

## 11. 测试方案

### 11.1 单元测试

```typescript
// tests/music-generation.test.ts

describe('Music Generation API', () => {
  it('should return insufficient_credits when user has no credits', async () => {
    // ...
  });

  it('should successfully create music generation task', async () => {
    // ...
  });

  it('should refund credits when API call fails', async () => {
    // ...
  });
});
```

### 11.2 集成测试流程

**测试场景 1: 正常生成流程**
```
1. 用户登录（有足够积分）
2. 填写表单（prompt, tags, etc.）
3. 点击"Generate Music"
4. 验证积分扣减
5. 验证数据库记录创建
6. 等待生成完成（轮询）
7. 验证音频URL返回
8. 验证音频可播放
```

**测试场景 2: 积分不足**
```
1. 用户登录（积分 < 10）
2. 点击"Generate Music"
3. 验证返回 402 错误
4. 验证提示"insufficient_credits"
5. 验证积分未扣减
```

**测试场景 3: 生成失败退款**
```
1. 模拟 Suno API 返回失败
2. 验证数据库状态更新为 'failed'
3. 验证积分已退还
4. 验证前端显示错误信息
```

**测试场景 4: Webhook 回调**
```
1. 提交生成请求
2. 模拟 Suno 回调成功
3. 验证音频下载
4. 验证 R2 上传
5. 验证数据库更新
```

### 11.3 性能测试

- **轮询频率**: 每 2 秒，持续 10 分钟（300次）
- **超时时间**: 单次请求 5 秒超时
- **并发测试**: 10 个用户同时生成

---

## 12. 风险控制

### 12.1 风险矩阵

| 风险 | 概率 | 影响 | 应对措施 |
|------|------|------|---------|
| Suno API 不稳定 | 中 | 高 | 轮询 + Webhook 双保险 |
| 积分扣减失败 | 低 | 高 | 事务处理 + 重试机制 |
| R2 上传失败 | 中 | 中 | 保留原始URL降级 |
| 音频文件过大 | 低 | 中 | 设置超时 + 流式上传 |
| Webhook 丢失 | 低 | 中 | 轮询作为备份 |
| 数据库写入失败 | 低 | 高 | 立即退款 + 记录日志 |

### 12.2 监控指标

```typescript
// 关键指标
- 生成成功率: 目标 >95%
- 平均生成时长: 目标 <3分钟
- 积分退款率: 目标 <5%
- API 调用失败率: 目标 <2%
- R2 上传成功率: 目标 >99%
```

### 12.3 降级方案

**场景 1: R2 上传失败**
```typescript
// 直接使用 Suno 原始 URL
await updateMusicGeneration(uuid, {
  status: 'completed',
  generated_music_url: original_suno_url, // 降级
  original_music_url: original_suno_url,
});
```

**场景 2: Webhook 未收到**
```typescript
// 轮询查询作为备份
// 前端持续轮询 /api/music-task-status
// 最终会从 Suno API 查询到最新状态
```

**场景 3: 数据库写入失败**
```typescript
// 立即退款 + 记录错误日志
await increaseCredits({ /* refund */ });
console.error("Database write failed:", error);
// 发送告警通知
```

---

## 13. 后续优化

### 13.1 短期优化（1-2周）

1. **提取通用逻辑**
   ```typescript
   // utils/async-task-handler.ts
   export class AsyncTaskHandler {
     pollTaskStatus(generationId: string, apiEndpoint: string) {
       // 通用轮询逻辑
     }
     
     handleWebhook(taskId: string, status: string, result: any) {
       // 通用Webhook处理
     }
   }
   ```

2. **优化轮询策略**
   - 前 30 秒：每 2 秒
   - 30 秒 - 2 分钟：每 5 秒
   - 2 分钟后：每 10 秒

3. **添加缓存**
   ```typescript
   // 任务状态缓存到 Redis
   await redis.setex(`music:${generation_id}`, 300, JSON.stringify(status));
   ```

### 13.2 中期优化（1-2月）

1. **引入消息队列**
   ```typescript
   // 使用 BullMQ 或 AWS SQS
   await queue.add('generate-music', {
     generation_id,
     user_uuid,
     prompt,
     // ...
   });
   ```

2. **WebSocket 实时通知**
   ```typescript
   // 完成后推送到前端
   io.to(user_uuid).emit('music-completed', {
     generation_id,
     music_url,
   });
   ```

3. **批量生成**
   ```typescript
   // 一次提交多个生成任务
   POST /api/generate-music/batch
   {
     tasks: [
       { prompt: "...", tags: "..." },
       { prompt: "...", tags: "..." },
     ]
   }
   ```

### 13.3 长期优化（3-6月）

1. **AI 辅助功能**
   - 自动生成歌词
   - 风格推荐
   - 音乐混音

2. **用户历史管理**
   - 生成历史列表
   - 收藏功能
   - 分享功能

3. **高级参数支持**
   - 音乐时长控制
   - 风格混合
   - 人声分离

---

## 14. 总结

### 14.1 核心优势

✅ **架构一致性**
- 完全复用图片生成的成熟架构
- 降低开发和维护成本
- 团队成员容易理解

✅ **最小改动原则**
- 90% 代码复用
- 只替换 API 调用部分
- 风险可控

✅ **稳定可靠**
- 积分管理逻辑经过验证
- Webhook + 轮询双保险
- 完善的错误处理

✅ **易于扩展**
- 未来接入其他 API（视频生成等）可复用同样模式
- 通用的异步任务处理框架

### 14.2 关键指标

| 指标 | 目标值 |
|------|--------|
| **开发周期** | 2-3 天 |
| **代码复用率** | >90% |
| **生成成功率** | >95% |
| **平均生成时长** | <3 分钟 |
| **积分退款率** | <5% |

### 14.3 交付清单

- [ ] 数据库迁移脚本
- [ ] 3 个新 API 路由文件
- [ ] 2 个新模型文件
- [ ] 1 个更新的服务文件
- [ ] 1 个更新的前端组件
- [ ] 环境变量配置
- [ ] 测试用例
- [ ] 本文档

---

## 15. 附录

### 15.1 相关文档

- [Suno API 文档](https://apiai.apifox.cn/api-291882848)
- [异步任务查询文档](https://apiai.apifox.cn/api-359263730)
- [现有图片生成实现](docs/16.md)
- [积分系统文档](docs/CREDIT_PACKS_IMPLEMENTATION.md)

### 15.2 联系方式

如有问题，请联系：
- **技术负责人**: [Your Name]
- **项目经理**: [PM Name]
- **Slack Channel**: #music-generation

---

**文档结束**

