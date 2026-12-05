# Changelog

All notable changes to **推流官 · FlowPilot** are documented in this file.

## [v1.0.0] - 2026-12-05

### Added
- **极简画廊式前端工作台**：采用冷灰纸感双轨字体系统（衬线展示标题 + 统一无衬线 UI），包含居中聚焦 Command Box、双列精炼选题页、模拟品牌官网浏览器窗口预览、3:4 极简画报艺术展陈与 5 列导演分镜卡片。
- **现实事件日历雷达 (`GET /api/events`)**：按当前真实日期推算未来 45 天社会/教育/职场/消费倒计时节点，支持按产品行业自动匹配与自定义现实事件。
- **安全官网抓取器 (`POST /api/fetch-url`)**：支持输入域名自动提取标题、产品事实与内容指纹，内置严格 SSRF 防护（拦截内网/回环/云元数据 IP 与非法协议，逐跳复查重定向，10s/1.5MB 熔断）。
- **品牌官方发声与商用 AI 加固层 (`server/aiClient.mjs`)**：全面杜绝营销号小号刷评口吻；内置 45s 超时保护、指数退避重试、严格 JSON Schema 校验与 100 分制反营销号/极限词质检闸门。
- **四端官方宣传物料**：官网专栏 / 公众号长稿（Markdown 导出）、1080×1440 极简画报 PNG（4 套配色零成本本地导出）、官方视频号/抖音分镜脚本、1080×1920 苹果风发布会短片 MP4 本地合成。
- **多品牌托管库与每日定时自动推流**：免登录、零数据库、本地 JSON 自动持久化；内置 `node-cron` 整点巡检、近 14 天卖点自动去重、企业微信/飞书/钉钉 Webhook 与 Resend 邮件推送及一键「立即推一次」。
- **生产运维与开源交付基础设施**：5 行业自动化评测 (`npm run eval`)、每日 AI 预算硬顶熔断 (`DAILY_BUDGET_LIMIT_RMB`)、安全响应头、凌晨 `03:30` 临时视频定时清理、优雅停机、`Dockerfile` / `docker-compose.yml`、GitHub Actions CI、Render/Railway 一键部署配置与 `npm run release:check` 8 项上线总验收脚本。
