# 音乐生成功能环境变量配置指南

> 快速配置 Suno API 音乐生成功能所需的环境变量

---

## 📋 必需的环境变量

### 1. SUNO_API_KEY

Suno API 的认证密钥。

```bash
SUNO_API_KEY=<REDACTED_SET_IN_ENV>
```

**获取方式**:
- 联系 Suno API 提供商获取 API Key
- 或从 https://apiai.apifox.cn 获取

### 2. SUNO_WEBHOOK_URL

Webhook 回调地址，用于接收音乐生成完成的通知。

```bash
SUNO_WEBHOOK_URL=https://www.producerai.art/api/suno-webhook
```

**注意**:
- 必须是可公开访问的 HTTPS 地址
- 确保域名已正确解析
- Cloudflare/Vercel 部署时使用生产域名

---

## 🔧 配置步骤

### 开发环境

1. **复制环境变量模板**
   ```bash
   cp .env.example .env.development
   ```

2. **编辑 `.env.development`**
   ```bash
   # Suno Music Generation API
   SUNO_API_KEY=<REDACTED_SET_IN_ENV>
   SUNO_WEBHOOK_URL=https://your-dev-domain.com/api/suno-webhook
   ```

3. **本地测试 Webhook（使用 ngrok）**
   ```bash
   # 启动 ngrok
   ngrok http 3000
   
   # 复制 ngrok URL 并设置为 webhook
   SUNO_WEBHOOK_URL=https://abc123.ngrok.io/api/suno-webhook
   ```

### 生产环境

**Vercel**:
1. 进入项目设置 → Environment Variables
2. 添加以下变量：
   - `SUNO_API_KEY`: 生产环境 API Key
   - `SUNO_WEBHOOK_URL`: `https://www.producerai.art/api/suno-webhook`

**Cloudflare Pages**:
1. 进入 Settings → Environment variables
2. 添加 Production 变量：
   - `SUNO_API_KEY`
   - `SUNO_WEBHOOK_URL`

---

## ✅ 验证配置

### 检查环境变量是否生效

创建测试文件 `scripts/test-env.ts`:

```typescript
console.log("SUNO_API_KEY:", process.env.SUNO_API_KEY ? "✅ Set" : "❌ Missing");
console.log("SUNO_WEBHOOK_URL:", process.env.SUNO_WEBHOOK_URL || "❌ Missing");
```

运行测试:
```bash
npx tsx scripts/test-env.ts
```

### 测试 API 连接

```bash
curl -X POST https://apiai.apifox.cn/suno/submit/music \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "test",
    "tags": "pop",
    "mv": "chirp-v4",
    "make_instrumental": false
  }'
```

---

## 🚨 常见问题

### 1. Webhook 未收到回调

**可能原因**:
- Webhook URL 不可访问
- 防火墙拦截
- SSL 证书问题

**解决方案**:
```bash
# 检查 URL 是否可访问
curl https://www.producerai.art/api/suno-webhook

# 检查 SSL 证书
curl -v https://www.producerai.art/api/suno-webhook
```

### 2. API Key 无效

**错误信息**: `suno_api_key_missing` 或 `401 Unauthorized`

**解决方案**:
- 检查 API Key 是否正确复制（无空格/换行）
- 确认 API Key 未过期
- 联系 API 提供商验证密钥状态

### 3. 本地开发无法接收 Webhook

**解决方案**: 使用 ngrok 暴露本地端口

```bash
# 安装 ngrok
brew install ngrok  # macOS
# 或访问 https://ngrok.com/download

# 启动服务
npm run dev

# 另一个终端启动 ngrok
ngrok http 3000

# 更新环境变量
SUNO_WEBHOOK_URL=https://abc123.ngrok.io/api/suno-webhook
```

---

## 📝 环境变量完整示例

### `.env.development`
```bash
# ============================================
# Suno Music Generation API (Development)
# ============================================
SUNO_API_KEY=<REDACTED_SET_IN_ENV>
SUNO_WEBHOOK_URL=https://abc123.ngrok.io/api/suno-webhook

# ============================================
# Other Environment Variables
# ============================================
# ... 其他现有环境变量 ...
```

### `.env.production`
```bash
# ============================================
# Suno Music Generation API (Production)
# ============================================
SUNO_API_KEY=<REDACTED_SET_IN_ENV>
SUNO_WEBHOOK_URL=https://www.producerai.art/api/suno-webhook

# ============================================
# Other Environment Variables
# ============================================
# ... 其他现有环境变量 ...
```

---

## 🔒 安全建议

1. **不要提交 `.env` 文件到 Git**
   ```bash
   # .gitignore
   .env
   .env.local
   .env.development
   .env.production
   ```

2. **使用不同的 API Key**
   - 开发环境：测试密钥（`sk_test_...`）
   - 生产环境：正式密钥（`sk_live_...`）

3. **定期轮换密钥**
   - 建议每 3-6 个月更换一次 API Key
   - 发生泄露时立即更换

4. **限制 Webhook 访问**
   - 验证回调来源 IP
   - 添加签名验证（如果 API 支持）

---

## 📞 获取帮助

如有问题，请联系：
- **API 提供商支持**: support@apiai.apifox.cn
- **项目技术支持**: [Your Contact]

---

**文档版本**: v1.0  
**最后更新**: 2025-11-03

