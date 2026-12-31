import { AppSettings, QualityPreset, ToolId } from '../types';

export interface ToolSpec {
  id: ToolId;
  name: string;
  license: string;
  role: string;
  bestFor: string;
  defaultBinary: string;
  probeArg: string;
}

export const TOOL_REGISTRY: Record<ToolId, ToolSpec> = {
  [ToolId.YtDlp]: {
    id: ToolId.YtDlp,
    name: 'yt-dlp',
    license: 'Unlicense (Free & OSS)',
    role: 'Primary stream & video extractor',
    bestFor: 'Reels, Facebook Watch, X videos, Spaces, highest bitrate adaptive streams',
    defaultBinary: 'yt-dlp.exe',
    probeArg: '--version',
  },
  [ToolId.GalleryDl]: {
    id: ToolId.GalleryDl,
    name: 'gallery-dl',
    license: 'GPL-2.0 (Free & OSS)',
    role: 'Image & carousel archiver',
    bestFor: 'Instagram photo posts, multi-slide carousels, X original-size photos, FB albums',
    defaultBinary: 'gallery-dl.exe',
    probeArg: '--version',
  },
  [ToolId.Ffmpeg]: {
    id: ToolId.Ffmpeg,
    name: 'ffmpeg',
    license: 'LGPL-2.1 / GPL (Free & OSS)',
    role: 'Lossless muxer & audio processor',
    bestFor: 'Merging separate best video + audio tracks, MP4 remux, FLAC/MP3 extraction',
    defaultBinary: 'ffmpeg.exe',
    probeArg: '-version',
  },
};

export const TOOL_LIST: ToolSpec[] = [
  TOOL_REGISTRY[ToolId.YtDlp],
  TOOL_REGISTRY[ToolId.GalleryDl],
  TOOL_REGISTRY[ToolId.Ffmpeg],
];

export const QUALITY_OPTIONS: { id: QualityPreset; label: string; hint: string }[] = [
  { id: QualityPreset.Best, label: 'Best Available', hint: 'Highest resolution + lossless audio mux' },
  { id: QualityPreset.Fhd1080, label: '1080p MP4', hint: 'Universal playback container' },
  { id: QualityPreset.AudioOnly, label: 'Audio FLAC', hint: 'Extracted lossless track via ffmpeg' },
  { id: QualityPreset.OriginalImages, label: 'Original Images', hint: 'Full-size stills via gallery-dl' },
];

export function recommendToolForUrl(url: string, quality: QualityPreset): {
  tool: ToolId;
  reason: string;
} {
  if (quality === QualityPreset.OriginalImages) {
    return { tool: ToolId.GalleryDl, reason: 'Original image preset routes directly to gallery-dl.' };
  }
  const lower = url.toLowerCase();
  const isGallery =
    lower.includes('/p/') ||
    lower.includes('/photo') ||
    lower.includes('/album') ||
    lower.includes('/media');
  const isVideo =
    lower.includes('/reel') ||
    lower.includes('/watch') ||
    lower.includes('fb.watch') ||
    lower.includes('/video') ||
    lower.includes('/spaces/');

  if (isGallery && !isVideo) {
    return { tool: ToolId.GalleryDl, reason: 'Multi-image post or photo gallery detected.' };
  }
  if (lower.includes('.m3u8')) {
    return { tool: ToolId.Ffmpeg, reason: 'Direct HLS playlist routed to ffmpeg stream copy.' };
  }
  return {
    tool: ToolId.YtDlp,
    reason: 'Best video + audio stream selected; ffmpeg handles final mux.',
  };
}

export function buildCliCommandPreview(params: {
  url: string;
  tool: ToolId;
  quality: QualityPreset;
  settings: AppSettings;
  sandboxCookiePath?: string | null;
}): string {
  const { url, tool, quality, settings, sandboxCookiePath } = params;
  const bin = settings.tools[tool].customPath.trim() || tool;
  const outDir = settings.downloadDir || 'C:\\Users\\You\\Downloads\\PrismBox';
  const frags = Math.min(16, Math.max(1, settings.concurrentFragments || 8));

  if (tool === ToolId.GalleryDl) {
    const cookieFlag = sandboxCookiePath ? ` --cookies "${sandboxCookiePath}"` : '';
    return `${bin} -d "${outDir}" --retries 5${cookieFlag} -- "${url}"`;
  }

  if (tool === ToolId.Ffmpeg) {
    const faststart = settings.faststartRemux ? ' -movflags +faststart' : '';
    return `${bin} -y -i "${url}" -c copy${faststart} "${outDir}\\stream_best.mp4"`;
  }

  const turboArgs = `--concurrent-fragments ${frags} --http-chunk-size 10M --buffer-size 16K`;
  const ariaArgs = settings.useAria2c
    ? ` --downloader aria2c --downloader-args "aria2c:-x ${frags} -s ${frags} -k 1M --file-allocation=none"`
    : '';
  const faststartArg =
    settings.faststartRemux && quality !== QualityPreset.AudioOnly
      ? ' --postprocessor-args "ffmpeg:-movflags +faststart"'
      : '';

  const formatArgs =
    quality === QualityPreset.Best
      ? `-f "bestvideo*+bestaudio/best"${settings.autoRemuxMp4 ? ' --merge-output-format mp4' : ''}`
      : quality === QualityPreset.Fhd1080
        ? `-f "bestvideo[height<=1080]+bestaudio/best[height<=1080]/best" --merge-output-format mp4`
        : quality === QualityPreset.AudioOnly
          ? `-x --audio-format flac --audio-quality 0`
          : `--write-all-thumbnails`;

  const metaFlag = settings.embedMetadata ? ' --embed-metadata' : '';
  const cookieFlag = sandboxCookiePath ? ` --cookies "${sandboxCookiePath}"` : '';
  return `${bin} --newline --no-warnings ${turboArgs}${ariaArgs} ${formatArgs}${faststartArg}${metaFlag}${cookieFlag} -P "${outDir}" -o "%(extractor)s/%(uploader)s_%(id)s.%(ext)s" -- "${url}"`;
}
