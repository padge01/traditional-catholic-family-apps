//! The one desktop wrapper for every family app. Each app supplies only its name, identifier,
//! icon and static build (see ../README.md); this program is the same for all of them.
//!
//! Serves the bundled `www` folder over a local loopback HTTP/1.1 server (127.0.0.1 on a stable
//! per-app port, falling back to an ephemeral port if busy). Real loopback HTTP gives macOS
//! WKWebView / CoreMedia native streaming Range support for <audio> and <video>, while keeping a
//! stable origin so localStorage (saved places and settings) persists across launches.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs::File;
use std::io::{BufRead, BufReader, Read, Seek, SeekFrom, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::thread;

use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_updater::UpdaterExt;

const CSP: &str = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; \
    img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self' data:; connect-src 'self' https://ordo.fsspx.org; \
    object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let name = app.package_info().name.clone();
            let www = app
                .path()
                .resolve("www", tauri::path::BaseDirectory::Resource)?
                .canonicalize()?;
            let port = start_server(www, preferred_port(&name))?;
            let url = format!("http://127.0.0.1:{port}/");

            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(url.parse()?))
                .title(&name)
                .inner_size(1280.0, 820.0)
                .min_inner_size(760.0, 540.0)
                .center()
                .build()?;

            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                if let Err(e) = update(handle).await {
                    eprintln!("update check failed: {e}");
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running the app");
}

/// Stable loopback port per app so localStorage persists cleanly across launches.
fn preferred_port(name: &str) -> u16 {
    let lower = name.to_ascii_lowercase();
    if lower.contains("oremus") {
        18175
    } else if lower.contains("storybook") {
        18174
    } else if lower.contains("bible") {
        18173
    } else {
        18170
    }
}

fn start_server(www: PathBuf, port: u16) -> std::io::Result<u16> {
    let listener = TcpListener::bind(("127.0.0.1", port))
        .or_else(|_| TcpListener::bind(("127.0.0.1", 0)))?;
    let actual_port = listener.local_addr()?.port();
    let root = Arc::new(www);

    thread::spawn(move || {
        for stream in listener.incoming().flatten() {
            let root = Arc::clone(&root);
            thread::spawn(move || {
                let _ = handle_connection(stream, &root);
            });
        }
    });

    Ok(actual_port)
}

fn handle_connection(mut stream: TcpStream, root: &Path) -> std::io::Result<()> {
    let mut reader = BufReader::new(stream.try_clone()?);
    let mut req_line = String::new();
    if reader.read_line(&mut req_line)? == 0 {
        return Ok(());
    }
    let mut parts = req_line.split_whitespace();
    let method = parts.next().unwrap_or("GET");
    let raw_target = parts.next().unwrap_or("/");
    if method != "GET" && method != "HEAD" {
        return write_simple(&mut stream, "405 Method Not Allowed", "Method Not Allowed");
    }

    let mut range_header: Option<String> = None;
    loop {
        let mut line = String::new();
        if reader.read_line(&mut line)? == 0 || line == "\r\n" || line == "\n" {
            break;
        }
        if let Some((k, v)) = line.split_once(':') {
            if k.trim().eq_ignore_ascii_case("range") {
                range_header = Some(v.trim().to_string());
            }
        }
    }

    let path_only = raw_target.split('?').next().unwrap_or("/");
    let decoded = percent_decode(path_only);
    let Some(file_path) = resolve_asset(root, &decoded) else {
        return write_simple(&mut stream, "404 Not Found", "Not Found");
    };

    let mut file = File::open(&file_path)?;
    let size = file.metadata()?.len();
    let mime = mime_for(&file_path);

    if let Some(range) = range_header.as_deref() {
        if let Some((start, end)) = parse_range(range, size) {
            let len = end - start + 1;
            let header = format!(
                "HTTP/1.1 206 Partial Content\r\n\
                 Content-Type: {mime}\r\n\
                 Content-Length: {len}\r\n\
                 Content-Range: bytes {start}-{end}/{size}\r\n\
                 Accept-Ranges: bytes\r\n\
                 Content-Security-Policy: {CSP}\r\n\
                 Connection: close\r\n\r\n"
            );
            stream.write_all(header.as_bytes())?;
            if method == "GET" {
                file.seek(SeekFrom::Start(start))?;
                let mut limited = file.take(len);
                std::io::copy(&mut limited, &mut stream)?;
            }
            return Ok(());
        } else {
            let header = format!(
                "HTTP/1.1 416 Range Not Satisfiable\r\n\
                 Content-Range: bytes */{size}\r\n\
                 Content-Length: 0\r\n\
                 Connection: close\r\n\r\n"
            );
            stream.write_all(header.as_bytes())?;
            return Ok(());
        }
    }

    let header = format!(
        "HTTP/1.1 200 OK\r\n\
         Content-Type: {mime}\r\n\
         Content-Length: {size}\r\n\
         Accept-Ranges: bytes\r\n\
         Content-Security-Policy: {CSP}\r\n\
         Connection: close\r\n\r\n"
    );
    stream.write_all(header.as_bytes())?;
    if method == "GET" {
        std::io::copy(&mut file, &mut stream)?;
    }
    Ok(())
}

