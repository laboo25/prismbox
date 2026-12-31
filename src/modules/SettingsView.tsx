import {
  RiCheckboxCircleLine,
  RiDownload2Line,
  RiRefreshLine,
  RiRestartLine,
} from '@remixicon/react';
import { AppIcon } from '../components/AppIcon';
import { Button } from '../components/Button';
import { InputField } from '../components/InputField';
import { SectionHeader } from '../components/SectionHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { TOOL_LIST } from '../registry/toolRegistry';
import {
  ALPHA_PHASES,
  getDisplayVersion,
  getWindowsArtifactName,
  RELEASE_CHANNEL,
} from '../registry/versionRegistry';
import { AppSettings, ThemePreference, ToolId } from '../types';

export interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateToolPath: (toolId: ToolId, path: string) => void;
  onProbeTools: () => void;
  onResetAll: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onUpdateToolPath,
  onProbeTools,
  onResetAll,
}: SettingsViewProps) {
  return (
    <div className="flex flex-col gap-8 max-w-4xl">
      <SectionHeader
        title="Settings"
        description="Configure global theme tokens, app icon assets, local open-source CLI tool paths, and sandbox memory behavior."
      />

      {/* Brand Icon 2027 Minimal Flat Showcase */}
      <section className="flex flex-col gap-4 pb-6 border-b border-[var(--pb-border-hairline)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--pb-text-primary)]">
              App Icon (2027 Minimal Flat)
            </h3>
            <p className="text-xs text-[var(--pb-text-muted)] mt-0.5">
              Source vector saved at <span className="font-[var(--pb-font-mono)]">prismbox/assets/prismbox-icon.svg</span>.
            </p>
          </div>
          <a
            href="/prismbox-icon.svg"
            download="prismbox-icon.svg"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--pb-radius-sm)] border border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)] hover:bg-[var(--pb-bg-hover)] text-xs font-medium text-[var(--pb-text-primary)] transition-colors whitespace-nowrap"
          >
            <RiDownload2Line className="w-3.5 h-3.5" />
            <span>Download SVG</span>
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-[var(--pb-radius-md)] border border-[var(--pb-border-hairline)] bg-[#1C1C1C] p-4 flex flex-col items-center justify-center gap-2">
            <img
              src="/src/assets/images/prismbox_app_icon_2027_1798741182346.jpg"
              alt="PrismBox 2027 minimal flat desktop app icon"
              referrerPolicy="no-referrer"
              className="w-20 h-20 rounded-2xl object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <span className="text-xs text-neutral-400">Rendered Concept</span>
          </div>

          <div className="rounded-[var(--pb-radius-md)] border border-[var(--pb-border-hairline)] bg-[#F4F6F9] p-4 flex flex-col items-center justify-center gap-2">
            <AppIcon size={64} />
            <span className="text-xs text-neutral-600">Vector · Light Surface</span>
          </div>

          <div className="rounded-[var(--pb-radius-md)] border border-[var(--pb-border-hairline)] bg-[#121212] p-4 flex flex-col items-center justify-center gap-2">
            <AppIcon size={64} />
            <span className="text-xs text-neutral-400">Vector · Dark Surface</span>
          </div>
        </div>
      </section>

      {/* Appearance & Tokens */}
      <section className="flex flex-col gap-4 pb-6 border-b border-[var(--pb-border-hairline)]">
        <div>
          <h3 className="text-sm font-semibold text-[var(--pb-text-primary)]">
            Appearance
          </h3>
          <p className="text-xs text-[var(--pb-text-muted)] mt-0.5">
            Backed by centralized tokens in src/styles/tokens.css and prismbox/ui/tokens.slint.
          </p>
        </div>
        <SegmentedControl<ThemePreference>
          ariaLabel="Theme preference"
          value={settings.theme}
          onChange={(theme) => onUpdateSettings({ theme })}
          options={[
            { id: ThemePreference.Light, label: 'Light' },
            { id: ThemePreference.Dark, label: 'Dark' },
            { id: ThemePreference.System, label: 'System' },
          ]}
        />
      </section>

      {/* Download Defaults */}
      <section className="flex flex-col gap-4 pb-6 border-b border-[var(--pb-border-hairline)]">
        <h3 className="text-sm font-semibold text-[var(--pb-text-primary)]">
          Downloads & Memory Saver
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputField
            label="Output Directory"
            value={settings.downloadDir}
            onChange={(e) => onUpdateSettings({ downloadDir: e.target.value })}
            monospace
          />
          <InputField
            label="Idle Suspend Timeout (minutes)"
            type="number"
            min={5}
            max={120}
            value={settings.idleSuspendMinutes}
            onChange={(e) =>
              onUpdateSettings({ idleSuspendMinutes: Math.max(5, Number(e.target.value) || 15) })
            }
            monospace
          />
        </div>

        <div className="flex flex-wrap gap-6 pt-1">
          <label className="flex items-center gap-2 text-sm text-[var(--pb-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={settings.autoRemuxMp4}
              onChange={(e) => onUpdateSettings({ autoRemuxMp4: e.target.checked })}
              className="accent-[var(--pb-accent)] w-4 h-4"
            />
            <span>Auto-remux merged streams to MP4 with ffmpeg</span>
          </label>
          <label className="flex items-center gap-2 text-sm text-[var(--pb-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={settings.embedMetadata}
              onChange={(e) => onUpdateSettings({ embedMetadata: e.target.checked })}
              className="accent-[var(--pb-accent)] w-4 h-4"
            />
            <span>Embed source metadata into downloads</span>
          </label>
        </div>
      </section>

      {/* Local CLI Tools */}
      <section className="flex flex-col gap-4 pb-6 border-b border-[var(--pb-border-hairline)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[var(--pb-text-primary)]">
              Local Open-Source Tools
            </h3>
            <p className="text-xs text-[var(--pb-text-muted)] mt-0.5">
              Leave blank to auto-resolve binaries from your Windows PATH.
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={onProbeTools}>
            <RiRefreshLine className="w-3.5 h-3.5" />
            <span>Re-check PATH</span>
          </Button>
        </div>

        <div className="flex flex-col gap-4">
          {TOOL_LIST.map((tool) => {
            const runtime = settings.tools[tool.id];
            return (
              <div
                key={tool.id}
                className="rounded-[var(--pb-radius-md)] border border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)] p-4 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="font-[var(--pb-font-mono)] text-sm font-semibold text-[var(--pb-text-primary)]">
                      {tool.name}
                    </span>
                    <span className="text-xs text-[var(--pb-text-muted)] ml-2">
                      {tool.license} · {tool.role}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-[var(--pb-status-success)] tabular-nums">
                    Detected ({runtime.detectedVersion})
                  </span>
                </div>
                <InputField
                  placeholder={`Auto-resolved from PATH (${tool.defaultBinary})`}
                  value={runtime.customPath}
                  onChange={(e) => onUpdateToolPath(tool.id, e.target.value)}
                  monospace
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Alpha Phase Status */}
      <section className="flex flex-col gap-4 pb-6 border-b border-[var(--pb-border-hairline)]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-[var(--pb-text-primary)]">
            Alpha Release Checklist ({getDisplayVersion()} · {RELEASE_CHANNEL})
          </h3>
          <span className="text-xs font-[var(--pb-font-mono)] text-[var(--pb-text-muted)]">
            {getWindowsArtifactName()}
          </span>
        </div>

        <div className="flex flex-col divide-y divide-[var(--pb-border-hairline)] rounded-[var(--pb-radius-md)] border border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)]">
          {ALPHA_PHASES.map((phase) => (
            <div key={phase.id} className="p-3.5 flex items-start gap-3">
              <RiCheckboxCircleLine className="w-4 h-4 text-[var(--pb-status-success)] shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-medium text-[var(--pb-text-primary)]">
                  {phase.label}
                </div>
                <div className="text-xs text-[var(--pb-text-muted)] mt-0.5">
                  {phase.summary}
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-[var(--pb-text-secondary)]">
          All phases in <span className="font-[var(--pb-font-mono)]">alpha.md</span> are complete. Ready to begin{' '}
          <span className="font-[var(--pb-font-mono)]">beta.md</span> (<span className="tabular-nums">v0.2.0</span>).
        </p>
      </section>

      {/* Reset Simulator */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--pb-text-primary)]">
            Reset Simulator State
          </h3>
          <p className="text-xs text-[var(--pb-text-muted)] mt-0.5">
            Clears localStorage sessions, download history, and custom tool overrides.
          </p>
        </div>
        <Button variant="secondary" onClick={onResetAll}>
          <RiRestartLine className="w-3.5 h-3.5" />
          <span>Reset Defaults</span>
        </Button>
      </section>
    </div>
  );
}
