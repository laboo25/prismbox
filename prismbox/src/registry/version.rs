//! Centralized version metadata.
//! Format: major-update.new-feature.fix-bug

pub const APP_NAME: &str = "PrismBox";
pub const APP_VERSION: &str = env!("CARGO_PKG_VERSION");
pub const RELEASE_CHANNEL: &str = "beta";
pub const REPO_SLUG: &str = "prismbox/prismbox";

/// Builds the standardized GitHub Release executable filename for Windows x64.
pub fn windows_release_artifact() -> String {
    format!("{APP_NAME}-v{APP_VERSION}-windows-x64.exe")
}

/// Returns the formatted version string displayed in the desktop UI.
pub fn display_version() -> String {
    format!("v{APP_VERSION}")
}
