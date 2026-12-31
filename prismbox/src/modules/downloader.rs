use anyhow::{anyhow, Result};
use serde::{Deserialize, Serialize};
use std::path::Path;
use std::process::Stdio;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;
use tokio::sync::mpsc;

use crate::modules::config::AppConfig;
use crate::modules::media_probe::{classify_media_url, QualityPreset};
use crate::registry::tool_registry::ToolId;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DownloadRequest {
    pub job_id: String,
    pub url: String,
    pub quality: QualityPreset,
    pub tool_override: Option<ToolId>,
    pub cookie_file: Option<String>,
    pub output_dir: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProgressEvent {
    pub job_id: String,
    pub percent: f32,
    pub speed_label: String,
    pub eta_label: String,
    pub status_line: String,
    pub done: bool,
    pub failed: bool,
}

/// Builds a safe, superfast multi-fragment CLI invocation with zero shell string interpolation.
pub fn build_command_args(
    req: &DownloadRequest,
    cfg: &AppConfig,
) -> Result<(String, Vec<String>)> {
    let url = req.url.trim();
    if !(url.starts_with("https://") || url.starts_with("http://")) {
        return Err(anyhow!("Only http:// and https:// URLs are allowed"));
    }

    let route = classify_media_url(url, req.quality);
    let tool = req.tool_override.unwrap_or(route.recommended_tool);

    let bin = match tool {
        ToolId::YtDlp if !cfg.yt_dlp_path.trim().is_empty() => cfg.yt_dlp_path.clone(),
        ToolId::GalleryDl if !cfg.gallery_dl_path.trim().is_empty() => cfg.gallery_dl_path.clone(),
        ToolId::Ffmpeg if !cfg.ffmpeg_path.trim().is_empty() => cfg.ffmpeg_path.clone(),
        _ => tool.binary_name().to_string(),
    };

    let frags = cfg.concurrent_fragments.clamp(1, 16).to_string();
    let mut args: Vec<String> = Vec::new();

    match tool {
        ToolId::YtDlp => {
            // Superfast parallel fragment acceleration & tuned socket buffering
            args.extend([
                "--newline".into(),
                "--no-warnings".into(),
                "--concurrent-fragments".into(),
                frags.clone(),
                "--http-chunk-size".into(),
                "10M".into(),
                "--buffer-size".into(),
                "16K".into(),
                "--retries".into(),
                "infinite".into(),
                "--fragment-retries".into(),
                "infinite".into(),
            ]);

            if cfg.use_aria2c {
                let aria_args = format!("aria2c:-x {frags} -s {frags} -k 1M --file-allocation=none");
                args.extend([
                    "--downloader".into(),
                    "aria2c".into(),
                    "--downloader-args".into(),
                    aria_args,
                ]);
            }

            match req.quality {
                QualityPreset::Best => {
                    args.extend(["-f".into(), "bestvideo*+bestaudio/best".into()]);
                    if cfg.auto_remux_mp4 {
                        args.extend(["--merge-output-format".into(), "mp4".into()]);
                    }
                }
                QualityPreset::Fhd1080 => {
                    args.extend([
                        "-f".into(),
                        "bestvideo[height<=1080]+bestaudio/best[height<=1080]/best".into(),
                        "--merge-output-format".into(),
                        "mp4".into(),
                    ]);
                }
                QualityPreset::AudioOnly => {
                    args.extend([
                        "-x".into(),
                        "--audio-format".into(),
                        "flac".into(),
                        "--audio-quality".into(),
                        "0".into(),
                    ]);
                }
                QualityPreset::OriginalImages => {
                    args.push("--write-all-thumbnails".into());
                }
            }

            if cfg.faststart_remux && req.quality != QualityPreset::AudioOnly {
                args.extend([
                    "--postprocessor-args".into(),
                    "ffmpeg:-movflags +faststart".into(),
                ]);
            }

            if cfg.embed_metadata {
                args.push("--embed-metadata".into());
            }
            if !cfg.ffmpeg_path.trim().is_empty() {
                args.extend(["--ffmpeg-location".into(), cfg.ffmpeg_path.clone()]);
            }
            if let Some(cookies) = &req.cookie_file {
                if Path::new(cookies).exists() {
                    args.extend(["--cookies".into(), cookies.clone()]);
                }
            }

            args.extend([
                "-P".into(),
                req.output_dir.clone(),
                "-o".into(),
                "%(extractor)s/%(uploader)s_%(id)s.%(ext)s".into(),
                "--".into(),
                url.to_string(),
            ]);
        }
        ToolId::GalleryDl => {
            args.extend([
                "-d".into(),
                req.output_dir.clone(),
                "--retries".into(),
                "5".into(),
            ]);
            if let Some(cookies) = &req.cookie_file {
                if Path::new(cookies).exists() {
                    args.extend(["--cookies".into(), cookies.clone()]);
                }
            }
            args.extend(["--".into(), url.to_string()]);
        }
        ToolId::Ffmpeg => {
            let output_file = Path::new(&req.output_dir)
                .join(format!("prismbox_{}.mp4", req.job_id))
                .to_string_lossy()
                .to_string();
            args.extend([
                "-y".into(),
                "-i".into(),
                url.to_string(),
                "-c".into(),
                "copy".into(),
            ]);
            if cfg.faststart_remux {
                args.extend(["-movflags".into(), "+faststart".into()]);
            }
            args.push(output_file);
        }
    }

    Ok((bin, args))
}

/// Runs the selected CLI binary asynchronously and streams live percent, speed, and ETA updates.
pub async fn execute_download(
    req: DownloadRequest,
    cfg: AppConfig,
    tx: mpsc::Sender<ProgressEvent>,
) -> Result<()> {
    let (bin, args) = build_command_args(&req, &cfg)?;

    let mut child = Command::new(&bin)
        .args(&args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()?;

    let stdout = child
        .stdout
        .take()
        .ok_or_else(|| anyhow!("Failed to capture stdout"))?;
    let mut reader = BufReader::new(stdout).lines();

    while let Some(line) = reader.next_line().await? {
        let percent = parse_ytdlp_percent(&line).unwrap_or(0.0);
        let speed_label = parse_token_after(&line, " at ").unwrap_or_default();
        let eta_label = parse_token_after(&line, " ETA ").unwrap_or_default();

        let _ = tx
            .send(ProgressEvent {
                job_id: req.job_id.clone(),
                percent,
                speed_label,
                eta_label,
                status_line: line,
                done: false,
                failed: false,
            })
            .await;
    }

    let status = child.wait().await?;
    let _ = tx
        .send(ProgressEvent {
            job_id: req.job_id,
            percent: if status.success() { 100.0 } else { 0.0 },
            speed_label: if status.success() { "Done".into() } else { "Error".into() },
            eta_label: "00:00".into(),
            status_line: if status.success() {
                "Completed".into()
            } else {
                format!("Exited with status {status}")
            },
            done: status.success(),
            failed: !status.success(),
        })
        .await;

    Ok(())
}

fn parse_ytdlp_percent(line: &str) -> Option<f32> {
    let marker = line.find("[download]")?;
    let rest = &line[marker..];
    let pct_pos = rest.find('%')?;
    let number = rest[..pct_pos].split_whitespace().last()?;
    number.parse::<f32>().ok()
}

fn parse_token_after(line: &str, needle: &str) -> Option<String> {
    let idx = line.find(needle)?;
    let rest = &line[idx + needle.len()..];
    rest.split_whitespace().next().map(|s| s.to_string())
}
