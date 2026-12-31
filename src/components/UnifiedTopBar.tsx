import {
  RiAddLine,
  RiCheckboxBlankLine,
  RiCloseLine,
  RiCodeSSlashLine,
  RiDownload2Line,
  RiFileCopyLine,
  RiHome5Line,
  RiMoonLine,
  RiSettings3Line,
  RiSubtractLine,
  RiSunLine,
} from '@remixicon/react';
import { APP_NAME, getDisplayVersion } from '../registry/versionRegistry';
import { RouteId, SandboxSession, SessionState } from '../types';
import { AppIcon } from './AppIcon';
import { PlatformGlyph } from './PlatformGlyph';

export interface UnifiedTopBarProps {
  route: RouteId;
  sessions: SandboxSession[];
  activeSessionId: string;
  activeDownloadsCount: number;
  isDark: boolean;
  isMaximized: boolean;
  onSelectHome: () => void;
  onSelectSessionTab: (sessionId: string) => void;
  onAddSession: () => void;
  onSelectRoute: (route: RouteId) => void;
  onToggleTheme: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
  onStartDrag: (e: React.MouseEvent<HTMLElement>) => void;
}

/**
 * Single unified 42px top bar combining:
 * App icon, Home, site/sandbox tabs (+), draggable spacer,
 * Download, Settings, Source, Theme toggle, and Minimize / Maximize / Close.
 * Mirrors /prismbox/ui/components/window_controls.slint.
 */
