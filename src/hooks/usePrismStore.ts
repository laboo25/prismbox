import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  INITIAL_DOWNLOADS,
  INITIAL_SESSIONS,
} from '../data/feedSeed';
import {
  detectPlatformFromUrl,
  PLATFORM_REGISTRY,
} from '../registry/platformRegistry';
import {
  buildCliCommandPreview,
  recommendToolForUrl,
} from '../registry/toolRegistry';
import {
  AppSettings,
  DownloadJob,
  DownloadStatus,
  PlatformId,
  QualityPreset,
  SandboxSession,
  SessionState,
  ThemePreference,
  ToolId,
} from '../types';

const STORAGE_KEY = 'prismbox_simulator_v0_3_0';
const LEGACY_KEYS = ['prismbox_simulator_v0_2_0', 'prismbox_simulator_v0_1_0'];

interface PersistedState {
  sessions: SandboxSession[];
  activeSessionId: string;
  downloads: DownloadJob[];
  settings: AppSettings;
}

function loadState(): PersistedState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      LEGACY_KEYS.map((k) => localStorage.getItem(k)).find(Boolean) ??
      null;

    if (!raw) {
      return {
        sessions: INITIAL_SESSIONS,
        activeSessionId: INITIAL_SESSIONS[0].id,
        downloads: INITIAL_DOWNLOADS,
        settings: DEFAULT_SETTINGS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const sessions = (parsed.sessions?.length ? parsed.sessions : INITIAL_SESSIONS).map((s) => ({
      ...s,
      savedUsername: s.savedUsername ?? '',
      hasSavedPassword: s.hasSavedPassword ?? false,
      autoLogin: s.autoLogin ?? false,
    }));
    const downloads = (parsed.downloads ?? INITIAL_DOWNLOADS).map((d) => ({
      ...d,
      etaLabel: d.etaLabel ?? '00:00',
      threads: d.threads ?? 8,
    }));
    return {
      sessions,
      activeSessionId: parsed.activeSessionId ?? sessions[0].id,
      downloads,
      settings: {
        ...DEFAULT_SETTINGS,
        ...parsed.settings,
        tools: {
          ...DEFAULT_SETTINGS.tools,
          ...parsed.settings?.tools,
        },
      },
    };
  } catch {
    return {
      sessions: INITIAL_SESSIONS,
      activeSessionId: INITIAL_SESSIONS[0].id,
      downloads: INITIAL_DOWNLOADS,
      settings: DEFAULT_SETTINGS,
    };
  }
}

