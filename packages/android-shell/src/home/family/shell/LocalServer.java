package home.family.shell;

import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Loopback HTTP/1.1 server for the APK's bundled assets/www/, optional downloaded offline pack
 * (filesDir/offline/), and optional streaming CDN fallback (www/remote-base.txt).
 *
 * Resolution order:
 *   1. Bundled assets/www/ (with .jpg -> .webp and .mp3 -> .ogg/.m4a fallback)
 *   2. Downloaded offline pack in offlineDir/ (when installed via /api/offline-pack/download)
 *   3. 302 redirect to remoteBase (line 1 of www/remote-base.txt) for media/, breviary/, missal/
 */
final class LocalServer {
	private final AssetManager assets;
	private final int port;
	private final File offlineDir;
	private final String remoteBase;
	private final String packUrl;

	private ServerSocket server;
	private ExecutorService pool;
	private volatile boolean running;

	private volatile boolean downloading;
	private volatile int progress;
	private volatile String phase = "idle";
	private volatile String lastError;

	LocalServer(AssetManager assets, int port, File offlineDir) {
		this.assets = assets;
		this.port = port;
		this.offlineDir = offlineDir;
		String[] cfg = readRemoteConfig(assets);
		this.remoteBase = cfg[0];
		this.packUrl = cfg[1];
	}

	private static String[] readRemoteConfig(AssetManager assets) {
		try (InputStream in = assets.open("www/remote-base.txt")) {
			ByteArrayOutputStream baos = new ByteArrayOutputStream();
			byte[] buf = new byte[1024];
			int n;
			while ((n = in.read(buf)) > 0) baos.write(buf, 0, n);
			String[] lines = new String(baos.toByteArray(), StandardCharsets.UTF_8).split("\\r?\\n");
			String base = lines.length > 0 ? trimSlash(lines[0].trim()) : null;
			String pack = lines.length > 1 ? lines[1].trim() : null;
			if (base != null && !base.startsWith("http")) base = null;
			if (pack != null && !pack.startsWith("http")) pack = null;
			return new String[] { base, pack };
		} catch (IOException e) {
			return new String[] { null, null };
		}
	}

	private static String trimSlash(String s) {
		while (s.endsWith("/")) s = s.substring(0, s.length() - 1);
		return s;
	}

	void start() throws IOException {
		if (running) return;
		server = new ServerSocket(port, 32, InetAddress.getByName("127.0.0.1"));
		server.setReuseAddress(true);
		pool = Executors.newCachedThreadPool();
		running = true;
		Thread accept = new Thread(() -> {
			while (running) {
				try {
					Socket sock = server.accept();
					pool.execute(() -> handle(sock));
				} catch (IOException ignored) {
					if (!running) break;
				}
			}
		}, "local-http-" + port);
		accept.setDaemon(true);
		accept.start();
	}

	void stop() {
		running = false;
		try {
			if (server != null) server.close();
		} catch (IOException ignored) {}
		if (pool != null) pool.shutdownNow();
	}

	private boolean isPackInstalled() {
		return offlineDir != null && new File(offlineDir, ".ready").isFile();
	}

	private String cleanPath(String reqPath) {
		String clean = reqPath;
		int q = clean.indexOf('?');
		if (q >= 0) clean = clean.substring(0, q);
		try {
			clean = URLDecoder.decode(clean, "UTF-8");
		} catch (Exception ignored) {}
		if (clean.contains("..")) return null;
		while (clean.startsWith("/")) clean = clean.substring(1);
		return clean;
	}

	private boolean assetExists(String path) {
		try (InputStream in = assets.open(path)) {
			return true;
		} catch (IOException e) {
			return false;
		}
	}

