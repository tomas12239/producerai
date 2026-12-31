# Conversion & Product Decision Log (`www.producerai.art`)

## D1 · 2026-12-19 — Wave 4 Clarity 24h Audit & Conversion Reliability Fixes (A1, A2, A4, B1–B3)

- **Decision Maker**: Boss explicit approval (`2026-12-19`, "你去修复吧。在最新的main上修改的") following daily 24h Clarity (`x7nszeqo6q`) + 6-dimension Supabase conversion audit.
- **Baseline Window (`2026-12-18 10:30 → 2026-12-19 10:30 CST`, 24h)**:
  - Orders: `0` paid / `0` created (prev 24h: `0` paid / `4` created); 7d total: `1` new paid (`$9.90` Starter Pack).
  - Generations: `18` completed / `42` failed (`30.0%` success rate) due to Runware HTTP 401 `invalidApiKey` failing without Kie.ai fallback.
  - Clarity 24h (`248` sessions, `63.7%` Mobile): Dead Clicks `25.0%`, Rage Clicks `2.82%`, Quick Backs `9.27%`, Top JS Error `InvalidStateError` (`1.61%`, 4 mobile sessions).
- **Changes Shipped**:
  1. **A1 (P0 Generation Fallback)**: Updated `services/runware-music-provider.ts` to pass `httpStatus` into `errorResult`, classify missing `RUNWARE_API_KEY`, HTTP `401`/`402`/`403`, `invalidApiKey`, `unauthorized`, `forbidden`, `balance`/`credit`/`quota` as `retryable: false, fallbackable: true` (auto-failing over to `startKieFallback`), while preserving `policyBlocked` (`copyright`/`moderation`/`policy`/`inappropriate`) as `fallbackable: false`.
  2. **A2 (Mobile Error Visibility)**: Mapped `runware_generation_failed` / `runware_not_configured` in `components/music/generator-form.tsx`, emitted immediate `toast.error` on `handleGenerationError`, added dismissible `role="alert"` inline error banner directly above mobile sticky `Generate Music` CTA, and focused/scrolled empty prompt/lyrics textareas on validation reject.
  3. **A4 (P0 Web Audio Crash Fix)**: Added `safeCloseAudioContext` and guarded `playSourceRef.current?.stop()` in `components/studio-tools/audio-cutter-workspace.tsx`, plus `state !== "closed"` + `.close().catch(() => {})` `finally` guards in `hum-to-song`, `key-bpm-finder`, and `slowed-reverb` workspaces.
  4. **B1 (Mobile Starter Pricing Modal Zero Dead Clicks)**: Converted Selected Plan & Credits cards in `components/pricing/mobile-starter-pricing-modal.tsx` into interactive `<button type="button">` triggering primary Stripe/Waffo checkout via `checkoutFooterRef`; tightened modal height to `h-[92dvh] max-h-[92dvh]`.
  5. **B2 (Clickable Insufficient Credits Toasts & `/creations` Mobile Layout)**: Made insufficient-credits toasts clickable with `Upgrade` action across `generator-form.tsx`, `extend-music-form.tsx`, and `upload-section/index.tsx`; changed `/creations` grid to `grid-cols-1 sm:grid-cols-2 ...`; added `Generate Again` retry link and hid disabled dead Download button for failed no-audio tracks in `multi-music-card.tsx`.
  6. **B3 (SampleWorks & MusicGallery Zero Dead Clicks)**: Added `loadingId` buffering feedback and `pointer-events-none` decorative overlays in `sample-works.tsx`; wired live `likedIds` state, visible mobile play overlay, and clickable track title/info in `music-gallery/index.tsx`.
  7. **Strategy Whitelist & SEO Invariants Preserved**: `MUSIC_GENERATION_START_DELAY_MS = 15 * 1000` untouched; `$20.00` price untouched (48h observation); 0 SEO H1/TDK/copy changes.
- **Independent Blind Review**: Round 1 `🟢 PASS` (`9f3224cb-cd15-4721-91d4-486733d12a9d`), plus all 3 non-blocking polish items applied (reset `loadingId` on track switch/close, `terminal` keyword parity in `runware-music-provider.ts`).
- **Scheduled Post-Deploy Review Checkpoints (Same-Cohort Metric Comparison)**:
  - **72h Review (`2026-12-22`)**: Verify `InvalidStateError` drops to `0%`, generation success rate returns `>= 90%`, Clarity Dead Clicks `< 18%`, and evaluate `$20.00` Starter Pack checkout→paid vs `$9.90` baseline.
  - **7d Review (`2026-12-26`)**: Compare 7d T1 paid conversion, `/creations` engagement, and zero SEO ranking regression.

