/**
 * Centralized version metadata for PrismBox.
 * Strictly synced with /prismbox/Cargo.toml and /package.json.
 * Version scheme: major-update.new-feature.fix-bug
 */
export const APP_NAME = 'PrismBox';
export const APP_VERSION = '0.7.3';
export const RELEASE_CHANNEL = 'Beta';
export const MAIN_STACK = 'Rust + Slint + WebView2';

export function getDisplayVersion(): string {
  return `v${APP_VERSION}`;
}

export function getWindowsArtifactName(): string {
  return `${APP_NAME}-v${APP_VERSION}-windows-x64.exe`;
}

export interface PhaseMilestone {
  id: string;
  label: string;
  summary: string;
  complete: boolean;
}

export const ALPHA_PHASES: PhaseMilestone[] = [
  {
    id: 'p1',
    label: 'Phase 1 · Core Architecture & Registries',
    summary: 'Rust + Slint workspace in /prismbox/, centralized version, platform, and tool registries.',
    complete: true,
  },
  {
    id: 'p2',
    label: 'Phase 2 · Sandbox Engine & Persistence',
    summary: 'Isolated per-session WebView2 directories, cookie partitions, and RAM saver state.',
    complete: true,
  },
  {
    id: 'p3',
    label: 'Phase 3 · Best-Quality Media Downloader',
    summary: 'Smart URL routing across yt-dlp, gallery-dl, and ffmpeg with safe argument arrays.',
    complete: true,
  },
  {
    id: 'p4',
    label: 'Phase 4 · Design Tokens, Simulator & Auto-Release',
    summary: 'Unified Slint/CSS tokens, interactive simulator, and GitHub Actions Windows release workflow.',
    complete: true,
  },
];
