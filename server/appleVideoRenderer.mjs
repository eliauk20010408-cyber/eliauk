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

// 注册中文字体（Windows 微软雅黑家族）
let fontsRegistered = false;
function ensureFonts() {
  if (fontsRegistered) return;
  const candidates = [
    ['C:\\Windows\\Fonts\\msyhbd.ttc', 'AppleZHBold'],
    ['C:\\Windows\\Fonts\\msyh.ttc', 'AppleZH'],
    ['C:\\Windows\\Fonts\\msyhl.ttc', 'AppleZHLight'],
  ];
  for (const [fontPath, alias] of candidates) {
    if (fs.existsSync(fontPath)) {
      try {
        GlobalFonts.registerFromPath(fontPath, alias);
      } catch {
        // 忽略重复注册
      }
    }
  }
  fontsRegistered = true;
}

const ACCENT_PALETTES = {
  amber: {
    primary: '#FBBF24',
    deep: '#F59E0B',
    light: '#FEF3C7',
    rgb: '251, 191, 36',
    deepRgb: '245, 158, 11',
    cards: ['#FBBF24', '#38BDF8', '#34D399'],
  },
  sky: {
    primary: '#38BDF8',
    deep: '#0284C7',
    light: '#E0F2FE',
    rgb: '56, 189, 248',
    deepRgb: '2, 132, 199',
    cards: ['#38BDF8', '#A78BFA', '#34D399'],
  },
  rose: {
    primary: '#FB7185',
    deep: '#E11D48',
    light: '#FFE4E6',
    rgb: '251, 113, 133',
    deepRgb: '225, 29, 72',
    cards: ['#FB7185', '#FBBF24', '#38BDF8'],
  },
};

const W = 1080;
const H = 1920;
const FPS = 30;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(t)));
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