## D2 · 2026-12-19 — Wave 5 Full-Funnel PC & Mobile UX/CRO Fixes (A3, A4, B2–B4, C)

- **Decision Maker**: Boss explicit approval (`2026-12-19`, "去修复。推送到main吧") following full PC (`1440×900`/`1152px`) & Mobile (`390×844`) walkthrough + 14d Supabase 6-dimension audit + Clarity (`x7nszeqo6q`) replay audit.
- **Baseline Window (`2026-12-05 ~ 2026-12-19 CST`, 14d)**:
  - `2,663` new users → `1,345` granted free credits → `1,422/1,602` completed generations → `296` checkout users (`391` Waffo orders) → `6` new first-purchase buyers (`$99.80`, `2.0%`; T1 PC signed-in `28.6%`, T1 Mobile signed-in `8.3%`, Guest `0.0%`).
  - Clarity 3d (`1,248` sessions): Dead Clicks `14.50%`, Rage Clicks `0.80%`, Quick Backs `6.65%`, CWV `72/100`.
- **Changes Shipped**:
  1. **A3 (Mobile Generate Silent Lock & Draft Loss)**: Added 15s `AbortController` timeout to `ensureGuestSessionClient` (`lib/guest-client.ts`), immediate `isPreparingSession` loading indicator on `Generate Music` CTA, `localStorage` studio draft persistence (`producerai_studio_draft_v1`, 30m TTL) surviving Google OAuth redirect, and non-overlapping attached bottom toolbars for Prompt & Lyrics editors (`components/music/generator-form.tsx`).
  2. **A4 (OAuth PKCE/State Timeout)**: Extended `__Secure-authjs.pkce.code_verifier` and `__Secure-authjs.state` `maxAge` from 15m to 30m (`auth/config.ts`).
  3. **B2 (Pricing 1024–1200px Collision & Mobile Tab Mid-Word Wrap)**: Refactored slider & fixed-price rows in `components/blocks/pricing-i18n/index.tsx` to wrap cleanly with `tabular-nums`, `min-w-0`, and removed `md:scale-[1.03]` squeeze; eliminated mid-word breaks (`Annua/lly`, `Month/ly`) on `390px` mobile tabs and suppressed contradictory `Save 30%` badge on Monthly tab across all locales.
  4. **B3 (Pricing & Tool Copy Truthfulness)**: Aligned `songCreditsDivisor` to `10` (matching Runware `numberResults: 1`, 10 credits = 1 song), updated English plan card song counts & `creations.upgrade_banner.plan_credits`, removed misleading `credits/month` pill on Free plan cards, replaced fake `50% off annual` copy in `login_upgrade_offer` & stopped full-screen interrupting guest visitors on landing (`landing-pricing-modal-trigger.tsx`), fixed `producer ai AI` typos across lyrics/music tool locales and removed false `for free` claim on credit-consuming AI Lyrics Generator (preserving all SEO H1/TDK unchanged).
  5. **B4 & C (RTL, Creations, Image-to-Music, First-Party Assets, Studio CTA)**: Docked `MusicSidebar` to `side="right"` for Arabic RTL (`/ar`); widened `/creations` desktop cards (`xl:grid-cols-3 2xl:grid-cols-4`) and hid `CreationsUpgradeBanner` for paid users with `>= 50` credits; improved `/image-to-music` sample play button & badge spacing; replaced 6 `cdn-o.suno.com` hotlink images in `components/blocks/ai-features/index.tsx` with 6 bespoke local WebP assets (`/imgs/highlights/highlight-1..6.webp`); added primary `Create AI Song` CTA in `StudioHandoffBar` for browser-local free audio tools.
  6. **Payment Safety & Strategy Whitelist Preserved**: Verified live Stripe API for `acct_1U4D0eEhljAx3LFG` returns `charges_enabled: false` — kept `STRIPE_CHECKOUT_ENABLED = false` and Waffo catalog prices untouched to prevent live checkout outage or price mismatch; kept `MUSIC_GENERATION_START_DELAY_MS = 15 * 1000` untouched.
- **Scheduled Post-Deploy Checkpoints**:
  - **72h Review (`2026-12-22`)**: Verify Clarity Dead Clicks drop `< 10%`, zero pricing overflow on `1152px`/`390px`, `InvalidCheck` OAuth errors drop, and confirm `producerai-worker-prod` serves the latest commit SHA.
  - **7d Review (`2026-12-26`)**: Evaluate Mobile & Desktop checkout funnel delta and review boss decision on swapping in a `charges_enabled: true` Stripe account for Mobile Apple/Google Pay + adding a `$4.99–$7.90` entry Waffo SKU.


