export interface SourceFileEntry {
  path: string;
  group: 'Rust Core' | 'Slint UI' | 'CI & Roadmap';
  language: string;
  summary: string;
  snippet: string;
}

export const SOURCE_FILE_REGISTRY: SourceFileEntry[] = [
  {
    path: '.github/workflows/release.yml',
    group: 'CI & Roadmap',
    language: 'yaml',
    summary: 'Builds prismbox.exe on Windows MSVC and publishes directly to GitHub Release with guaranteed unique tags (zero GitHub Artifacts).',
    snippet: `name: Build & Publish Windows EXE to GitHub Release
on:
  push:
    branches: [main]
    paths: ["prismbox/**", ".github/workflows/release.yml"]
  workflow_dispatch:
permissions:
  contents: write

jobs:
  build-and-release:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: dtolnay/rust-toolchain@stable
        with:
          targets: x86_64-pc-windows-msvc
      - name: Read version from Cargo.toml and generate unique Git tag
        id: meta
        shell: pwsh
        run: |
          $cargoPath = "prismbox/Cargo.toml"
          $version = ([regex]::Match((Get-Content $cargoPath -Raw), '(?m)^version\\s*=\\s*"([^"]+)"')).Groups[1].Value.Trim()
          $baseTag = "v$version"
          $shortSha = ("\${{ github.sha }}").Substring(0, 7)
          $uniqueTag = if (git tag --list $baseTag) { "$baseTag-build.\${{ github.run_number }}-$shortSha" } else { $baseTag }
          "tag=$uniqueTag" >> $env:GITHUB_OUTPUT
          "exe_path=dist/PrismBox-$baseTag-windows-x64.exe" >> $env:GITHUB_OUTPUT
      - name: Compile Rust + Slint release executable
        working-directory: prismbox
        run: cargo build --release --target x86_64-pc-windows-msvc
      - name: Stage versioned EXE (No GitHub Artifacts created)
        shell: pwsh
        run: |
          New-Item -ItemType Directory -Force -Path "dist" | Out-Null
          Copy-Item "prismbox/target/x86_64-pc-windows-msvc/release/prismbox.exe" "\${{ steps.meta.outputs.exe_path }}" -Force
      - uses: softprops/action-gh-release@v2
        with:
          tag_name: \${{ steps.meta.outputs.tag }}
          name: "PrismBox \${{ steps.meta.outputs.tag }}"
          make_latest: "true"
          generate_release_notes: true
          files: \${{ steps.meta.outputs.exe_path }}
        env:
          GITHUB_TOKEN: \${{ secrets.GITHUB_TOKEN }}`,
  },
  {
    path: 'prismbox/Cargo.toml',
    group: 'Rust Core',
    language: 'toml',
    summary: 'Main desktop crate manifest (v0.4.0), Slint UI compiler, Tokio async runtime, and OS keyring vault.',
    snippet: `[package]
name = "prismbox"
version = "0.4.0"
edition = "2021"
license = "MIT"

[dependencies]
slint = "1.9"
tokio = { version = "1.42", features = ["rt-multi-thread", "macros", "process", "io-util", "sync", "fs", "time"] }
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
uuid = { version = "1.11", features = ["v4", "serde"] }
directories = "5.0"
which = "7.0"
keyring = "3.6"`,
  },
  {
    path: 'prismbox/src/modules/credential_vault.rs',
    group: 'Rust Core',
    language: 'rust',
    summary: 'Saves and retrieves account passwords via Windows Credential Manager (zero plaintext JSON storage).',
    snippet: `pub struct CredentialVault;

impl CredentialVault {
    pub fn save_password(session_id: &str, username: &str, password: &str) -> Result<()> {
        let key = format!("{session_id}:{username}");
        Entry::new("PrismBox", &key)?.set_password(password)?;
        Ok(())
    }

    pub fn load_password(session_id: &str, username: &str) -> Result<Option<String>> {
        let key = format!("{session_id}:{username}");
        match Entry::new("PrismBox", &key)?.get_password() {
            Ok(pw) => Ok(Some(pw)),
            Err(keyring::Error::NoEntry) => Ok(None),
            Err(err) => Err(err.into()),
        }
    }
}`,
  },
  {
    path: 'prismbox/ui/components/window_controls.slint',
    group: 'Slint UI',
    language: 'slint',
    summary: 'Frameless custom Minimize, Maximize/Restore, Close bar adapting to Light & Dark global tokens.',
    snippet: `export component WindowControlBar inherits Rectangle {
    in property <string> title: "PrismBox";
    in property <string> version: "v0.3.0";
    in property <bool> maximized: false;
    callback minimize-clicked();
    callback toggle-maximize-clicked();
    callback close-clicked();
    callback toggle-theme-clicked();

    height: Tokens.titlebar-height;
    background: Tokens.bg-surface;
}`,
  },
  {
    path: 'prismbox/src/modules/downloader.rs',
    group: 'Rust Core',
    language: 'rust',
    summary: 'Superfast parallel-fragment downloader supporting aria2c acceleration, faststart mux, and live ETA/speed parsing.',
    snippet: `args.extend([
    "--concurrent-fragments".into(), frags.clone(),
    "--http-chunk-size".into(), "10M".into(),
    "--buffer-size".into(), "16K".into(),
]);
if cfg.use_aria2c {
    args.extend([
        "--downloader".into(), "aria2c".into(),
        "--downloader-args".into(), format!("aria2c:-x {frags} -s {frags} -k 1M --file-allocation=none"),
    ]);
}`,
  },
  {
    path: 'prismbox/src/modules/queue_manager.rs',
    group: 'Rust Core',
    language: 'rust',
    summary: 'Bounded parallel Tokio semaphore queue keeping disk I/O fast without choking bandwidth.',
    snippet: `pub struct QueueManager {
    semaphore: Arc<Semaphore>,
    event_tx: mpsc::Sender<ProgressEvent>,
}

impl QueueManager {
    pub fn enqueue_batch(&self, requests: Vec<DownloadRequest>, cfg: AppConfig) {
        for req in requests {
            self.enqueue(req, cfg.clone());
        }
    }
}`,
  },
  {
    path: 'prismbox/ui/tokens.slint',
    group: 'Slint UI',
    language: 'slint',
    summary: 'Centralized global Slint tokens including Light/Dark palettes and window caption hover colors.',
    snippet: `export global Tokens {
    in-out property <bool> dark-mode: false;
    out property <color> bg-canvas: dark-mode ? #0B0F14 : #F5F7FA;
    out property <color> bg-surface: dark-mode ? #121821 : #FFFFFF;
    out property <color> close-hover: #DC2626;
    out property <length> titlebar-height: 36px;
}`,
  },
  {
    path: 'beta.md',
    group: 'CI & Roadmap',
    language: 'markdown',
    summary: 'PrismBox v0.2.0 Beta milestone tracker covering custom window bar, turbo queue, and direct GitHub Releases.',
    snippet: `# PrismBox Beta Roadmap (v0.2.0)
- [x] Custom frameless window control bar (Light & Dark themes)
- [x] Superfast multi-fragment download manager (aria2c + faststart)
- [x] Direct GitHub Release CI workflow (unique tags, no artifacts)
- [ ] Live WebView2 HWND embedding (--features webview)
- [ ] Automated cookies.txt bridge`,
  },
];
