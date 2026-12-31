import { useMemo, useState } from 'react';
import {
  RiAddLine,
  RiArrowRightUpLine,
  RiDeleteBinLine,
  RiDownload2Line,
  RiEraserLine,
  RiKey2Line,
  RiPauseLine,
  RiPlayLine,
  RiVolumeMuteLine,
  RiVolumeUpLine,
} from '@remixicon/react';
import { Button } from '../components/Button';
import { PlatformGlyph } from '../components/PlatformGlyph';
import { SegmentedControl } from '../components/SegmentedControl';
import { PLATFORM_REGISTRY } from '../registry/platformRegistry';
import {
  PlatformId,
  QualityPreset,
  SandboxSession,
  SessionState,
} from '../types';

export interface HomeHubViewProps {
  sessions: SandboxSession[];
  activeDownloadsCount: number;
  completedDownloadsCount: number;
  concurrentFragments: number;
  onOpenSession: (id: string) => void;
  onOpenNewSession: () => void;
  onOpenCredentials: (session: SandboxSession) => void;
  onToggleSuspend: (id: string) => void;
  onToggleMute: (id: string) => void;
  onClearCache: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onQuickDownload: (url: string, quality: QualityPreset) => void;
  onOpenDownloader: () => void;
}

type PlatformFilter = 'all' | PlatformId;

