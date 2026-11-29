//! Phone-only helpers: a fallback device id and a visible folder for PDFs / CSV / backups.
use std::path::PathBuf;
use std::sync::OnceLock;

static DATA_DIR: OnceLock<PathBuf> = OnceLock::new();
static EXTERNAL_DIR: OnceLock<PathBuf> = OnceLock::new();

pub fn init(data_dir: PathBuf, external_dir: Option<PathBuf>) {
    let _ = DATA_DIR.set(data_dir);
    if let Some(d) = external_dir {
        let _ = EXTERNAL_DIR.set(d);
    }
}

#[allow(dead_code)]
pub fn fallback_device_id() -> String {
    let dir = DATA_DIR.get().cloned().unwrap_or_else(std::env::temp_dir);
    let file = dir.join("device-id");
    if let Ok(s) = std::fs::read_to_string(&file) {
        if !s.trim().is_empty() {
            return s.trim().to_string();
        }
    }
    let mut b = [0u8; 16];
    let t = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
    for (i, x) in b.iter_mut().enumerate() {
        *x = ((t >> ((i % 8) * 8)) as u8) ^ (i as u8).wrapping_mul(37) ^ (std::process::id() as u8);
    }
    let id = format!("file:{}", hex::encode(b));
    let _ = std::fs::write(&file, &id);
    id
}

/// `Download/ScholarDesk/<sub>` on the phone (visible in the Files app). If the phone does not allow it
/// (old Android versions), the app's own external folder is used instead.
pub fn user_dir(sub: &str) -> Result<PathBuf, String> {
    let sub = sub.trim_matches('/');
    if sub.contains("..") {
        return Err("Invalid folder".into());
    }
    let mut candidates = vec![PathBuf::from("/storage/emulated/0/Download/ScholarDesk")];
    if let Some(d) = EXTERNAL_DIR.get() {
        candidates.push(d.join("ScholarDesk"));
    }
    if let Some(d) = DATA_DIR.get() {
        candidates.push(d.join("files"));
    }
    for base in candidates {
        let dir = if sub.is_empty() { base.clone() } else { base.join(sub) };
        if std::fs::create_dir_all(&dir).is_ok() {
            let probe = dir.join(".write-test");
            if std::fs::write(&probe, b"ok").is_ok() {
                let _ = std::fs::remove_file(&probe);
                return Ok(dir);
            }
        }
    }
    Err("No writable folder found on this phone".into())
}

pub fn save_file(sub: &str, name: &str, base64_data: &str) -> Result<String, String> {
    use base64::Engine;
    if name.is_empty() || name.contains(['/', '\\']) || name.contains("..") {
        return Err("Invalid file name".into());
    }
    let bytes = base64::engine::general_purpose::STANDARD.decode(base64_data).map_err(|e| e.to_string())?;
    let path = user_dir(sub)?.join(name);
    std::fs::write(&path, bytes).map_err(|e| format!("Could not save the file: {e}"))?;
    Ok(path.to_string_lossy().into_owned())
}
