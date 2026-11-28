package home.family.shell;

import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * A loopback HTTP/1.1 server for the APK's bundled assets/www/, with byte ranges (206 Partial
 * Content) so audio and video can seek. WebView's own asset loading (WebViewAssetLoader,
 * shouldInterceptRequest) can't answer range requests, which is why this small server exists.
 * It binds to 127.0.0.1 only, and serves GET and HEAD.
 */
final class LocalServer {
	private final AssetManager assets;
	private final int port;
	private final String remoteBase;
	private ServerSocket server;
	private ExecutorService pool;
	private volatile boolean running;

	LocalServer(AssetManager assets, int port) {
		this.assets = assets;
		this.port = port;
		this.remoteBase = readRemoteBase(assets);
	}

	private static String readRemoteBase(AssetManager assets) {
		try (InputStream in = assets.open("www/remote-base.txt")) {
			ByteArrayOutputStream baos = new ByteArrayOutputStream();
			byte[] buf = new byte[512];
			int n;
			while ((n = in.read(buf)) > 0) baos.write(buf, 0, n);
			String s = new String(baos.toByteArray(), StandardCharsets.UTF_8).trim();
			while (s.endsWith("/")) s = s.substring(0, s.length() - 1);
			return s.startsWith("https://") || s.startsWith("http://") ? s : null;
		} catch (IOException e) {
			return null;
		}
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

	private boolean assetExists(String path) {
		try (InputStream in = assets.open(path)) {
			return true;
		} catch (IOException e) {
			return false;
		}
	}

	private String resolveAsset(String reqPath) {
		String clean = reqPath;
		int q = clean.indexOf('?');
		if (q >= 0) clean = clean.substring(0, q);
		try {
			clean = URLDecoder.decode(clean, "UTF-8");
		} catch (Exception ignored) {}
		if (clean.contains("..")) return null;
		while (clean.startsWith("/")) clean = clean.substring(1);

		if (clean.isEmpty()) return assetExists("www/index.html") ? "www/index.html" : null;
		String direct = "www/" + clean;
		if (assetExists(direct)) return direct;
		// Prefer modern compressed counterparts (WebP for JPEG, Opus/Ogg or M4A for MP3) when bundled.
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

	private String resolveRemoteFallback(String reqPath) {
		if (remoteBase == null) return null;
		String clean = reqPath;
		int q = clean.indexOf('?');
		if (q >= 0) clean = clean.substring(0, q);
		try {
			clean = URLDecoder.decode(clean, "UTF-8");
		} catch (Exception ignored) {}
		if (clean.contains("..")) return null;
		while (clean.startsWith("/")) clean = clean.substring(1);
		if (!(clean.startsWith("media/") || clean.startsWith("breviary/") || clean.startsWith("missal/"))) {
			return null;
		}
		String lower = clean.toLowerCase(Locale.US);
		if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
			clean = clean.substring(0, clean.lastIndexOf('.')) + ".webp";
		} else if (lower.endsWith(".mp3")) {
			clean = clean.substring(0, clean.length() - 4) + ".m4a";
		}
		return remoteBase + "/" + clean;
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
			if (!"GET".equals(method) && !"HEAD".equals(method)) {
				writeSimple(out, "405 Method Not Allowed", "text/plain", new byte[0], true);
				return;
			}

			String assetPath = resolveAsset(reqPath);
			if (assetPath == null) {
				String redirectUrl = resolveRemoteFallback(reqPath);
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
				writeSimple(out, "404 Not Found", "text/plain", "Not found".getBytes(StandardCharsets.UTF_8), "HEAD".equals(method));
				return;
			}

			String mime = mimeFor(assetPath);
			boolean headOnly = "HEAD".equals(method);

			// Prefer uncompressed AssetFileDescriptor for direct Range streaming of large media files
			try (AssetFileDescriptor afd = assets.openFd(assetPath)) {
				long total = afd.getLength();
				serveStream(out, afd.createInputStream(), total, mime, rangeHeader, headOnly);
				return;
			} catch (IOException compressedAsset) {
				// Compressed small asset (HTML/JS/CSS/JSON): read to memory once and serve
				byte[] bytes = readAll(assetPath);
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
		} catch (IOException ignored) {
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