# Producer AI 72 小时复盘

北京时间 2026-12-14 21:00:59 至 12-17 21:00:59，与 12-17 21:00:59 至 12-20 21:00:59。按建单时间分组，支付状态在查询时读取，订单成熟时间不完全相同。排除 7 个测试访客及其订单。

## 核心结果

| 指标 | 上线前 | 上线后 |
|---|---:|---:|
| 全产品订单 / 去重建单用户 | 94 / 75 | 104 / 88 |
| 实付订单 / 去重买家 | 1 / 1 | 4 / 4 |
| 实付买家 / 建单用户 | 1.33% | 4.55% |
| 收入（美元） | 20.00 | 79.80 |
| Lite 月付订单 / 用户 | 66 / 56 | 41 / 34 |
| Lite 月付 ready 订单 | 65 | 41 |
| Lite 月付 Waffo 支付记录 | 5 | 14 |
| Lite 月付实付用户 | 0 | 1 |
| Lite 实付用户 / 建单用户 | 0% | 2.94% |

支付记录按订单计，不能与去重用户直接比较。上线后 Lite 的 13 条记录为 canceled / Timeout close，未记录支付方式，1 条银行卡成功。上线前 5 条均为 canceled / Timeout close。未返回记录的订单原因未知。Waffo 回执覆盖有限，不能将所有未支付订单判为支付失败。ready 仅表示收银台准备完成。

上线后 Starter 58 单 / 53 人 / 2 人实付，Pro 月付 4 单 / 4 人 / 1 人实付，Lite 年付 1 单未付。上线前 Starter 16 单 / 11 人 / 1 人实付，Pro 月付 6 单、Lite 周付 4 单、Lite 年付 2 单均未付。两期已付订单均未发现此前有付费记录的买家，续费成交均为 0。上线后 Starter 成功方式银行卡和 Google Pay 各一，Pro 成功为银行卡。

## 新注册用户指标

独立计数的六个观察项依次为新用户、免费积分、生成完成、建单、实付、到账。上线前 716 / 446 / 391 / 68 / 2 / 2，上线后 712 / 270 / 157 / 74 / 2 / 2。各项独立统计，不能逐项相除作为严格漏斗。到账指该新用户关联的已付订单存在正数积分记录。生成埋点覆盖和策略变化会影响比较，不能据此断言生成成功率下降。新用户口径与全部建单用户口径不同。新用户按注册时间分组，观察至窗口结束，观察时长不同。其支付按支付时间统计，可能包含窗口前创建的订单。

## Lite 结构

上线后 Android 23 人、Windows 6、iOS 3、Linux 2，成交来自 Windows。上线前 36 人设备未知、Android 16、Windows 和 Linux 各 2。上线后游客 13、OIDC 登录 21，上线前游客 36、登录 20。上线后首页入口 29 人，Google 来源 33 人，直接访问 1 人。上线前 36 人入口未知，56 人来源为 Google。维度覆盖变化很大，不能推断移动端或游客有确定故障。上线后国家以缅甸 9、索马里 6、印度 3 为主，样本偏小；上线前国家未知 19 人。国家来自用户资料，不能据此判断 VPN 真伪。

## 判断与行动

A 技术阻断 目前 Lite 已有真实成功单，排除全链路完全不可用。13 条超时关闭的具体原因仍需核对，尤其区分用户离开和支付渠道超时。未付订单多数没有支付回执，无法判定原因。

B 体验摩擦 建议继续观察移动端从建单到选择支付方式的流失，核对钱包入口和邮箱步骤。Clarity 已进入项目，录制列表可见，回放加载未完成，尚无足够录像证据支持具体行为归因。

C 流量结构 Google 来源占比高，设备与入口缺失率发生变化。先补齐同口径数据再判断国家和设备差异。

D 商业决策 暂不调整价格和积分。样本仅 1 位 Lite 付费买家，改善趋势尚不足以证明版本导致提升。7 天复盘继续验证。

生产在观察期内发生多次部署，当前生产版本 af21da93，远端 main 为 6617de9。无法将整个窗口归因于 099b6eb。没有修改站点或实际扣款。
# Producer AI 上线后 7 天转化复盘

复盘时间按北京时间计算。上线前窗口是 2026-12-10 21:00:59 至 12-17 21:00:59。上线后窗口是 12-17 21:00:59 至 12-24 21:00:59。订单按创建时间归属，付款状态在 12 月 24 日 21:09 读取。已排除 7 个 QA 访客及其订单。

