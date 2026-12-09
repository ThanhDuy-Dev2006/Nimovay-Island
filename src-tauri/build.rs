use std::collections::HashMap;
use std::path::PathBuf;

fn env_var_trimmed(key: &str) -> Option<String> {
    std::env::var(key)
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

fn parse_env_file_map(raw: &str) -> HashMap<String, String> {
    let mut map = HashMap::new();
    for line in raw.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        if let Some((k, v)) = trimmed.split_once('=') {
            let key = k.trim();
            let val = v.trim().trim_matches('"').trim_matches('\'').trim();
            if !key.is_empty() && !val.is_empty() {
                map.insert(key.to_string(), val.to_string());
            }
        }
    }
    map
}

fn fill_env_field(dst: &mut String, map: &HashMap<String, String>, primary: &str, legacy: &str) {
    if dst.is_empty() {
        if let Some(v) = map.get(primary).or_else(|| map.get(legacy)) {
            *dst = v.clone();
        }
    }
}

fn load_local_env_creds() {
    for key in [
        "NIMOVAY_GOOGLE_CLIENT_ID",
        "ISLAND_GOOGLE_CLIENT_ID",
        "NIMOVAY_GOOGLE_CLIENT_SECRET",
        "ISLAND_GOOGLE_CLIENT_SECRET",
        "NIMOVAY_AI_API_KEY",
        "ISLAND_AI_API_KEY",
        "NIMOVAY_AI_ENDPOINT",
        "ISLAND_AI_ENDPOINT",
        "NIMOVAY_UPDATE_PUBLIC_KEY",
        "NIMOVAY_ALLOW_LOCAL_ENV",
        "NIMOVAY_BUILD_CHANNEL",
        "NIMOVAY_SKIP_LOCAL_ENV",
        "ISLAND_SKIP_LOCAL_ENV",
    ] {
        println!("cargo:rerun-if-env-changed={}", key);
    }

    if let Some(upd_pub) = env_var_trimmed("NIMOVAY_UPDATE_PUBLIC_KEY") {
        println!("cargo:rustc-env=NIMOVAY_UPDATE_PUBLIC_KEY={}", upd_pub);
    }

    let manifest_dir = std::env::var("CARGO_MANIFEST_DIR").unwrap_or_default();
    let root = PathBuf::from(&manifest_dir)
        .parent()
        .map(|p| p.to_path_buf())
        .unwrap_or_else(|| PathBuf::from(&manifest_dir));

    let mut cid = env_var_trimmed("NIMOVAY_GOOGLE_CLIENT_ID")
        .or_else(|| env_var_trimmed("ISLAND_GOOGLE_CLIENT_ID"))
        .unwrap_or_default();
    let mut csec = env_var_trimmed("NIMOVAY_GOOGLE_CLIENT_SECRET")
        .or_else(|| env_var_trimmed("ISLAND_GOOGLE_CLIENT_SECRET"))
        .unwrap_or_default();
    let mut ai_key = env_var_trimmed("NIMOVAY_AI_API_KEY")
        .or_else(|| env_var_trimmed("ISLAND_AI_API_KEY"))
        .unwrap_or_default();
    let mut ai_ep = env_var_trimmed("NIMOVAY_AI_ENDPOINT")
        .or_else(|| env_var_trimmed("ISLAND_AI_ENDPOINT"))
        .unwrap_or_default();

    let skip_local_env = std::env::var("ISLAND_SKIP_LOCAL_ENV").as_deref() == Ok("1")
        || std::env::var("NIMOVAY_SKIP_LOCAL_ENV").as_deref() == Ok("1")
        || std::env::var("NIMOVAY_BUILD_CHANNEL").as_deref() == Ok("public");
    // Fail-closed: never embed .env / .env.local secrets unless explicitly opted in.
    let allow_local_env =
        !skip_local_env && std::env::var("NIMOVAY_ALLOW_LOCAL_ENV").as_deref() == Ok("1");

    for name in [".env.local", ".env"] {
        let p = root.join(name);
        println!("cargo:rerun-if-changed={}", p.display());
        if !allow_local_env {
            continue;
        }
        if let Ok(raw) = std::fs::read_to_string(&p) {
            let map = parse_env_file_map(&raw);
            fill_env_field(&mut cid, &map, "NIMOVAY_GOOGLE_CLIENT_ID", "ISLAND_GOOGLE_CLIENT_ID");
            fill_env_field(&mut csec, &map, "NIMOVAY_GOOGLE_CLIENT_SECRET", "ISLAND_GOOGLE_CLIENT_SECRET");
            fill_env_field(&mut ai_key, &map, "NIMOVAY_AI_API_KEY", "ISLAND_AI_API_KEY");
            fill_env_field(&mut ai_ep, &map, "NIMOVAY_AI_ENDPOINT", "ISLAND_AI_ENDPOINT");
        }
    }

    for (rustc_key, val) in [
        ("ISLAND_GOOGLE_CLIENT_ID", &cid),
        ("ISLAND_GOOGLE_CLIENT_SECRET", &csec),
        ("ISLAND_AI_API_KEY", &ai_key),
        ("ISLAND_AI_ENDPOINT", &ai_ep),
    ] {
        if !val.is_empty() {
            println!("cargo:rustc-env={}={}", rustc_key, val);
        }
    }
    let build_channel = if !cid.is_empty()
        || !csec.is_empty()
        || !ai_key.is_empty()
        || !ai_ep.is_empty()
    {
        "personal"
    } else {
        "public"
    };
    println!("cargo:rustc-env=NIMOVAY_BUILD_CHANNEL={}", build_channel);
}

