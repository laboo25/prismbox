import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  ExternalLink,
  Plus,
  RotateCw,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Button } from '../components/Button';
import { PlatformGlyph } from '../components/PlatformGlyph';
import { SIMULATED_FEED } from '../data/feedSeed';
import { PLATFORM_REGISTRY } from '../registry/platformRegistry';
import {
  PlatformId,
  QualityPreset,
  SandboxSession,
  SessionState,
  SimulatedPost,
} from '../types';

export interface BrowserSimulatorViewProps {
  sessions: SandboxSession[];
  activeSessionId: string;
  onSelectSession: (id: string) => void;
  onOpenNewSession: () => void;
  onToggleMute: (id: string) => void;
  onToggleSuspend: (id: string) => void;
  onUpdateUrl: (id: string, url: string) => void;
  onDownloadMedia: (post: SimulatedPost, sessionId: string) => void;
  onQuickDownloadUrl: (url: string, quality: QualityPreset, sessionId: string) => void;
}

export function BrowserSimulatorView({
  sessions,
  activeSessionId,
  onSelectSession,
  onOpenNewSession,
  onToggleMute,
  onToggleSuspend,
  onUpdateUrl,
  onDownloadMedia,
  onQuickDownloadUrl,
}: BrowserSimulatorViewProps) {
  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0],
    [sessions, activeSessionId],
  );

  const [urlDraft, setUrlDraft] = useState(activeSession?.currentUrl ?? '');
  const [reloadSpin, setReloadSpin] = useState(false);

  useEffect(() => {
    setUrlDraft(activeSession.currentUrl);
  }, [activeSession.id, activeSession.currentUrl]);

  // Sync draft URL when switching sessions
  const displayUrl = urlDraft && urlDraft.startsWith('http') ? urlDraft : activeSession.currentUrl;
  const spec = PLATFORM_REGISTRY[activeSession.platform];

  const feedPosts = useMemo(() => {
    const exact = SIMULATED_FEED.filter((p) => p.platform === activeSession.platform);
    return exact.length > 0 ? exact : SIMULATED_FEED;
  }, [activeSession.platform]);

  const handleSelectTab = (s: SandboxSession) => {
    onSelectSession(s.id);
    setUrlDraft(s.currentUrl);
  };

  const handleNavigate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayUrl.trim();
    if (!trimmed) return;
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    onUpdateUrl(activeSession.id, normalized);
    setUrlDraft(normalized);
  };

  const handleReload = () => {
    setReloadSpin(true);
    window.setTimeout(() => setReloadSpin(false), 450);
  };

  const totalMemoryMb = sessions.reduce((acc, s) => acc + s.memoryMb, 0);

  return (
    <div className="flex flex-col gap-5 h-full">
      {/* Simulated Windows Frame Container */}
      <div className="rounded-[var(--pb-radius-lg)] border border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)] overflow-hidden flex flex-col">
        {/* Session Tab Bar */}
        <div className="flex items-center gap-1 px-2 pt-2 bg-[var(--pb-bg-subtle)] border-b border-[var(--pb-border-hairline)] overflow-x-auto">
          {sessions.map((s) => {
            const isActive = s.id === activeSession.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectTab(s)}
                className={`group flex items-center gap-2 h-9 px-3 rounded-t-[var(--pb-radius-sm)] text-xs font-medium whitespace-nowrap shrink-0 border-x border-t transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[var(--pb-bg-surface)] text-[var(--pb-text-primary)] border-[var(--pb-border-hairline)] -mb-px pb-px'
                    : 'bg-transparent border-transparent text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)]'
                }`}
              >
                <PlatformGlyph platform={s.platform} className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[140px] truncate">{s.label}</span>
                {s.state === SessionState.Suspended && (
                  <span className="text-[11px] text-[var(--pb-text-muted)]">· Idle</span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenNewSession}
            aria-label="Add sandbox session tab"
            className="flex items-center justify-center w-8 h-8 mb-1 rounded-[var(--pb-radius-sm)] text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)] shrink-0 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation & Address Bar */}
        <div className="flex flex-wrap md:flex-nowrap items-center gap-2 px-3 py-2.5 border-b border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)]">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setUrlDraft(spec.homeUrl)}
              aria-label="Back to platform home"
              className="p-1.5 rounded-[var(--pb-radius-sm)] text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)] cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setUrlDraft(activeSession.currentUrl)}
              aria-label="Forward"
              className="p-1.5 rounded-[var(--pb-radius-sm)] text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)] cursor-pointer transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleReload}
              aria-label="Reload sandbox page"
              className="p-1.5 rounded-[var(--pb-radius-sm)] text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)] cursor-pointer transition-colors"
            >
              <RotateCw className={`w-4 h-4 ${reloadSpin ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <form onSubmit={handleNavigate} className="flex-1 min-w-[200px] flex items-center">
            <div className="flex items-center w-full h-9 px-3 rounded-[var(--pb-radius-sm)] bg-[var(--pb-bg-subtle)] border border-transparent focus-within:border-[var(--pb-accent)] focus-within:bg-[var(--pb-bg-surface)] transition-colors">
              <Shield className="w-3.5 h-3.5 text-[var(--pb-status-success)] shrink-0 mr-2" />
              <input
                type="text"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                aria-label="Sandbox address bar"
                className="w-full bg-transparent text-xs font-[var(--pb-font-mono)] text-[var(--pb-text-primary)] focus:outline-none truncate"
              />
            </div>
          </form>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onToggleMute(activeSession.id)}
              aria-label={activeSession.muteAudio ? 'Unmute session' : 'Mute session'}
            >
              {activeSession.muteAudio ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">{activeSession.muteAudio ? 'Muted' : 'Audio On'}</span>
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() =>
                onQuickDownloadUrl(
                  urlDraft || activeSession.currentUrl,
                  QualityPreset.Best,
                  activeSession.id,
                )
              }
            >
              <Download className="w-3.5 h-3.5" />
              <span>Grab Best</span>
            </Button>
          </div>
        </div>

        {/* Quiet Metadata Strip (Zero-Pill Discipline) */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-xs text-[var(--pb-text-muted)] border-b border-[var(--pb-border-hairline)] bg-[var(--pb-bg-canvas)]">
          <span>
            Isolated Sandbox · <strong className="font-medium text-[var(--pb-text-secondary)]">{spec.name}</strong>
          </span>
          <span aria-hidden="true">/</span>
          <span className="font-[var(--pb-font-mono)] truncate max-w-[260px]">
            sandboxes/{activeSession.platform}/{activeSession.id}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{activeSession.memoryMb} MB RAM</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{activeSession.storageMb.toFixed(1)} MB disk</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Total app RAM: {totalMemoryMb} MB</span>
        </div>

        {/* Simulated WebView2 Content Viewport */}
        {activeSession.state === SessionState.Suspended ? (
          <div className="p-12 flex flex-col items-center justify-center text-center gap-3 min-h-[360px]">
            <h3 className="text-base font-semibold text-[var(--pb-text-primary)]">
              Sandbox paused to save memory
            </h3>
            <p className="text-sm text-[var(--pb-text-secondary)] max-w-md">
              {activeSession.label} keeps cookies and session data intact on disk while releasing its WebView2 process.
            </p>
            <Button variant="primary" onClick={() => onToggleSuspend(activeSession.id)}>
              Resume Session
            </Button>
          </div>
        ) : (
          <div className="p-5 sm:p-6 bg-[var(--pb-bg-canvas)]">
            <div className="max-w-4xl mx-auto flex flex-col gap-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs text-[var(--pb-text-muted)]">
                  Signed in as{' '}
                  <span className="font-medium text-[var(--pb-text-primary)]">
                    {activeSession.accountHandle}
                  </span>{' '}
                  · Simulated WebView2 viewport (live embedded browsing runs in the Rust + Slint Windows app)
                </p>
                <span className="text-xs font-[var(--pb-font-mono)] text-[var(--pb-text-muted)]">
                  {activeSession.platform === PlatformId.Facebook
                    ? 'fb-partition'
                    : activeSession.platform === PlatformId.Instagram
                      ? 'ig-partition'
                      : 'x-partition'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                {feedPosts.map((post) => (
                  <article
                    key={post.id}
                    className="flex flex-col rounded-[var(--pb-radius-lg)] bg-[var(--pb-bg-surface)] border border-[var(--pb-border-hairline)] overflow-hidden"
                  >
                    <div className="relative aspect-[16/10] bg-[var(--pb-bg-subtle)] overflow-hidden">
                      <img
                        src={post.imageSrc}
                        alt={post.imageAlt}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>

                    <div className="p-4 flex flex-col flex-1 gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[var(--pb-text-primary)] truncate">
                            {post.author}
                          </h3>
                          <p className="text-xs text-[var(--pb-text-muted)] mt-0.5">
                            {post.handle} · {post.timestamp}
                          </p>
                        </div>
                        <span className="text-xs font-[var(--pb-font-mono)] text-[var(--pb-text-muted)] shrink-0 tabular-nums">
                          {post.durationOrCount}
                        </span>
                      </div>

                      <p className="text-sm text-[var(--pb-text-secondary)] leading-relaxed flex-1">
                        {post.caption}
                      </p>

                      <div className="pt-3 border-t border-[var(--pb-border-hairline)] flex items-center justify-between gap-2">
                        <span className="text-xs text-[var(--pb-text-muted)] tabular-nums truncate">
                          {post.resolution} · {post.recommendedTool}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              onUpdateUrl(activeSession.id, post.mediaUrl);
                              setUrlDraft(post.mediaUrl);
                            }}
                            aria-label="Open post link in address bar"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => onDownloadMedia(post, activeSession.id)}
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Save Best</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