## 结论

Lite 月付从上线前 122 个建单用户、154 单、153 条 ready、0 个付款用户，变成上线后 52 个建单用户、60 单、60 条 ready、2 个付款用户。按建单用户计算，Lite 月付付款率从 0% 变为 3.85%，付款金额为 $19.80。

全站付费订单从上线前 202 单中的 2 个付款订单，变成上线后 308 单中的 8 个付款订单。订单结构和流量变化很大，不能用这个比例判断版本效果。

## 套餐结果

| 套餐 | 前期建单用户 / ready | 前期实付用户 | 后期建单用户 / ready | 后期实付用户 |
|---|---:|---:|---:|---:|
| Lite 月付 | 122 / 153 | 0 | 52 / 60 | 2 |
| Lite 年付 | 5 / 7 | 0 | 5 / 6 | 0 |
| Lite 周付 | 4 / 4 | 0 | 0 / 0 | 0 |
| Pro 月付 | 11 / 12 | 0 | 4 / 4 | 1 |
| Starter 一次性 | 18 / 23 | 2 | 204 / 237 | 5 |

ready 只说明 Waffo 会话准备完成，不能说明用户到达付款方式页。

## Waffo 回执

Waffo 返回 109 条付款记录，覆盖 510 个订单的一部分。未返回回执的订单原因未知。Lite 月付有 45 条回执。上线前 30 条是 canceled / Timeout close。上线后 15 条也是 canceled / Timeout close，另有 1 条银行卡成功和 1 条 Google Pay 成功，对应数据库里的 2 个 Lite 付款用户。回执不足以把所有未付款订单归因到支付失败。

上线后 Starter 成功回执包含 Apple Pay 2 条、Google Pay 2 条、银行卡 1 条。Pro 月付有 1 条银行卡成功。其他支付渠道和未返回回执的订单未被这份 Waffo 统计覆盖。

## 首购与续费

付款用户都没有此前已付款订单。窗口内没有续费订单。已付订单没有发现 0 积分交付。

## 六维拆解

Lite 月付上线后建单用户中，Android 34 人、iOS 8 人、Windows 7 人、Linux 3 人。付款来自 Windows。登录用户 27 人，游客 25 人，付款发生在登录用户。入口页 43 人来自首页，其余分散在工具页。来源为 Google 48 人、直接访问 3 人、Bing 1 人。国家主要是 MM 11、KH 8、SO 8。前期国家字段缺失 41 人，设备字段缺失 58 人，入口字段缺失 58 人，所以前后比较存在埋点覆盖差异。

## 六步观察

14 天矩阵只作为趋势背景。它显示 3,762 个新用户、1,631 个有效免费积分用户、415 个建单用户和 10 个首购付款用户。这些指标是独立观察项，不能当成逐级漏斗。矩阵的日趋势含 15 个日期，和标注的 Last 14 days 不一致，不能作为本报告的严格 7 天分母。

## Clarity

已通过本机已登录 ego-browser 进入 Clarity 录制列表。可见 12 月 24 日来自 Google 的移动会话，例如柬埔寨 ChromeMobile 会话仅 1 秒、0 次点击。回放 iframe 没有加载完成，因此没有足够证据把具体录屏行为归因于付款失败。代码扫描结果出现 initializeClar 占位值，而已登录项目实际使用了另一个项目入口，后续需要统一配置来源。

## 四类判断

**A 技术阻断** Lite 已有真实付款成功，Waffo 收银台链路可用。大量 Timeout close 仍是主要可见异常，但支付回执覆盖有限，需要把 Waffo session、离开页面和渠道超时拆开。

**B 体验摩擦** 手机端建单量大，付款集中在桌面登录用户。应继续关注手机端邮箱确认、国家确认和支付方式页的流失。Apple Pay 与 Google Pay 已出现在 Waffo 付款方式页。

**C 流量结构** 上线后 Starter 流量大幅增加，Lite 流量减少。国家、设备和入口字段的缺失率前后不同，Google 来源占主导。

**D 商业决策** 暂不改价格和积分。Lite 付款从 0 增至 2 人是积极信号，但样本仍小，且期间发生了多次部署。

## 生产和版本范围

当前远端 main 为 c0084f6，生产部署在观察期内多次变化。099b6eb 之后出现 Stripe、定价、移动端和生成流程更新，因此这份报告描述的是业务窗口，不能把全部结果归因给 099b6eb。

报告已写入 docs/decisions.md。没有修改站点、价格、积分策略或付款设置，也没有实际扣款。
# Producer AI 上线后 7 天转化复盘

