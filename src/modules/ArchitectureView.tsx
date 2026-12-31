import { useMemo, useState } from 'react';
import { RiCheckLine, RiFileCopyLine } from '@remixicon/react';
import { Button } from '../components/Button';
import { SectionHeader } from '../components/SectionHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { SOURCE_FILE_REGISTRY } from '../registry/sourceTreeRegistry';
import {
  getDisplayVersion,
  getWindowsArtifactName,
  MAIN_STACK,
} from '../registry/versionRegistry';

export interface ArchitectureViewProps {
  onCopy: (text: string, label: string) => void;
}

type GroupFilter = 'all' | 'Rust Core' | 'Slint UI' | 'CI & Roadmap';

export function ArchitectureView({ onCopy }: ArchitectureViewProps) {
  const [group, setGroup] = useState<GroupFilter>('all');
  const [selectedPath, setSelectedPath] = useState(SOURCE_FILE_REGISTRY[0].path);
  const [copied, setCopied] = useState(false);

  const visibleFiles = useMemo(
    () =>
      group === 'all'
        ? SOURCE_FILE_REGISTRY
        : SOURCE_FILE_REGISTRY.filter((f) => f.group === group),
    [group],
  );

  const activeFile =
    visibleFiles.find((f) => f.path === selectedPath) ?? visibleFiles[0];

  const handleCopy = () => {
    onCopy(activeFile.snippet, activeFile.path);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        title="Rust & Slint Source"
        description={`Main Windows application lives in /prismbox/ (${MAIN_STACK}). This React app is strictly the interactive simulator.`}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-[var(--pb-border-hairline)] text-xs text-[var(--pb-text-secondary)]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            Version: <strong className="font-[var(--pb-font-mono)] text-[var(--pb-text-primary)]">{getDisplayVersion()}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Release archive:{' '}
            <strong className="font-[var(--pb-font-mono)] text-[var(--pb-text-primary)]">
              {getWindowsArtifactName()}
            </strong>
          </span>
        </div>
        <span className="text-[var(--pb-text-muted)]">100% Free & Open Source</span>
      </div>

      <SegmentedControl<GroupFilter>
        ariaLabel="Filter source files by layer"
        value={group}
        onChange={setGroup}
        options={[
          { id: 'all', label: 'All Files', count: SOURCE_FILE_REGISTRY.length },
          {
            id: 'Rust Core',
            label: 'Rust Core',
            count: SOURCE_FILE_REGISTRY.filter((f) => f.group === 'Rust Core').length,
          },
          {
            id: 'Slint UI',
            label: 'Slint UI',
            count: SOURCE_FILE_REGISTRY.filter((f) => f.group === 'Slint UI').length,
          },
          {
            id: 'CI & Roadmap',
            label: 'CI & Roadmap',
            count: SOURCE_FILE_REGISTRY.filter((f) => f.group === 'CI & Roadmap').length,
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* File List */}
        <div className="lg:col-span-5 rounded-[var(--pb-radius-lg)] border border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)] divide-y divide-[var(--pb-border-hairline)]">
          {visibleFiles.map((file) => {
            const selected = file.path === activeFile.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[var(--pb-accent-soft)]'
                    : 'hover:bg-[var(--pb-bg-canvas)]'
                }`}
              >
                <div className="text-xs font-[var(--pb-font-mono)] font-medium text-[var(--pb-text-primary)] truncate">
                  {file.path}
                </div>
                <div className="text-xs text-[var(--pb-text-muted)] mt-1 leading-snug">
                  {file.summary}
                </div>
              </button>
            );
          })}
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-7 rounded-[var(--pb-radius-lg)] border border-[var(--pb-border-hairline)] bg-[var(--pb-bg-surface)] overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--pb-border-hairline)]">
            <span className="text-xs font-[var(--pb-font-mono)] font-medium text-[var(--pb-text-primary)] truncate">
              {activeFile.path}
            </span>
            <Button size="sm" variant="ghost" onClick={handleCopy}>
              {copied ? (
                <RiCheckLine className="w-3.5 h-3.5 text-[var(--pb-status-success)]" />
              ) : (
                <RiFileCopyLine className="w-3.5 h-3.5" />
              )}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </Button>
          </div>
          <pre className="p-4 text-xs font-[var(--pb-font-mono)] text-[var(--pb-text-primary)] overflow-x-auto leading-relaxed bg-[var(--pb-bg-canvas)]">
            {activeFile.snippet}
          </pre>
        </div>
      </div>
    </div>
  );
}