function getAudioDurationSec(filePath) {
  try {
    const out = execFileSync(ffmpegPath, ['-i', filePath], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return parseDuration(out);
  } catch (err) {
    return parseDuration(err?.stderr?.toString() || '');
  }
}

function parseDuration(stderr) {
  const m = stderr.match(/Duration:\s*(\d+):(\d+):(\d+\.\d+)/);
  if (!m) return 2.8;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

async function synthesizeVoice(text, outMp3, voiceStyle = 'male') {
  const cleanText = (text || '').trim() || '探索全新体验。';
  const voiceName = voiceStyle === 'female' ? 'zh-CN-XiaoxiaoNeural' : 'zh-CN-YunxiNeural';
  const pitch = voiceStyle === 'female' ? '+1Hz' : '-3Hz';

  try {
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(cleanText, { rate: '+14%', pitch });
    await new Promise((resolve, reject) => {
      const ws = fs.createWriteStream(outMp3);
      audioStream.pipe(ws);
      ws.on('finish', resolve);
      ws.on('error', reject);
      audioStream.on('error', reject);
    });
    if (fs.statSync(outMp3).size > 800) {
      return outMp3;
    }
    throw new Error('Empty Edge TTS output');
  } catch {
    // 断网或 Edge 服务不可达时自动降级到 Windows 系统语音
    const wavPath = outMp3.replace(/\.mp3$/i, '.wav');
    const escaped = cleanText.replace(/'/g, "''");
    const ps = `
Add-Type -AssemblyName System.Speech;
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer;
$s.Rate = 2;
$s.SetOutputToWaveFile('${wavPath.replace(/\\/g, '\\\\')}');
$s.Speak('${escaped}');
$s.Dispose();
`;
    execFileSync('powershell', ['-NoProfile', '-Command', ps], { stdio: 'ignore' });
    return wavPath;
  }
}

function generateAppleBeatAndSfx(durationSec, hitTimes, sfxTimes, outWav) {
  const sr = 44100;
  const totalSamples = Math.ceil((durationSec + 0.5) * sr);
  const buf = Buffer.alloc(44 + totalSamples * 4);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + totalSamples * 4, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(totalSamples * 4, 40);

  const beat = 60 / 116;
  let seed = 2026;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };

  const padChords = [
    [146.83, 220.0, 261.63, 349.23],
    [116.54, 174.61, 220.0, 293.66],
    [174.61, 220.0, 261.63, 329.63],
    [130.81, 196.0, 246.94, 293.66],
  ];

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sr;
    const masterFadeIn = Math.min(1, t / 0.25);
    const masterFadeOut = t > durationSec - 1.4 ? Math.max(0, (durationSec - t) / 1.4) : 1;
    const envMaster = masterFadeIn * masterFadeOut;

    const beatPos = t / beat;
    const step = Math.floor(beatPos * 2) % 8;
    const localStepT = (beatPos * 2 - Math.floor(beatPos * 2)) * (beat / 2);

    let kick = 0;
    if (step === 0 || step === 3 || step === 4) {
      const kFreq = 115 * Math.exp(-localStepT * 28) + 46;
      kick = Math.sin(2 * Math.PI * kFreq * localStepT) * Math.exp(-localStepT * 11) * 0.4;
    }

    let rim = 0;
    if (step === 2 || step === 6) {
      rim =
        (Math.sin(2 * Math.PI * 980 * localStepT) * 0.5 + rand() * 0.35) *
        Math.exp(-localStepT * 55) *
        0.16;
    }

    const local16T = (beatPos * 4 - Math.floor(beatPos * 4)) * (beat / 4);
    const hat = rand() * Math.exp(-local16T * 85) * 0.04;

    const barIdx = Math.floor(t / (beat * 8)) % padChords.length;
    const chord = padChords[barIdx];
    const barLocalT = t % (beat * 8);
    const padEnv = Math.min(1, barLocalT / 0.12) * Math.exp(-barLocalT * 0.25);
    let padL = 0;
    let padR = 0;
    for (let c = 0; c < chord.length; c++) {
      const v = Math.sin(2 * Math.PI * chord[c] * t) * 0.045;
      padL += c % 2 === 0 ? v * 1.15 : v * 0.85;
      padR += c % 2 === 0 ? v * 0.85 : v * 1.15;
    }
    padL *= padEnv;
    padR *= padEnv;

    let sfx = 0;
    for (const ht of hitTimes) {
      const dt = t - ht;
      if (dt >= 0 && dt < 0.55) {
        const dropFreq = 140 * Math.exp(-dt * 12) + 38;
        sfx += Math.sin(2 * Math.PI * dropFreq * dt) * Math.exp(-dt * 6.5) * 0.42;
      }
      if (dt > -0.2 && dt < 0.04) {
        const wEnv = Math.exp(-Math.pow((dt + 0.04) / 0.09, 2));
        sfx += rand() * wEnv * 0.11;
      }
    }

    for (const st of sfxTimes) {
      const dt = t - st;
      if (dt >= 0 && dt < 0.04) {
        sfx += (Math.sin(2 * Math.PI * 2200 * dt) * 0.55 + rand() * 0.25) * Math.exp(-dt * 130) * 0.24;
      }
    }

    const mixL = (kick + rim + hat + padL + sfx) * envMaster * 0.8;
    const mixR = (kick + rim + hat + padR + sfx) * envMaster * 0.8;

    const off = 44 + i * 4;
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, mixL)) * 32767), off);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, mixR)) * 32767), off + 2);
  }

  fs.writeFileSync(outWav, buf);
}

