import React, { useEffect, useRef, useState } from 'react';
import {
  RiEyeLine,
  RiEyeOffLine,
  RiRestartLine,
} from '@remixicon/react';
import { Button } from './components/Button';
import { InputField } from './components/InputField';
import { Modal } from './components/Modal';
import { PlatformGlyph } from './components/PlatformGlyph';
import { UnifiedTopBar } from './components/UnifiedTopBar';
import { usePrismStore } from './hooks/usePrismStore';
import { ArchitectureView } from './modules/ArchitectureView';
import { BrowserSimulatorView } from './modules/BrowserSimulatorView';
import { DownloaderView } from './modules/DownloaderView';
import { HomeHubView } from './modules/HomeHubView';
import { SettingsView } from './modules/SettingsView';
import { PLATFORM_LIST } from './registry/platformRegistry';
import { APP_NAME, getDisplayVersion } from './registry/versionRegistry';
import {
  DownloadStatus,
  PlatformId,
  QualityPreset,
  RouteId,
  SandboxSession,
  SimulatedPost,
  ThemePreference,
} from './types';

export default function App() {
  const store = usePrismStore();
  const [route, setRoute] = useState<RouteId>(RouteId.Home);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [windowMinimized, setWindowMinimized] = useState(false);
  const [windowMaximized, setWindowMaximized] = useState(true);
  const [windowClosed, setWindowClosed] = useState(false);
  const [winPos, setWinPos] = useState({ x: 48, y: 36 });
  const [winSize, setWinSize] = useState({ width: 1120, height: 680 });
  const dragRef = useRef<{
    mode: 'move' | 'resize-e' | 'resize-s' | 'resize-se';
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    originW: number;
    originH: number;
  } | null>(null);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (d.mode === 'move') {
        const maxX = Math.max(0, window.innerWidth - 180);
        const maxY = Math.max(0, window.innerHeight - 60);
        setWinPos({
          x: Math.min(maxX, Math.max(0, d.originX + dx)),
          y: Math.min(maxY, Math.max(0, d.originY + dy)),
        });
      } else {
        const nextW =
          d.mode === 'resize-e' || d.mode === 'resize-se'
            ? Math.max(480, Math.min(window.innerWidth - 16, d.originW + dx))
            : d.originW;
        const nextH =
          d.mode === 'resize-s' || d.mode === 'resize-se'
            ? Math.max(380, Math.min(window.innerHeight - 16, d.originH + dy))
            : d.originH;
        setWinSize({ width: nextW, height: nextH });
      }
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  const startWindowDrag = (
    mode: 'move' | 'resize-e' | 'resize-s' | 'resize-se',
    e: React.MouseEvent,
  ) => {
    if (windowMaximized) return;
    e.preventDefault();
    dragRef.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      originX: winPos.x,
      originY: winPos.y,
      originW: winSize.width,
      originH: winSize.height,
    };
  };

  // Add account form state
  const [newPlatform, setNewPlatform] = useState<PlatformId>(PlatformId.Instagram);
  const [newLabel, setNewLabel] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newAutoLogin, setNewAutoLogin] = useState(true);

  // Manage saved login modal state
  const [credTarget, setCredTarget] = useState<SandboxSession | null>(null);
  const [credUsername, setCredUsername] = useState('');
  const [credPassword, setCredPassword] = useState('');
  const [showCredPassword, setShowCredPassword] = useState(false);
  const [credAutoLogin, setCredAutoLogin] = useState(true);

  const activeDownloadsCount = store.downloads.filter(
    (d) =>
      d.status === DownloadStatus.Queued ||
      d.status === DownloadStatus.Downloading ||
      d.status === DownloadStatus.Muxing,
  ).length;

  const completedDownloadsCount = store.downloads.filter(
    (d) => d.status === DownloadStatus.Completed,
  ).length;

  const isDark =
    store.settings.theme === ThemePreference.Dark ||
    (store.settings.theme === ThemePreference.System &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const handleToggleTheme = () => {
    store.updateSettings({
      theme: isDark ? ThemePreference.Light : ThemePreference.Dark,
    });
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    store.createSession(
      newPlatform,
      newLabel,
      newUsername,
      newUsername,
      Boolean(newPassword.trim()),
      newAutoLogin,
    );
    // Clear password immediately from React memory
    setNewLabel('');
    setNewUsername('');
    setNewPassword('');
    setShowNewPassword(false);
    setAddModalOpen(false);
    setRoute(RouteId.Home);
  };

  const openCredentialsModal = (session: SandboxSession) => {
    setCredTarget(session);
    setCredUsername(session.savedUsername);
    setCredPassword('');
    setShowCredPassword(false);
    setCredAutoLogin(session.autoLogin || true);
  };

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (!credTarget || !credUsername.trim()) return;
    store.saveSessionCredentials(credTarget.id, credUsername, credAutoLogin);
    setCredPassword('');
    setCredTarget(null);
  };

  const handleCopy = (text: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    store.showToast(`Copied ${label} to clipboard.`);
  };

  const handleDownloadPost = (post: SimulatedPost, sessionId: string) => {
    store.enqueueDownload({
      url: post.mediaUrl,
      title: `${post.author} — ${post.mediaType}`,
      quality: post.mediaType === 'carousel' ? QualityPreset.OriginalImages : QualityPreset.Best,
      toolOverride: post.recommendedTool,
      sessionId,
    });
    setRoute(RouteId.Downloader);
  };

  const handleQuickDownloadUrl = (url: string, quality: QualityPreset, sessionId: string | null) => {
    store.enqueueDownload({
      url,
      quality,
      toolOverride: 'auto',
      sessionId,
    });
    setRoute(RouteId.Downloader);
  };

  if (windowClosed) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--pb-bg-canvas)] text-[var(--pb-text-primary)]">
        <div className="max-w-sm w-full rounded-[var(--pb-radius-lg)] border border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)] p-6 text-center flex flex-col items-center gap-3">
          <h1 className="text-base font-semibold">
            {APP_NAME} {getDisplayVersion()} closed
          </h1>
          <p className="text-sm text-[var(--pb-text-secondary)]">
            Your accounts, saved logins, and downloads remain persisted locally.
          </p>
          <Button
            variant="primary"
            onClick={() => {
              setWindowClosed(false);
              setWindowMinimized(false);
            }}
          >
            <RiRestartLine className="w-4 h-4" />
            <span>Relaunch {APP_NAME}</span>
          </Button>
        </div>
      </div>
    );
  }

  if (windowMinimized) {
    return (
      <div className="min-h-screen bg-[var(--pb-bg-canvas)] flex flex-col justify-end p-4">
        <div className="max-w-md mx-auto w-full rounded-[var(--pb-radius-md)] border border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)] px-4 py-3 flex items-center justify-between gap-4 shadow-md">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[var(--pb-text-primary)] truncate">
              {APP_NAME} {getDisplayVersion()}
            </div>
            <div className="text-xs text-[var(--pb-text-muted)] tabular-nums">
              {store.sessions.length} accounts · {activeDownloadsCount} active downloads
            </div>
          </div>
          <Button size="sm" variant="primary" onClick={() => setWindowMinimized(false)}>
            Restore
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--pb-bg-canvas)] text-[var(--pb-text-primary)] relative overflow-hidden">
      <div
        className={`flex flex-col bg-[var(--pb-bg-canvas)] overflow-hidden ${
          windowMaximized
            ? 'w-full min-h-screen'
            : 'fixed rounded-[var(--pb-radius-lg)] border border-[var(--pb-border-strong)] shadow-2xl'
        }`}
        style={
          windowMaximized
            ? undefined
            : {
                left: `${winPos.x}px`,
                top: `${winPos.y}px`,
                width: `${winSize.width}px`,
                height: `${winSize.height}px`,
                maxWidth: 'calc(100vw - 16px)',
                maxHeight: 'calc(100vh - 16px)',
              }
        }
      >
        {/* Single Unified 42px Top Bar — Site Tabs, Download, Settings, Theme & Window Controls */}
        <UnifiedTopBar
          route={route}
          sessions={store.sessions}
          activeSessionId={store.activeSessionId}
          activeDownloadsCount={activeDownloadsCount}
          isDark={isDark}
          isMaximized={windowMaximized}
          onSelectHome={() => setRoute(RouteId.Home)}
          onSelectSessionTab={(id) => {
            store.setActiveSession(id);
            setRoute(RouteId.Browser);
          }}
          onAddSession={() => setAddModalOpen(true)}
          onSelectRoute={setRoute}
          onToggleTheme={handleToggleTheme}
          onMinimize={() => setWindowMinimized(true)}
          onToggleMaximize={() => setWindowMaximized((prev) => !prev)}
          onClose={() => setCloseConfirmOpen(true)}
          onStartDrag={(e) => startWindowDrag('move', e)}
        />

        {/* Full-Height, Full-Width Content Viewport (Zero wasted bottom/side bars) */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-5 max-w-[1480px] w-full mx-auto">
          {route === RouteId.Home && (
            <HomeHubView
              sessions={store.sessions}
              activeDownloadsCount={activeDownloadsCount}
              completedDownloadsCount={completedDownloadsCount}
              concurrentFragments={store.settings.concurrentFragments}
              onOpenSession={(id) => {
                store.setActiveSession(id);
                setRoute(RouteId.Browser);
              }}
              onOpenNewSession={() => setAddModalOpen(true)}
              onOpenCredentials={openCredentialsModal}
              onToggleSuspend={store.toggleSuspendSession}
              onToggleMute={store.toggleMuteSession}
              onClearCache={store.clearSessionCache}
              onDeleteSession={store.deleteSession}
              onQuickDownload={(url, quality) => handleQuickDownloadUrl(url, quality, store.activeSessionId)}
              onOpenDownloader={() => setRoute(RouteId.Downloader)}
            />
          )}

          {route === RouteId.Browser && (
            <BrowserSimulatorView
              sessions={store.sessions}
              activeSessionId={store.activeSessionId}
              onToggleMute={store.toggleMuteSession}
              onToggleSuspend={store.toggleSuspendSession}
              onUpdateUrl={store.updateSessionUrl}
              onDownloadMedia={handleDownloadPost}
              onQuickDownloadUrl={(url, quality, sessionId) =>
                handleQuickDownloadUrl(url, quality, sessionId)
              }
            />
          )}

          {route === RouteId.Downloader && (
            <DownloaderView
              downloads={store.downloads}
              sessions={store.sessions}
              activeSessionId={store.activeSessionId}
              settings={store.settings}
              onUpdateSettings={store.updateSettings}
              onEnqueue={store.enqueueDownload}
              onEnqueueBatch={store.enqueueBatchDownloads}
              onPause={store.pauseDownload}
              onResume={store.resumeDownload}
              onCancel={store.cancelDownload}
              onRetry={store.retryDownload}
              onRemove={store.removeDownload}
              onClearCompleted={store.clearCompletedDownloads}
              onCopy={handleCopy}
            />
          )}

          {route === RouteId.Architecture && <ArchitectureView onCopy={handleCopy} />}

          {route === RouteId.Settings && (
            <SettingsView
              settings={store.settings}
              onUpdateSettings={store.updateSettings}
              onUpdateToolPath={store.updateToolPath}
              onProbeTools={store.runToolProbe}
              onResetAll={store.resetAll}
            />
          )}
        </main>

        {/* Interactive Resize Handles when in Windowed (Restored) Mode */}
        {!windowMaximized && (
          <>
            <div
              onMouseDown={(e) => startWindowDrag('resize-e', e)}
              aria-hidden="true"
              className="absolute top-[var(--pb-topbar-height)] right-0 bottom-3 w-1.5 cursor-ew-resize hover:bg-[var(--pb-accent)]/40 transition-colors"
            />
            <div
              onMouseDown={(e) => startWindowDrag('resize-s', e)}
              aria-hidden="true"
              className="absolute left-0 right-3 bottom-0 h-1.5 cursor-ns-resize hover:bg-[var(--pb-accent)]/40 transition-colors"
            />
            <div
              onMouseDown={(e) => startWindowDrag('resize-se', e)}
              aria-label="Resize window"
              title="Drag to resize"
              className="absolute right-0 bottom-0 w-3.5 h-3.5 cursor-nwse-resize"
            />
          </>
        )}
      </div>

      {/* Add Account & Optional Saved Login Modal */}
      <Modal
        open={addModalOpen}
        title="Add Account Sandbox"
        description="Creates an isolated cookie partition. Saved passwords are stored in Windows Credential Manager inside the desktop app."
        onClose={() => setAddModalOpen(false)}
      >
        <form onSubmit={handleCreateSession} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-[var(--pb-text-secondary)]">Platform</span>
            <div className="grid grid-cols-3 gap-2">
              {PLATFORM_LIST.map((p) => {
                const selected = newPlatform === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setNewPlatform(p.id)}
                    className={`h-10 px-2 rounded-[var(--pb-radius-sm)] border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      selected
                        ? 'border-[var(--pb-accent)] bg-[var(--pb-accent-soft)] text-[var(--pb-text-primary)]'
                        : 'border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)] text-[var(--pb-text-secondary)] hover:bg-[var(--pb-bg-hover)]'
                    }`}
                  >
                    <PlatformGlyph platform={p.id} className="w-3.5 h-3.5" />
                    <span>{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <InputField
            label="Account Name"
            placeholder="e.g., Instagram Shop"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            required
          />

          <InputField
            label="Email / Username (optional)"
            placeholder="e.g., you@email.com"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="new-acct-password"
              className="text-xs font-medium text-[var(--pb-text-secondary)]"
            >
              Password (optional — saved in OS Credential Manager)
            </label>
            <div className="relative flex items-center">
              <input
                id="new-acct-password"
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Leave blank to sign in manually inside sandbox"
                autoComplete="new-password"
                className="h-9 w-full pl-3 pr-9 rounded-[var(--pb-radius-sm)] bg-[var(--pb-bg-surface)] border border-[var(--pb-border-hairline)] text-sm text-[var(--pb-text-primary)] placeholder:text-[var(--pb-text-muted)] focus:outline-none focus:border-[var(--pb-accent)]"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((v) => !v)}
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 p-1 text-[var(--pb-text-muted)] hover:text-[var(--pb-text-primary)] cursor-pointer"
              >
                {showNewPassword ? <RiEyeOffLine className="w-4 h-4" /> : <RiEyeLine className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--pb-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={newAutoLogin}
              onChange={(e) => setNewAutoLogin(e.target.checked)}
              className="accent-[var(--pb-accent)] w-3.5 h-3.5"
            />
            <span>Keep logged in across restarts (persistent cookies + auto-fill)</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Add to Home
            </Button>
          </div>
        </form>
      </Modal>

      {/* Saved Login / Password Vault Modal */}
      <Modal
        open={Boolean(credTarget)}
        title={credTarget ? `Saved Login · ${credTarget.label}` : 'Saved Login'}
        description="In the Windows Rust app, passwords are encrypted via Windows Credential Manager and never written to plaintext files."
        onClose={() => setCredTarget(null)}
      >
        <form onSubmit={handleSaveCredentials} className="flex flex-col gap-4">
          <InputField
            label="Email / Username"
            value={credUsername}
            onChange={(e) => setCredUsername(e.target.value)}
            required
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="vault-password"
              className="text-xs font-medium text-[var(--pb-text-secondary)]"
            >
              Password
            </label>
            <div className="relative flex items-center">
              <input
                id="vault-password"
                type={showCredPassword ? 'text' : 'password'}
                value={credPassword}
                onChange={(e) => setCredPassword(e.target.value)}
                placeholder={
                  credTarget?.hasSavedPassword
                    ? 'Enter new password to replace saved entry'
                    : 'Enter password to store in vault'
                }
                autoComplete="new-password"
                className="h-9 w-full pl-3 pr-9 rounded-[var(--pb-radius-sm)] bg-[var(--pb-bg-surface)] border border-[var(--pb-border-hairline)] text-sm text-[var(--pb-text-primary)] placeholder:text-[var(--pb-text-muted)] focus:outline-none focus:border-[var(--pb-accent)]"
              />
              <button
                type="button"
                onClick={() => setShowCredPassword((v) => !v)}
                aria-label={showCredPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 p-1 text-[var(--pb-text-muted)] hover:text-[var(--pb-text-primary)] cursor-pointer"
              >
                {showCredPassword ? <RiEyeOffLine className="w-4 h-4" /> : <RiEyeLine className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--pb-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={credAutoLogin}
              onChange={(e) => setCredAutoLogin(e.target.checked)}
              className="accent-[var(--pb-accent)] w-3.5 h-3.5"
            />
            <span>Auto-login when opening this sandbox</span>
          </label>

          <div className="flex items-center justify-between gap-2 pt-2">
            {credTarget?.hasSavedPassword ? (
              <Button
                variant="ghost"
                onClick={() => {
                  store.removeSessionCredentials(credTarget.id);
                  setCredTarget(null);
                }}
              >
                <span className="text-[var(--pb-status-danger)]">Remove Saved</span>
              </Button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setCredTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary">
                Save Login
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Close Confirmation Modal */}
      <Modal
        open={closeConfirmOpen}
        title={`Close ${APP_NAME}?`}
        description="Active downloads will pause safely and all accounts and saved logins stay persisted."
        onClose={() => setCloseConfirmOpen(false)}
      >
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={() => setCloseConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setCloseConfirmOpen(false);
              setWindowClosed(true);
            }}
          >
            Close Window
          </Button>
        </div>
      </Modal>

      {/* Inline Toast (compact top-right so bottom stays completely clear) */}
      {store.toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-[var(--pb-radius-md)] bg-[var(--pb-text-primary)] text-[var(--pb-bg-surface)] text-xs font-medium shadow-lg"
        >
          {store.toast}
        </div>
      )}
    </div>
  );
}