复盘时间按北京时间计算。上线前窗口是 2026-12-10 21:00:59 至 12-17 21:00:59。上线后窗口是 12-17 21:00:59 至 12-24 21:00:59。订单按创建时间归属，付款状态在 12 月 24 日 21:09 读取。已排除 7 个 QA 访客及其订单。两期订单汇总均在同一 SQL 过滤条件下生成，排除后订单数为前期 202、后期 308，Lite 月付分别为 154 和 60。

## 结论

Lite 月付从上线前 122 个建单用户、154 单、153 条 ready、0 个付款用户，变成上线后 52 个建单用户、60 单、60 条 ready、2 个付款用户。按建单用户计算，Lite 月付付款率从 0% 变为 3.85%，付款金额为 $19.80。

全站付费订单从上线前 202 单中的 2 个付款订单，变成上线后 308 单中的 8 个付款订单。订单结构和流量变化很大，不能用这个比例判断版本效果。

## 套餐结果

| 套餐 | 前期建单用户 / ready | 前期实付用户 | 后期建单用户 / ready | 后期实付用户 |
|---|---:|---:|---:|---:|
| Lite 月付 | 122 / 153 | 0 | 52 / 60 | 2 |
| Lite 年付 | 5 / 7 | 0 | 5 / 6 | 0 |
| Lite 周付 | 4 / 4 | 0 | 0 / 0 | 0 |
| Pro 月付 | 11 / 12 | 0 | 4 / 4 | 1 |
| Starter 一次性 | 18 / 23 | 2 | 204 / 237 | 5 |
| 其他 SKU | 1 / 2 | 0 | 1 / 1 | 0 |

ready 只说明 Waffo 会话准备完成，不能说明用户到达付款方式页。

## Waffo 回执

Waffo 返回 109 条付款记录，覆盖 510 个订单的一部分。未返回回执的订单原因未知。Lite 月付有 45 条回执。上线前 30 条是 canceled / Timeout close。上线后 15 条也是 canceled / Timeout close，另有 1 条银行卡成功和 1 条 Google Pay 成功，对应数据库里的 2 个 Lite 付款用户。回执不足以把所有未付款订单归因到支付失败。

上线后 Starter 成功回执包含 Apple Pay 2 条、Google Pay 2 条、银行卡 1 条。Pro 月付有 1 条银行卡成功。其他支付渠道和未返回回执的订单未被这份 Waffo 统计覆盖。

## 首购与续费

付款用户都没有此前已付款订单。窗口内没有续费订单。已付订单没有发现 0 积分交付。

## 六维拆解

Lite 月付上线后建单用户中，Android 34 人、iOS 8 人、Windows 7 人、Linux 3 人。付款来自 Windows。登录用户 27 人，游客 25 人，付款发生在登录用户。入口页 43 人来自首页，其余分散在工具页。来源为 Google 48 人、直接访问 3 人、Bing 1 人。国家主要是 MM 11、KH 8、SO 8。前期国家字段缺失 41 人，设备字段缺失 58 人，入口字段缺失 58 人，所以前后比较存在埋点覆盖差异。

## 六步观察

14 天矩阵只作为趋势背景。它显示 3,762 个新用户、1,631 个有效免费积分用户、415 个建单用户和 10 个首购付款用户。这些指标是独立观察项，不能当成逐级漏斗。矩阵的日趋势含 15 个日期，和标注的 Last 14 days 不一致，不能作为本报告的严格 7 天分母。

## Clarity

已通过本机已登录 ego-browser 进入 Clarity 录制列表。可见 12 月 24 日来自 Google 的移动会话，例如柬埔寨 ChromeMobile 会话仅 1 秒、0 次点击。回放 iframe 没有加载完成，因此没有足够证据把具体录屏行为归因于付款失败。代码扫描结果出现 initializeClar 占位值，而已登录项目实际使用了另一个项目入口，后续需要统一配置来源。

## 四类判断

**A 技术阻断** Lite 已有真实付款成功，Waffo 收银台链路可用。大量 Timeout close 仍是主要可见异常，但支付回执覆盖有限，需要把 Waffo session、离开页面和渠道超时拆开。

**B 体验摩擦** 手机端建单量大，付款集中在桌面登录用户。应继续关注手机端邮箱确认、国家确认和支付方式页的流失。Apple Pay 与 Google Pay 已出现在 Waffo 付款方式页。

**C 流量结构** 上线后 Starter 流量大幅增加，Lite 流量减少。国家、设备和入口字段的缺失率前后不同，Google 来源占主导。

**D 商业决策** 暂不改价格和积分。Lite 付款从 0 增至 2 人是积极信号，但样本仍小，且期间发生了多次部署。