fn write_simple(stream: &mut TcpStream, status: &str, body: &str) -> std::io::Result<()> {
    let resp = format!(
        "HTTP/1.1 {status}\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    stream.write_all(resp.as_bytes())
}

fn resolve_asset(root: &Path, decoded_path: &str) -> Option<PathBuf> {
    let rel = decoded_path.trim_start_matches('/');
    if rel.contains("..") || rel.contains('\0') {
        return None;
    }

    let candidates: Vec<PathBuf> = if rel.is_empty() {
        vec![root.join("index.html")]
    } else if rel.ends_with('/') {
        vec![root.join(rel).join("index.html"), root.join("index.html")]
    } else {
        vec![
            root.join(rel),
            root.join(format!("{rel}.html")),
            root.join(rel).join("index.html"),
            // SPA fallback (e.g. Oremus /rosary, /stations, /calendar)
            if !rel.contains('.') { root.join("index.html") } else { PathBuf::new() },
        ]
    };

    for cand in candidates {
        if cand.as_os_str().is_empty() {
            continue;
        }
        if let Ok(canon) = cand.canonicalize() {
            if canon.starts_with(root) && canon.is_file() {
                return Some(canon);
            }
        }
    }
    None
}

fn parse_range(header: &str, size: u64) -> Option<(u64, u64)> {
    if size == 0 {
        return None;
    }
    let spec = header.trim().strip_prefix("bytes=")?;
    let first = spec.split(',').next()?.trim();
    let (s, e) = first.split_once('-')?;
    if s.is_empty() {
        let suffix: u64 = e.parse().ok()?;
        if suffix == 0 {
            return None;
        }
        let start = size.saturating_sub(suffix);
        return Some((start, size - 1));
    }
    let start: u64 = s.parse().ok()?;
    if start >= size {
        return None;
    }
    let end = if e.is_empty() {
        size - 1
    } else {
        e.parse::<u64>().ok()?.min(size - 1)
    };
    (start <= end).then_some((start, end))
}

fn percent_decode(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let Ok(hex) = std::str::from_utf8(&bytes[i + 1..i + 3]) {
                if let Ok(val) = u8::from_str_radix(hex, 16) {
                    out.push(val);
                    i += 3;
                    continue;
                }
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn mime_for(path: &Path) -> &'static str {
    match path.extension().and_then(|e| e.to_str()).unwrap_or("").to_ascii_lowercase().as_str() {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "application/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "json" | "webmanifest" => "application/json; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "avif" => "image/avif",
        "ico" => "image/x-icon",
        "woff" => "font/woff",
        "woff2" => "font/woff2",
        "ttf" => "font/ttf",
        "mp3" => "audio/mpeg",
        "m4a" => "audio/mp4",
        "aac" => "audio/aac",
        "ogg" | "oga" | "opus" => "audio/ogg",
        "webm" => "audio/webm",
        "mp4" => "video/mp4",
        _ => "application/octet-stream",
    }
}

async fn update(app: tauri::AppHandle) -> tauri_plugin_updater::Result<()> {
    if let Some(update) = app.updater()?.check().await? {
        update.download_and_install(|_, _| {}, || {}).await?;
    }
    Ok(())
}