export function HomeHubView({
  sessions,
  activeDownloadsCount,
  completedDownloadsCount,
  concurrentFragments,
  onOpenSession,
  onOpenNewSession,
  onOpenCredentials,
  onToggleSuspend,
  onToggleMute,
  onClearCache,
  onDeleteSession,
  onQuickDownload,
  onOpenDownloader,
}: HomeHubViewProps) {
  const [filter, setFilter] = useState<PlatformFilter>('all');
  const [quickUrl, setQuickUrl] = useState('');

  const visibleSessions = useMemo(
    () => (filter === 'all' ? sessions : sessions.filter((s) => s.platform === filter)),
    [sessions, filter],
  );

  const totalRam = sessions.reduce((sum, s) => sum + s.memoryMb, 0);
  const totalDisk = sessions.reduce((sum, s) => sum + s.storageMb, 0);
  const savedLogins = sessions.filter((s) => s.hasSavedPassword).length;

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickUrl.trim()) return;
    onQuickDownload(quickUrl.trim(), QualityPreset.Best);
    setQuickUrl('');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Compact Quick Grab Bar directly on Home */}
      <form
        onSubmit={handleQuickSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-2.5 rounded-[var(--pb-radius-lg)] border border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)] transition-colors focus-within:border-[var(--pb-border-strong)]"
      >
        <input
          type="text"
          value={quickUrl}
          onChange={(e) => setQuickUrl(e.target.value)}
          placeholder="Paste Facebook, Instagram, or X link to download best quality immediately..."
          aria-label="Quick media download URL"
          className="flex-1 h-9 px-3 rounded-[var(--pb-radius-sm)] bg-[var(--pb-bg-subtle)] text-xs font-[var(--pb-font-mono)] text-[var(--pb-text-primary)] placeholder:text-[var(--pb-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--pb-accent)]"
        />
        <div className="flex items-center gap-2 shrink-0">
          <Button type="submit" variant="primary" size="md" className="flex-1 sm:flex-none">
            <RiDownload2Line className="w-4 h-4" />
            <span>Grab Best ({concurrentFragments}x)</span>
          </Button>
          {activeDownloadsCount > 0 && (
            <Button variant="secondary" size="md" onClick={onOpenDownloader}>
              <span className="tabular-nums">{activeDownloadsCount} Active</span>
            </Button>
          )}
        </div>
      </form>

      {/* Summary & Platform Filter Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-[var(--pb-border-hairline)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--pb-text-muted)] tabular-nums">
          <span>
            <strong className="font-semibold text-[var(--pb-text-primary)]">{sessions.length}</strong> accounts
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-semibold text-[var(--pb-text-primary)]">{savedLogins}</strong> saved logins
          </span>
          <span aria-hidden="true">·</span>
          <span>{totalRam} MB RAM</span>
          <span aria-hidden="true">·</span>
          <span>{totalDisk.toFixed(1)} MB cache</span>
          <span aria-hidden="true">·</span>
          <span>{completedDownloadsCount} saved media</span>
        </div>

        <SegmentedControl<PlatformFilter>
          ariaLabel="Filter added accounts by platform"
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all', label: 'All', count: sessions.length },
            {
              id: PlatformId.Instagram,
              label: 'Instagram',
              count: sessions.filter((s) => s.platform === PlatformId.Instagram).length,
            },
            {
              id: PlatformId.Facebook,
              label: 'Facebook',
              count: sessions.filter((s) => s.platform === PlatformId.Facebook).length,
            },
            {
              id: PlatformId.X,
              label: 'X',
              count: sessions.filter((s) => s.platform === PlatformId.X).length,
            },
          ]}
        />
      </div>

      {/* Unified Grid of All Added Sandboxes */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
        {visibleSessions.map((s) => {
          const spec = PLATFORM_REGISTRY[s.platform];
          const suspended = s.state === SessionState.Suspended;

          return (
            <article
              key={s.id}
              className="flex flex-col rounded-[var(--pb-radius-lg)] border border-[var(--pb-border-hairline)] hover:border-[var(--pb-border-strong)] bg-[var(--pb-bg-surface)] p-4 gap-4 transition-colors"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-[var(--pb-radius-sm)] bg-[var(--pb-bg-subtle)] text-[var(--pb-text-primary)] flex items-center justify-center shrink-0">
                    <PlatformGlyph platform={s.platform} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-[var(--pb-text-primary)] truncate">
                      {s.label}
                    </h2>
                    <p className="text-xs text-[var(--pb-text-muted)] truncate mt-0.5">
                      {spec.name} · {s.accountHandle}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-xs font-medium shrink-0 ${
                    suspended
                      ? 'text-[var(--pb-text-muted)]'
                      : 'text-[var(--pb-status-success)]'
                  }`}
                >
                  {suspended ? 'Suspended' : 'Ready'}
                </span>
              </div>

              {/* Saved Login & Isolation Info */}
              <div className="flex flex-col gap-1.5 text-xs text-[var(--pb-text-secondary)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--pb-text-muted)]">Saved login</span>
                  <span
                    className={`font-medium truncate ${
                      s.hasSavedPassword
                        ? 'text-[var(--pb-status-success)]'
                        : 'text-[var(--pb-text-muted)]'
                    }`}
                  >
                    {s.hasSavedPassword
                      ? `Saved${s.autoLogin ? ' · Auto-login' : ''}`
                      : 'Not saved'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--pb-text-muted)]">Account</span>
                  <span className="font-[var(--pb-font-mono)] truncate max-w-[180px]">
                    {s.savedUsername || 'Sign in inside sandbox'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 tabular-nums">
                  <span className="text-[var(--pb-text-muted)]">Sandbox usage</span>
                  <span>
                    {s.memoryMb} MB RAM · {s.storageMb.toFixed(1)} MB disk
                  </span>
                </div>
              </div>

              {/* Card Actions */}
              <div className="mt-auto pt-3 border-t border-[var(--pb-border-hairline)] flex items-center justify-between gap-2">
                <Button size="sm" variant="primary" onClick={() => onOpenSession(s.id)}>
                  <span>Open</span>
                  <RiArrowRightUpLine className="w-3.5 h-3.5" />
                </Button>

                <div className="flex items-center gap-0.5 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onOpenCredentials(s)}
                    title={s.hasSavedPassword ? 'Update saved login' : 'Save login & password'}
                    aria-label="Manage saved login"
                  >
                    <RiKey2Line className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onToggleSuspend(s.id)}
                    title={suspended ? 'Resume sandbox' : 'Suspend to save RAM'}
                    aria-label={suspended ? 'Resume sandbox' : 'Suspend sandbox'}
                  >
                    {suspended ? <RiPlayLine className="w-3.5 h-3.5" /> : <RiPauseLine className="w-3.5 h-3.5" />}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onToggleMute(s.id)}
                    title={s.muteAudio ? 'Unmute audio' : 'Mute audio'}
                    aria-label={s.muteAudio ? 'Unmute audio' : 'Mute audio'}
                  >
                    {s.muteAudio ? (
                      <RiVolumeMuteLine className="w-3.5 h-3.5" />
                    ) : (
                      <RiVolumeUpLine className="w-3.5 h-3.5" />
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onClearCache(s.id)}
                    title="Clear cache"
                    aria-label="Clear cache"
                  >
                    <RiEraserLine className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={sessions.length <= 1}
                    onClick={() => onDeleteSession(s.id)}
                    title="Remove account"
                    aria-label="Remove account"
                  >
                    <RiDeleteBinLine className="w-3.5 h-3.5 text-[var(--pb-status-danger)]" />
                  </Button>
                </div>
              </div>
            </article>
          );
        })}

        {/* Add New Account Card */}
        <button
          type="button"
          onClick={onOpenNewSession}
          className="flex flex-col items-center justify-center gap-2 min-h-[196px] rounded-[var(--pb-radius-lg)] border border-dashed border-[var(--pb-border-strong)] bg-transparent hover:bg-[var(--pb-bg-surface)] text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] transition-colors cursor-pointer p-6"
        >
          <RiAddLine className="w-5 h-5" />
          <span className="text-sm font-medium">Add Account Sandbox</span>
          <span className="text-xs text-[var(--pb-text-muted)]">
            Facebook, Instagram, or X
          </span>
        </button>
      </div>
    </div>
  );
}
