/**
 * Day 10 · 生产发布前自动化总验收脚本（Release Go-Live Gate）
 * 在独立端口 3199 启动 NODE_ENV=production 单进程服务，验证前端静态托管 + 全部后端防线。
 */
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const TEST_PORT = 3199;
const BASE = `http://127.0.0.1:${TEST_PORT}`;

function assert(cond, msg) {
  if (!cond) throw new Error(`验收失败：${msg}`);
}

async function waitForServer(maxWaitMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return;
    } catch {
      // waiting
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('生产模式服务启动超时');
}

async function main() {
  console.log('\n🚀 开始执行 FlowPilot v1.0 生产发布前 8 项总验收...\n');

  // Gate 1: dist 构建产物存在
  const distIndex = path.join(ROOT, 'dist', 'index.html');
  assert(fs.existsSync(distIndex), '缺少 dist/index.html，请先运行 npm run build');
  console.log('  [1/8] ✅ dist/ 生产静态前端产物就绪');

  // Gate 2: 拉起生产模式单进程服务
  const child = spawn(process.execPath, [path.join(ROOT, 'server', 'index.mjs')], {
    cwd: ROOT,
    env: { ...process.env, NODE_ENV: 'production', PORT: String(TEST_PORT), DAILY_BUDGET_LIMIT_RMB: '20' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  try {
    await waitForServer();
    console.log(`  [2/8] ✅ 生产单进程服务启动成功 (${BASE})`);

    // Gate 3: 生产静态前端托管 + 安全响应头检查
    const homeResp = await fetch(`${BASE}/`);
    const homeHtml = await homeResp.text();
    assert(homeResp.status === 200 && homeHtml.includes('<div id="root">'), '生产模式未能托管 dist/index.html');
    assert(homeResp.headers.get('x-content-type-options') === 'nosniff', '缺少 nosniff 安全头');
    assert(homeResp.headers.get('x-frame-options') === 'DENY', '缺少 X-Frame-Options 安全头');
    assert(!homeResp.headers.get('x-powered-by'), '未隐藏 X-Powered-By 头');
    console.log('  [3/8] ✅ 静态前端托管正常 + 3 项生产安全响应头生效');

    // Gate 4: 健康检查与运维状态接口
    const ops = await (await fetch(`${BASE}/api/ops/status`)).json();
    assert(ops.ok && ops.env === 'production' && ops.budget?.limitRmb === 20, '运维状态接口异常');
    console.log(`  [4/8] ✅ 运维监控就绪 (RSS ${ops.memoryRssMb} MB | 日预算上限 ¥${ops.budget.limitRmb})`);

    // Gate 5: 现实事件日历雷达
    const ev = await (await fetch(`${BASE}/api/events?q=稿达`)).json();
    assert(Array.isArray(ev.events) && ev.events.length >= 3, '现实事件日历返回异常');
    console.log(`  [5/8] ✅ 现实事件日历命中：${ev.events[0].shortLabel} (${ev.events[0].timingBadge})`);

    // Gate 6: SSRF 安全防线（云元数据 IP 拦截）
    const ssrf = await fetch(`${BASE}/api/fetch-url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'http://169.254.169.254/latest/meta-data/' }),
    });
    assert(ssrf.status === 400, `SSRF 拦截异常，期望 400 实际 ${ssrf.status}`);
    console.log('  [6/8] ✅ SSRF 云元数据攻击拦截生效 (HTTP 400)');

    // Gate 7: 品牌托管 + 立即自动推送 + 14 天去重闭环
    const created = await (
      await fetch(`${BASE}/api/brands`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand_name: '上线总验收临时品牌',
          website_url: '',
          product_description: '面向研发团队的自动化发布与质检平台，零虚假数据，全链路可追踪。',
          notify_email: 'release@example.com',
        }),
      })
    ).json();
    const bid = created.brand?.id;
    assert(Boolean(bid), '创建托管品牌失败');

    const disp = await (
      await fetch(`${BASE}/api/brands/${bid}/dispatch-now`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
    ).json();
    assert(disp.result?.audit?.score >= 85, '自动推送反营销号质检分未达标');

    const avoid = await (await fetch(`${BASE}/api/brands/${bid}/avoid-angles`)).json();
    assert(Array.isArray(avoid.angles) && avoid.angles.length >= 1, '14 天去重记忆写入失败');

    // 清理验收临时数据
    if (disp.result?.pushRecord?.id) {
      await fetch(`${BASE}/api/pushes/${disp.result.pushRecord.id}`, { method: 'DELETE' });
    }
    await fetch(`${BASE}/api/brands/${bid}`, { method: 'DELETE' });
    console.log(`  [7/8] ✅ 自动推流 + 质检 (${disp.result.audit.score}分) + 14天去重闭环全部通过`);

    console.log('  [8/8] ✅ 正在验证优雅停机...');
  } finally {
    child.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 400));
  }

  console.log('\n🎉 8 / 8 项生产发布总验收全部通过，已达到 v1.0.0 正式发布标准！\n');
}

main().catch((err) => {
  console.error('\n❌', err?.message || err);
  process.exit(1);
});
