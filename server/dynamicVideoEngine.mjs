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
    ['C:\\Windows\\Fonts\\msyhl.ttc', 'EditLight'],
    ['C:\\Windows\\Fonts\\msyh.ttc', 'EditSans'],
    ['C:\\Windows\\Fonts\\msyhbd.ttc', 'EditMedium'],
    ['C:\\Windows\\Fonts\\simsun.ttc', 'EditSerif'],
    ['C:\\Windows\\Fonts\\STSONG.TTF', 'EditSerif'],
    ['/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc', 'EditSerif'],
    ['/usr/share/fonts/opentype/noto/NotoSansCJK-Light.ttc', 'EditLight'],
    ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', 'EditSans'],
    ['/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc', 'EditMedium'],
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
 * 5 套极致克制的深色系电影级视觉世界观（手机竖屏沉浸感拉满，拒绝刺眼纯白与廉价粗重盒子）
 */
export const VISUAL_THEMES = {
  swiss_editorial: {
    name: '深炭墨编辑部',
    bgTop: '#15171C',
    bgBottom: '#0B0C0F',
    glow: 'rgba(255, 255, 255, 0.045)',
    surface: '#1A1D24',
    text: '#F3F4F6',
    textSecondary: '#B6BCC8',
    textMuted: '#727988',
    accent: '#E0644B', // 暗底上的克制朱砂红，用于 2px 校对细线与关键标示
    accentSoft: 'rgba(224, 100, 75, 0.14)',
    border: 'rgba(255, 255, 255, 0.1)',
    isDark: true,
    bpm: 92,
  },
  kinetic_bw: {
    name: '极夜黑灰杂志快切',
    bgTop: '#0E0F12',
    bgBottom: '#060708',
    glow: 'rgba(255, 255, 255, 0.05)',
    surface: '#1A1C22',
    text: '#FAFAFA',
    textSecondary: '#B4B8C4',
    textMuted: '#6E7382',
    accent: '#E5E7EB',
    accentSoft: 'rgba(255, 255, 255, 0.08)',
    border: 'rgba(255, 255, 255, 0.1)',
    isDark: true,
    bpm: 118,
  },
  warm_documentary: {
    name: '深胡桃胶片微纪录',
    bgTop: '#1B1612',
    bgBottom: '#0F0C0A',
    glow: 'rgba(212, 163, 115, 0.065)',
    surface: '#241D18',
    text: '#F5EFE6',
    textSecondary: '#C2B6A8',
    textMuted: '#82776B',
    accent: '#D4A373',
    accentSoft: 'rgba(212, 163, 115, 0.14)',
    border: 'rgba(245, 239, 230, 0.11)',
    isDark: true,
    letterbox: true,
    bpm: 84,
  },
  data_terminal: {
    name: '极夜冷灰数据室',
    bgTop: '#10141B',
    bgBottom: '#080A0E',
    glow: 'rgba(125, 211, 168, 0.05)',
    surface: '#161B24',
    text: '#F0F4F8',
    textSecondary: '#B0BAC8',
    textMuted: '#697485',
    accent: '#7DD3A8',
    accentSoft: 'rgba(125, 211, 168, 0.12)',
    border: 'rgba(255, 255, 255, 0.1)',
    isDark: true,
    bpm: 96,
  },
  obsidian_keynote: {
    name: '静谧曜石发布厅',
    bgTop: '#101116',
    bgBottom: '#07080A',
    glow: 'rgba(212, 180, 124, 0.06)',
    surface: '#161820',
    text: '#F5F6F8',
    textSecondary: '#B4B9C5',
    textMuted: '#6D7280',
    accent: '#D4B47C',
    accentSoft: 'rgba(212, 180, 124, 0.12)',
    border: 'rgba(255, 255, 255, 0.09)',
    isDark: true,
    bpm: 90,
  },
};

const W = 1080;
const H = 1920;
const FPS = 30;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOutQuart = (t) => 1 - Math.pow(1 - clamp01(t), 4);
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

