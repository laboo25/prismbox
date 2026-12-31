use std::sync::Arc;
use tokio::sync::{mpsc, Semaphore};

use crate::modules::config::AppConfig;
use crate::modules::downloader::{execute_download, DownloadRequest, ProgressEvent};

/// Bounded parallel download queue powered by a Tokio Semaphore.
/// Prevents saturating disk I/O while keeping throughput maximized.
pub struct QueueManager {
    semaphore: Arc<Semaphore>,
    event_tx: mpsc::Sender<ProgressEvent>,
}

impl QueueManager {
    pub fn new(max_concurrent: u8, event_tx: mpsc::Sender<ProgressEvent>) -> Self {
        let permits = max_concurrent.clamp(1, 8) as usize;
        Self {
            semaphore: Arc::new(Semaphore::new(permits)),
            event_tx,
        }
    }

    pub fn enqueue(&self, req: DownloadRequest, cfg: AppConfig) {
        let sem = Arc::clone(&self.semaphore);
        let tx = self.event_tx.clone();

        tokio::spawn(async move {
            let Ok(_permit) = sem.acquire_owned().await else {
                return;
            };
            if let Err(err) = execute_download(req.clone(), cfg, tx.clone()).await {
                let _ = tx
                    .send(ProgressEvent {
                        job_id: req.job_id,
                        percent: 0.0,
                        speed_label: "Error".into(),
                        eta_label: "--".into(),
                        status_line: err.to_string(),
                        done: false,
                        failed: true,
                    })
                    .await;
            }
        });
    }

    pub fn enqueue_batch(&self, requests: Vec<DownloadRequest>, cfg: AppConfig) {
        for req in requests {
            self.enqueue(req, cfg.clone());
        }
    }
}