## 生产和版本范围

当前远端 main 为 c0084f6，生产部署在观察期内多次变化。099b6eb 之后出现 Stripe、定价、移动端和生成流程更新，因此这份报告描述的是业务窗口，不能把全部结果归因给 099b6eb。

报告已写入 docs/decisions.md。没有修改站点、价格、积分策略或付款设置，也没有实际扣款。
# Producer AI 上线后 7 天转化复盘

复盘时间按北京时间计算。上线前窗口是 2026-12-10 21:00:59 至 12-17 21:00:59。上线后窗口是 12-17 21:00:59 至 12-24 21:00:59。订单按创建时间归属，付款状态在 12 月 24 日 21:09 读取。已排除 7 个 QA 访客及其订单。两期订单汇总均在同一 SQL 过滤条件下生成，排除后订单数为前期 202、后期 308，Lite 月付分别为 154 和 60。

## 结论

Lite 月付从上线前 122 个建单用户、154 单、153 条 ready、0 个付款用户，变成上线后 52 个建单用户、60 单、60 条 ready、2 个付款用户。按建单用户计算，Lite 月付付款率从 0% 变为 3.85%，付款金额为 $19.80。

全站付费订单从上线前 202 单中的 2 个付款订单，变成上线后 308 单中的 8 个付款订单。订单结构和流量变化很大，不能用这个比例判断版本效果。

## 套餐结果

| 套餐 | 前期建单用户 / ready | 前期实付用户 | 后期建单用户 / ready | 后期实付用户 |
|---|---:|---:|---:|---:|
| Lite 月付 | 122 / 153 | 0 | 52 / 60 | 2 |
| Lite 年付 | 5 / 7 | 0 | 5 / 6 | 0 |
| Lite 周付 | 4 / 4 | 0 | 0 / 0 | 0 |
| Pro 月付 | 11 / 12 | 0 | 4 / 4 | 1 |
| Starter 一次性 | 18 / 23 | 2 | 204 / 237 | 5 |
| 其他 SKU | 1 / 2 | 0 | 1 / 1 | 0 |

ready 只说明 Waffo 会话准备完成，不能说明用户到达付款方式页。

## Waffo 回执

Waffo 返回 109 条付款记录，覆盖 510 个订单的一部分。未返回回执的订单原因未知。Lite 月付有 47 条回执。上线前 30 条是 canceled / Timeout close。上线后 15 条也是 canceled / Timeout close，另有 1 条银行卡成功和 1 条 Google Pay 成功，对应数据库里的 2 个 Lite 付款用户。回执不足以把所有未付款订单归因到支付失败。

上线后 Starter 成功回执包含 Apple Pay 2 条、Google Pay 2 条、银行卡 1 条。Pro 月付有 1 条银行卡成功。其他支付渠道和未返回回执的订单未被这份 Waffo 统计覆盖。

## 首购与续费

付款用户都没有此前已付款订单。窗口内没有续费订单。已付订单没有发现 0 积分交付。

## 六维拆解

Lite 月付上线后建单用户中，Android 34 人、iOS 8 人、Windows 7 人、Linux 3 人。付款来自 Windows。登录用户 27 人，游客 25 人，付款发生在登录用户。入口页 43 人来自首页，其余分散在工具页。来源为 Google 48 人、直接访问 3 人、Bing 1 人。国家主要是 MM 11、KH 8、SO 8。前期国家字段缺失 41 人，设备字段缺失 58 人，入口字段缺失 58 人，所以前后比较存在埋点覆盖差异。

## 六步观察

14 天矩阵只作为趋势背景。它显示 3,762 个新用户、1,631 个有效免费积分用户、415 个建单用户和 10 个首购付款用户。这些指标是独立观察项，不能当成逐级漏斗。矩阵的日趋势含 15 个日期，和标注的 Last 14 days 不一致，不能作为本报告的严格 7 天分母。

## Clarity

已通过本机已登录 ego-browser 进入 Clarity 录制列表。可见 12 月 24 日来自 Google 的移动会话，例如柬埔寨 ChromeMobile 会话仅 1 秒、0 次点击。回放 iframe 没有加载完成，因此没有足够证据把具体录屏行为归因于付款失败。代码扫描结果出现 initializeClar 占位值，而已登录项目实际使用了另一个项目入口，后续需要统一配置来源。

## 四类判断

**A 技术阻断** Lite 已有真实付款成功，Waffo 收银台链路可用。大量 Timeout close 仍是主要可见异常，但支付回执覆盖有限，需要把 Waffo session、离开页面和渠道超时拆开。

