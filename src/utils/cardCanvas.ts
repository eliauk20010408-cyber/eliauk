import { CardTheme, XhsCardSlide } from '../types';

export interface ThemePalette {
  bg: string;
  surface: string;
  accent: string;
  accentSoft: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  badgeText: string;
  isDark?: boolean;
}

export const CARD_THEMES: Record<CardTheme, { name: string; palette: ThemePalette }> = {
  swiss_light: {
    name: '瑞士极简白',
    palette: {
      bg: '#FFFFFF',
      surface: '#F8F9FB',
      accent: '#09090B',
      accentSoft: '#F1F2F5',
      textPrimary: '#09090B',
      textSecondary: '#3F3F46',
      textMuted: '#71717A',
      border: '#E4E6EB',
      badgeText: '#18181B',
    },
  },
  linear_slate: {
    name: '硅谷冷石灰',
    palette: {
      bg: '#F4F5F8',
      surface: '#FFFFFF',
      accent: '#1D4ED8',
      accentSoft: '#E8EFFD',
      textPrimary: '#09090B',
      textSecondary: '#3F3F46',
      textMuted: '#71717A',
      border: '#DFE3EC',
      badgeText: '#1D4ED8',
    },
  },
  obsidian_dark: {
    name: '苹果极夜黑',
    palette: {
      bg: '#09090B',
      surface: '#121216',
      accent: '#D6B676',
      accentSoft: 'rgba(214,182,118,0.14)',
      textPrimary: '#FAFAFA',
      textSecondary: '#D4D4D8',
      textMuted: '#8B8B95',
      border: '#27272A',
      badgeText: '#E6CA8E',
      isDark: true,
    },
  },
  warm_paper: {
    name: '杂志暖宣纸',
    palette: {
      bg: '#F6F4EF',
      surface: '#FFFFFF',
      accent: '#991B1B',
      accentSoft: '#EFECE4',
      textPrimary: '#141413',
      textSecondary: '#44403C',
      textMuted: '#78716C',
      border: '#D6D1C7',
      badgeText: '#991B1B',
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
 * 零 API 成本将品牌官方 3:4 画报卡片绘制为 1080×1440 高清 PNG（现代瑞士编辑部网格风）
 */
export async function exportXhsCardPng(options: {
  slide: XhsCardSlide;
  theme: CardTheme;
  productName: string;
  eventBadge?: string;
  pageIndex: number;
  totalPages: number;
  heroImageUrl?: string | null;
}) {
  const { slide, theme, productName, eventBadge, pageIndex, totalPages, heroImageUrl } = options;
  const width = 1080;
  const height = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const p = CARD_THEMES[theme].palette;
  const padX = 84;
  const innerW = width - padX * 2;

  // 1. 纯净高级画布底色（无廉价渐变球）
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, width, height);

  // 2. 顶部极细瑞士刊头栏
  ctx.font = '600 26px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = p.textPrimary;
  ctx.fillText(`${productName || 'OFFICIAL'} · 官方发布`, padX, 108);

  const rightHeader = eventBadge
    ? `${eventBadge}   |   0${pageIndex + 1} / 0${totalPages}`
    : `OFFICIAL DISPATCH   |   0${pageIndex + 1} / 0${totalPages}`;
  ctx.font = '500 24px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.fillStyle = p.textMuted;
  const rhW = ctx.measureText(rightHeader).width;
  ctx.fillText(rightHeader, width - padX - rhW, 108);

  // 刊头下方 2px 精细分割线
  ctx.fillStyle = p.border;
  ctx.fillRect(padX, 142, innerW, 2);

  let cursorY = 224;

  // 3. 栏目小标（Kicker）
  if (slide.kicker) {
    ctx.font = '600 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = p.accent;
    ctx.fillText(slide.kicker.toUpperCase(), padX, cursorY);
    cursorY += 58;
  }

  // 4. 杂志级大主标题
  const headlineSize = slide.pageType === 'cover' ? 76 : 64;
  ctx.font = `700 ${headlineSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.fillStyle = p.textPrimary;
  const headLines = wrapLines(ctx, slide.headline || '', innerW, 3);
  for (const line of headLines) {
    ctx.fillText(line, padX, cursorY);
    cursorY += headlineSize * 1.32;
  }

  // 5. 克制副标题
  if (slide.subline) {
    cursorY += 10;
    ctx.font = '400 34px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = p.textSecondary;
    const subLines = wrapLines(ctx, slide.subline, innerW, 3);
    for (const line of subLines) {
      ctx.fillText(line, padX, cursorY);
      cursorY += 50;
    }
  }

  cursorY += 28;
  ctx.fillStyle = p.border;
  ctx.fillRect(padX, cursorY, 72, 4);
  cursorY += 52;

  // 6. 封面实景配图（仅在第一页且用户启用时绘制，细线边框裁切）
  if (slide.pageType === 'cover' && heroImageUrl) {
    try {
      const img = await loadImage(heroImageUrl);
      const boxH = 420;
      ctx.save();
      drawRoundedRect(ctx, padX, cursorY, innerW, boxH, 16);
      ctx.clip();
      const imgRatio = img.width / img.height;
      const boxRatio = innerW / boxH;
      let dw = innerW;
      let dh = boxH;
      let dx = padX;
      let dy = cursorY;
      if (imgRatio > boxRatio) {
        dw = boxH * imgRatio;
        dx = padX - (dw - innerW) / 2;
      } else {
        dh = innerW / imgRatio;
        dy = cursorY - (dh - boxH) / 2;
      }
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();

      ctx.strokeStyle = p.border;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, padX, cursorY, innerW, boxH, 16);
      ctx.stroke();

      cursorY += boxH + 44;
    } catch {
      // 图片跨域或加载失败时静默降级为纯排版画报
    }
  }

  // 7. 结构化要点列表（清晰编号 + 精细表面块）
  const bullets = (slide.bullets || []).slice(0, 4);
  for (let i = 0; i < bullets.length; i++) {
    const bulletText = bullets[i];
    ctx.font = '500 32px "PingFang SC", "Microsoft YaHei", sans-serif';
    const bLines = wrapLines(ctx, bulletText, innerW - 110, 2);
    const boxH = Math.max(96, bLines.length * 46 + 44);
    if (cursorY + boxH > height - 170) break;

    drawRoundedRect(ctx, padX, cursorY, innerW, boxH, 14);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    // 序号
    ctx.font = '700 28px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillStyle = p.accent;
    ctx.fillText(`0${i + 1}`, padX + 30, cursorY + 56);

    // 文本
    ctx.font = '500 31px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = p.textPrimary;
    bLines.forEach((line, idx) => {
      ctx.fillText(line, padX + 96, cursorY + 56 + idx * 44);
    });

    cursorY += boxH + 22;
  }

  // 8. 底部官方落版栏
  const footY = height - 112;
  ctx.fillStyle = p.border;
  ctx.fillRect(padX, footY - 40, innerW, 2);

  ctx.font = '500 26px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = p.textMuted;
  ctx.fillText(slide.footerNote || '品牌官方发布 · FlowPilot Editorial', padX, footY + 6);

  const brandMark = productName || 'FlowPilot';
  ctx.font = '600 26px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = p.textPrimary;
  const bmW = ctx.measureText(brandMark).width;
  ctx.fillText(brandMark, width - padX - bmW, footY + 6);

  // 触发下载
  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  const safeName = (productName || 'official').replace(/[\\/:*?"<>|]/g, '');
  a.download = `${safeName}-官方画报-${pageIndex + 1}.png`;
  a.href = dataUrl;
  a.click();
}
