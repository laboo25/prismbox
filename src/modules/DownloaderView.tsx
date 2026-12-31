import { useMemo, useState } from 'react';
import {
  RiCheckLine,
  RiCloseLine,
  RiDeleteBinLine,
  RiDownload2Line,
  RiFileCopyLine,
  RiFlashlightLine,
  RiPauseLine,
  RiPlayLine,
  RiRestartLine,
} from '@remixicon/react';
import { Button } from '../components/Button';
import { InputField } from '../components/InputField';
import { PlatformGlyph } from '../components/PlatformGlyph';
import { SectionHeader } from '../components/SectionHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { detectPlatformFromUrl, PLATFORM_LIST } from '../registry/platformRegistry';
import {
  buildCliCommandPreview,
  QUALITY_OPTIONS,
  recommendToolForUrl,
} from '../registry/toolRegistry';
import {
  AppSettings,
  DownloadJob,
  DownloadStatus,
  QualityPreset,
  SandboxSession,
  ToolId,
} from '../types';

export interface DownloaderViewProps {
  downloads: DownloadJob[];
  sessions: SandboxSession[];
  activeSessionId: string;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onEnqueue: (input: {
    url: string;
    quality: QualityPreset;
    toolOverride: ToolId | 'auto';
    sessionId: string | null;
  }) => void;
  onEnqueueBatch: (input: {
    urls: string[];
    quality: QualityPreset;
    toolOverride: ToolId | 'auto';
    sessionId: string | null;
  }) => void;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
  onClearCompleted: () => void;
  onCopy: (text: string, label: string) => void;
}

type QueueFilter = 'all' | 'active' | 'paused' | 'completed' | 'stopped';
type InputMode = 'single' | 'batch';
const THREAD_OPTIONS = ['1', '4', '8', '16'] as const;