const NO_LINE_START_PUNCT = new Set(['，', '。', '！', '？', '、', '；', '：', '）', '」', '』', '》', ',', '.', '!', '?', ';', ':']);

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
      // 中文排版避行首标点：遇到行首禁则标点时附带到当前行末尾
      if (NO_LINE_START_PUNCT.has(ch)) {
        lines.push(next);
        cur = '';
      } else {
        lines.push(cur);
        cur = ch;
      }
      if (lines.length >= maxLines) break;
    } else {
      cur = next;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);

  // 防单字孤行：若最后一行只有 1 个字且前一行足够长，把前一行最后 1 个字借到最后一行
  if (lines.length >= 2) {
    const last = lines[lines.length - 1];
    const prev = lines[lines.length - 2];
    if (last.length === 1 && prev.length >= 6) {
      lines[lines.length - 2] = prev.slice(0, -1);
      lines[lines.length - 1] = prev.slice(-1) + last;
    }
  }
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
  if (!m) return 2.6;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

/**
 * 智能口播文本语义标准化（画布保持极简视觉符号，送入 TTS 前自动转为人类自然读法）
 */
export function normalizeTextForTts(rawText) {
  let s = String(rawText || '').trim();
  if (!s) return '。';

  s = s.replace(/https?:\/\//gi, '');
  s = s.replace(/(\d),(\d{3})(?!\d)/g, '$1$2');

  // 识别「月.日」日期格式（如 12.19 -> 12月19日），排除版本号(v1.0)、小数单位(2.5h/42.5%)、价格(¥39.9)
  s = s.replace(
    /(?<![vV\d.])(1[0-2]|0?[1-9])\.([0-3]?\d)(?!\d|\s*(?:%|％|倍|元|块|万|亿|秒|s|h|小时|分钟|分|克|g|kg|MB|GB|px|年|天))/gi,
    (match, mStr, dStr, offset, full) => {
      const m = Number(mStr);
      const d = Number(dStr);
      if (m < 1 || m > 12 || d < 1 || d > 31) return match;
      const before = full.slice(Math.max(0, offset - 4), offset);
      if (/[¥￥$]|版本/.test(before)) return match;
      const after = full.slice(offset + match.length, offset + match.length + 8);
      const looksLikeEventDate =
        dStr.length === 2 ||
        /^\s*(?:考研|初试|复试|开学|大促|消费|节点|发布|答辩|截止|年终|元旦|双|前|后|日|号)/.test(after);
      return looksLikeEventDate ? `${m}月${d}日` : match;
    }
  );

  // 时间格式 06:15 AM -> 早上6点15分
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

  s = s.replace(/\bT-(\d+)\b/gi, '倒计时$1天');
  s = s.replace(/[¥￥]\s*(\d+(?:\.\d+)?)\s*\/\s*年/g, '$1元每年');
  s = s.replace(/[¥￥]\s*(\d+(?:\.\d+)?)\s*\/\s*月/g, '$1元每月');
  s = s.replace(/[¥￥]\s*(\d+(?:\.\d+)?)\s*\/\s*杯/g, '$1元每杯');
  s = s.replace(/[¥￥]\s*(\d+(?:\.\d+)?)/g, '$1元');

  s = s.replace(/(\d+(?:\.\d+)?)\s*h\b/gi, '$1小时');
  s = s.replace(/(\d+(?:\.\d+)?)\s*s\b/gi, '$1秒');
  s = s.replace(/(\d+(?:\.\d+)?)\s*kg\b/gi, '$1公斤');
  s = s.replace(/(\d+(?:\.\d+)?)\s*g\b/gi, '$1克');
  s = s.replace(/(\d+(?:\.\d+)?)\s*ml\b/gi, '$1毫升');

  s = s.replace(/([a-zA-Z0-9-]+)\.(cn|com|app|io|ai|org|net)\b/gi, '$1点$2');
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

/**
 * 极简治愈氛围电钢/和弦铺底（彻底告别机械电子鼓点，克制安静、衬托人声）
 */
function generateAmbientPadWav(outPath, durationSec) {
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

  // 柔和的四小节现代极简和弦进行：Cmaj9 -> Am7 -> Fmaj7 -> G6（温暖呼吸感，零刺耳电子音）
  const chords = [
    [130.81, 196.0, 246.94, 293.66],
    [110.0, 164.81, 196.0, 261.63],
    [174.61, 220.0, 261.63, 329.63],
    [196.0, 246.94, 293.66, 329.63],
  ];
  const barSec = 3.2;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const barIdx = Math.floor(t / barSec) % chords.length;
    const barT = t % barSec;
    const notes = chords[barIdx];

    // 每小节柔和呼吸包络（平滑起音与余韵）
    const attack = Math.min(1, barT / 0.45);
    const decay = Math.exp(-barT * 0.42);
    const env = attack * decay;

    let sum = 0;
    for (let n = 0; n < notes.length; n++) {
      const f = notes[n];
      sum += Math.sin(2 * Math.PI * f * t) * 0.65 + Math.sin(2 * Math.PI * f * 2 * t) * 0.12;
    }

    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = t > durationSec - 1.2 ? Math.max(0, (durationSec - t) / 1.2) : 1;
    const sample = Math.max(-1, Math.min(1, (sum / notes.length) * env * 0.14 * fadeIn * fadeOut));
    buffer.writeInt16LE(Math.round(sample * 32767), 44 + i * 2);
  }
  fs.writeFileSync(outPath, buffer);
}

/**
 * 极简高级深色电影底景（柔和影棚顶光渐变 + 1px 极细呼吸进度线，零刺眼纯白）
 */
function drawBackdrop(ctx, theme, brandName, sceneIdx, totalScenes, localT) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, theme.bgTop);
  grad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // 电影影棚级柔和中心微光，让深色背景有空间深度而非死黑一块
  const rad = ctx.createRadialGradient(W / 2, H * 0.34, 40, W / 2, H * 0.38, 860);
  rad.addColorStop(0, theme.glow || 'rgba(255, 255, 255, 0.045)');
  rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, W, H);

  if (theme.letterbox) {
    ctx.fillStyle = '#060504';
    ctx.fillRect(0, 0, W, 92);
    ctx.fillRect(0, H - 92, W, 92);
  }

  const padX = 96;
  const topY = theme.letterbox ? 156 : 124;

  // 极克制页眉（24px 轻字重，绝不抢戏）
  ctx.font = '400 24px EditSans, "Microsoft YaHei", sans-serif';
  ctx.fillStyle = theme.textMuted;
  ctx.textAlign = 'left';
  ctx.fillText(brandName || 'FlowPilot', padX, topY);

  ctx.textAlign = 'right';
  ctx.fillText(`0${sceneIdx + 1} / 0${totalScenes}`, W - padX, topY);
  ctx.textAlign = 'left';

  // 1px 极细底线 + 柔和进度丝线
  const lineW = W - padX * 2;
  ctx.fillStyle = theme.border;
  ctx.fillRect(padX, topY + 26, lineW, 1.5);

  const totalProg = (sceneIdx + clamp01(localT)) / totalScenes;
  ctx.fillStyle = theme.text;
  ctx.fillRect(padX, topY + 25.5, lineW * totalProg, 2);
}

