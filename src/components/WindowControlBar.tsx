import { Minus, Moon, Square, Sun, X, Copy } from 'lucide-react';
import { APP_NAME, getDisplayVersion } from '../registry/versionRegistry';
import { AppIcon } from './AppIcon';

export interface WindowControlBarProps {
  isDark: boolean;
  isMaximized: boolean;
  onToggleTheme: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onClose: () => void;
}

/**
 * Custom frameless desktop window control bar (Light & Dark theme aware).
 * Mirrors /prismbox/ui/components/window_controls.slint.
 */
export function WindowControlBar({
  isDark,
  isMaximized,
  onToggleTheme,
  onMinimize,
  onToggleMaximize,
  onClose,
}: WindowControlBarProps) {
  return (
    <div
      role="region"
      aria-label="Window controls"
      className="h-[var(--pb-titlebar-height)] shrink-0 flex items-center justify-between border-b border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)] select-none"
    >
      {/* Left: App icon, title & version */}
      <div className="flex items-center gap-2 pl-3 min-w-0">
        <AppIcon size={18} className="shrink-0" />
        <span className="font-[var(--pb-font-display)] text-xs font-bold tracking-tight text-[var(--pb-text-primary)] whitespace-nowrap">
          {APP_NAME}
        </span>
        <span className="font-[var(--pb-font-mono)] text-[11px] text-[var(--pb-text-muted)] tabular-nums whitespace-nowrap">
          {getDisplayVersion()}
        </span>
      </div>

      {/* Right: Theme switch + Minimize / Maximize / Close */}
      <div className="flex items-center h-full shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="h-full px-3 inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--pb-text-secondary)] hover:text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)] transition-colors duration-150 cursor-pointer whitespace-nowrap"
        >
          {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
        </button>

        <button
          type="button"
          onClick={onMinimize}
          aria-label="Minimize window"
          title="Minimize"
          className="h-full w-11 inline-flex items-center justify-center text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)] transition-colors duration-150 cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" strokeWidth={1.75} />
        </button>

        <button
          type="button"
          onClick={onToggleMaximize}
          aria-label={isMaximized ? 'Restore window size' : 'Maximize window'}
          title={isMaximized ? 'Restore' : 'Maximize'}
          className="h-full w-11 inline-flex items-center justify-center text-[var(--pb-text-primary)] hover:bg-[var(--pb-bg-hover)] transition-colors duration-150 cursor-pointer"
        >
          {isMaximized ? (
            <Copy className="w-3 h-3 rotate-90" strokeWidth={1.75} />
          ) : (
            <Square className="w-3 h-3" strokeWidth={1.75} />
          )}
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close window"
          title="Close"
          className="h-full w-11 inline-flex items-center justify-center text-[var(--pb-text-primary)] hover:bg-[var(--pb-close-hover)] hover:text-[var(--pb-close-hover-fg)] transition-colors duration-150 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" strokeWidth={1.85} />
        </button>
      </div>
    </div>
  );
}