fn build_taskbar_tap_dll() {
    let manifest_dir = PathBuf::from(
        std::env::var("CARGO_MANIFEST_DIR").expect("CARGO_MANIFEST_DIR is not set"),
    );
    let native_dir = manifest_dir.join("native").join("taskbar_glass");
    let tap_cpp = native_dir.join("tap.cpp");
    let tap_def = native_dir.join("tap.def");
    let build_ps1 = native_dir.join("build.ps1");
    let out_dir = manifest_dir.join("resources");
    let out_dll = out_dir.join("island-taskbar-tap.dll");

    println!("cargo:rerun-if-changed=native/taskbar_glass/tap.cpp");
    println!("cargo:rerun-if-changed=native/taskbar_glass/tap.def");
    println!("cargo:rerun-if-changed=native/taskbar_glass/build.ps1");
    println!("cargo:rerun-if-changed=resources/island-taskbar-tap.dll");

    let needs_build = match std::fs::metadata(&out_dll).and_then(|m| m.modified()) {
        Ok(dll_mtime)
            if std::fs::metadata(&out_dll)
                .map(|m| m.len() >= 1024)
                .unwrap_or(false) =>
        {
            [&tap_cpp, &tap_def, &build_ps1].iter().any(|input| {
                std::fs::metadata(input)
                    .and_then(|m| m.modified())
                    .map(|in_mtime| in_mtime > dll_mtime)
                    .unwrap_or(true)
            })
        }
        _ => true,
    };

    if needs_build {
        let output = std::process::Command::new("powershell")
            .arg("-NoProfile")
            .arg("-ExecutionPolicy")
            .arg("Bypass")
            .arg("-File")
            .arg(&build_ps1)
            .arg("-OutDir")
            .arg(&out_dir)
            .output()
            .unwrap_or_else(|e| panic!("Failed to launch powershell for Taskbar TAP build: {e}"));

        if !output.status.success() {
            let stdout = String::from_utf8_lossy(&output.stdout);
            let stderr = String::from_utf8_lossy(&output.stderr);
            panic!(
                "Taskbar TAP native build failed ({}):\nstdout:\n{}\nstderr:\n{}",
                output.status, stdout, stderr
            );
        }
    }

    if !out_dll.is_file() {
        panic!(
            "Expected Taskbar TAP DLL was not produced at {}",
            out_dll.display()
        );
    }
}

fn main() {
    load_local_env_creds();
    build_taskbar_tap_dll();
    tauri_build::build()
}