/**
 * 电影级极简无框字幕（取消笨重大灰盒子，纯文字克制排布在底部留白中）
 */
function drawMinimalCaption(ctx, theme, caption) {
  if (!caption) return;
  const bottomY = theme.letterbox ? H - 150 : H - 140;
  ctx.save();
  ctx.font = '400 30px EditSans, "Microsoft YaHei", sans-serif';
  ctx.fillStyle = theme.textSecondary;
  ctx.textAlign = 'center';
  const lines = wrapText(ctx, caption, W - 220, 2);
  lines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, bottomY - (lines.length - 1 - idx) * 44);
  });
  ctx.restore();
}

/**
 * 8 种极致简约的高级原子镜头模块（大留白 · 细线条 · 衬线与清瘦无衬线双轨排版）
 */
function drawSceneModule(ctx, scene, theme, p, heroImg) {
  const type = scene.type || 'kinetic_flash';
  const padX = 96;
  const contentW = W - padX * 2;
  const ep = easeOutQuart(Math.min(1, p * 1.6));
  const driftY = (1 - ep) * 22; // 极轻盈的 22px 丝滑上浮，拒绝生硬跳动

  // 1. 极简杂志黑白快切（大留白衬线主字，克制利落）
  if (type === 'kinetic_flash') {
    const words = Array.isArray(scene.words) && scene.words.length > 0
      ? scene.words
      : [scene.headline || '以事实说话'];
    const idx = Math.min(words.length - 1, Math.floor(p * words.length));
    const word = String(words[idx]);
    const localP = (p * words.length) % 1;
    const invert = idx % 2 === 1;

    // 深色系交替质感切镜（深炭底 ↔ 高级铅灰底，绝不闪出刺眼纯白屏）
    if (invert) {
      ctx.fillStyle = theme.surface;
      ctx.fillRect(0, 0, W, H);
    }

    const alpha = clamp01(localP * 4.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = invert ? theme.accent : theme.text;
    ctx.font = '400 92px EditSerif, "SimSun", Georgia, serif';
    ctx.textAlign = 'center';
    const lines = wrapText(ctx, word, W - 180, 3);
    lines.forEach((line, i) => {
      ctx.fillText(line, W / 2, H / 2 - 20 + (i - (lines.length - 1) / 2) * 124);
    });

    if (scene.kicker) {
      ctx.font = '400 24px EditSans, "Microsoft YaHei", sans-serif';
      ctx.fillStyle = theme.textMuted;
      ctx.fillText(scene.kicker, W / 2, 340);
    }
    ctx.restore();
    ctx.textAlign = 'left';
    return;
  }

  // 2. 极简编辑校对页（取消笨重大框和歪印章！改为纯纸面 3 条文献 + 优雅 2px 朱砂红批注删除线）
  if (type === 'red_pen_proof') {
    const baseY = 360 + driftY;

    ctx.fillStyle = theme.textMuted;
    ctx.font = '400 26px EditSans, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.kicker || '样本抽检', padX, baseY);

    ctx.fillStyle = theme.text;
    ctx.font = '400 62px EditSerif, "SimSun", Georgia, serif';
    const hLines = wrapText(ctx, scene.headline || '', contentW, 2);
    hLines.forEach((l, i) => ctx.fillText(l, padX, baseY + 96 + i * 86));

    // 极细分割线
    const listTop = baseY + 96 + hLines.length * 86 + 44;
    ctx.fillStyle = theme.border;
    ctx.fillRect(padX, listTop, contentW, 1);

    const items = (scene.items || ['样本条目一', '样本条目二', '样本条目三']).slice(0, 3);
    items.forEach((item, i) => {
      const iy = listTop + 78 + i * 190;
      const itemP = easeOutCubic(clamp01((p - i * 0.1) * 2.6));
      const isFlagged = i < 2;

      ctx.save();
      ctx.globalAlpha = itemP;

      // 序号
      ctx.fillStyle = isFlagged && p > 0.25 ? theme.accent : theme.textMuted;
      ctx.font = '400 24px EditSans, "Microsoft YaHei", sans-serif';
      ctx.fillText(`0${i + 1}`, padX, iy);

      // 条目正文（干净无盒子！）
      ctx.fillStyle = isFlagged && p > 0.28 ? theme.textMuted : theme.text;
      ctx.font = '400 32px EditSans, "Microsoft YaHei", sans-serif';
      const ls = wrapText(ctx, item, contentW - 80, 2);
      ls.forEach((l, li) => ctx.fillText(l, padX + 58, iy + li * 48));

      // 2px 优雅校对红线划过问题条目 + 右下角克制批注
      if (isFlagged && p > 0.26 + i * 0.1) {
        const strikeP = easeOutQuart((p - (0.26 + i * 0.1)) * 3.0);
        const lineLen = Math.min(contentW - 80, ctx.measureText(ls[0] || '').width + 12) * strikeP;
        ctx.fillStyle = theme.accent;
        ctx.fillRect(padX + 56, iy - 12, lineLen, 2.5);

        if (strikeP > 0.6 && scene.stampText) {
          ctx.font = '400 22px EditSans, "Microsoft YaHei", sans-serif';
          ctx.fillStyle = theme.accent;
          ctx.fillText(`× ${scene.stampText}`, padX + 58, iy + ls.length * 48 + 8);
        }
      }

      // 底部 1px 极细分隔线
      ctx.fillStyle = theme.border;
      ctx.fillRect(padX, iy + 132, contentW, 1);
      ctx.restore();
    });
    return;
  }

  // 3. 极简中线双栏对照（彻底去掉厚重填色大黑盒，用 1px 细线与字重对比拉出高级感！）
  if (type === 'split_versus') {
    const baseY = 340 + driftY;
    ctx.fillStyle = theme.textMuted;
    ctx.font = '400 26px EditSans, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.kicker || '对照实测', padX, baseY);

    ctx.fillStyle = theme.text;
    ctx.font = '400 60px EditSerif, "SimSun", Georgia, serif';
    wrapText(ctx, scene.headline || '', contentW, 2).forEach((l, i) =>
      ctx.fillText(l, padX, baseY + 94 + i * 84)
    );

    // 上半区：克制灰调旧方式
    const y1 = 680 + driftY;
    ctx.fillStyle = theme.textMuted;
    ctx.font = '400 24px EditSans, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.leftLabel || '传统方式', padX, y1);

    ctx.fillStyle = theme.textSecondary;
    ctx.font = '400 40px EditLight, EditSans, "Microsoft YaHei", sans-serif';
    wrapText(ctx, scene.leftText || '', contentW, 3).forEach((l, i) =>
      ctx.fillText(l, padX, y1 + 74 + i * 62)
    );

    // 中央 1px 精致分割线（由左向右丝滑展开）
    const divY = 1000;
    ctx.fillStyle = theme.border;
    ctx.fillRect(padX, divY, contentW * easeOutQuart(clamp01(p * 2.2)), 1.5);

    // 下半区：产品破局方案（墨黑大字 + 左侧 3px 细竖线强调）
    const p2 = easeOutQuart(clamp01((p - 0.16) * 2.4));
    const y2 = 1090 + (1 - p2) * 24;
    ctx.save();
    ctx.globalAlpha = p2;
    ctx.fillStyle = theme.accent;
    ctx.fillRect(padX, y2 - 26, 3, 210);

    ctx.fillStyle = theme.accent;
    ctx.font = '500 24px EditSans, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.rightLabel || '产品方案', padX + 36, y2);

    ctx.fillStyle = theme.text;
    ctx.font = '400 48px EditSerif, "SimSun", Georgia, serif';
    wrapText(ctx, scene.rightText || '', contentW - 40, 3).forEach((l, i) =>
      ctx.fillText(l, padX + 36, y2 + 80 + i * 70)
    );
    ctx.restore();
    return;
  }

  // 4. Apple 级极简数字呼吸页（70% 纯净留白 + 清瘦超大核心数字）
  if (type === 'metric_boom') {
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.textMuted;
    ctx.font = '400 26px EditSans, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.kicker || '实测数据', W / 2, 470 + driftY);

    if (scene.beforeMetric) {
      ctx.fillStyle = theme.textMuted;
      ctx.font = '400 44px EditLight, EditSans, "Microsoft YaHei", sans-serif';
      ctx.fillText(scene.beforeMetric, W / 2, 580 + driftY);
      const sw = Math.min(340, ctx.measureText(scene.beforeMetric).width + 24) * easeOutCubic(clamp01(p * 2.4));
      ctx.fillStyle = theme.accent;
      ctx.fillRect(W / 2 - sw / 2, 565 + driftY, sw, 2.5);
    }

    ctx.fillStyle = theme.text;
    ctx.font = '400 156px EditSerif, "SimSun", Georgia, serif';
    ctx.fillText(scene.metric || '100%', W / 2, 850 + driftY);

    ctx.fillStyle = theme.border;
    ctx.fillRect(W / 2 - 44, 930, 88, 1.5);

    ctx.fillStyle = theme.text;
    ctx.font = '400 46px EditSerif, "SimSun", Georgia, serif';
    wrapText(ctx, scene.headline || '', W - 200, 2).forEach((l, i) =>
      ctx.fillText(l, W / 2, 1030 + driftY + i * 68)
    );

    if (scene.subline) {
      ctx.fillStyle = theme.textMuted;
      ctx.font = '400 28px EditSans, "Microsoft YaHei", sans-serif';
      wrapText(ctx, scene.subline, W - 220, 2).forEach((l, i) =>
        ctx.fillText(l, W / 2, 1200 + i * 44)
      );
    }
    ctx.textAlign = 'left';
    return;
  }

  // 5. 极简胶片时间切片（清瘦大时间码 + 单细线声波 + 诗意衬线）
  if (type === 'clock_scene') {
    ctx.fillStyle = theme.accent;
    ctx.font = '400 96px EditLight, EditSans, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.clockText || '06:15 AM', padX, 520 + driftY);

    ctx.fillStyle = theme.border;
    ctx.fillRect(padX, 575, 96, 1.5);

    ctx.fillStyle = theme.text;
    ctx.font = '400 58px EditSerif, "SimSun", Georgia, serif';
    wrapText(ctx, scene.headline || '', contentW, 3).forEach((l, i) =>
      ctx.fillText(l, padX, 685 + driftY + i * 86)
    );

    if (scene.subline) {
      ctx.fillStyle = theme.textMuted;
      ctx.font = '400 32px EditSans, "Microsoft YaHei", sans-serif';
      wrapText(ctx, scene.subline, contentW, 2).forEach((l, i) =>
        ctx.fillText(l, padX, 980 + i * 50)
      );
    }

    // 极克制单细线平滑声波
    ctx.save();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= contentW; x += 6) {
      const norm = x / contentW;
      const env = Math.sin(norm * Math.PI);
      const y = 1320 + Math.sin(norm * 22 + p * 8) * 32 * env;
      if (x === 0) ctx.moveTo(padX + x, y);
      else ctx.lineTo(padX + x, y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 6. 瑞士金融杂志极细条形图（仅 8px 优雅细条，告别笨重游戏进度条）
  if (type === 'bar_chart_autopsy') {
    const baseY = 360 + driftY;
    ctx.fillStyle = theme.textMuted;
    ctx.font = '400 26px EditSans, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.kicker || '数据解剖', padX, baseY);

    ctx.fillStyle = theme.text;
    ctx.font = '400 58px EditSerif, "SimSun", Georgia, serif';
    wrapText(ctx, scene.headline || '', contentW, 2).forEach((l, i) =>
      ctx.fillText(l, padX, baseY + 92 + i * 82)
    );

    const bars = (scene.bars || [
      { label: '核心损耗 A', value: 78, display: '31%' },
      { label: '高频损耗 B', value: 52, display: '18%' },
      { label: '零散损耗 C', value: 36, display: '11%' },
    ]).slice(0, 4);

    bars.forEach((b, i) => {
      const by = 720 + i * 195;
      const bp = easeOutQuart(clamp01((p - i * 0.1) * 2.3));

      ctx.fillStyle = theme.textSecondary;
      ctx.font = '400 30px EditSans, "Microsoft YaHei", sans-serif';
      ctx.fillText(b.label, padX, by);

      ctx.textAlign = 'right';
      ctx.fillStyle = i === 0 ? theme.text : theme.textMuted;
      ctx.font = '500 34px EditSans, "Microsoft YaHei", sans-serif';
      ctx.fillText(b.display || `${b.value}%`, W - padX, by);
      ctx.textAlign = 'left';

      // 极细 8px 底轨
      drawRoundRect(ctx, padX, by + 32, contentW, 8, 4);
      ctx.fillStyle = theme.border;
      ctx.fill();

      // 极细 8px 生长数据条
      const pct = Math.max(0.08, Math.min(1, Number(b.value || 50) / 100));
      drawRoundRect(ctx, padX, by + 32, contentW * pct * bp, 8, 4);
      ctx.fillStyle = i === 0 ? theme.accent : theme.textMuted;
      ctx.fill();
    });
    return;
  }

  // 7. 极简清单 / 实景图展示（无厚边框盒子，纯留白细分割线）
  if (type === 'checklist_cards' || type === 'spotlight_hero') {
    const baseY = 340 + driftY;
    ctx.fillStyle = theme.textMuted;
    ctx.font = '400 26px EditSans, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.kicker || '核心能力', padX, baseY);

    ctx.fillStyle = theme.text;
    ctx.font = '400 60px EditSerif, "SimSun", Georgia, serif';
    wrapText(ctx, scene.headline || '', contentW, 2).forEach((l, i) =>
      ctx.fillText(l, padX, baseY + 94 + i * 84)
    );

    let cursorY = 620;
    if (type === 'spotlight_hero' && heroImg) {
      const boxH = 440;
      ctx.save();
      drawRoundRect(ctx, padX, cursorY, contentW, boxH, 16);
      ctx.clip();
      const s = 1 + 0.035 * p;
      ctx.translate(W / 2, cursorY + boxH / 2);
      ctx.scale(s, s);
      ctx.drawImage(heroImg, -contentW / 2, -boxH / 2, contentW, boxH);
      ctx.restore();
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 1.5;
      drawRoundRect(ctx, padX, cursorY, contentW, boxH, 16);
      ctx.stroke();
      cursorY += boxH + 64;
    }

    const items = (scene.items || [scene.subline || '过程清晰可控']).slice(0, 3);
    items.forEach((txt, i) => {
      const cp = easeOutCubic(clamp01((p - i * 0.14) * 2.4));
      const iy = cursorY + i * 175;
      ctx.save();
      ctx.globalAlpha = cp;
      ctx.fillStyle = theme.textMuted;
      ctx.font = '400 24px EditSans, "Microsoft YaHei", sans-serif';
      ctx.fillText(`0${i + 1}`, padX, iy + (1 - cp) * 16);

      ctx.fillStyle = theme.text;
      ctx.font = '400 34px EditSans, "Microsoft YaHei", sans-serif';
      wrapText(ctx, txt, contentW - 80, 2).forEach((l, li) =>
        ctx.fillText(l, padX + 64, iy + (1 - cp) * 16 + li * 50)
      );

      ctx.fillStyle = theme.border;
      ctx.fillRect(padX, iy + 118, contentW, 1);
      ctx.restore();
    });
    return;
  }

  // 8. Apple / igaoda 级极简落版（大留白衬线金句 + 1px 精致细边胶囊）
  ctx.textAlign = 'center';
  ctx.fillStyle = theme.text;
  ctx.font = '400 66px EditSerif, "SimSun", Georgia, serif';
  wrapText(ctx, scene.headline || '以事实赢得信赖', W - 200, 2).forEach((l, i) =>
    ctx.fillText(l, W / 2, 820 + driftY + i * 96)
  );

  if (scene.subline) {
    ctx.fillStyle = theme.textMuted;
    ctx.font = '400 30px EditSans, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.subline, W / 2, 1040 + driftY);
  }

  if (scene.ctaText) {
    const pillW = Math.min(W - 220, Math.max(360, scene.ctaText.length * 36 + 110));
    drawRoundRect(ctx, (W - pillW) / 2, 1130 + driftY, pillW, 78, 39);
    ctx.strokeStyle = theme.text;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = theme.text;
    ctx.font = '500 30px EditSans, "Microsoft YaHei", sans-serif';
    ctx.fillText(scene.ctaText, W / 2, 1180 + driftY);
  }
  ctx.textAlign = 'left';
}

/**
 * 渲染极简高级 1080×1920 动态导演 MP4（零外部视频 API 费用）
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

  const timeline = [];
  let acc = 0;
  for (let i = 0; i < scenes.length; i++) {
    timeline.push({ start: acc, end: acc + durations[i], dur: durations[i], scene: scenes[i] });
    acc += durations[i];
  }
  const totalDuration = acc;
  const totalFrames = Math.ceil(totalDuration * FPS);

  let heroImg = null;
  if (images?.[0]) {
    try {
      heroImg = await loadImage(images[0]);
    } catch {
      heroImg = null;
    }
  }

  // 极简柔和环境氛围和弦铺底（彻底告别机械电子鼓）
  const bgmPath = path.join(workDir, 'ambient.wav');
  generateAmbientPadWav(bgmPath, totalDuration);

  const mixedAudioPath = path.join(workDir, 'mixed.aac');
  const ffmpegInputs = ['-i', bgmPath];
  const filterParts = ['[0:a]volume=0.7[bgm]'];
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

  const safeName = (productName || 'flowpilot').replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]/g, '').slice(0, 18) || 'flowpilot';
  const fileName = `${safeName}_${plan?.visualTheme || 'minimal'}_${Date.now()}.mp4`;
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
      '22',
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

    const sceneTime = t - item.start;
    const fadeInAlpha = clamp01(sceneTime / 0.16);
    ctx.save();
    ctx.globalAlpha = fadeInAlpha;
    drawSceneModule(ctx, item.scene, theme, localP, heroImg);
    if (item.scene.type !== 'kinetic_flash') {
      drawMinimalCaption(ctx, theme, item.scene.caption || item.scene.voiceover);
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
