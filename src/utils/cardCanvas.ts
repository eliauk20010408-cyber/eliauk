import { CardTheme, XhsCardSlide } from '../types';

interface ThemePalette {
  bgTop: string;
  bgBottom: string;
  cardBg: string;
  accent: string;
  accentSoft: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  badgeText: string;
}

export const CARD_THEMES: Record<CardTheme, { name: string; palette: ThemePalette }> = {
  editorial: {
    name: '杂志米白',
    palette: {
      bgTop: '#FFFDF9',
      bgBottom: '#F5EFE6',
      cardBg: '#FFFFFF',
      accent: '#E11D48',
      accentSoft: '#FFE4E6',
      textPrimary: '#18181B',
      textSecondary: '#52525B',
      border: '#E7E5E4',
      badgeText: '#BE123C',
    },
  },
  bold_red: {
    name: '小红书爆款红',
    palette: {
      bgTop: '#FF2442',
      bgBottom: '#C8102E',
      cardBg: '#FFFFFF',
      accent: '#FF2442',
      accentSoft: '#FFF1F2',
      textPrimary: '#111827',
      textSecondary: '#4B5563',
      border: '#FECDD3',
      badgeText: '#FFFFFF',
    },
  },
  clean_tech: {
    name: '清爽科技蓝',
    palette: {
      bgTop: '#F0F9FF',
      bgBottom: '#E0F2FE',
      cardBg: '#FFFFFF',
      accent: '#0284C7',
      accentSoft: '#E0F2FE',
      textPrimary: '#0F172A',
      textSecondary: '#475569',
      border: '#BAE6FD',
      badgeText: '#0369A1',
    },
  },
  dark_contrast: {
    name: '黑金冲击',
    palette: {
      bgTop: '#18181B',
      bgBottom: '#09090B',
      cardBg: '#27272A',
      accent: '#F59E0B',
      accentSoft: '#451A03',
      textPrimary: '#FAFAFA',
      textSecondary: '#D4D4D8',
      border: '#3F3F46',
      badgeText: '#FDE68A',
    },
  },
};

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 4): string[] {
  const lines: string[] = [];
  let current = '';
  for (const ch of text) {
    if (ch === '\n') {
      lines.push(current);
      current = '';
      continue;
    }
    const test = current + ch;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * 零 API 成本将小红书图文卡片原生绘制为 1080x1440 高清 PNG 并触发下载
 */
export async function exportXhsCardPng(options: {
  slide: XhsCardSlide;
  theme: CardTheme;
  productName: string;
  pageIndex: number;
  totalPages: number;
  heroImageUrl?: string | null;
}) {
  const { slide, theme, productName, pageIndex, totalPages, heroImageUrl } = options;
  const width = 1080;
  const height = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const p = CARD_THEMES[theme].palette;
  const isBoldRed = theme === 'bold_red';

  // 1. 渐变背景
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, p.bgTop);
  grad.addColorStop(1, p.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 装饰光晕
  ctx.save();
  ctx.globalAlpha = theme === 'dark_contrast' ? 0.14 : 0.12;
  ctx.fillStyle = isBoldRed ? '#FFFFFF' : p.accent;
  ctx.beginPath();
  ctx.arc(width - 120, 140, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. 顶部品牌 & 页码栏
  ctx.font = '600 32px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = isBoldRed ? '#FFFFFF' : p.textSecondary;
  ctx.fillText(productName || '爆点工坊推荐', 72, 108);

  const pageLabel = `${pageIndex + 1} / ${totalPages}`;
  const labelW = ctx.measureText(pageLabel).width + 44;
  drawRoundedRect(ctx, width - 72 - labelW, 70, labelW, 52, 26);
  ctx.fillStyle = isBoldRed ? 'rgba(255,255,255,0.22)' : p.accentSoft;
  ctx.fill();
  ctx.fillStyle = isBoldRed ? '#FFFFFF' : p.badgeText;
  ctx.font = '700 28px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(pageLabel, width - 72 - labelW + 22, 106);

  // 3. 主卡片容器
  const cardX = 64;
  const cardY = 156;
  const cardW = width - 128;
  const cardH = height - 270;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.08)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 42);
  ctx.fillStyle = p.cardBg;
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 42);
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 3;
  ctx.stroke();

  let cursorY = cardY + 76;
  const innerX = cardX + 64;
  const innerW = cardW - 128;

  // 4. Kicker 顶部小标签
  ctx.font = '700 32px "PingFang SC", "Microsoft YaHei", sans-serif';
  const kickerW = Math.min(ctx.measureText(slide.kicker).width + 52, innerW);
  drawRoundedRect(ctx, innerX, cursorY - 38, kickerW, 56, 16);
  ctx.fillStyle = p.accentSoft;
  ctx.fill();
  ctx.fillStyle = theme === 'dark_contrast' ? '#FDE68A' : p.accent;
  ctx.fillText(slide.kicker, innerX + 26, cursorY);

  cursorY += 86;

  // 5. 超大主标题
  ctx.font = '800 66px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = p.textPrimary;
  const headlineLines = wrapLines(ctx, slide.headline, innerW, 3);
  for (const line of headlineLines) {
    ctx.fillText(line, innerX, cursorY);
    cursorY += 86;
  }

  cursorY += 12;

  // 6. 副标题
  ctx.font = '500 36px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = p.textSecondary;
  const subLines = wrapLines(ctx, slide.subline, innerW, 3);
  for (const line of subLines) {
    ctx.fillText(line, innerX, cursorY);
    cursorY += 52;
  }

  cursorY += 28;

  // 7. 如果是封面页且有产品图/AI图，则优雅嵌入展示图
  if (slide.pageType === 'cover' && heroImageUrl) {
    try {
      const img = await loadImage(heroImageUrl);
      const boxH = 380;
      ctx.save();
      drawRoundedRect(ctx, innerX, cursorY, innerW, boxH, 28);
      ctx.clip();

      // Cover crop
      const scale = Math.max(innerW / img.width, boxH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offsetX = innerX + (innerW - drawW) / 2;
      const offsetY = cursorY + (boxH - drawH) / 2;
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      ctx.restore();

      drawRoundedRect(ctx, innerX, cursorY, innerW, boxH, 28);
      ctx.strokeStyle = p.border;
      ctx.lineWidth = 2;
      ctx.stroke();

      cursorY += boxH + 38;
    } catch {
      // 图片加载失败时忽略并继续绘制文字
    }
  }

  // 8. 要点列表区域
  const bullets = slide.bullets || [];
  if (slide.pageType === 'cover' && heroImageUrl) {
    // 封面有图时，用横向标签 pill 排列
    let pillX = innerX;
    let pillY = cursorY;
    ctx.font = '700 30px "PingFang SC", "Microsoft YaHei", sans-serif';
    for (const b of bullets.slice(0, 3)) {
      const text = `✦ ${b}`;
      const w = Math.min(ctx.measureText(text).width + 44, innerW);
      if (pillX + w > innerX + innerW) {
        pillX = innerX;
        pillY += 74;
      }
      drawRoundedRect(ctx, pillX, pillY, w, 58, 29);
      ctx.fillStyle = p.accentSoft;
      ctx.fill();
      ctx.fillStyle = theme === 'dark_contrast' ? '#FDE68A' : p.accent;
      ctx.fillText(text, pillX + 22, pillY + 40);
      pillX += w + 18;
    }
  } else {
    // 竖向要点卡片
    for (let i = 0; i < bullets.length; i++) {
      const item = bullets[i];
      ctx.font = '600 34px "PingFang SC", "Microsoft YaHei", sans-serif';
      const lines = wrapLines(ctx, item, innerW - 108, 3);
      const itemH = Math.max(96, lines.length * 48 + 44);

      if (cursorY + itemH > cardY + cardH - 110) break;

      drawRoundedRect(ctx, innerX, cursorY, innerW, itemH, 22);
      ctx.fillStyle = theme === 'dark_contrast' ? '#18181B' : '#F8FAFC';
      ctx.fill();

      // 序号圆点
      ctx.beginPath();
      ctx.arc(innerX + 42, cursorY + 48, 20, 0, Math.PI * 2);
      ctx.fillStyle = p.accent;
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 24px "PingFang SC", sans-serif';
      ctx.fillText(String(i + 1), innerX + 35, cursorY + 56);

      ctx.fillStyle = p.textPrimary;
      ctx.font = '600 34px "PingFang SC", "Microsoft YaHei", sans-serif';
      let ly = cursorY + 56;
      for (const l of lines) {
        ctx.fillText(l, innerX + 82, ly);
        ly += 48;
      }
      cursorY += itemH + 22;
    }
  }

  // 9. 卡片底部引导条
  const footerY = cardY + cardH - 54;
  ctx.strokeStyle = p.border;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerX, footerY - 46);
  ctx.lineTo(innerX + innerW, footerY - 46);
  ctx.stroke();

  ctx.font = '600 30px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = p.accent;
  ctx.fillText(slide.footerNote || '点赞收藏备用', innerX, footerY);

  // 最底部水印标注
  ctx.font = '500 26px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = isBoldRed ? 'rgba(255,255,255,0.8)' : p.textSecondary;
  ctx.fillText('由 爆点工坊 AI 推广引擎 生成 · 1080×1440 小红书高清规格', 72, height - 48);

  // 下载 PNG
  const link = document.createElement('a');
  const safeName = (productName || 'xiaohongshu').replace(/[\\/:*?"<>|]/g, '');
  link.download = `${safeName}-小红书卡片-P${pageIndex + 1}.png`;
  link.href = canvas.toDataURL('image/png', 1.0);
  link.click();
}
