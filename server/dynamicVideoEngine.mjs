import fs from 'fs';
import path from 'path';
import { spawn, execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import ffmpegPath from 'ffmpeg-static';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const GENERATED_VIDEOS_DIR = path.join(__dirname, 'generated_videos');
const TEMP_DIR = path.join(__dirname, '.video_tmp');
fs.mkdirSync(GENERATED_VIDEOS_DIR, { recursive: true });
fs.mkdirSync(TEMP_DIR, { recursive: true });

let fontsRegistered = false;
function ensureFonts() {
  if (fontsRegistered) return;
  const candidates = [
    ['C:\\Windows\\Fonts\\msyhbd.ttc', 'DynBold'],
    ['C:\\Windows\\Fonts\\msyh.ttc', 'DynSans'],
    ['C:\\Windows\\Fonts\\simsun.ttc', 'DynSerif'],
    ['/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 'DynBold'],
    ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', 'DynSans'],
    ['/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc', 'DynSerif'],
  ];
  for (const [fontPath, alias] of candidates) {
    if (fs.existsSync(fontPath)) {
      try {
        GlobalFonts.registerFromPath(fontPath, alias);
      } catch {
        // ignore
      }
    }
  }
  fontsRegistered = true;
}

/**
 * 5 套截然不同的视觉世界观（AI 导演也可按需覆盖单色），彻底告别千篇一律的纯黑苹果模板！
 */
export const VISUAL_THEMES = {
  swiss_editorial: {
    name: '瑞士白纸编辑部',
    bg: '#F6F4EF',
    surface: '#FFFFFF',
    text: '#111318',
    textMuted: '#5E6473',
    accent: '#B91C1C',
    accentSoft: '#FEE2E2',
    border: '#D6D1C7',
    isDark: false,
    grid: true,
    bpm: 112,
  },
  kinetic_bw: {
    name: '高频快剪黑白撞击',
    bg: '#09090B',
    surface: '#16161A',
    text: '#FFFFFF',
    textMuted: '#A1A1AA',
    accent: '#FFFFFF',
    accentSoft: '#27272A',
    border: '#2E2E34',
    isDark: true,
    grid: false,
    bpm: 128,
  },
  warm_documentary: {
    name: '暖调胶片微纪录',
    bg: '#181411',
    surface: '#241E1A',
    text: '#F5EFE6',
    textMuted: '#B8ADA0',
    accent: '#E0A86E',
    accentSoft: 'rgba(224,168,110,0.16)',
    border: '#382F29',
    isDark: true,
    grid: false,
    letterbox: true,
    bpm: 96,
  },
  data_terminal: {
    name: '冷峻数据解剖室',
    bg: '#0D1117',
    surface: '#161B22',
    text: '#F0F6FC',
    textMuted: '#8B949E',
    accent: '#34D399',
    accentSoft: 'rgba(52,211,153,0.14)',
    border: '#30363D',
    isDark: true,
    grid: true,
    bpm: 118,
  },
  obsidian_keynote: {
    name: '暗夜发布会影棚',
    bg: '#07080A',
    surface: '#12141A',
    text: '#FAFAFA',
    textMuted: '#9CA3AF',
    accent: '#F59E0B',
    accentSoft: 'rgba(245,158,11,0.16)',
    border: '#242730',
    isDark: true,
    grid: false,
    bpm: 116,
  },
};

const W = 1080;
const H = 1920;
const FPS = 30;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(t)));
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxW, maxLines = 4) {
  const lines = [];
  let cur = '';
  for (const ch of String(text || '')) {
    if (ch === '\n') {
      lines.push(cur);
      cur = '';
      continue;
    }
    const next = cur + ch;
    if (ctx.measureText(next).width > maxW && cur.length > 0) {
      lines.push(cur);
      cur = ch;
      if (lines.length >= maxLines) break;
    } else {
      cur = next;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

function getAudioDurationSec(filePath) {
  try {
    const out = execFileSync(ffmpegPath, ['-i', filePath], { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
    return parseDuration(out);
  } catch (err) {
    return parseDuration(String(err?.stderr || err?.stdout || ''));
  }
}

function parseDuration(str) {
  const m = str.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!m) return 2.8;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

/**
 * 智能口播文本语义标准化（画布保持极简视觉符号，送入 TTS 前自动转为人类自然读法）
 * 例如：
 * - "12.19 考研" / "12.12 年终" -> "12月19日 考研" / "12月12日 年终"
 * - "06:15 AM" -> "早上6点15分"
 * - "¥1,680/年" -> "1680元每年"
 * - "1,420 笔" -> "1420笔"
 * - "2.5h" / "90s" / "360g" -> "2.5小时" / "90秒" / "360克"
 * - "T-14" -> "倒计时14天"
 * - "https://igaoda.cn" -> "igaoda点cn"（不念 https://）
 */
export function normalizeTextForTts(rawText) {
  let s = String(rawText || '').trim();
  if (!s) return '。';

  // 1. 去掉 URL 协议头，避免念出 "h t t p s 冒号斜杠斜杠"
  s = s.replace(/https?:\/\//gi, '');

  // 2. 去掉千分位逗号（1,420 -> 1420），防止 TTS 把逗号当停顿念错
  s = s.replace(/(\d),(\d{3})(?!\d)/g, '$1$2');

  // 3. 识别「月.日」日期格式（如 12.19、6.18、11.11、1.1 等），排除版本号(v1.0)、小数单位(2.5h/3.0秒/42.5%)
  s = s.replace(
    /(?<![vV\d.])(1[0-2]|0?[1-9])\.([0-3]?\d)(?!\d|\s*(?:%|％|倍|元|块|万|亿|秒|s|h|小时|分钟|分|克|g|kg|MB|GB|px|年|天))/gi,
    (match, mStr, dStr, offset, full) => {
      const m = Number(mStr);
      const d = Number(dStr);
      if (m < 1 || m > 12 || d < 1 || d > 31) return match;
      // 如果前面是 "版本" / "¥" / "$" 则保持数字，不转日期
      const before = full.slice(Math.max(0, offset - 4), offset);
      if (/[¥￥$]|版本/.test(before)) return match;
      // 两位日（如 12.19、6.18、11.11）或后面紧跟日期/事件语境词时，转为「X月X日」
      const after = full.slice(offset + match.length, offset + match.length + 8);
      const looksLikeEventDate =
        dStr.length === 2 ||
        /^\s*(?:考研|初试|复试|开学|大促|消费|节点|发布|答辩|截止|年终|元旦|双|前|后|日|号)/.test(after);
      return looksLikeEventDate ? `${m}月${d}日` : match;
    }
  );

  // 4. 识别 24 小时或 AM/PM 时间（如 06:15 AM -> 早上6点15分，23:10 PM -> 晚上23点10分）
  s = s.replace(/\b0?(\d{1,2}):(\d{2})\s*(AM|PM)?\b/gi, (_, hStr, minStr, mer) => {
    const h = Number(hStr);
    const min = Number(minStr);
    const prefix = mer
      ? mer.toUpperCase() === 'AM'
        ? h < 6
          ? '凌晨'
          : '早上'
        : h >= 18 || h < 12
          ? '晚上'
          : '下午'
      : '';
    return min === 0 ? `${prefix}${h}点` : `${prefix}${h}点${min}分`;
  });

  // 5. 识别倒计时简写 T-14 -> 倒计时14天
  s = s.replace(/\bT-(\d+)\b/gi, '倒计时$1天');

  // 6. 金额与周期单位（¥1680/年 -> 1680元每年，¥39/月 -> 39元每月，¥3 -> 3元）
  s = s.replace(/[¥￥]\s*(\d+(?:\.\d+)?)\s*\/\s*年/g, '$1元每年');
  s = s.replace(/[¥￥]\s*(\d+(?:\.\d+)?)\s*\/\s*月/g, '$1元每月');
  s = s.replace(/[¥￥]\s*(\d+(?:\.\d+)?)\s*\/\s*杯/g, '$1元每杯');
  s = s.replace(/[¥￥]\s*(\d+(?:\.\d+)?)/g, '$1元');

  // 7. 物理与时间英文单位转中文自然读法
  s = s.replace(/(\d+(?:\.\d+)?)\s*h\b/gi, '$1小时');
  s = s.replace(/(\d+(?:\.\d+)?)\s*s\b/gi, '$1秒');
  s = s.replace(/(\d+(?:\.\d+)?)\s*kg\b/gi, '$1公斤');
  s = s.replace(/(\d+(?:\.\d+)?)\s*g\b/gi, '$1克');
  s = s.replace(/(\d+(?:\.\d+)?)\s*ml\b/gi, '$1毫升');

  // 8. 域名点号读法优化（igaoda.cn -> igaoda点cn，避免吞音或乱停顿）
  s = s.replace(/([a-zA-Z0-9-]+)\.(cn|com|app|io|ai|org|net)\b/gi, '$1点$2');

  // 9. 排版连接符转为自然停顿，避免生读“乘号 / 竖线 / 右箭头”
  s = s.replace(/\s*(?:→|->|=>)\s*/g, '，变成');
  s = s.replace(/\s*[·•×|｜]\s*/g, '，');
  s = s.replace(/\s*\/\s*/g, '、');
  s = s.replace(/[「」『』【】]/g, '');
  s = s.replace(/\s+/g, ' ').trim();

  return s || '。';
}

async function synthesizeCueMp3(text, voiceName, outPath) {
  const spokenText = normalizeTextForTts(text);
  const rawPath = `${outPath}.raw.mp3`;
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const { audioStream } = tts.toStream(spokenText);
  await new Promise((resolve, reject) => {
    const chunks = [];
    audioStream.on('data', (c) => chunks.push(c));
    audioStream.on('end', () => {
      fs.writeFileSync(rawPath, Buffer.concat(chunks));
      resolve();
    });
    audioStream.on('error', reject);
  });

  // 裁剪 TTS 首尾多余空白静音，确保画面切换与人声开口毫秒级严丝合缝
  try {
    execFileSync(
      ffmpegPath,
      [
        '-y',
        '-i',
        rawPath,
        '-af',
        'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-42dB:stop_periods=-1:stop_duration=0.12:stop_threshold=-42dB',
        '-c:a',
        'libmp3lame',
        '-b:a',
        '64k',
        outPath,
      ],
      { stdio: 'ignore' }
    );
    fs.unlinkSync(rawPath);
  } catch {
    fs.renameSync(rawPath, outPath);
  }
}

function generateRhythmTrackWav(outPath, durationSec, bpm = 116) {
  const sampleRate = 44100;
  const totalSamples = Math.ceil(durationSec * sampleRate);
  const buffer = Buffer.alloc(44 + totalSamples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + totalSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(totalSamples * 2, 40);

  const beatSec = 60 / bpm;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const bt = t % beatSec;
    const beatIdx = Math.floor(t / beatSec);
    // 克制的现代极简脉冲低音 + 轻柔高音质感
    const kickEnv = Math.exp(-bt * 24);
    const kickFreq = 52 + 80 * Math.exp(-bt * 45);
    const kick = Math.sin(2 * Math.PI * kickFreq * bt) * kickEnv * 0.22;
    const pad = Math.sin(2 * Math.PI * (beatIdx % 8 < 4 ? 110 : 130.81) * t) * 0.045;
    const hat = beatIdx % 2 === 1 && bt < 0.03 ? (Math.random() * 2 - 1) * Math.exp(-bt * 120) * 0.04 : 0;
    const fadeOut = t > durationSec - 1.0 ? Math.max(0, (durationSec - t) / 1.0) : 1;
    const sample = Math.max(-1, Math.min(1, (kick + pad + hat) * fadeOut));
    buffer.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }
  fs.writeFileSync(outPath, buffer);
}

/**
 * 绘制统一世界观底景（网格 / 暖胶片宽银幕 / 顶部刊头与底部字幕条）
 */
function drawBackdrop(ctx, theme, brandName, sceneIdx, totalScenes, localT) {
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);

  if (theme.grid) {
    ctx.save();
    ctx.strokeStyle = theme.isDark ? 'rgba(255,255,255,0.035)' : 'rgba(17,19,24,0.045)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 90) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 柔和氛围顶光
  const grad = ctx.createRadialGradient(W / 2, 260, 40, W / 2, 420, 760);
  grad.addColorStop(0, theme.isDark ? 'rgba(255,255,255,0.055)' : 'rgba(17,19,24,0.03)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // 胶片微纪录模式增加上下黑边
  if (theme.letterbox) {
    ctx.fillStyle = '#090807';
    ctx.fillRect(0, 0, W, 110);
    ctx.fillRect(0, H - 110, W, 110);
  }

  // 顶部极简刊头
  const topY = theme.letterbox ? 170 : 120;
  ctx.font = '500 28px DynSans, "Microsoft YaHei", sans-serif';
  ctx.fillStyle = theme.textMuted;
  ctx.textAlign = 'left';
  ctx.fillText(brandName || 'FlowPilot', 84, topY);

  ctx.textAlign = 'right';
  ctx.fillText(`0${sceneIdx + 1} / 0${totalScenes}`, W - 84, topY);

  ctx.fillStyle = theme.border;
  ctx.fillRect(84, topY + 26, W - 168, 2);

  // 顶部极细进度条
  const progW = ((W - 168) * clamp01(localT)) / totalScenes + ((W - 168) * sceneIdx) / totalScenes;
  ctx.fillStyle = theme.accent;
  ctx.fillRect(84, topY + 26, progW, 3);
  ctx.textAlign = 'left';
}

function drawBottomCaption(ctx, theme, caption) {
  if (!caption) return;
  const y = theme.letterbox ? H - 175 : H - 160;
  ctx.save();
  ctx.font = '500 34px DynSans, "Microsoft YaHei", sans-serif';
  const lines = wrapText(ctx, caption, W - 180, 2);
  const boxH = lines.length * 48 + 32;
  drawRoundRect(ctx, 84, y - boxH + 14, W - 168, boxH, 16);
  ctx.fillStyle = theme.isDark ? 'rgba(255,255,255,0.07)' : 'rgba(17,19,24,0.06)';
  ctx.fill();
  ctx.fillStyle = theme.text;
  ctx.textAlign = 'center';
  lines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, y - boxH + 62 + idx * 48);
  });
  ctx.restore();
}

/**
 * 8 种可编程原子镜头模块 —— AI 导演自由挑选并编排任意顺序！
 */
function drawSceneModule(ctx, scene, theme, p, heroImg) {
  const type = scene.type || 'kinetic_flash';
  const ep = easeOutExpo(Math.min(1, p * 1.45));
  const slideY = (1 - ep) * 60;

  // 1. 高频快剪大字撞击（支持黑白反转闪切）
  if (type === 'kinetic_flash') {
    const words = Array.isArray(scene.words) && scene.words.length > 0
      ? scene.words
      : [scene.headline || '核心主张', scene.subline || '用事实说话'];
    const idx = Math.min(words.length - 1, Math.floor(p * words.length));
    const word = String(words[idx]);
    const localP = (p * words.length) % 1;
    const invert = idx % 2 === 1;

    if (invert) {
      ctx.fillStyle = theme.text;
      ctx.fillRect(0, 0, W, H);
    }
    const scale = 0.92 + 0.08 * easeOutExpo(localP * 2);
    ctx.save();
    ctx.translate(W / 2, H / 2 - 40);
    ctx.scale(scale, scale);
    ctx.fillStyle = invert ? theme.bg : theme.text;
    ctx.font = '700 108px DynBold, "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    const lines = wrapText(ctx, word, W - 140, 3);
    lines.forEach((line, i) => {
      ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * 135);
    });
    ctx.restore();

    if (scene.kicker) {
      ctx.font = '500 32px DynSans, "Microsoft YaHei", sans-serif';
      ctx.fillStyle = invert ? theme.bg : theme.accent;
      ctx.textAlign = 'center';
      ctx.fillText(scene.kicker, W / 2, 340);
    }
    return;
  }

  // 2. 文档红笔打假 / 批注印章镜（非常适合学术、公文、事实核验类主题）
  if (type === 'red_pen_proof') {
    const cardX = 84;
    const cardY = 330 + slideY;
    const cardW = W - 168;
    const cardH = 980;
    drawRoundRect(ctx, cardX, cardY, cardW, cardH, 24);
    ctx.fillStyle = theme.surface;
    ctx.fill();
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = theme.accent;
    ctx.font = '600 30px DynBold, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.kicker || '样本现场抽检', cardX + 56, cardY + 86);

    ctx.fillStyle = theme.text;
    ctx.font = '700 54px DynBold, "Microsoft YaHei", sans-serif';
    const hLines = wrapText(ctx, scene.headline || '', cardW - 112, 2);
    hLines.forEach((l, i) => ctx.fillText(l, cardX + 56, cardY + 170 + i * 74));

    const items = (scene.items || ['示例条目一', '示例条目二', '示例条目三']).slice(0, 3);
    items.forEach((item, i) => {
      const iy = cardY + 370 + i * 175;
      const itemP = easeOutCubic(clamp01((p - i * 0.14) * 2.5));
      ctx.save();
      ctx.globalAlpha = itemP;
      drawRoundRect(ctx, cardX + 52, iy, cardW - 104, 136, 16);
      ctx.fillStyle = theme.isDark ? 'rgba(255,255,255,0.04)' : '#F8F9FB';
      ctx.fill();
      // 红框动态圈出异常行
      if (i < 2 && p > 0.35 + i * 0.15) {
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.fillStyle = theme.text;
      ctx.font = '500 32px DynSans, "Microsoft YaHei", sans-serif';
      const ls = wrapText(ctx, item, cardW - 160, 2);
      ls.forEach((l, li) => ctx.fillText(l, cardX + 82, iy + 58 + li * 44));
      ctx.restore();
    });

    // 动态砸下红色批注印章（提前至人声前 28% 处落下，音画更紧凑同步）
    if (p > 0.28 && scene.stampText) {
      const sp = easeOutExpo((p - 0.28) * 4.2);
      ctx.save();
      ctx.translate(W - 280, cardY + 560);
      ctx.rotate(-0.18);
      const s = 1.6 - 0.6 * sp;
      ctx.scale(s, s);
      ctx.globalAlpha = sp;
      drawRoundRect(ctx, -180, -56, 360, 112, 14);
      ctx.fillStyle = theme.accentSoft;
      ctx.fill();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = theme.accent;
      ctx.font = '700 48px DynBold, "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(scene.stampText, 0, 18);
      ctx.restore();
    }
    return;
  }

  // 3. 上下双屏硬核对比镜（真 vs 假 / 传统 vs 产品）
  if (type === 'split_versus') {
    ctx.fillStyle = theme.accent;
    ctx.font = '600 32px DynBold, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.kicker || '对照实测', 84, 270);

    ctx.fillStyle = theme.text;
    ctx.font = '700 58px DynBold, "Microsoft YaHei", sans-serif';
    wrapText(ctx, scene.headline || '同一任务，两种结果', W - 168, 2).forEach((l, i) =>
      ctx.fillText(l, 84, 355 + i * 76)
    );

    const topBoxY = 510 + slideY;
    const boxH = 420;
    // 上屏：旧方案 / 问题态
    drawRoundRect(ctx, 84, topBoxY, W - 168, boxH, 24);
    ctx.fillStyle = theme.isDark ? 'rgba(255,255,255,0.05)' : '#EFECE6';
    ctx.fill();
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = theme.textMuted;
    ctx.font = '600 30px DynBold, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.leftLabel || '传统方式', 132, topBoxY + 76);
    ctx.fillStyle = theme.text;
    ctx.font = '600 42px DynBold, "Microsoft YaHei", sans-serif';
    wrapText(ctx, scene.leftText || '耗时、容易出错与返工', W - 264, 3).forEach((l, i) =>
      ctx.fillText(l, 132, topBoxY + 160 + i * 64)
    );

    // 下屏：产品破局态（延迟 0.25s 强力滑入）
    const p2 = easeOutExpo(clamp01((p - 0.22) * 2.2));
    const botBoxY = 980 + (1 - p2) * 80;
    ctx.save();
    ctx.globalAlpha = p2;
    drawRoundRect(ctx, 84, botBoxY, W - 168, boxH, 24);
    ctx.fillStyle = theme.text;
    ctx.fill();
    ctx.fillStyle = theme.accent;
    ctx.font = '700 30px DynBold, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.rightLabel || '产品方案', 132, botBoxY + 76);
    ctx.fillStyle = theme.bg;
    ctx.font = '700 44px DynBold, "Microsoft YaHei", sans-serif';
    wrapText(ctx, scene.rightText || '一步到位、结果可核查', W - 264, 3).forEach((l, i) =>
      ctx.fillText(l, 132, botBoxY + 160 + i * 66)
    );
    ctx.restore();
    return;
  }

  // 4. 巨型量化指标冲击 / 前后翻转镜（如 12小时 → 90秒）
  if (type === 'metric_boom') {
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.accent;
    ctx.font = '600 34px DynBold, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.kicker || '实测指标', W / 2, 420);

    if (scene.beforeMetric) {
      ctx.fillStyle = theme.textMuted;
      ctx.font = '600 72px DynBold, "Microsoft YaHei", sans-serif';
      ctx.fillText(scene.beforeMetric, W / 2, 570);
      // 动态划掉旧指标的斜线
      const strikeW = 360 * easeOutCubic(clamp01(p * 2.5));
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(W / 2 - strikeW / 2, 550);
      ctx.lineTo(W / 2 + strikeW / 2, 550);
      ctx.stroke();
    }

    const scale = 0.78 + 0.22 * ep;
    ctx.save();
    ctx.translate(W / 2, 860);
    ctx.scale(scale, scale);
    ctx.fillStyle = theme.text;
    ctx.font = '700 170px DynBold, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.metric || '90s', 0, 0);
    ctx.restore();

    ctx.fillStyle = theme.text;
    ctx.font = '700 52px DynBold, "Microsoft YaHei", sans-serif';
    wrapText(ctx, scene.headline || '', W - 160, 2).forEach((l, i) =>
      ctx.fillText(l, W / 2, 1050 + i * 74)
    );

    ctx.fillStyle = theme.textMuted;
    ctx.font = '400 34px DynSans, "Microsoft YaHei", sans-serif';
    wrapText(ctx, scene.subline || '', W - 180, 3).forEach((l, i) =>
      ctx.fillText(l, W / 2, 1230 + i * 52)
    );
    ctx.textAlign = 'left';
    return;
  }

  // 5. 时间切片微纪录镜（电影时间码 + 氛围声波 + 诗意大字）
  if (type === 'clock_scene') {
    const timeText = scene.clockText || '06:15 AM';
    ctx.fillStyle = theme.accent;
    ctx.font = '700 116px DynBold, "Microsoft YaHei", sans-serif';
    ctx.fillText(timeText, 84, 480 + slideY);

    ctx.fillStyle = theme.border;
    ctx.fillRect(84, 530, 140, 4);

    ctx.fillStyle = theme.text;
    ctx.font = '600 62px DynSerif, DynBold, "Microsoft YaHei", serif';
    wrapText(ctx, scene.headline || '', W - 168, 3).forEach((l, i) =>
      ctx.fillText(l, 84, 650 + slideY + i * 92)
    );

    ctx.fillStyle = theme.textMuted;
    ctx.font = '400 36px DynSans, "Microsoft YaHei", sans-serif';
    wrapText(ctx, scene.subline || '', W - 168, 3).forEach((l, i) =>
      ctx.fillText(l, 84, 980 + i * 56)
    );

    // 底部细腻动态声音波形条（强化微纪录/ASMR 沉浸氛围）
    const bars = 28;
    const startX = 84;
    const baseY = 1360;
    const barW = (W - 168) / bars - 10;
    for (let i = 0; i < bars; i++) {
      const wave = 24 + Math.abs(Math.sin(p * 12 + i * 0.65)) * 110;
      drawRoundRect(ctx, startX + i * (barW + 10), baseY - wave / 2, barW, wave, 6);
      ctx.fillStyle = i % 3 === 0 ? theme.accent : theme.border;
      ctx.fill();
    }
    return;
  }

  // 6. 数据解剖动态柱状图镜（实时生长条形图，极适合账单/效率/调研解剖）
  if (type === 'bar_chart_autopsy') {
    ctx.fillStyle = theme.accent;
    ctx.font = '600 32px DynBold, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.kicker || '数据解剖', 84, 290);

    ctx.fillStyle = theme.text;
    ctx.font = '700 58px DynBold, "Microsoft YaHei", sans-serif';
    wrapText(ctx, scene.headline || '', W - 168, 2).forEach((l, i) =>
      ctx.fillText(l, 84, 380 + i * 76)
    );

    const bars = (scene.bars || [
      { label: '隐形支出项 A', value: 78, display: '31%' },
      { label: '高频损耗项 B', value: 52, display: '18%' },
      { label: '零散支出项 C', value: 36, display: '11%' },
    ]).slice(0, 4);

    bars.forEach((b, i) => {
      const by = 600 + i * 210;
      const bp = easeOutExpo(clamp01((p - i * 0.12) * 2.2));
      ctx.fillStyle = theme.text;
      ctx.font = '500 34px DynSans, "Microsoft YaHei", sans-serif';
      ctx.fillText(b.label, 84, by);

      ctx.textAlign = 'right';
      ctx.fillStyle = i === 0 ? theme.accent : theme.textMuted;
      ctx.font = '700 38px DynBold, "Microsoft YaHei", sans-serif';
      ctx.fillText(b.display || `${b.value}%`, W - 84, by);
      ctx.textAlign = 'left';

      // 底槽
      drawRoundRect(ctx, 84, by + 28, W - 168, 48, 12);
      ctx.fillStyle = theme.surface;
      ctx.fill();

      // 动态生长数据条
      const pct = Math.max(0.08, Math.min(1, Number(b.value || 50) / 100));
      drawRoundRect(ctx, 84, by + 28, (W - 168) * pct * bp, 48, 12);
      ctx.fillStyle = i === 0 ? theme.accent : theme.textMuted;
      ctx.fill();
    });
    return;
  }

  // 7. 逐条拆解与核验打钩卡片镜（或嵌入产品图）
  if (type === 'checklist_cards' || type === 'spotlight_hero') {
    ctx.fillStyle = theme.accent;
    ctx.font = '600 32px DynBold, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.kicker || '核心能力', 84, 280);

    ctx.fillStyle = theme.text;
    ctx.font = '700 60px DynBold, "Microsoft YaHei", sans-serif';
    wrapText(ctx, scene.headline || '', W - 168, 2).forEach((l, i) =>
      ctx.fillText(l, 84, 370 + i * 78)
    );

    let cursorY = 540;
    if (type === 'spotlight_hero' && heroImg) {
      const boxH = 480;
      ctx.save();
      drawRoundRect(ctx, 84, cursorY, W - 168, boxH, 24);
      ctx.clip();
      const s = 1 + 0.05 * p;
      const iw = W - 168;
      ctx.translate(W / 2, cursorY + boxH / 2);
      ctx.scale(s, s);
      ctx.drawImage(heroImg, -iw / 2, -boxH / 2, iw, boxH);
      ctx.restore();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      drawRoundRect(ctx, 84, cursorY, W - 168, boxH, 24);
      ctx.stroke();
      cursorY += boxH + 44;
    }

    const items = (scene.items || [scene.subline || '过程清晰可控']).slice(0, 3);
    items.forEach((txt, i) => {
      const cp = easeOutCubic(clamp01((p - i * 0.16) * 2.4));
      const iy = cursorY + i * 195;
      ctx.save();
      ctx.globalAlpha = cp;
      drawRoundRect(ctx, 84, iy + (1 - cp) * 30, W - 168, 160, 20);
      ctx.fillStyle = theme.surface;
      ctx.fill();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      // 序号圆章
      drawRoundRect(ctx, 120, iy + (1 - cp) * 30 + 48, 64, 64, 32);
      ctx.fillStyle = theme.accentSoft;
      ctx.fill();
      ctx.fillStyle = theme.accent;
      ctx.font = '700 30px DynBold, "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`0${i + 1}`, 152, iy + (1 - cp) * 30 + 91);
      ctx.textAlign = 'left';

      ctx.fillStyle = theme.text;
      ctx.font = '500 34px DynSans, "Microsoft YaHei", sans-serif';
      wrapText(ctx, txt, W - 320, 2).forEach((l, li) =>
        ctx.fillText(l, 212, iy + (1 - cp) * 30 + 72 + li * 48)
      );
      ctx.restore();
    });
    return;
  }

  // 8. 品牌克制落版镜
  ctx.textAlign = 'center';
  ctx.fillStyle = theme.text;
  ctx.font = '700 72px DynSerif, DynBold, "Microsoft YaHei", serif';
  wrapText(ctx, scene.headline || '以事实赢得信赖', W - 180, 2).forEach((l, i) =>
    ctx.fillText(l, W / 2, 760 + slideY + i * 100)
  );

  if (scene.subline) {
    ctx.fillStyle = theme.textMuted;
    ctx.font = '400 36px DynSans, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.subline, W / 2, 990 + slideY);
  }

  if (scene.ctaText) {
    const pillW = Math.min(W - 180, Math.max(420, scene.ctaText.length * 42 + 120));
    drawRoundRect(ctx, (W - pillW) / 2, 1110 + slideY, pillW, 96, 48);
    ctx.fillStyle = theme.text;
    ctx.fill();
    ctx.fillStyle = theme.bg;
    ctx.font = '600 36px DynBold, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.ctaText, W / 2, 1171 + slideY);
  }
  ctx.textAlign = 'left';
}

/**
 * 渲染完全由 AI 导演动态编排的 1080×1920 MP4 短片（零外部视频 API 费用，每一支都独一无二！）
 */
export async function renderDynamicDirectorVideo({
  productName = 'FlowPilot',
  plan,
  images = [],
  voiceStyle = 'male',
}) {
  ensureFonts();

  const baseTheme = VISUAL_THEMES[plan?.visualTheme] || VISUAL_THEMES.swiss_editorial;
  const theme = {
    ...baseTheme,
    ...(plan?.accentOverride ? { accent: plan.accentOverride } : {}),
  };
  const scenes = Array.isArray(plan?.scenes) && plan.scenes.length >= 2 ? plan.scenes.slice(0, 7) : [];
  if (scenes.length === 0) {
    throw new Error('动态视频剧本缺少 scenes 分镜列表');
  }

  const jobId = `dyn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const workDir = path.join(TEMP_DIR, jobId);
  fs.mkdirSync(workDir, { recursive: true });

  const voiceName = voiceStyle === 'female' ? 'zh-CN-XiaoxiaoNeural' : 'zh-CN-YunxiNeural';

  // 1. 为每个动态镜头合成去静音配音，并精确同步画面时长（前 80ms 呼吸 + 人声 + 后 140ms 气口）
  const LEAD_IN_SEC = 0.08;
  const TRAIL_OUT_SEC = 0.14;
  const cueFiles = [];
  const durations = [];
  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    const cueText = String(sc.voiceover || sc.headline || '').trim();
    const mp3Path = path.join(workDir, `cue_${i}.mp3`);
    if (cueText) {
      try {
        await synthesizeCueMp3(cueText, voiceName, mp3Path);
        const voiceDur = getAudioDurationSec(mp3Path);
        const dur = Math.max(1.8, voiceDur + LEAD_IN_SEC + TRAIL_OUT_SEC);
        cueFiles.push({ idx: i, mp3Path });
        durations.push(dur);
      } catch {
        durations.push(2.6);
      }
    } else {
      durations.push(2.4);
    }
  }

  // 计算每镜起止时间轴
  const timeline = [];
  let acc = 0;
  for (let i = 0; i < scenes.length; i++) {
    timeline.push({ start: acc, end: acc + durations[i], dur: durations[i], scene: scenes[i] });
    acc += durations[i];
  }
  const totalDuration = acc;
  const totalFrames = Math.ceil(totalDuration * FPS);

  // 2. 加载首张可用产品实景图（如有）
  let heroImg = null;
  if (images?.[0]) {
    try {
      heroImg = await loadImage(images[0]);
    } catch {
      heroImg = null;
    }
  }

  // 3. 合成匹配当前主题 BPM 的极简氛围音轨 + 混音旁白
  const bgmPath = path.join(workDir, 'bgm.wav');
  generateRhythmTrackWav(bgmPath, totalDuration, plan?.bpm || theme.bpm || 116);

  const mixedAudioPath = path.join(workDir, 'mixed.aac');
  const ffmpegInputs = ['-i', bgmPath];
  const filterParts = ['[0:a]volume=0.55[bgm]'];
  const mixLabels = ['[bgm]'];
  cueFiles.forEach((cf, k) => {
    ffmpegInputs.push('-i', cf.mp3Path);
    const delayMs = Math.round((timeline[cf.idx].start + LEAD_IN_SEC) * 1000);
    filterParts.push(`[${k + 1}:a]adelay=${delayMs}|${delayMs},volume=1.35[v${k}]`);
    mixLabels.push(`[v${k}]`);
  });
  filterParts.push(`${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:normalize=0[aout]`);

  execFileSync(
    ffmpegPath,
    ['-y', ...ffmpegInputs, '-filter_complex', filterParts.join(';'), '-map', '[aout]', '-c:a', 'aac', '-b:a', '128k', mixedAudioPath],
    { stdio: 'ignore' }
  );

  // 4. 逐帧通过 Canvas 渲染原始 RGBA 管道直推 FFmpeg 压制 H.264 1080×1920 MP4
  const safeName = (productName || 'flowpilot').replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]/g, '').slice(0, 18) || 'flowpilot';
  const fileName = `${safeName}_${plan?.visualTheme || 'dynamic'}_${Date.now()}.mp4`;
  const outMp4Path = path.join(GENERATED_VIDEOS_DIR, fileName);

  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  const ff = spawn(
    ffmpegPath,
    [
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      `${W}x${H}`,
      '-r',
      String(FPS),
      '-i',
      'pipe:0',
      '-i',
      mixedAudioPath,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'copy',
      '-movflags',
      '+faststart',
      outMp4Path,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );

  let ffErr = '';
  ff.stderr.on('data', (d) => {
    ffErr += d.toString().slice(-400);
  });

  for (let f = 0; f < totalFrames; f++) {
    const t = f / FPS;
    let curIdx = timeline.length - 1;
    for (let i = 0; i < timeline.length; i++) {
      if (t >= timeline[i].start && t < timeline[i].end) {
        curIdx = i;
        break;
      }
    }
    const item = timeline[curIdx];
    const localP = clamp01((t - item.start) / item.dur);

    ctx.clearRect(0, 0, W, H);
    drawBackdrop(ctx, theme, productName, curIdx, timeline.length, localP);

    // 镜头进场 0.14s 丝滑微淡入，消除切镜时的生硬感并与人声开口同步
    const sceneTime = t - item.start;
    const fadeInAlpha = clamp01(sceneTime / 0.14);
    ctx.save();
    ctx.globalAlpha = fadeInAlpha;
    drawSceneModule(ctx, item.scene, theme, localP, heroImg);
    if (item.scene.type !== 'kinetic_flash') {
      drawBottomCaption(ctx, theme, item.scene.caption || item.scene.voiceover);
    }
    ctx.restore();

    const rawRgba = canvas.data();
    const ok = ff.stdin.write(rawRgba);
    if (!ok) {
      await new Promise((resolve) => ff.stdin.once('drain', resolve));
    }
  }

  ff.stdin.end();
  await new Promise((resolve, reject) => {
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg 合成失败 (${code}): ${ffErr}`));
    });
  });

  // 清理本次临时目录
  try {
    fs.rmSync(workDir, { recursive: true, force: true });
  } catch {
    // ignore
  }

  const stat = fs.statSync(outMp4Path);
  return {
    videoUrl: `/generated_videos/${fileName}`,
    fileName,
    durationSec: Number(totalDuration.toFixed(1)),
    fileSizeMb: Number((stat.size / (1024 * 1024)).toFixed(2)),
    visualTheme: plan?.visualTheme || 'swiss_editorial',
    visualThemeName: theme.name,
    directorConcept: plan?.directorConcept || '',
  };
}
