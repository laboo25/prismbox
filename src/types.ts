export enum PlatformId {
  Facebook = 'facebook',
  Instagram = 'instagram',
  X = 'x',
}

export enum ToolId {
  YtDlp = 'yt-dlp',
  GalleryDl = 'gallery-dl',
  Ffmpeg = 'ffmpeg',
}

export enum QualityPreset {
  Best = 'best',
  Fhd1080 = '1080p',
  AudioOnly = 'audio',
  OriginalImages = 'images',
}

export enum SessionState {
  Active = 'active',
  Background = 'background',
  Suspended = 'suspended',
}

export enum DownloadStatus {
  Queued = 'queued',
  Downloading = 'downloading',
  Paused = 'paused',
  Muxing = 'muxing',
  Completed = 'completed',
  Failed = 'failed',
  Cancelled = 'cancelled',
}

export enum RouteId {
  Home = 'home',
  Browser = 'browser',
  Downloader = 'downloader',
  Architecture = 'architecture',
  Settings = 'settings',
}

export enum ThemePreference {
  Light = 'light',
  Dark = 'dark',
  System = 'system',
}

export interface SandboxSession {
  id: string;
  label: string;
  accountHandle: string;
  savedUsername: string;
  hasSavedPassword: boolean;
  autoLogin: boolean;
  platform: PlatformId;
  currentUrl: string;
  state: SessionState;
  isolatedCookies: boolean;
  muteAudio: boolean;
  storageMb: number;
  memoryMb: number;
  lastActiveAt: string;
}

export interface DownloadJob {
  id: string;
  url: string;
  title: string;
  platform: PlatformId;
  tool: ToolId;
  quality: QualityPreset;
  sessionId: string | null;
  status: DownloadStatus;
  progress: number;
  speedLabel: string;
  etaLabel: string;
  threads: number;
  sizeLabel: string;
  outputFile: string;
  command: string;
  createdAt: string;
  errorMessage?: string;
}

export interface ToolRuntimeConfig {
  id: ToolId;
  customPath: string;
  detected: boolean;
  detectedVersion: string;
}

export interface AppSettings {
  downloadDir: string;
  maxConcurrent: number;
  concurrentFragments: number;
  useAria2c: boolean;
  faststartRemux: boolean;
  autoRemuxMp4: boolean;
  embedMetadata: boolean;
  idleSuspendMinutes: number;
  theme: ThemePreference;
  tools: Record<ToolId, ToolRuntimeConfig>;
}

export interface SimulatedPost {
  id: string;
  platform: PlatformId;
  author: string;
  handle: string;
  timestamp: string;
  caption: string;
  mediaType: 'video' | 'reel' | 'photo' | 'carousel';
  resolution: string;
  durationOrCount: string;
  mediaUrl: string;
  imageSrc: string;
  imageAlt: string;
  recommendedTool: ToolId;
}
