export const VIDEO_THUMBNAIL_CLASS = 'builder-video-thumbnail';

export type PlayButtonStyle = 'none' | 'brand' | 'dark' | 'light';

export function isVideoThumbnailAttrs(attrs: Record<string, string>): boolean {
  const cssClass = String(attrs['css-class'] ?? '');
  return cssClass.split(/\s+/).includes(VIDEO_THUMBNAIL_CLASS);
}

export function extractYouTubeId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[\w-]{6,}$/.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (url.pathname === '/watch') {
        const id = url.searchParams.get('v');
        return id && /^[\w-]{6,}$/.test(id) ? id : null;
      }
      const match = url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{6,})/);
      return match?.[1] ?? null;
    }
  } catch {
    return null;
  }

  return null;
}

export function getYouTubeThumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

function loadCorsImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load thumbnail image for compositing.'));
    img.src = src;
  });
}

function drawPlayButton(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  style: Exclude<PlayButtonStyle, 'none'>,
) {
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.max(22, Math.min(width, height) * 0.11);

  const circleFill = style === 'brand'
    ? 'rgba(0, 64, 61, 0.92)'
    : style === 'light'
      ? 'rgba(255, 255, 255, 0.94)'
      : 'rgba(18, 20, 22, 0.8)';

  const iconFill = style === 'light' ? '#00403D' : '#FFFFFF';

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
  ctx.shadowBlur = Math.max(8, radius * 0.35);
  ctx.shadowOffsetY = 2;

  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fillStyle = circleFill;
  ctx.fill();
  ctx.restore();

  const triSize = radius * 0.42;
  const offsetX = radius * 0.08;
  ctx.beginPath();
  ctx.moveTo(centerX - triSize * 0.65 + offsetX, centerY - triSize);
  ctx.lineTo(centerX + triSize * 1.05 + offsetX, centerY);
  ctx.lineTo(centerX - triSize * 0.65 + offsetX, centerY + triSize);
  ctx.closePath();
  ctx.fillStyle = iconFill;
  ctx.fill();
}

export async function compositePlayButton(
  imageUrl: string,
  style: PlayButtonStyle,
): Promise<File> {
  const img = await loadCorsImage(imageUrl);
  const maxWidth = 1200;
  const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');

  ctx.drawImage(img, 0, 0, width, height);
  if (style !== 'none') {
    drawPlayButton(ctx, width, height, style);
  }

  const blob = await new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob(resolve, 'image/png');
    } catch {
      resolve(null);
    }
  });

  if (!blob) {
    throw new Error('This image host blocks cross-origin editing. Upload the thumbnail image first, then apply the play button.');
  }

  return new File([blob], `video-thumbnail-${style}-${Date.now()}.png`, { type: 'image/png' });
}
