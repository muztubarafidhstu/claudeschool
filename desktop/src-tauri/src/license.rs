//! Hardware fingerprint + offline verification of the server-signed RS256 grace token.
//! The public key is compiled into the binary, so the token cannot be forged locally.

use jsonwebtoken::{decode, Algorithm, DecodingKey, Validation};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

const PUBLIC_KEY_PEM: &str = include_str!("../keys/license_public.pem");

#[derive(Debug, Serialize, Deserialize)]
pub struct GraceClaims {
    pub sub: String,
    pub mid: String,
    pub sch: String,
    pub name: String,
    pub vu: String,
    pub st: String,
    pub iat: i64,
    pub exp: i64,
}

#[cfg(not(any(target_os = "android", target_os = "ios")))]
fn raw_device_id() -> String {
    machine_uid::get().unwrap_or_else(|_| "unknown-machine".into())
}

/// Android: Settings.Secure.ANDROID_ID (stable for this app on this phone, also after reinstall).
/// Falls back to a random id kept in the app's data folder.
#[cfg(target_os = "android")]
fn raw_device_id() -> String {
    android_id().unwrap_or_else(|| crate::mobile::fallback_device_id())
}

#[cfg(target_os = "android")]
fn android_id() -> Option<String> {
    use jni::objects::{JObject, JString};
    let ctx = ndk_context::android_context();
    let vm = unsafe { jni::JavaVM::from_raw(ctx.vm().cast()) }.ok()?;
    let mut env = vm.attach_current_thread().ok()?;
    let context = unsafe { JObject::from_raw(ctx.context().cast()) };
    let resolver = env
        .call_method(&context, "getContentResolver", "()Landroid/content/ContentResolver;", &[])
        .ok()?
        .l()
        .ok()?;
    let key = env.new_string("android_id").ok()?;
    let id = env
        .call_static_method(
            "android/provider/Settings$Secure",
            "getString",
            "(Landroid/content/ContentResolver;Ljava/lang/String;)Ljava/lang/String;",
            &[(&resolver).into(), (&key).into()],
        )
        .ok()?
        .l()
        .ok()?;
    if id.is_null() {
        return None;
    }
    let s: String = env.get_string(&JString::from(id)).ok()?.into();
    if s.is_empty() { None } else { Some(format!("android:{s}")) }
}

#[cfg(target_os = "ios")]
fn raw_device_id() -> String {
    crate::mobile::fallback_device_id()
}

pub fn machine_id() -> String {
    let raw = raw_device_id();
    let digest = Sha256::digest(format!("scholardesk::{raw}").as_bytes());
    format!("HW-{}", hex::encode_upper(&digest[..6]))
}

pub fn verify(token: &str) -> Result<GraceClaims, String> {
    let key = DecodingKey::from_rsa_pem(PUBLIC_KEY_PEM.as_bytes()).map_err(|e| e.to_string())?;
    let mut v = Validation::new(Algorithm::RS256);
    v.set_audience(&["scholardesk-desktop"]);
    v.set_issuer(&["scholardesk-license-server"]);
    v.leeway = 0;
    v.validate_exp = true;
    let data = decode::<GraceClaims>(token, &key, &v).map_err(|e| e.to_string())?;
    if data.claims.mid != machine_id() {
        return Err("Grace token was issued for a different computer".into());
    }
    Ok(data.claims)
}
