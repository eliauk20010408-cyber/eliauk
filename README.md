# 推流官 · FlowPilot

> **开源、免登录、零数据库的品牌官方节点宣发工作台**  
> 踩准真实世界的时间节点（如考研初试、期末开题、年终述职等），同步产品官网事实，以**品牌官方账号**的克制专业口吻，自动产出官网专栏稿、3:4 极简画报 PNG、短视频分镜脚本与 1080×1920 发布会短片，并支持每日定时抓取去重与群机器人/邮件推送。

[![License: MIT](https://img.shields.io/badge/License-MIT-111318.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-22+-111318.svg)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-111318.svg)](https://react.dev/)

---

## 为什么做 FlowPilot？

市面上大多数 AI 营销工具都在批量制造“家人们谁懂啊”“实测打脸”“评论区扣 666”式的营销号小号文案，既拉低品牌质感，也无法直接发在品牌自己的官网或官方账号上。

**FlowPilot 坚持相反的原则**：
- **品牌官方立场**：堂堂正正以产品团队 / 官方编辑部口吻发声，基于产品真实事实说话，内置反营销号与极限词自动质检闸门。
- **现实事件日历驱动**：自动感知当前真实日期，匹配即将到来的社会/行业节点（支持自定义节点），让每一次宣发踩准真实世界的节拍。
- **开箱即用，零运维负担**：无需注册、无需建数据库、无任何使用限制；克隆即用，本地 JSON 自动持久化，支持一条 `docker compose up` 自托管。

---

## 核心特性

1. **安全官网同步（内置 SSRF 防护）**  
   输入品牌官网（如 `igaoda.cn`）一键提取产品事实与内容指纹；严格拦截 `localhost`、`127.0.0.1`、内网段、云主机元数据地址与非法协议，并设 10s / 1.5MB 熔断。
2. **现实事件日历雷达**  
   按当前日期自动推算未来 45 天真实倒计时节点并按产品行业加权排序，也支持随时添加品牌发布会、周年庆等自定义现实事件。
3. **四端官方物料一键生成**
   - **官网专栏 / 公众号官方稿**：模拟品牌官网浏览器窗口预览，一键复制或导出 Markdown。
   - **3:4 极简官方画报（1080×1440 PNG）**：内置 4 套瑞士/暗夜/冷灰/暖纸网格画报，浏览器原生零成本导出高清 PNG。
   - **官方视频号 / 抖音分镜脚本**：导演卡片时间轴，附官方口播稿、置顶公告与公开 FAQ。
   - **1080×1920 苹果风官方发布短片（MP4）**：基于本地 Canvas + Edge TTS + FFmpeg 渲染，零外部视频 API 费用。
4. **品牌托管库 & 每日自动推流（14 天卖点去重）**  
   无限托管多个品牌，内置 `node-cron` 整点巡检：自动检查官网变更 → 避开近 14 天已发角度 → 质检归档 → 推送至 **企业微信 / 飞书 / 钉钉 Webhook 或邮件**，也支持一键「立即推一次」。

---

## 1 分钟快速启动

### 方式一：本地 Node.js 运行（推荐开发与日常使用）

```bash
git clone https://github.com/eliauk20010408-cyber/eliauk.git flowpilot
cd flowpilot
npm install

# 复制环境变量模板（可选：不填 GEMINI_API_KEY 也能用演示模式体验完整流程）
cp .env.example .env

# 启动前端 (:5173) + 后端 (:3001)
npm run dev
```

打开浏览器访问 `http://localhost:5173` 即可使用（也可直接在页面右上角「API 设置」中填入 Google AI Studio 的 Gemini API Key）。

### 方式二：Docker Compose 一键自托管（内置中文字体与 FFmpeg）

```bash
cp .env.example .env
# 编辑 .env 填入 GEMINI_API_KEY（可选填 RESEND_API_KEY）
docker compose up -d --build
```

启动后访问 `http://localhost:3001`。托管品牌数据与推送历史自动持久化在 `./server/data/`。

---

## 技术栈与项目结构

```text
├── src/                        # React 19 + TypeScript + Tailwind CSS v4
│   ├── components/
│   │   ├── StepIntake.tsx      # 极简聚焦工作盒 + 现实事件胶囊 + 官网一键抓取
│   │   ├── StepAngles.tsx      # 双列官方选题卡片 + 调性与渠道选择
│   │   ├── StepAssets.tsx      # 官网窗口预览 / 3:4 画报画廊 / 导演分镜 / 发布短片
│   │   ├── BrandLibraryView.tsx# 多品牌托管与 Webhook/邮件定时配置
│   │   └── PushHistoryView.tsx # 官方推送历史库（14 天去重记忆）
│   └── utils/cardCanvas.ts     # 1080×1440 官方极简画报 Canvas 导出引擎
├── server/                     # Node.js + Express 5 (ESM)
│   ├── index.mjs               # REST API 入口与轻量防刷限流
│   ├── urlFetcher.mjs          # 带 SSRF 校验的公网官网抓取与内容指纹
│   ├── eventCalendar.mjs       # 现实事件日历雷达
│   ├── aiClient.mjs            # Gemini 超时重试 + 严格 JSON 校验 + 反营销号质检
│   ├── store.mjs               # 零配置本地 JSON 持久化仓储
│   ├── notifier.mjs            # 企微 / 飞书 / 钉钉 Webhook + Resend 邮件推送
│   ├── scheduler.mjs           # node-cron 整点巡检与自动推流流水线
│   └── appleVideoRenderer.mjs  # 1080×1920 发布会短片本地合成器
├── evals/                      # 5 行业官方内容质量评测集 (`npm run eval`)
├── Dockerfile                  # 多阶段生产镜像（Node 22 + Noto CJK + FFmpeg）
└── docker-compose.yml          # 一键自托管编排
```

---

## 常用命令

| 命令 | 说明 |
| :--- | :--- |
| `npm run dev` | 同时启动前端 Vite (`:5173`) 与后端 Express (`:3001`) |
| `npm run build` | 编译生产静态前端到 `dist/` |
| `npm start` | 仅启动后端并托管已构建的 `dist/` |
| `npm run eval` | 运行 5 行业官方内容质量与反营销号回归评测 |
| `npm run eval:live` | 使用 `.env` 中的真实 `GEMINI_API_KEY` 跑实机评测 |

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源，欢迎自由使用、二次开发与提交 PR。
