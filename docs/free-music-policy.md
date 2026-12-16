# 免费歌曲与注册赠送配置

- 每日免费歌曲设为 0，保留每日领取判断、日期记录与历史免费任务退款逻辑。
- 新用户注册时，白名单地区一次性赠送 20 积分；音乐生成每次扣 10 积分。
- 白名单：美国、加拿大、英国、澳大利亚、新西兰、日本、韩国、新加坡、香港、台湾、奥地利、比利时、瑞士、德国、丹麦、西班牙、芬兰、法国、爱尔兰、冰岛、意大利、卢森堡、荷兰、挪威、葡萄牙、瑞典。
- 其他及未知地区注册赠送 0。保留已有 IP 黑名单和同 IP 注册数量限制，白名单地区仍须通过现有防刷规则。
- 不清零老用户已有积分，也不补发老用户；本次没有修改积分有效期。

## 上线顺序

1. 在现有 Supabase 数据库执行 `data/migrate_disable_daily_music_allowance.sql`。它只更新歌曲积分预扣函数，不改历史余额与退款函数。
2. 部署应用代码，生效新的注册赠送策略，并隐藏每日赠送横幅和弹窗。

只部署应用无法关闭数据库里的每日免费放行。

2026-09-19 已在生产库 `cpivfosgtrdxrgwqpzgc` 执行：基于线上函数定义，仅加入额度常量及开关判断，保留函数的其他逻辑与权限。执行后函数体 MD5 为 `de82ec658103916aba59d50dd087a1a9`，与本仓库迁移中的函数体完全一致。

已通过事务回滚验证：美国、非注册当日、未付费、当日未领取且余额不足 10 的用户调用预扣函数，返回 `insufficient_credits`；未调用音乐供应商。服务角色仍可调用函数，匿名与普通登录角色不可直接调用。

## 后续恢复

将 `lib/daily-music-allowance-policy.ts` 的 `DAILY_MUSIC_FREE_SONGS` 改为 1，将两个 SQL 文件中的 `v_daily_free_songs` 改为 1，重新执行上述迁移并部署应用。现有数据结构支持每天 0 或 1 次免费生成。

注册赠送金额与地区在 `lib/country-strategy.ts` 配置。前端默认积分与注册接口复用该配置。

## 本地检查

```sh
node --experimental-strip-types scripts/test-free-music-policy.mjs
node --experimental-strip-types scripts/test-music-cost-guards.mjs
./node_modules/.bin/tsc --noEmit --incremental false
```