**B 体验摩擦** 手机端建单量大，付款集中在桌面登录用户。应继续关注手机端邮箱确认、国家确认和支付方式页的流失。Apple Pay 与 Google Pay 已出现在 Waffo 付款方式页。

**C 流量结构** 上线后 Starter 流量大幅增加，Lite 流量减少。国家、设备和入口字段的缺失率前后不同，Google 来源占主导。

**D 商业决策** 暂不改价格和积分。Lite 付款从 0 增至 2 人是积极信号，但样本仍小，且期间发生了多次部署。

## 生产和版本范围

当前远端 main 为 c0084f6，生产部署在观察期内多次变化。099b6eb 之后出现 Stripe、定价、移动端和生成流程更新，因此这份报告描述的是业务窗口，不能把全部结果归因给 099b6eb。

报告已写入 docs/decisions.md。没有修改站点、价格、积分策略或付款设置，也没有实际扣款。

---

# Producer AI Wave 10 转化、鉴权与体验全链路修复（2026-12-30）

## 背景与诊断依据（Stage 0–3）
- **统计窗口**：2026-12-09 至 2026-12-30（21 天数据库 + Stripe API + Waffo GraphQL + Clarity `x7nszeqo6q` 7 天 3,421 会话 + 双端收银台真机 QA）。
- **核心发现**：
  1. Waffo 商户 `STO_4A3PhbRk4JvX18Anx9pZNk` 与上游生曲（Kie.ai / Runware / Replicate）全部健康，生曲成功率 91–100%，Waffo webhook 100% 200 OK；
  2. Stripe 共享商户 `acct_1U6B9FBGydxAAeow` 已达 16/16 Webhook 上限且对 `producerai.art` 为 0 条 Webhook（一次性积分包可通过 `/pay-success` + 静默补单到账，但周期订阅缺乏续费回调）；且上线以来 200+ 次 Stripe Checkout 创建后实际支付 0 单；
  3. Clarity 显示全站 28.03% 死点击（959 会话）、`GoogleApp` 内置 WebView 占 5.29%（181 会话，Google OAuth `403 disallowed_useragent` 阻断）、`InvalidCheck` 61 次 OAuth 失败、`/ai-instrumental-generator` 15 秒前置等待期间界面无反馈触发付费用户狂点、`/creations` 顶部升级条 200px 闪现塌陷（CLS 0.34–0.38）、移动端定价弹窗误点卡片直接跳走 Stripe、桌面端双按钮主次冲突与重复文案。

## 老板明确边界
- **不改**：Stripe `Flow AI` 收银台品牌名（`lib/payment/stripe-checkout-branding.ts`、`app/api/checkout/route.ts` 零改动）、15 秒前置停留策略（`MUSIC_GENERATION_START_DELAY_MS = 15 * 1000`）、所有定价/积分数额与既有 SEO H1/TDK/正文。

## 本次上线改动（Commit `4e7701a`）
1. **周期订阅全量收敛至 Waffo，Stripe 仅保留一次性积分包**：新增 `isStripeCheckoutAllowedForInterval`，桌面端主推翡翠绿 Waffo 按钮、次级 Stripe 降级为描边辅助按钮，移动端一次性包保持 Stripe-first；修正 `DownloadCheckout` 重复 `Unlock Now` 文案并隐藏月付 Stripe 按钮；
2. **手机端定价与弹窗交互去摩擦**：`MobileStarterPricingModal` 点选套餐卡片改为平滑滚动 + 聚焦 + 高亮底部主 CTA（不再直接劫持跳走 Stripe）；移除 11 语种中吓退用户的 `"enter your email on Waffo"` 文案；修复 Vaul Drawer `repositionInputs={false}`、桌面端 `DialogHeader` 死点击、老用户 0ms 进站即弹充值框（改为 18s 空闲触发）与 `LoginUpgradeOfferModal` 卡片可点击；
3. **移动端 WebView Google 登录拦截指引 + OAuth PKCE/State 自愈**：新增 `lib/in-app-webview.ts` 与 SSR-null `WebViewOAuthGuard`（覆盖 Google App `GSA/`、FB/IG、LINE、WeChat、TikTok、WhatsApp、Snapchat、Android `wv`，11 语种一键复制链接），挂载于 `SignModal`、`NewUserGiftModal`、`AuthErrorActions`；`/api/auth/callback/google` 报错重定向 `/auth/error` 时自动清理过期双域 PKCE/State/Nonce Cookie（绝不触碰已登录 Session）并补充 `visibilitychange` 防卡锁；
4. **`/ai-instrumental-generator` 防狂点与 `/creations` 零 CLS**：提交前立即进入 `uploading`/`processing` 忙态 + `submitInFlightRef` 防重入 + 行内 `role="alert"` 报错与输入框聚焦（严格保留 15 秒后台延迟）；`/creations` 服务端并行预取积分传入 `initialHide` 消除 200px 跳动。