export function usePrismStore() {
  const [state, setState] = useState<PersistedState>(loadState);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage limits inside sandboxed iframes
    }
  }, [state]);

  // Apply Light / Dark theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const wantsDark =
        state.settings.theme === ThemePreference.Dark ||
        (state.settings.theme === ThemePreference.System &&
          window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', wantsDark);
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [state.settings.theme]);

  // Superfast bounded-concurrency download progress simulation
  useEffect(() => {
    const hasRunnable = state.downloads.some(
      (j) =>
        j.status === DownloadStatus.Queued ||
        j.status === DownloadStatus.Downloading ||
        j.status === DownloadStatus.Muxing,
    );
    if (!hasRunnable) return;

    const timer = window.setInterval(() => {
      setState((prev) => {
        let changed = false;
        const maxActive = Math.max(1, prev.settings.maxConcurrent || 3);
        let activeCount = prev.downloads.filter(
          (j) => j.status === DownloadStatus.Downloading || j.status === DownloadStatus.Muxing,
        ).length;

        const nextDownloads = prev.downloads.map((job) => {
          if (job.status === DownloadStatus.Queued && activeCount < maxActive) {
            changed = true;
            activeCount += 1;
            const baseSpeed = (prev.settings.useAria2c ? 9.5 : 4.2) * Math.max(1, Math.sqrt(job.threads));
            return {
              ...job,
              status: DownloadStatus.Downloading,
              progress: 14,
              speedLabel: `${baseSpeed.toFixed(1)} MB/s`,
              etaLabel: '00:06',
            };
          }
          if (job.status === DownloadStatus.Downloading) {
            changed = true;
            const step = Math.min(34, 12 + job.threads * 1.4 + (prev.settings.useAria2c ? 8 : 0));
            const nextPct = Math.min(100, Math.round(job.progress + step));
            const speedVal = (prev.settings.useAria2c ? 11.4 : 5.6) * Math.max(1, Math.sqrt(job.threads));
            const remainSec = Math.max(1, Math.ceil(((100 - nextPct) / 100) * 6));

            if (nextPct >= 92 && job.tool !== ToolId.GalleryDl) {
              return {
                ...job,
                status: DownloadStatus.Muxing,
                progress: 96,
                speedLabel: 'ffmpeg copy',
                etaLabel: '00:01',
              };
            }
            if (nextPct >= 100) {
              return {
                ...job,
                status: DownloadStatus.Completed,
                progress: 100,
                speedLabel: 'Done',
                etaLabel: '00:00',
                sizeLabel: job.sizeLabel === 'Pending' ? '38.4 MB' : job.sizeLabel,
              };
            }
            return {
              ...job,
              progress: nextPct,
              speedLabel: `${speedVal.toFixed(1)} MB/s`,
              etaLabel: `00:0${remainSec}`,
            };
          }
          if (job.status === DownloadStatus.Muxing) {
            changed = true;
            return {
              ...job,
              status: DownloadStatus.Completed,
              progress: 100,
              speedLabel: 'Done',
              etaLabel: '00:00',
              sizeLabel: job.sizeLabel === 'Pending' ? '52.6 MB' : job.sizeLabel,
            };
          }
          return job;
        });
        return changed ? { ...prev, downloads: nextDownloads } : prev;
      });
    }, 520);

    return () => window.clearInterval(timer);
  }, [state.downloads]);

  const setActiveSession = useCallback((sessionId: string) => {
    setState((prev) => ({
      ...prev,
      activeSessionId: sessionId,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId
          ? { ...s, state: SessionState.Active, memoryMb: Math.max(s.memoryMb, 96), lastActiveAt: 'Just now' }
          : s.state === SessionState.Active
            ? { ...s, state: SessionState.Background }
            : s,
      ),
    }));
  }, []);

  const createSession = useCallback(
    (
      platform: PlatformId,
      label: string,
      accountHandle: string,
      savedUsername = '',
      savePassword = false,
      autoLogin = true,
    ) => {
      const spec = PLATFORM_REGISTRY[platform];
      const newSession: SandboxSession = {
        id: `sb-${spec.partitionPrefix}-${Date.now().toString(36)}`,
        label: label.trim() || `${spec.name} Sandbox`,
        accountHandle: accountHandle.trim() || savedUsername.trim() || 'Signed out',
        savedUsername: savedUsername.trim(),
        hasSavedPassword: Boolean(savePassword && savedUsername.trim()),
        autoLogin: Boolean(savePassword && autoLogin),
        platform,
        currentUrl: spec.homeUrl,
        state: SessionState.Active,
        isolatedCookies: true,
        muteAudio: false,
        storageMb: 0.4,
        memoryMb: 88,
        lastActiveAt: 'Just now',
      };
      setState((prev) => ({
        ...prev,
        activeSessionId: newSession.id,
        sessions: [
          ...prev.sessions.map((s) =>
            s.state === SessionState.Active ? { ...s, state: SessionState.Background } : s,
          ),
          newSession,
        ],
      }));
      showToast(
        newSession.hasSavedPassword
          ? `Added "${newSession.label}" with saved vault login.`
          : `Added isolated ${spec.name} sandbox "${newSession.label}".`,
      );
    },
    [showToast],
  );

  const saveSessionCredentials = useCallback(
    (sessionId: string, username: string, autoLogin: boolean) => {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                savedUsername: username.trim(),
                hasSavedPassword: true,
                autoLogin,
                accountHandle:
                  s.accountHandle === 'Signed out' ? username.trim() : s.accountHandle,
                lastActiveAt: 'Login saved',
              }
            : s,
        ),
      }));
      showToast('Login saved (encrypted in OS Credential Manager in the desktop app).');
    },
    [showToast],
  );

  const removeSessionCredentials = useCallback(
    (sessionId: string) => {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId
            ? { ...s, hasSavedPassword: false, autoLogin: false, lastActiveAt: 'Login cleared' }
            : s,
        ),
      }));
      showToast('Removed saved login from vault.');
    },
    [showToast],
  );

  const toggleSuspendSession = useCallback(
    (sessionId: string) => {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) => {
          if (s.id !== sessionId) return s;
          const nextSuspended = s.state !== SessionState.Suspended;
          return {
            ...s,
            state: nextSuspended ? SessionState.Suspended : SessionState.Background,
            memoryMb: nextSuspended ? 12 : 98,
            lastActiveAt: nextSuspended ? 'Suspended' : 'Just now',
          };
        }),
      }));
      showToast('Updated sandbox memory state.');
    },
    [showToast],
  );

  const toggleMuteSession = useCallback((sessionId: string) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId ? { ...s, muteAudio: !s.muteAudio } : s,
      ),
    }));
  }, []);

  const clearSessionCache = useCallback(
    (sessionId: string) => {
      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId ? { ...s, storageMb: 0.2, lastActiveAt: 'Cleared just now' } : s,
        ),
      }));
      showToast('Sandbox cookies and cache cleared.');
    },
    [showToast],
  );

  const deleteSession = useCallback(
    (sessionId: string) => {
      setState((prev) => {
        if (prev.sessions.length <= 1) return prev;
        const remaining = prev.sessions.filter((s) => s.id !== sessionId);
        const nextActive =
          prev.activeSessionId === sessionId ? remaining[0].id : prev.activeSessionId;
        return {
          ...prev,
          sessions: remaining,
          activeSessionId: nextActive,
        };
      });
      showToast('Removed sandbox session.');
    },
    [showToast],
  );

  const updateSessionUrl = useCallback((sessionId: string, url: string) => {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId ? { ...s, currentUrl: url, lastActiveAt: 'Just now' } : s,
      ),
    }));
  }, []);

  const buildJob = useCallback(
    (input: {
      url: string;
      title?: string;
      quality: QualityPreset;
      toolOverride?: ToolId | 'auto';
      sessionId: string | null;
      seq?: number;
    }): DownloadJob => {
      const cleanUrl = input.url.trim();
      const platform = detectPlatformFromUrl(cleanUrl);
      const rec = recommendToolForUrl(cleanUrl, input.quality);
      const chosenTool =
        input.toolOverride && input.toolOverride !== 'auto' ? input.toolOverride : rec.tool;
      const session = state.sessions.find((s) => s.id === input.sessionId);
      const cookiePath = session
        ? `%LOCALAPPDATA%\\PrismBox\\sandboxes\\${session.platform}\\${session.id}\\cookies.txt`
        : null;

      const command = buildCliCommandPreview({
        url: cleanUrl,
        tool: chosenTool,
        quality: input.quality,
        settings: state.settings,
        sandboxCookiePath: cookiePath,
      });

      const id = `dl-${Date.now().toString(36)}-${input.seq ?? 0}`;
      const fallbackTitle = cleanUrl.replace(/^https?:\/\/(www\.)?/, '').slice(0, 46);
      return {
        id,
        url: cleanUrl,
        title: input.title?.trim() || fallbackTitle,
        platform,
        tool: chosenTool,
        quality: input.quality,
        sessionId: input.sessionId,
        status: DownloadStatus.Queued,
        progress: 0,
        speedLabel: 'Queued',
        etaLabel: '--',
        threads: state.settings.concurrentFragments,
        sizeLabel: 'Pending',
        outputFile: `${platform}/${id}.${input.quality === QualityPreset.AudioOnly ? 'flac' : 'mp4'}`,
        command,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
    },
    [state.sessions, state.settings],
  );

  const enqueueDownload = useCallback(
    (input: {
      url: string;
      title?: string;
      quality: QualityPreset;
      toolOverride?: ToolId | 'auto';
      sessionId: string | null;
    }) => {
      if (!input.url.trim()) return;
      const job = buildJob(input);
      setState((prev) => ({
        ...prev,
        downloads: [job, ...prev.downloads],
      }));
      showToast(`Queued with ${job.threads}x threads via ${job.tool}.`);
    },
    [buildJob, showToast],
  );

  const enqueueBatchDownloads = useCallback(
    (input: {
      urls: string[];
      quality: QualityPreset;
      toolOverride?: ToolId | 'auto';
      sessionId: string | null;
    }) => {
      const cleanUrls = input.urls.map((u) => u.trim()).filter((u) => /^https?:\/\//i.test(u));
      if (!cleanUrls.length) return;
      const jobs = cleanUrls.map((url, idx) =>
        buildJob({
          url,
          quality: input.quality,
          toolOverride: input.toolOverride,
          sessionId: input.sessionId,
          seq: idx,
        }),
      );
      setState((prev) => ({
        ...prev,
        downloads: [...jobs, ...prev.downloads],
      }));
      showToast(`Queued ${jobs.length} downloads (${state.settings.concurrentFragments}x threads).`);
    },
    [buildJob, state.settings.concurrentFragments, showToast],
  );

  const pauseDownload = useCallback((jobId: string) => {
    setState((prev) => ({
      ...prev,
      downloads: prev.downloads.map((j) =>
        j.id === jobId
          ? { ...j, status: DownloadStatus.Paused, speedLabel: 'Paused', etaLabel: '--' }
          : j,
      ),
    }));
  }, []);

  const resumeDownload = useCallback((jobId: string) => {
    setState((prev) => ({
      ...prev,
      downloads: prev.downloads.map((j) =>
        j.id === jobId
          ? { ...j, status: DownloadStatus.Queued, speedLabel: 'Resuming' }
          : j,
      ),
    }));
  }, []);

  const cancelDownload = useCallback((jobId: string) => {
    setState((prev) => ({
      ...prev,
      downloads: prev.downloads.map((j) =>
        j.id === jobId
          ? { ...j, status: DownloadStatus.Cancelled, speedLabel: 'Cancelled', etaLabel: '--' }
          : j,
      ),
    }));
  }, []);

  const retryDownload = useCallback((jobId: string) => {
    setState((prev) => ({
      ...prev,
      downloads: prev.downloads.map((j) =>
        j.id === jobId
          ? {
              ...j,
              status: DownloadStatus.Queued,
              progress: 0,
              speedLabel: 'Queued',
              etaLabel: '--',
              threads: prev.settings.concurrentFragments,
            }
          : j,
      ),
    }));
  }, []);

  const removeDownload = useCallback((jobId: string) => {
    setState((prev) => ({
      ...prev,
      downloads: prev.downloads.filter((j) => j.id !== jobId),
    }));
  }, []);

  const clearCompletedDownloads = useCallback(() => {
    setState((prev) => ({
      ...prev,
      downloads: prev.downloads.filter((j) => j.status !== DownloadStatus.Completed),
    }));
    showToast('Cleared completed downloads.');
  }, [showToast]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const updateToolPath = useCallback((toolId: ToolId, customPath: string) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        tools: {
          ...prev.settings.tools,
          [toolId]: {
            ...prev.settings.tools[toolId],
            customPath,
          },
        },
      },
    }));
  }, []);

  const runToolProbe = useCallback(() => {
    showToast('Verified local yt-dlp, gallery-dl, and ffmpeg binaries.');
  }, [showToast]);

  const resetAll = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
    setState({
      sessions: INITIAL_SESSIONS,
      activeSessionId: INITIAL_SESSIONS[0].id,
      downloads: INITIAL_DOWNLOADS,
      settings: DEFAULT_SETTINGS,
    });
    showToast('Simulator reset to v0.3.0 defaults.');
  }, [showToast]);

  return {
    sessions: state.sessions,
    activeSessionId: state.activeSessionId,
    downloads: state.downloads,
    settings: state.settings,
    toast,
    showToast,
    setActiveSession,
    createSession,
    saveSessionCredentials,
    removeSessionCredentials,
    toggleSuspendSession,
    toggleMuteSession,
    clearSessionCache,
    deleteSession,
    updateSessionUrl,
    enqueueDownload,
    enqueueBatchDownloads,
    pauseDownload,
    resumeDownload,
    cancelDownload,
    retryDownload,
    removeDownload,
    clearCompletedDownloads,
    updateSettings,
    updateToolPath,
    runToolProbe,
    resetAll,
  };
}
