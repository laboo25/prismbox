use anyhow::{Context, Result};
use keyring::Entry;

const SERVICE_NAME: &str = "PrismBox";

/// Securely stores and retrieves sandbox account passwords via the OS keychain
/// (Windows Credential Manager on Windows). Passwords are NEVER written to plaintext JSON.
pub struct CredentialVault;

impl CredentialVault {
    fn entry(session_id: &str, username: &str) -> Result<Entry> {
        let key = format!("{session_id}:{username}");
        Entry::new(SERVICE_NAME, &key).context("Failed to initialize OS keyring entry")
    }

    pub fn save_password(session_id: &str, username: &str, password: &str) -> Result<()> {
        let entry = Self::entry(session_id, username)?;
        entry
            .set_password(password)
            .context("Failed to save password to OS Credential Manager")?;
        Ok(())
    }

    pub fn load_password(session_id: &str, username: &str) -> Result<Option<String>> {
        let entry = Self::entry(session_id, username)?;
        match entry.get_password() {
            Ok(pw) => Ok(Some(pw)),
            Err(keyring::Error::NoEntry) => Ok(None),
            Err(err) => Err(err.into()),
        }
    }

    pub fn delete_password(session_id: &str, username: &str) -> Result<()> {
        let entry = Self::entry(session_id, username)?;
        match entry.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
            Err(err) => Err(err.into()),
        }
    }
}