## 独立盲审与复盘计划
- **独立空白上下文盲审**：`35c08ff8-cecd-48ad-bd54-9910a6244a05`（Round 1 `🟢 PASS`，0 缺陷；33/33 单测、`pnpm i18n:check`、`tsc --noEmit` 全绿）。
- **上线后观测**：+2 小时自动真库回访（注册/游客/OAuth 防归零、生曲成功率、Checkout/成单与 0 积分漏发、主页面 HTTP 200），并于 72h / 7d 同口径复盘 Waffo/Stripe 结账转化、死点击率与 `InvalidCheck` 降幅。


---

# Producer AI Wave 11 转化率提升修复（2026-12-31）

## 背景与诊断依据（Stage 0–4 · 7 天零新单专项排查）
- **统计窗口**：2026-12-01 至 2026-12-31（Supabase 30 天六维交叉 + Stripe API 实测 + Waffo 商户核验 + GSC 28 天分国家/分页面 + Clarity `x7nszeqo6q` 7 天 3,177 会话 + 双端真机收银台）。
- **核心发现**：
  1. 12-23 接入共享 Stripe（抬头 `Flow AI`）并在移动端排第一主按钮后，连续 9 天 `221` 笔 Stripe 订单全部 `unpaid / payment_intent=None`（0 人试卡），把最容易冲动消费的移动端点击抽离了能成交的 Waffo；
  2. T1 游客近 30 天 `956` 人中有 `850` 人（89%）生成完第 1 首歌后 94% 直接流失（仅 52 建单、1 实付）；
  3. T1 已登录用户近 30 天 `831` 人中有 `335` 人（40%）0 生成（首页 `244/610` = 40%）；
  4. ChatGPT 来源的高价值 T1 音频工具访客（`/ai-voice-changer` 48.3% T1、`/ai-music-remixer` 33.3% T1）因手头无音频文件导致 64%–100% 0 生成。

## 老板明确边界（100% 零越界）
- **不改**：所有套餐价格与 SKU（Starter Pack 仍为 `$20.00`）、Stripe `Flow AI` 收银台抬头与 `/api/checkout`、15 秒前置停留策略（`lib/country-strategy.ts`）、既有页面 SEO H1/TDK/文案。

## 本次上线改动（Wave 11）
1. **全端统一 Waffo 翡翠绿第一主按钮，Stripe 保留在次级描边辅助位**：`components/blocks/pricing-i18n/index.tsx`（页面与弹窗双分支）、`components/pricing/download-checkout.tsx`、`components/pricing/mobile-starter-pricing-modal.tsx`（吸底主 CTA 切回 Waffo，Stripe 降为上方次级按钮并联动 `waffoBusy` 禁用）；
2. **首曲试听 8 秒 / 播完后主动转化条**：`components/music/generation-progress.tsx` 在未付费用户试听满 8 秒或播完后，在底部浮动播放器波形下方平滑呈现紧凑行动条（解锁下载直开弹窗 + Guest 游客登录保存引导），曲目切换自动重置；升级卡片改为直接站内拉起定价弹窗避免丢失当前试听上下文；
3. **首页空输入框一键风格提示词芯片**：`components/music/generator-form.tsx` 复用全 11 语种原生 `upload.random_prompts` 展示 3 个快捷芯片，1 秒填入并聚焦；
4. **音频工具页一键示例音频试用**：新增 `lib/studio-sample-audio.ts`（11 语种本地化标签 + 15 秒超时保护 + 同源 `/audio/showworks/3.mp3` 9.5 秒轻量化音频），接入 `components/ai-voice-changer/voice-changer-form.tsx` 与 `components/music-remixer/remixer-form.tsx`（含同步 `useRef` 防双击锁）。

## 独立盲审与复盘计划
- **独立空白上下文盲审**：`e9f6d361-e532-4f4b-a1b8-055f23d8189d`（Round 1 `🟢 PASS`，0 阻塞缺陷；2 项非阻塞打磨建议已全量采纳）。
- **上线后观测**：+2 小时自动真库回访（免登录游客/OAuth/生成/建单/0 积分漏发/HTTP 200），72h / 7d 同口径复盘 Waffo 移动端建单与成交、T1 登录 0 生成率降幅与音频工具激活率。