export function DownloaderView({
  downloads,
  sessions,
  activeSessionId,
  settings,
  onUpdateSettings,
  onEnqueue,
  onEnqueueBatch,
  onPause,
  onResume,
  onCancel,
  onRetry,
  onRemove,
  onClearCompleted,
  onCopy,
}: DownloaderViewProps) {
  const [inputMode, setInputMode] = useState<InputMode>('single');
  const [url, setUrl] = useState('https://www.instagram.com/reel/C8EspressoPour09/');
  const [batchText, setBatchText] = useState(
    'https://www.instagram.com/reel/C8EspressoPour09/\nhttps://fb.watch/coastal-concrete-4k/\nhttps://x.com/alpineframes/status/1849203847291',
  );
  const [quality, setQuality] = useState<QualityPreset>(QualityPreset.Best);
  const [toolOverride, setToolOverride] = useState<ToolId | 'auto'>('auto');
  const [cookieSessionId, setCookieSessionId] = useState<string>(activeSessionId);
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const previewUrl =
    inputMode === 'single'
      ? url.trim() || 'https://www.instagram.com/reel/example/'
      : batchText
          .split('\n')
          .map((l) => l.trim())
          .find((l) => /^https?:\/\//i.test(l)) ?? 'https://www.instagram.com/reel/example/';

  const recommended = useMemo(() => recommendToolForUrl(previewUrl, quality), [previewUrl, quality]);
  const chosenTool = toolOverride === 'auto' ? recommended.tool : toolOverride;
  const detectedPlatform = detectPlatformFromUrl(previewUrl);

  const selectedSession = sessions.find((s) => s.id === cookieSessionId);
  const previewCommand = useMemo(
    () =>
      buildCliCommandPreview({
        url: previewUrl,
        tool: chosenTool,
        quality,
        settings,
        sandboxCookiePath: selectedSession
          ? `%LOCALAPPDATA%\\PrismBox\\sandboxes\\${selectedSession.platform}\\${selectedSession.id}\\cookies.txt`
          : null,
      }),
    [previewUrl, chosenTool, quality, settings, selectedSession],
  );

  const batchCount = useMemo(
    () =>
      batchText
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => /^https?:\/\//i.test(l)).length,
    [batchText],
  );

  const activeJobs = downloads.filter(
    (d) =>
      d.status === DownloadStatus.Queued ||
      d.status === DownloadStatus.Downloading ||
      d.status === DownloadStatus.Muxing,
  );

  const filteredDownloads = useMemo(() => {
    if (queueFilter === 'all') return downloads;
    if (queueFilter === 'active') return activeJobs;
    if (queueFilter === 'paused') {
      return downloads.filter((d) => d.status === DownloadStatus.Paused);
    }
    if (queueFilter === 'completed') {
      return downloads.filter((d) => d.status === DownloadStatus.Completed);
    }
    return downloads.filter(
      (d) => d.status === DownloadStatus.Cancelled || d.status === DownloadStatus.Failed,
    );
  }, [downloads, queueFilter, activeJobs]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sessionId = cookieSessionId === 'none' ? null : cookieSessionId;
    if (inputMode === 'batch') {
      const urls = batchText.split('\n').map((l) => l.trim());
      onEnqueueBatch({ urls, quality, toolOverride, sessionId });
      return;
    }
    if (!url.trim()) return;
    onEnqueue({ url: url.trim(), quality, toolOverride, sessionId });
  };

  const handleCopyWithState = (text: string, id: string, label: string) => {
    onCopy(text, label);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1600);
  };

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        title="Superfast Download Manager"
        description="Parallel multi-fragment engine with yt-dlp, gallery-dl, ffmpeg faststart remux, and optional aria2c acceleration."
        action={
          <SegmentedControl<InputMode>
            ariaLabel="Download input mode"
            value={inputMode}
            onChange={setInputMode}
            options={[
              { id: 'single', label: 'Single URL' },
              { id: 'batch', label: 'Batch Queue', count: batchCount },
            ]}
          />
        }
      />

      {/* Turbo Engine Tuning Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 py-3.5 border-y border-[var(--pb-border-hairline)]">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <RiFlashlightLine className="w-4 h-4 text-[var(--pb-accent)] shrink-0" />
            <span className="text-xs font-medium text-[var(--pb-text-secondary)]">
              Threads per download:
            </span>
            <SegmentedControl<string>
              ariaLabel="Concurrent fragments per download"
              value={String(settings.concurrentFragments)}
              onChange={(val) => onUpdateSettings({ concurrentFragments: Number(val) })}
              options={THREAD_OPTIONS.map((t) => ({ id: t, label: `${t}x` }))}
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--pb-text-secondary)] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={settings.useAria2c}
              onChange={(e) => onUpdateSettings({ useAria2c: e.target.checked })}
              className="accent-[var(--pb-accent)] w-3.5 h-3.5"
            />
            <span>aria2c accelerator</span>
          </label>

          <label className="flex items-center gap-2 text-xs text-[var(--pb-text-secondary)] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={settings.faststartRemux}
              onChange={(e) => onUpdateSettings({ faststartRemux: e.target.checked })}
              className="accent-[var(--pb-accent)] w-3.5 h-3.5"
            />
            <span>ffmpeg faststart copy</span>
          </label>
        </div>

        <div className="flex items-center gap-3 text-xs text-[var(--pb-text-muted)] tabular-nums">
          <span>Max parallel: {settings.maxConcurrent} jobs</span>
          <span aria-hidden="true">·</span>
          <span>Active: {activeJobs.length}</span>
        </div>
      </div>

      {/* Enqueue Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-[var(--pb-radius-lg)] border border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)] p-5 flex flex-col gap-4"
      >
        {inputMode === 'single' ? (
          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1 w-full">
              <InputField
                label="Post, Reel, Video, or Album URL"
                placeholder="Paste a Facebook, Instagram, or X URL..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                monospace
              />
            </div>
            <Button type="submit" variant="primary" className="w-full sm:w-auto h-9">
              <RiDownload2Line className="w-4 h-4" />
              <span>Download Fast</span>
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <label
              htmlFor="pb-batch-urls"
              className="text-xs font-medium text-[var(--pb-text-secondary)]"
            >
              Batch URLs (one Facebook, Instagram, or X link per line)
            </label>
            <textarea
              id="pb-batch-urls"
              rows={4}
              value={batchText}
              onChange={(e) => setBatchText(e.target.value)}
              placeholder="https://www.instagram.com/reel/..."
              className="w-full p-3 rounded-[var(--pb-radius-sm)] bg-[var(--pb-bg-surface)] border border-[var(--pb-border-hairline)] text-xs font-[var(--pb-font-mono)] text-[var(--pb-text-primary)] placeholder:text-[var(--pb-text-muted)] focus:outline-none focus:border-[var(--pb-accent)] leading-relaxed"
            />
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-[var(--pb-text-muted)] tabular-nums">
                {batchCount} valid URL{batchCount === 1 ? '' : 's'} detected
              </span>
              <Button type="submit" variant="primary" disabled={batchCount === 0}>
                <RiDownload2Line className="w-4 h-4" />
                <span>Queue All ({batchCount})</span>
              </Button>
            </div>
          </div>
        )}

        {inputMode === 'single' && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--pb-text-muted)]">
            <span>Quick samples:</span>
            {PLATFORM_LIST.flatMap((p) => p.sampleUrls).map((sample) => (
              <button
                key={sample.url}
                type="button"
                onClick={() => setUrl(sample.url)}
                className="text-[var(--pb-text-secondary)] hover:text-[var(--pb-accent)] underline-offset-4 hover:underline cursor-pointer transition-colors whitespace-nowrap"
              >
                {sample.label}
              </button>
            ))}
          </div>
        )}

        {/* Options Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[var(--pb-border-hairline)]">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pb-quality" className="text-xs font-medium text-[var(--pb-text-secondary)]">
              Quality Preset
            </label>
            <select
              id="pb-quality"
              value={quality}
              onChange={(e) => setQuality(e.target.value as QualityPreset)}
              className="h-9 px-3 rounded-[var(--pb-radius-sm)] bg-[var(--pb-bg-surface)] border border-[var(--pb-border-hairline)] text-sm text-[var(--pb-text-primary)] focus:outline-none focus:border-[var(--pb-accent)]"
            >
              {QUALITY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label} — {opt.hint}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pb-tool" className="text-xs font-medium text-[var(--pb-text-secondary)]">
              CLI Engine
            </label>
            <select
              id="pb-tool"
              value={toolOverride}
              onChange={(e) => setToolOverride(e.target.value as ToolId | 'auto')}
              className="h-9 px-3 rounded-[var(--pb-radius-sm)] bg-[var(--pb-bg-surface)] border border-[var(--pb-border-hairline)] text-sm text-[var(--pb-text-primary)] focus:outline-none focus:border-[var(--pb-accent)]"
            >
              <option value="auto">Auto ({recommended.tool})</option>
              <option value={ToolId.YtDlp}>yt-dlp (video, reels, audio)</option>
              <option value={ToolId.GalleryDl}>gallery-dl (photos & carousels)</option>
              <option value={ToolId.Ffmpeg}>ffmpeg (stream copy / mux)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="pb-cookies" className="text-xs font-medium text-[var(--pb-text-secondary)]">
              Sandbox Cookie Session
            </label>
            <select
              id="pb-cookies"
              value={cookieSessionId}
              onChange={(e) => setCookieSessionId(e.target.value)}
              className="h-9 px-3 rounded-[var(--pb-radius-sm)] bg-[var(--pb-bg-surface)] border border-[var(--pb-border-hairline)] text-sm text-[var(--pb-text-primary)] focus:outline-none focus:border-[var(--pb-accent)]"
            >
              <option value="none">Public only (no cookies)</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} ({s.accountHandle})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Exact Command Preview */}
        <div className="pt-3 border-t border-[var(--pb-border-hairline)] flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[var(--pb-text-muted)]">
              Detected: <strong className="font-medium text-[var(--pb-text-secondary)]">{detectedPlatform.toUpperCase()}</strong> · {settings.concurrentFragments}x threads · {recommended.reason}
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => handleCopyWithState(previewCommand, 'preview', 'CLI command')}
            >
              {copiedId === 'preview' ? (
                <RiCheckLine className="w-3.5 h-3.5 text-[var(--pb-status-success)]" />
              ) : (
                <RiFileCopyLine className="w-3.5 h-3.5" />
              )}
              <span>{copiedId === 'preview' ? 'Copied' : 'Copy Command'}</span>
            </Button>
          </div>
          <pre className="p-3 rounded-[var(--pb-radius-sm)] bg-[var(--pb-bg-subtle)] text-xs font-[var(--pb-font-mono)] text-[var(--pb-text-primary)] overflow-x-auto leading-relaxed">
            {previewCommand}
          </pre>
        </div>
      </form>

      {/* Queue Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl<QueueFilter>
          ariaLabel="Filter download queue"
          value={queueFilter}
          onChange={setQueueFilter}
          options={[
            { id: 'all', label: 'All', count: downloads.length },
            { id: 'active', label: 'Active', count: activeJobs.length },
            {
              id: 'paused',
              label: 'Paused',
              count: downloads.filter((d) => d.status === DownloadStatus.Paused).length,
            },
            {
              id: 'completed',
              label: 'Completed',
              count: downloads.filter((d) => d.status === DownloadStatus.Completed).length,
            },
            {
              id: 'stopped',
              label: 'Stopped',
              count: downloads.filter(
                (d) => d.status === DownloadStatus.Cancelled || d.status === DownloadStatus.Failed,
              ).length,
            },
          ]}
        />

        {downloads.some((d) => d.status === DownloadStatus.Completed) && (
          <Button size="sm" variant="ghost" onClick={onClearCompleted}>
            Clear Completed
          </Button>
        )}
      </div>

      {/* Queue List */}
      <div className="rounded-[var(--pb-radius-lg)] border border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)] divide-y divide-[var(--pb-border-hairline)]">
        {filteredDownloads.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--pb-text-muted)]">
            No downloads match this filter. Paste one or multiple links above to start.
          </div>
        ) : (
          filteredDownloads.map((job) => {
            const isWorking =
              job.status === DownloadStatus.Queued ||
              job.status === DownloadStatus.Downloading ||
              job.status === DownloadStatus.Muxing;
            const isPaused = job.status === DownloadStatus.Paused;

            return (
              <div key={job.id} className="p-4 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="mt-0.5 text-[var(--pb-text-secondary)] shrink-0">
                      <PlatformGlyph platform={job.platform} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[var(--pb-text-primary)] truncate">
                        {job.title}
                      </div>
                      <div className="text-xs text-[var(--pb-text-muted)] mt-0.5 flex flex-wrap items-center gap-x-2">
                        <span className="font-[var(--pb-font-mono)]">{job.tool}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{job.threads}x threads</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{job.sizeLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">ETA {job.etaLabel}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`text-xs font-medium mr-2 tabular-nums ${
                        job.status === DownloadStatus.Completed
                          ? 'text-[var(--pb-status-success)]'
                          : job.status === DownloadStatus.Cancelled ||
                              job.status === DownloadStatus.Failed
                            ? 'text-[var(--pb-status-danger)]'
                            : isPaused
                              ? 'text-[var(--pb-status-warning)]'
                              : 'text-[var(--pb-accent)]'
                      }`}
                    >
                      {job.status === DownloadStatus.Muxing
                        ? 'ffmpeg faststart'
                        : job.status === DownloadStatus.Downloading
                          ? `${job.progress}% · ${job.speedLabel}`
                          : job.status === DownloadStatus.Completed
                            ? 'Completed'
                            : job.status === DownloadStatus.Queued
                              ? 'Queued'
                              : isPaused
                                ? `Paused · ${job.progress}%`
                                : 'Cancelled'}
                    </span>

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCopyWithState(job.command, job.id, 'Job command')}
                      aria-label="Copy CLI command"
                    >
                      {copiedId === job.id ? (
                        <RiCheckLine className="w-3.5 h-3.5 text-[var(--pb-status-success)]" />
                      ) : (
                        <RiFileCopyLine className="w-3.5 h-3.5" />
                      )}
                    </Button>

                    {isWorking && (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onPause(job.id)}
                          aria-label="Pause download"
                        >
                          <RiPauseLine className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => onCancel(job.id)}
                          aria-label="Cancel download"
                        >
                          <RiCloseLine className="w-3.5 h-3.5" />
                        </Button>
                      </>
                    )}

                    {isPaused && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onResume(job.id)}
                        aria-label="Resume download"
                      >
                        <RiPlayLine className="w-3.5 h-3.5" />
                      </Button>
                    )}

                    {!isWorking && !isPaused && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onRetry(job.id)}
                        aria-label="Retry download"
                      >
                        <RiRestartLine className="w-3.5 h-3.5" />
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onRemove(job.id)}
                      aria-label="Remove job"
                    >
                      <RiDeleteBinLine className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                {(isWorking || isPaused) && (
                  <div className="h-1.5 w-full rounded-full bg-[var(--pb-bg-subtle)] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        isPaused ? 'bg-[var(--pb-status-warning)]' : 'bg-[var(--pb-accent)]'
                      }`}
                      style={{ width: `${Math.max(4, job.progress)}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