export function UnifiedTopBar({
  route,
  sessions,
  activeSessionId,
  activeDownloadsCount,
  isDark,
  isMaximized,
  onSelectHome,
  onSelectSessionTab,
  onAddSession,
  onSelectRoute,
  onToggleTheme,
  onMinimize,
  onToggleMaximize,
  onClose,
  onStartDrag,
}: UnifiedTopBarProps) {
  return (
    <header
      role="banner"
      aria-label="Unified window bar"
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        onStartDrag(e);
      }}
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        onToggleMaximize();
      }}
      className={`h-[var(--pb-topbar-height)] shrink-0 flex items-center gap-1 border-b border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)] select-none ${
        isMaximized ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* App Icon + Home */}
      <div className="flex items-center gap-1 pl-2.5 shrink-0">
        <button
          type="button"
          onClick={onSelectHome}
          title={`${APP_NAME} ${getDisplayVersion()} — Home`}
          aria-label="Go to Home"
          className={`h-7 px-2 inline-flex items-center gap-1.5 rounded-[var(--pb-radius-sm)] transition-colors cursor-pointer whitespace-nowrap ${
            route === RouteId.Home
              ? 'bg-[var(--pb-bg-subtle)] text-[var(--pb-text-primary)]'
              : 'text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)]'
          }`}
        >
          <AppIcon size={17} className="shrink-0" />
          <RiHome5Line className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>

      <span className="h-4 w-px bg-[var(--pb-border-hairline)] mx-0.5 shrink-0" aria-hidden="true" />

      {/* Scrollable Site / Sandbox Tabs */}
      <div
        role="tablist"
        aria-label="Site tabs"
        className="flex items-center gap-1 overflow-x-auto min-w-0 max-w-[60vw] sm:max-w-none no-scrollbar py-1"
      >
        {sessions.map((s) => {
          const isActive = route === RouteId.Browser && s.id === activeSessionId;
          return (
            <button
              key={s.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => onSelectSessionTab(s.id)}
              title={`${s.label} (${s.accountHandle})`}
              className={`relative h-[30px] px-2.5 rounded-[var(--pb-radius-sm)] inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                isActive
                  ? 'bg-[var(--pb-bg-canvas)] text-[var(--pb-text-primary)] border-[var(--pb-border-hairline)]'
                  : 'bg-transparent border-transparent text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)]'
              }`}
            >
              <PlatformGlyph platform={s.platform} className="w-3.5 h-3.5 shrink-0" />
              <span className="max-w-[116px] truncate hidden sm:inline">{s.label}</span>
              {s.state === SessionState.Suspended && (
                <span className="text-[10px] text-[var(--pb-text-muted)] hidden md:inline">·</span>
              )}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-2.5 right-2.5 -bottom-[1px] h-[2px] rounded-full bg-[var(--pb-accent)]"
                />
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onAddSession}
          aria-label="Add new site session"
          title="Add account sandbox"
          className="h-7 w-7 rounded-[var(--pb-radius-sm)] inline-flex items-center justify-center text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)] transition-colors shrink-0 cursor-pointer"
        >
          <RiAddLine className="w-4 h-4" />
        </button>
      </div>

      {/* Flexible Draggable Spacer */}
      <div className="flex-1 min-w-[12px] h-full" />

      {/* Right Action Icons + Theme + Window Control Buttons */}
      <div className="flex items-center h-full shrink-0">
        <button
          type="button"
          onClick={() => onSelectRoute(RouteId.Downloader)}
          aria-label="Download manager"
          title="Superfast Download Manager"
          className={`h-7 px-2 mx-0.5 rounded-[var(--pb-radius-sm)] inline-flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
            route === RouteId.Downloader
              ? 'bg-[var(--pb-accent)] text-[var(--pb-accent-fg)]'
              : 'text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)]'
          }`}
        >
          <RiDownload2Line className="w-4 h-4 shrink-0" />
          {activeDownloadsCount > 0 && (
            <span className="tabular-nums text-[11px]">{activeDownloadsCount}</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelectRoute(RouteId.Architecture)}
          aria-label="Rust source & release workflow"
          title="Rust, Slint & GitHub Release YAML"
          className={`h-7 w-7 mx-0.5 rounded-[var(--pb-radius-sm)] hidden md:inline-flex items-center justify-center transition-colors cursor-pointer ${
            route === RouteId.Architecture
              ? 'bg-[var(--pb-bg-subtle)] text-[var(--pb-text-primary)]'
              : 'text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)]'
          }`}
        >
          <RiCodeSSlashLine className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onSelectRoute(RouteId.Settings)}
          aria-label="Settings"
          title="Settings"
          className={`h-7 w-7 mx-0.5 rounded-[var(--pb-radius-sm)] inline-flex items-center justify-center transition-colors cursor-pointer ${
            route === RouteId.Settings
              ? 'bg-[var(--pb-bg-subtle)] text-[var(--pb-text-primary)]'
              : 'text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)]'
          }`}
        >
          <RiSettings3Line className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Light theme' : 'Dark theme'}
          className="h-7 w-7 mx-0.5 rounded-[var(--pb-radius-sm)] inline-flex items-center justify-center text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)] transition-colors cursor-pointer"
        >
          {isDark ? <RiSunLine className="w-4 h-4" /> : <RiMoonLine className="w-4 h-4" />}
        </button>

        <span className="h-4 w-px bg-[var(--pb-border-hairline)] mx-1 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={onMinimize}
          aria-label="Minimize window"
          title="Minimize"
          className="h-full w-10 inline-flex items-center justify-center text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)] transition-colors cursor-pointer"
        >
          <RiSubtractLine className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleMaximize}
          aria-label={isMaximized ? 'Restore window size' : 'Maximize window'}
          title={isMaximized ? 'Restore' : 'Maximize'}
          className="h-full w-10 inline-flex items-center justify-center text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)] transition-colors cursor-pointer"
        >
          {isMaximized ? (
            <RiFileCopyLine className="w-3.5 h-3.5" />
          ) : (
            <RiCheckboxBlankLine className="w-3.5 h-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close window"
          title="Close"
          className="h-full w-10 inline-flex items-center justify-center text-[var(--pb-text-primary)] hover:bg-[var(--pb-close-hover)] hover:text-[var(--pb-close-hover-fg)] transition-colors cursor-pointer"
        >
          <RiCloseLine className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