	private String resolveAsset(String clean) {
		if (clean == null) return null;
		if (clean.isEmpty()) return assetExists("www/index.html") ? "www/index.html" : null;
		String direct = "www/" + clean;
		if (assetExists(direct)) return direct;
		String lower = direct.toLowerCase(Locale.US);
		if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
			String webp = direct.substring(0, direct.lastIndexOf('.')) + ".webp";
			if (assetExists(webp)) return webp;
		} else if (lower.endsWith(".mp3")) {
			String stem = direct.substring(0, direct.length() - 4);
			if (assetExists(stem + ".ogg")) return stem + ".ogg";
			if (assetExists(stem + ".m4a")) return stem + ".m4a";
		}
		if (assetExists(direct + ".html")) return direct + ".html";
		if (assetExists(direct + "/index.html")) return direct + "/index.html";
		int lastSlash = clean.lastIndexOf('/');
		String tail = lastSlash >= 0 ? clean.substring(lastSlash + 1) : clean;
		if (!tail.contains(".") && assetExists("www/index.html")) return "www/index.html";
		return null;
	}

	private File resolveOfflineFile(String clean) {
		if (clean == null || !isPackInstalled()) return null;
		if (!(clean.startsWith("media/") || clean.startsWith("breviary/") || clean.startsWith("missal/"))) return null;
		File direct = new File(offlineDir, clean);
		if (direct.isFile()) return direct;
		String lower = clean.toLowerCase(Locale.US);
		if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
			File webp = new File(offlineDir, clean.substring(0, clean.lastIndexOf('.')) + ".webp");
			if (webp.isFile()) return webp;
		} else if (lower.endsWith(".mp3")) {
			String stem = clean.substring(0, clean.length() - 4);
			File ogg = new File(offlineDir, stem + ".ogg");
			if (ogg.isFile()) return ogg;
			File m4a = new File(offlineDir, stem + ".m4a");
			if (m4a.isFile()) return m4a;
		}
		return null;
	}

	private String resolveRemoteFallback(String clean) {
		if (remoteBase == null || clean == null) return null;
		if (!(clean.startsWith("media/") || clean.startsWith("breviary/") || clean.startsWith("missal/"))) return null;
		String mapped = clean;
		String lower = clean.toLowerCase(Locale.US);
		if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
			mapped = clean.substring(0, clean.lastIndexOf('.')) + ".webp";
		} else if (lower.endsWith(".mp3")) {
			mapped = clean.substring(0, clean.length() - 4) + ".m4a";
		}
		return remoteBase + "/" + mapped;
	}

	private String offlineStatusJson() {
		boolean avail = packUrl != null;
		boolean inst = isPackInstalled();
		String err = lastError == null ? "null" : "\"" + lastError.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
		return "{\"available\":" + avail
				+ ",\"installed\":" + inst
				+ ",\"downloading\":" + downloading
				+ ",\"progress\":" + progress
				+ ",\"phase\":\"" + phase + "\""
				+ ",\"error\":" + err + "}";
	}

	private synchronized void startPackDownload() {
		if (downloading || packUrl == null || offlineDir == null) return;
		downloading = true;
		progress = 0;
		phase = "downloading";
		lastError = null;
		Thread worker = new Thread(this::runPackDownload, "offline-pack-dl");
		worker.setDaemon(true);
		worker.start();
	}

	private void runPackDownload() {
		File parent = offlineDir.getParentFile();
		if (parent != null) parent.mkdirs();
		File tmpZip = new File(parent, "offline-pack.tmp.zip");
		File tmpDir = new File(parent, "offline.tmp");
		try {
			// 1. Download zip (following GitHub Release 302 redirects)
			HttpURLConnection conn = openFollowingRedirects(packUrl, 6);
			int status = conn.getResponseCode();
			if (status != 200) throw new IOException("Download failed (HTTP " + status + ")");
			long total = conn.getContentLengthLong();
			long got = 0;
			try (InputStream in = new BufferedInputStream(conn.getInputStream(), 65536);
					OutputStream out = new BufferedOutputStream(new FileOutputStream(tmpZip), 65536)) {
				byte[] buf = new byte[65536];
				int n;
				while ((n = in.read(buf)) > 0) {
					out.write(buf, 0, n);
					got += n;
					if (total > 0) {
						progress = (int) Math.min(80, (got * 80L) / total);
					}
				}
			} finally {
				conn.disconnect();
			}

			// 2. Extract into offline.tmp/
			phase = "extracting";
			progress = 81;
			deleteRecursive(tmpDir);
			tmpDir.mkdirs();
			String canonRoot = tmpDir.getCanonicalPath() + File.separator;
			long zipBytes = Math.max(1L, tmpZip.length());
			long extracted = 0;

			try (ZipInputStream zis = new ZipInputStream(new BufferedInputStream(new FileInputStream(tmpZip), 65536))) {
				byte[] buf = new byte[32768];
				ZipEntry entry;
				while ((entry = zis.getNextEntry()) != null) {
					if (entry.isDirectory()) continue;
					File dest = new File(tmpDir, entry.getName());
					if (!dest.getCanonicalPath().startsWith(canonRoot)) {
						throw new IOException("Blocked unsafe zip entry: " + entry.getName());
					}
					File dir = dest.getParentFile();
					if (dir != null) dir.mkdirs();
					try (OutputStream fos = new BufferedOutputStream(new FileOutputStream(dest), 32768)) {
						int n;
						while ((n = zis.read(buf)) > 0) {
							fos.write(buf, 0, n);
							extracted += n;
						}
					}
					progress = (int) Math.min(99, 81 + (extracted * 18L) / (zipBytes * 2L));
				}
			}

			// 3. Mark ready and swap atomically
			try (FileOutputStream marker = new FileOutputStream(new File(tmpDir, ".ready"))) {
				marker.write("ok\n".getBytes(StandardCharsets.US_ASCII));
			}
			deleteRecursive(offlineDir);
			if (!tmpDir.renameTo(offlineDir)) {
				throw new IOException("Could not activate offline directory");
			}
			progress = 100;
			phase = "idle";
		} catch (Exception e) {
			lastError = e.getMessage() != null ? e.getMessage() : "Download error";
			phase = "error";
			deleteRecursive(tmpDir);
		} finally {
			tmpZip.delete();
			downloading = false;
		}
	}

	private static HttpURLConnection openFollowingRedirects(String urlStr, int maxHops) throws IOException {
		String current = urlStr;
		for (int i = 0; i < maxHops; i++) {
			HttpURLConnection conn = (HttpURLConnection) new URL(current).openConnection();
			conn.setInstanceFollowRedirects(false);
			conn.setConnectTimeout(15000);
			conn.setReadTimeout(60000);
			conn.setRequestProperty("User-Agent", "Oremus-TV/1.0");
			int code = conn.getResponseCode();
			if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
				String loc = conn.getHeaderField("Location");
				conn.disconnect();
				if (loc == null) throw new IOException("Redirect without Location");
				current = new URL(new URL(current), loc).toString();
				continue;
			}
			return conn;
		}
		throw new IOException("Too many redirects");
	}

	private synchronized void removeOfflinePack() {
		if (downloading) return;
		deleteRecursive(offlineDir);
		progress = 0;
		phase = "idle";
		lastError = null;
	}

	private static void deleteRecursive(File f) {
		if (f == null || !f.exists()) return;
		File[] kids = f.listFiles();
		if (kids != null) {
			for (File c : kids) deleteRecursive(c);
		}
		f.delete();
	}

	private void handle(Socket sock) {
		try (Socket s = sock) {
			s.setSoTimeout(15000);
			BufferedReader br = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.US_ASCII));
			String line = br.readLine();
			if (line == null || line.isEmpty()) return;
			String[] parts = line.split(" ");
			if (parts.length < 2) return;
			String method = parts[0].toUpperCase(Locale.US);
			String reqPath = parts[1];

			String rangeHeader = null;
			String hdr;
			while ((hdr = br.readLine()) != null && !hdr.isEmpty()) {
				if (hdr.toLowerCase(Locale.US).startsWith("range:")) {
					rangeHeader = hdr.substring(6).trim();
				}
			}

			OutputStream out = s.getOutputStream();
			String clean = cleanPath(reqPath);
			boolean headOnly = "HEAD".equals(method);

			// Local offline-pack control API
			if ("api/offline-pack".equals(clean) && ("GET".equals(method) || headOnly)) {
				writeSimple(out, "200 OK", "application/json; charset=utf-8", offlineStatusJson().getBytes(StandardCharsets.UTF_8), headOnly);
				return;
			}
			if ("api/offline-pack/download".equals(clean) && "POST".equals(method)) {
				startPackDownload();
				writeSimple(out, "202 Accepted", "application/json; charset=utf-8", offlineStatusJson().getBytes(StandardCharsets.UTF_8), false);
				return;
			}
			if ("api/offline-pack/remove".equals(clean) && "POST".equals(method)) {
				removeOfflinePack();
				writeSimple(out, "200 OK", "application/json; charset=utf-8", offlineStatusJson().getBytes(StandardCharsets.UTF_8), false);
				return;
			}

			if (!"GET".equals(method) && !headOnly) {
				writeSimple(out, "405 Method Not Allowed", "text/plain", new byte[0], true);
				return;
			}

			// 1. Check bundled APK assets
			String assetPath = resolveAsset(clean);
			if (assetPath != null) {
				String mime = mimeFor(assetPath);
				try (AssetFileDescriptor afd = assets.openFd(assetPath)) {
					serveStream(out, afd.createInputStream(), afd.getLength(), mime, rangeHeader, headOnly);
					return;
				} catch (IOException compressedAsset) {
					byte[] bytes = readAll(assetPath);
					serveBytes(out, bytes, mime, rangeHeader, headOnly);
					return;
				}
			}

			// 2. Check downloaded offline pack on local disk
			File offlineFile = resolveOfflineFile(clean);
			if (offlineFile != null) {
				String mime = mimeFor(offlineFile.getName());
				serveStream(out, new FileInputStream(offlineFile), offlineFile.length(), mime, rangeHeader, headOnly);
				return;
			}

			// 3. Fallback to streaming CDN redirect
			String redirectUrl = resolveRemoteFallback(clean);
			if (redirectUrl != null) {
				String h = "HTTP/1.1 302 Found\r\n"
						+ "Location: " + redirectUrl + "\r\n"
						+ "Access-Control-Allow-Origin: *\r\n"
						+ "Content-Length: 0\r\n"
						+ "Connection: close\r\n\r\n";
				out.write(h.getBytes(StandardCharsets.US_ASCII));
				out.flush();
				return;
			}

			writeSimple(out, "404 Not Found", "text/plain", "Not found".getBytes(StandardCharsets.UTF_8), headOnly);
		} catch (IOException ignored) {
		}
	}

	private void serveBytes(OutputStream out, byte[] bytes, String mime, String rangeHeader, boolean headOnly) throws IOException {
		if (rangeHeader != null && rangeHeader.startsWith("bytes=")) {
			long[] rng = parseRange(rangeHeader, bytes.length);
			if (rng == null) {
				out.write(("HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */" + bytes.length + "\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
				out.flush();
				return;
			}
			long len = rng[1] - rng[0] + 1;
			String h = "HTTP/1.1 206 Partial Content\r\n"
					+ "Content-Type: " + mime + "\r\n"
					+ "Accept-Ranges: bytes\r\n"
					+ "Content-Range: bytes " + rng[0] + "-" + rng[1] + "/" + bytes.length + "\r\n"
					+ "Content-Length: " + len + "\r\n"
					+ "Connection: close\r\n\r\n";
			out.write(h.getBytes(StandardCharsets.US_ASCII));
			if (!headOnly) out.write(bytes, (int) rng[0], (int) len);
			out.flush();
		} else {
			writeSimple(out, "200 OK", mime, bytes, headOnly);
		}
	}

	private void serveStream(OutputStream out, InputStream in, long total, String mime, String rangeHeader, boolean headOnly) throws IOException {
		try (InputStream stream = in) {
			long start = 0;
			long end = total - 1;
			boolean partial = false;
			if (rangeHeader != null && rangeHeader.startsWith("bytes=")) {
				long[] rng = parseRange(rangeHeader, total);
				if (rng == null) {
					out.write(("HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */" + total + "\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
					out.flush();
					return;
				}
				start = rng[0];
				end = rng[1];
				partial = true;
			}
			long len = end - start + 1;
			StringBuilder h = new StringBuilder();
			h.append(partial ? "HTTP/1.1 206 Partial Content\r\n" : "HTTP/1.1 200 OK\r\n");
			h.append("Content-Type: ").append(mime).append("\r\n");
			h.append("Accept-Ranges: bytes\r\n");
			if (partial) h.append("Content-Range: bytes ").append(start).append("-").append(end).append("/").append(total).append("\r\n");
			h.append("Content-Length: ").append(len).append("\r\n");
			h.append("Connection: close\r\n\r\n");
			out.write(h.toString().getBytes(StandardCharsets.US_ASCII));
			if (headOnly) {
				out.flush();
				return;
			}
			if (start > 0) skipFully(stream, start);
			byte[] buf = new byte[65536];
			long rem = len;
			while (rem > 0) {
				int n = stream.read(buf, 0, (int) Math.min(buf.length, rem));
				if (n <= 0) break;
				out.write(buf, 0, n);
				rem -= n;
			}
			out.flush();
		}
	}

	private static void skipFully(InputStream in, long bytes) throws IOException {
		long left = bytes;
		while (left > 0) {
			long skipped = in.skip(left);
			if (skipped <= 0) {
				if (in.read() < 0) break;
				left--;
			} else {
				left -= skipped;
			}
		}
	}

	private static long[] parseRange(String header, long total) {
		if (total <= 0) return null;
		String spec = header.substring(6).trim();
		int comma = spec.indexOf(',');
		if (comma >= 0) spec = spec.substring(0, comma).trim();
		int dash = spec.indexOf('-');
		if (dash < 0) return null;
		try {
			String s1 = spec.substring(0, dash).trim();
			String s2 = spec.substring(dash + 1).trim();
			long start, end;
			if (s1.isEmpty()) {
				long suffix = Long.parseLong(s2);
				start = Math.max(0, total - suffix);
				end = total - 1;
			} else {
				start = Long.parseLong(s1);
				end = s2.isEmpty() ? total - 1 : Math.min(total - 1, Long.parseLong(s2));
			}
			if (start < 0 || start > end || start >= total) return null;
			return new long[] { start, end };
		} catch (NumberFormatException e) {
			return null;
		}
	}

	private byte[] readAll(String assetPath) throws IOException {
		try (InputStream in = assets.open(assetPath)) {
			ByteArrayOutputStream baos = new ByteArrayOutputStream();
			byte[] buf = new byte[16384];
			int n;
			while ((n = in.read(buf)) > 0) baos.write(buf, 0, n);
			return baos.toByteArray();
		}
	}

	private static void writeSimple(OutputStream out, String status, String mime, byte[] body, boolean headOnly) throws IOException {
		String h = "HTTP/1.1 " + status + "\r\n"
				+ "Content-Type: " + mime + "\r\n"
				+ "Accept-Ranges: bytes\r\n"
				+ "Content-Length: " + body.length + "\r\n"
				+ "Connection: close\r\n\r\n";
		out.write(h.getBytes(StandardCharsets.US_ASCII));
		if (!headOnly && body.length > 0) out.write(body);
		out.flush();
	}

	private static String mimeFor(String path) {
		String p = path.toLowerCase(Locale.US);
		if (p.endsWith(".html")) return "text/html; charset=utf-8";
		if (p.endsWith(".js") || p.endsWith(".mjs")) return "application/javascript; charset=utf-8";
		if (p.endsWith(".css")) return "text/css; charset=utf-8";
		if (p.endsWith(".json")) return "application/json; charset=utf-8";
		if (p.endsWith(".svg")) return "image/svg+xml";
		if (p.endsWith(".png")) return "image/png";
		if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
		if (p.endsWith(".webp")) return "image/webp";
		if (p.endsWith(".woff2")) return "font/woff2";
		if (p.endsWith(".woff")) return "font/woff";
		if (p.endsWith(".ttf")) return "font/ttf";
		if (p.endsWith(".webmanifest")) return "application/manifest+json";
		if (p.endsWith(".txt")) return "text/plain; charset=utf-8";
		if (p.endsWith(".wav")) return "audio/wav";
		if (p.endsWith(".mp3")) return "audio/mpeg";
		if (p.endsWith(".ogg") || p.endsWith(".opus")) return "audio/ogg";
		if (p.endsWith(".m4a")) return "audio/mp4";
		if (p.endsWith(".mp4") || p.endsWith(".m4v")) return "video/mp4";
		if (p.endsWith(".vtt")) return "text/vtt; charset=utf-8";
		return "application/octet-stream";
	}
}