function drawCoverImage(ctx, img, zoom = 1.0, focusX = 0.5, focusY = 0.5, alpha = 1.0) {
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  const baseScale = Math.max(W / img.width, H / img.height);
  const scale = baseScale * zoom;
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = Math.min(0, Math.max(W - dw, W * 0.5 - dw * focusX));
  const dy = Math.min(0, Math.max(H - dh, H * 0.5 - dh * focusY));
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function drawStudioBackdrop(ctx, pal, t, alpha = 1.0, phaseOffset = 0) {
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#09090D');
  bg.addColorStop(0.5, '#111118');
  bg.addColorStop(1, '#050507');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 动态极光球体光斑（无实拍图时依然像苹果纯黑影棚发布会）
  const cx1 = W * (0.5 + 0.16 * Math.sin(t * 0.7 + phaseOffset));
  const cy1 = H * (0.48 + 0.08 * Math.cos(t * 0.5 + phaseOffset));
  const g1 = ctx.createRadialGradient(cx1, cy1, 0, cx1, cy1, 520);
  g1.addColorStop(0, `rgba(${pal.rgb}, 0.28)`);
  g1.addColorStop(0.5, `rgba(${pal.deepRgb}, 0.10)`);
  g1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  // 极细科技光格网纹
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let x = 90; x < W; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRadialVignette(ctx, innerAlpha = 0.0, outerAlpha = 0.75, centerY = H * 0.5) {
  const grad = ctx.createRadialGradient(W * 0.5, centerY, W * 0.18, W * 0.5, centerY, H * 0.68);
  grad.addColorStop(0, `rgba(0,0,0,${innerAlpha})`);
  grad.addColorStop(1, `rgba(0,0,0,${outerAlpha})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}

function drawTopBottomGradient(ctx, topAlpha = 0.8, bottomAlpha = 0.84) {
  const topG = ctx.createLinearGradient(0, 0, 0, 580);
  topG.addColorStop(0, `rgba(0,0,0,${topAlpha})`);
  topG.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topG;
  ctx.fillRect(0, 0, W, 580);

  const botG = ctx.createLinearGradient(0, H - 640, 0, H);
  botG.addColorStop(0, 'rgba(0,0,0,0)');
  botG.addColorStop(1, `rgba(0,0,0,${bottomAlpha})`);
  ctx.fillStyle = botG;
  ctx.fillRect(0, H - 640, W, 640);
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawGlow(ctx, cx, cy, radius, rgb, alpha = 0.25) {
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  g.addColorStop(0.5, `rgba(${rgb}, ${alpha * 0.35})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.restore();
}

// 智能自动缩字，确保任意长度中文标题都不超出画面安全边距
function drawFittedText(ctx, text, x, y, maxWidth, baseSize, weight = '800', family = 'AppleZHBold') {
  let size = baseSize;
  ctx.font = `${weight} ${size}px ${family}`;
  while (size > 24 && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  ctx.fillText(text, x, y);
  return size;
}

/**
 * 渲染任意产品的苹果发布会质感 1080×1920 竖屏 MP4
 */
export async function renderApplePromoVideo({
  productName = '旗舰新品',
  blueprint,
  images = [],
  voiceStyle = 'male',
  accentTheme = 'amber',
}) {
  ensureFonts();
  const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const workDir = path.join(TEMP_DIR, jobId);
  fs.mkdirSync(workDir, { recursive: true });

  const pal = ACCENT_PALETTES[accentTheme] || ACCENT_PALETTES.amber;

  try {
    // 1. 逐段合成 6 句发布会旁白并测量真实时长，确保 0 重叠、自然留白
    const cuesRaw = Array.isArray(blueprint.voiceCues) && blueprint.voiceCues.length >= 6
      ? blueprint.voiceCues.slice(0, 6)
      : [
          `${blueprint.openingLine1}，${blueprint.openingLine2}`,
          `${productName}，${blueprint.heroTagline}`,
          `${blueprint.feature1Title1}${blueprint.feature1Title2}`,
          `${blueprint.feature2Title1}${blueprint.feature2Title2}`,
          `${blueprint.bentoTitle}`,
          `${productName}，${blueprint.closingSlogan}`,
        ];

    const voiceTracks = [];
    for (let i = 0; i < 6; i++) {
      const outPath = path.join(workDir, `v_${i + 1}.mp3`);
      const actualPath = await synthesizeVoice(cuesRaw[i], outPath, voiceStyle);
      const dur = getAudioDurationSec(actualPath);
      voiceTracks.push({ idx: i, filePath: actualPath, dur });
    }

    // 根据真实语音时长动态计算 6 个镜头的精确起止时间（每镜至少 3.0s，语音结束留 0.45s 呼吸感）
    const sceneDurs = voiceTracks.map((v, idx) => {
      const minDur = idx === 0 ? 3.0 : idx === 5 ? 3.4 : 3.5;
      return Number(Math.max(minDur, v.dur + 0.55).toFixed(2));
    });

    const starts = [0];
    for (let i = 1; i < 6; i++) {
      starts.push(Number((starts[i - 1] + sceneDurs[i - 1]).toFixed(2)));
    }
    const totalDur = Number((starts[5] + sceneDurs[5]).toFixed(2));
    const totalFrames = Math.round(totalDur * FPS);

    // 2. 合成卡点节奏 + 机械反馈微音效，并混音为 master_audio.m4a
    const beatPath = path.join(workDir, 'beat.wav');
    const hitTimes = starts.slice(1);
    const sfxTimes = [
      starts[2] + 0.35,
      starts[3] + 0.25,
      starts[3] + 0.4,
      starts[3] + 0.55,
      starts[3] + 0.7,
    ];
    generateAppleBeatAndSfx(totalDur, hitTimes, sfxTimes, beatPath);

    const masterAudio = path.join(workDir, 'master_audio.m4a');
    const audioArgs = ['-y', '-i', beatPath];
    for (const v of voiceTracks) audioArgs.push('-i', v.filePath);

    const filterParts = voiceTracks.map((v, idx) => {
      const delayMs = Math.round((starts[idx] + 0.22) * 1000);
      return `[${idx + 1}:a]aresample=44100,volume=1.55,adelay=${delayMs}|${delayMs}[vc${idx}]`;
    });
    const vcLabels = voiceTracks.map((_, i) => `[vc${i}]`).join('');
    filterParts.push(
      `${vcLabels}amix=inputs=6:duration=longest:normalize=0[voices]`,
      `[0:a]volume=0.40[beat]`,
      `[voices][beat]amix=inputs=2:duration=longest:normalize=0,atrim=0:${totalDur},alimiter=limit=0.95[aout]`
    );
    audioArgs.push(
      '-filter_complex',
      filterParts.join(';'),
      '-map',
      '[aout]',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      masterAudio
    );
    execFileSync(ffmpegPath, audioArgs, { stdio: 'ignore' });

    // 3. 加载用户传入的图片（支持 dataUrl 或 base64），兼容 0/1/2/3+ 张图
    const loadedImgs = [];
    for (const raw of (images || []).slice(0, 4)) {
      try {
        if (typeof raw === 'string' && raw.startsWith('data:image/')) {
          const b64 = raw.split(',')[1];
          if (b64) loadedImgs.push(await loadImage(Buffer.from(b64, 'base64')));
        }
      } catch {
        // 单张图片解码失败时跳过
      }
    }

    const pickImg = (idx) => (loadedImgs.length ? loadedImgs[idx % loadedImgs.length] : null);

    // 4. 逐帧通过 Canvas 渲染并管道推流给 FFmpeg 生成 1080×1920 MP4
    const fileName = `apple_${Date.now()}.mp4`;
    const outMp4 = path.join(GENERATED_VIDEOS_DIR, fileName);
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext('2d');

    const ffmpeg = spawn(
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
        masterAudio,
        '-map',
        '0:v:0',
        '-map',
        '1:a:0',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '19',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'copy',
        '-shortest',
        '-movflags',
        '+faststart',
        outMp4,
      ],
      { stdio: ['pipe', 'ignore', 'ignore'] }
    );

    const specs = (blueprint.specs || []).slice(0, 3);
    while (specs.length < 3) {
      specs.push({
        big: 'PRO',
        unit: '核心亮点',
        title: '更低门槛，更好体验',
        sub: '为真实使用场景打磨每一处细节',
      });
    }

    for (let frame = 0; frame < totalFrames; frame++) {
      const t = frame / FPS;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, W, H);

      // ----- SCENE 1: 纯黑动态字体开场 -----
      if (t < starts[1] + 0.1) {
        const dur = sceneDurs[0];
        const p1 = easeOutExpo(t / 0.75);
        const p2 = easeOutExpo((t - Math.min(1.15, dur * 0.36)) / 0.8);
        const fadeOut = t > starts[1] - 0.35 ? 1 - clamp01((t - (starts[1] - 0.35)) / 0.35) : 1;

        const bgImg = pickImg(0);
        if (bgImg) {
          drawCoverImage(ctx, bgImg, 1.08 + t * 0.02, 0.5, 0.5, 0.2 * fadeOut);
          drawRadialVignette(ctx, 0.25, 0.94, H * 0.5);
        } else {
          drawStudioBackdrop(ctx, pal, t, fadeOut, 0);
        }

        ctx.save();
        ctx.globalAlpha = fadeOut;
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(212, 212, 216, ${p1 * 0.92})`;
        drawFittedText(ctx, blueprint.openingLine1 || '告别繁琐低效', W / 2, 835 + (1 - p1) * 42, 920, 66);

        if (p2 > 0.01) {
          const y2 = 965 + (1 - p2) * 48;
          const sc = 0.94 + 0.06 * p2;
          ctx.save();
          ctx.translate(W / 2, y2);
          ctx.scale(sc, sc);
          const tg = ctx.createLinearGradient(-340, 0, 340, 0);
          tg.addColorStop(0, '#FFFFFF');
          tg.addColorStop(0.55, pal.light);
          tg.addColorStop(1, pal.primary);
          ctx.fillStyle = tg;
          ctx.globalAlpha = p2 * fadeOut;
          drawFittedText(ctx, blueprint.openingLine2 || '换一种更聪明的方式。', 0, 0, 940, 82);
          ctx.restore();
        }
        ctx.restore();
      }

      // ----- SCENE 2: 影棚聚光灯产品登场 -----
      if (t >= starts[1] - 0.1 && t < starts[2] + 0.1) {
        const localT = t - starts[1];
        const dur = sceneDurs[1];
        const enter = easeOutExpo(clamp01((t - (starts[1] - 0.1)) / 0.6));
        const exit = t > starts[2] - 0.35 ? 1 - clamp01((t - (starts[2] - 0.35)) / 0.35) : 1;
        const alpha = enter * exit;

        const img = pickImg(0);
        if (img) {
          const zoom = 1.15 - 0.11 * easeOutCubic(localT / dur);
          drawCoverImage(ctx, img, zoom, 0.5, 0.54, alpha);
          drawGlow(ctx, W * 0.5, H * 0.58, 420, pal.rgb, 0.24 * alpha);
          drawTopBottomGradient(ctx, 0.78, 0.72);
        } else {
          drawStudioBackdrop(ctx, pal, t, alpha, 1.5);
          // 无图时绘制极简悬浮发光产品展示卡
          const cardP = easeOutExpo(localT / 0.85);
          ctx.save();
          ctx.globalAlpha = cardP * exit;
          roundRectPath(ctx, 130, 650 + (1 - cardP) * 50, W - 260, 620, 48);
          const cg = ctx.createLinearGradient(130, 650, W - 130, 1270);
          cg.addColorStop(0, 'rgba(32,32,42,0.9)');
          cg.addColorStop(1, 'rgba(14,14,20,0.96)');
          ctx.fillStyle = cg;
          ctx.fill();
          ctx.strokeStyle = `rgba(${pal.rgb}, 0.45)`;
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = pal.primary;
          drawFittedText(ctx, 'FLAGSHIP RELEASE', W / 2, 845, 700, 28, '700', 'AppleZH');
          ctx.fillStyle = '#FFFFFF';
          drawFittedText(ctx, productName, W / 2, 965, 720, 76);
          ctx.fillStyle = 'rgba(212,212,216,0.85)';
          drawFittedText(ctx, blueprint.heroSubtitle || '为更好体验而生', W / 2, 1055, 720, 32, '400', 'AppleZH');
          ctx.restore();
        }

        const textP = easeOutExpo((localT - 0.18) / 0.8);
        ctx.save();
        ctx.globalAlpha = textP * exit;
        ctx.textAlign = 'center';
        ctx.fillStyle = pal.primary;
        drawFittedText(ctx, `INTRODUCING  ·  ${productName.toUpperCase()}`, W / 2, 255 + (1 - textP) * 20, 920, 28, '700', 'AppleZH');
        ctx.fillStyle = '#FFFFFF';
        drawFittedText(ctx, blueprint.heroTagline || '让复杂，变简单。', W / 2, 360 + (1 - textP) * 30, 940, 76);

        const lw = 140 * textP;
        ctx.strokeStyle = `rgba(${pal.rgb}, 0.8)`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(W / 2 - lw / 2, 408);
        ctx.lineTo(W / 2 + lw / 2, 408);
        ctx.stroke();

        ctx.fillStyle = 'rgba(244, 244, 245, 0.9)';
        drawFittedText(ctx, blueprint.heroSubtitle || '直击核心痛点 · 立刻上手体验', W / 2, 1655 + (1 - textP) * 20, 940, 33, '400', 'AppleZH');
        ctx.restore();
      }

      // ----- SCENE 3: 卖点 1 可视化 — 脉冲光环 + 工业指引拆解线 -----
      if (t >= starts[2] - 0.1 && t < starts[3] + 0.1) {
        const localT = t - starts[2];
        const dur = sceneDurs[2];
        const enter = easeOutExpo(clamp01((t - (starts[2] - 0.1)) / 0.5));
        const exit = t > starts[3] - 0.35 ? 1 - clamp01((t - (starts[3] - 0.35)) / 0.35) : 1;
        const alpha = enter * exit;

        const img = pickImg(1);
        if (img) {
          const zoom = 1.32 + 0.08 * easeOutCubic(localT / dur);
          drawCoverImage(ctx, img, zoom, 0.46, 0.62, alpha);
          drawRadialVignette(ctx, 0.1, 0.76, H * 0.54);
          drawTopBottomGradient(ctx, 0.82, 0.82);
        } else {
          drawStudioBackdrop(ctx, pal, t, alpha, 3.0);
        }

        const anchorX = W * 0.42;
        const anchorY = H * 0.56;

        ctx.save();
        ctx.globalAlpha = alpha;
        for (let rIdx = 0; rIdx < 3; rIdx++) {
          const phase = (localT * 0.85 + rIdx * 0.33) % 1;
          const radius = 85 + phase * 250;
          ctx.strokeStyle = `rgba(${pal.rgb}, ${(1 - phase) * 0.55})`;
          ctx.lineWidth = 3 * (1 - phase) + 1;
          ctx.beginPath();
          ctx.ellipse(anchorX, anchorY, radius, radius * 0.44, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        const calloutP = easeOutExpo((localT - 0.3) / 0.8);
        if (calloutP > 0.01) {
          const pMidX = anchorX + 95 * calloutP;
          const pMidY = anchorY - 190 * calloutP;
          const pEndX = pMidX + 340 * calloutP;

          ctx.fillStyle = pal.primary;
          ctx.beginPath();
          ctx.arc(anchorX, anchorY, 9 * calloutP, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = `rgba(255,255,255,${0.9 * calloutP})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(anchorX, anchorY);
          ctx.lineTo(pMidX, pMidY);
          ctx.lineTo(pEndX, pMidY);
          ctx.stroke();

          ctx.globalAlpha = calloutP * exit;
          roundRectPath(ctx, pMidX + 6, pMidY - 82, 410, 134, 22);
          ctx.fillStyle = 'rgba(12, 12, 16, 0.78)';
          ctx.fill();
          ctx.strokeStyle = `rgba(${pal.rgb}, 0.45)`;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.textAlign = 'left';
          ctx.fillStyle = '#FFFFFF';
          drawFittedText(ctx, blueprint.calloutTitle || '核心卖点直击', pMidX + 24, pMidY - 26, 370, 36);
          ctx.fillStyle = pal.light;
          drawFittedText(ctx, blueprint.calloutSub || '告别繁琐 · 一步直达', pMidX + 24, pMidY + 28, 370, 25, '500', 'AppleZH');
        }

        const titleP = easeOutExpo((localT - 0.1) / 0.7);
        ctx.textAlign = 'left';
        ctx.globalAlpha = titleP * exit;
        ctx.fillStyle = pal.primary;
        drawFittedText(ctx, blueprint.feature1Label || '01 / 核心痛点解法', 86, 245 + (1 - titleP) * 20, 900, 28, '700', 'AppleZH');
        ctx.fillStyle = '#FFFFFF';
        drawFittedText(ctx, blueprint.feature1Title1 || '告别低效折腾，', 86, 340 + (1 - titleP) * 26, 910, 68);
        drawFittedText(ctx, blueprint.feature1Title2 || '一步直达结果。', 86, 430 + (1 - titleP) * 32, 910, 68);
        ctx.restore();
      }

      // ----- SCENE 4: 卖点 2 高光 — 动态仪表盘 HUD -----
      if (t >= starts[3] - 0.1 && t < starts[4] + 0.1) {
        const localT = t - starts[3];
        const dur = sceneDurs[3];
        const enter = easeOutExpo(clamp01((t - (starts[3] - 0.1)) / 0.5));
        const exit = t > starts[4] - 0.35 ? 1 - clamp01((t - (starts[4] - 0.35)) / 0.35) : 1;
        const alpha = enter * exit;

        const img = pickImg(2);
        if (img) {
          const zoom = 1.06 + 0.11 * easeOutCubic(localT / dur);
          drawCoverImage(ctx, img, zoom, 0.52, 0.54, alpha);
          drawGlow(ctx, W * 0.52, H * 0.6, 440, pal.rgb, 0.28 * alpha);
          drawTopBottomGradient(ctx, 0.82, 0.86);
        } else {
          drawStudioBackdrop(ctx, pal, t, alpha, 4.5);
        }

        const titleP = easeOutExpo((localT - 0.1) / 0.7);
        ctx.save();
        ctx.globalAlpha = titleP * exit;
        ctx.textAlign = 'left';
        ctx.fillStyle = pal.primary;
        drawFittedText(ctx, blueprint.feature2Label || '02 / 极速爽感体验', 86, 240 + (1 - titleP) * 20, 900, 28, '700', 'AppleZH');
        ctx.fillStyle = '#FFFFFF';
        drawFittedText(ctx, blueprint.feature2Title1 || '上手几乎零门槛，', 86, 336 + (1 - titleP) * 26, 910, 68);
        drawFittedText(ctx, blueprint.feature2Title2 || '差距一眼看得见。', 86, 426 + (1 - titleP) * 32, 910, 68);
        ctx.restore();

        // 底部动态毛玻璃核心指标 HUD
        const uiP = easeOutExpo((localT - 0.3) / 0.8);
        if (uiP > 0.01) {
          const panelW = 916;
          const panelH = 264;
          const panelX = (W - panelW) / 2;
          const panelY = 1450 + (1 - uiP) * 56;

          ctx.save();
          ctx.globalAlpha = uiP * exit;
          roundRectPath(ctx, panelX, panelY, panelW, panelH, 36);
          ctx.fillStyle = 'rgba(16, 16, 22, 0.82)';
          ctx.fill();
          ctx.strokeStyle = `rgba(${pal.rgb}, 0.42)`;
          ctx.lineWidth = 2;
          ctx.stroke();

          const ringCx = panelX + 136;
          const ringCy = panelY + panelH / 2;
          const ringR = 76;

          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
          ctx.stroke();

          const arcProg = clamp01(0.15 + easeInOutCubic(localT / Math.max(2.5, dur - 0.5)) * 0.72);
          const arcGrad = ctx.createLinearGradient(ringCx - ringR, ringCy - ringR, ringCx + ringR, ringCy + ringR);
          arcGrad.addColorStop(0, pal.light);
          arcGrad.addColorStop(1, pal.deep);
          ctx.strokeStyle = arcGrad;
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(ringCx, ringCy, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * arcProg);
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = pal.primary;
          drawFittedText(ctx, blueprint.hudBadge || '高效运行', ringCx, ringCy + 10, 126, 26, '700', 'AppleZHBold');

          ctx.textAlign = 'left';
          ctx.fillStyle = '#FFFFFF';
          drawFittedText(ctx, blueprint.hudMetric || '3.0s', panelX + 260, panelY + 132, 610, 88);

          ctx.fillStyle = 'rgba(212, 212, 216, 0.92)';
          drawFittedText(ctx, blueprint.hudCaption || '省时省心 · 一次体验即见真章', panelX + 260, panelY + 198, 610, 30, '400', 'AppleZH');
          ctx.restore();
        }
      }

      // ----- SCENE 5: 苹果 Bento Grid 硬核参数墙 -----
      if (t >= starts[4] - 0.1 && t < starts[5] + 0.1) {
        const localT = t - starts[4];
        const enter = easeOutExpo(clamp01((t - (starts[4] - 0.1)) / 0.45));
        const exit = t > starts[5] - 0.35 ? 1 - clamp01((t - (starts[5] - 0.35)) / 0.35) : 1;

        const img = pickImg(3);
        if (img) {
          drawCoverImage(ctx, img, 1.08, 0.5, 0.5, 0.2 * enter * exit);
          drawRadialVignette(ctx, 0.35, 0.94, H * 0.5);
        } else {
          drawStudioBackdrop(ctx, pal, t, enter * exit, 6.0);
        }

        const hP = easeOutExpo(localT / 0.6);
        ctx.save();
        ctx.textAlign = 'center';
        ctx.globalAlpha = hP * exit;
        ctx.fillStyle = pal.primary;
        drawFittedText(ctx, '03 / 核心优势一览', W / 2, 232 + (1 - hP) * 20, 900, 28, '700', 'AppleZH');
        ctx.fillStyle = '#FFFFFF';
        drawFittedText(ctx, blueprint.bentoTitle || '每一处细节，都为结果而生', W / 2, 326 + (1 - hP) * 26, 940, 66);

        const yPositions = [430, 830, 1230];
        for (let i = 0; i < 3; i++) {
          const card = specs[i];
          const cp = easeOutExpo((localT - (0.12 + i * 0.24)) / 0.7);
          if (cp <= 0.01) continue;

          const cx = 76;
          const cw = W - 152;
          const ch = 356;
          const cy = yPositions[i] + (1 - cp) * 68;
          const accent = pal.cards[i % pal.cards.length];

          ctx.save();
          ctx.globalAlpha = cp * exit;
          roundRectPath(ctx, cx, cy, cw, ch, 36);
          const cg = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
          cg.addColorStop(0, 'rgba(30, 30, 38, 0.93)');
          cg.addColorStop(1, 'rgba(15, 15, 20, 0.96)');
          ctx.fillStyle = cg;
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.lineWidth = 2;
          ctx.stroke();

          roundRectPath(ctx, cx + 36, cy + 46, 8, 92, 4);
          ctx.fillStyle = accent;
          ctx.fill();

          ctx.textAlign = 'left';
          ctx.fillStyle = accent;
          const usedSize = drawFittedText(ctx, card.big || 'PRO', cx + 68, cy + 128, 420, 86);
          ctx.font = `800 ${usedSize}px AppleZHBold`;
          const bigW = ctx.measureText(card.big || 'PRO').width;

          ctx.fillStyle = 'rgba(255,255,255,0.74)';
          drawFittedText(ctx, card.unit || '', cx + 90 + bigW, cy + 120, cw - bigW - 140, 30, '600', 'AppleZH');

          ctx.fillStyle = '#FFFFFF';
          drawFittedText(ctx, card.title || '', cx + 68, cy + 224, cw - 120, 40);

          ctx.fillStyle = 'rgba(161, 161, 170, 0.95)';
          drawFittedText(ctx, card.sub || '', cx + 68, cy + 288, cw - 120, 28, '400', 'AppleZH');
          ctx.restore();
        }
        ctx.restore();
      }

      // ----- SCENE 6: 苹果极简品牌定格收尾 -----
      if (t >= starts[5] - 0.1) {
        const localT = t - starts[5];
        const dur = sceneDurs[5];
        const enter = easeOutExpo(clamp01((t - (starts[5] - 0.1)) / 0.55));
        const fadeEnd = t > totalDur - 0.85 ? 1 - clamp01((t - (totalDur - 0.85)) / 0.85) : 1;

        const img = pickImg(3);
        if (img) {
          const bgAlpha = enter * (0.72 - 0.3 * easeInOutCubic(localT / dur)) * fadeEnd;
          drawCoverImage(ctx, img, 1.1 - 0.08 * easeOutCubic(localT / dur), 0.5, 0.5, bgAlpha);
          drawRadialVignette(ctx, 0.26, 0.88, H * 0.5);
          drawGlow(ctx, W * 0.5, H * 0.46, 380, pal.rgb, 0.22 * enter * fadeEnd);
        } else {
          drawStudioBackdrop(ctx, pal, t, enter * fadeEnd, 7.5);
        }

        const lockP = easeOutExpo((localT - 0.15) / 0.85);
        ctx.save();
        ctx.globalAlpha = lockP * fadeEnd;
        ctx.textAlign = 'center';

        ctx.fillStyle = '#FFFFFF';
        drawFittedText(ctx, productName, W / 2, 855 + (1 - lockP) * 32, 920, 84);

        ctx.fillStyle = pal.light;
        drawFittedText(ctx, blueprint.closingSlogan || '让好体验，触手可及。', W / 2, 955 + (1 - lockP) * 36, 920, 44, '600', 'AppleZH');

        const pillW = 500;
        const pillH = 74;
        const pillX = (W - pillW) / 2;
        const pillY = 1040 + (1 - lockP) * 40;
        roundRectPath(ctx, pillX, pillY, pillW, pillH, 37);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        drawFittedText(ctx, blueprint.ctaPill || '收藏备用 · 评论区获取入口', W / 2, pillY + 48, pillW - 50, 28, '600', 'AppleZH');
        ctx.restore();
      }

      const rawBuf = canvas.data();
      if (!ffmpeg.stdin.write(rawBuf)) {
        await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
      }
    }

    ffmpeg.stdin.end();
    await new Promise((resolve, reject) => {
      ffmpeg.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error(`FFmpeg 渲染退出码异常: ${code}`));
      });
    });

    const fileSizeMb = Number((fs.statSync(outMp4).size / 1024 / 1024).toFixed(2));
    return {
      videoUrl: `/generated_videos/${fileName}`,
      fileName,
      durationSec: totalDur,
      fileSizeMb,
    };
  } finally {
    // 清理临时音频文件，保留最终成品 MP4
    try {
      fs.rmSync(workDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}
