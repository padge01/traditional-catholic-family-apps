package home.family.shell;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Bundle;
import android.text.TextUtils;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.File;

/**
 * The one TV wrapper every family app uses. Each app's APK differs only in its manifest
 * meta-data (written by build.mjs from the app's android/app.json):
 *   family.name, family.start (the URL to open), family.port (bundled local server, 0 = none),
 *   family.background (the colour behind the page while it loads).
 *
 * Back follows tv-kit's policy: the page runs it (window.familyTv.back()) and answers "handled" or
 * "exit". If the page can't answer, the shell goes back in history, or closes on the first page.
 */
public class MainActivity extends Activity {
	private static final String BACK_JS =
		"(function(){try{return window.familyTv?window.familyTv.back():null}catch(e){return null}})()";

	private LocalServer server;
	private WebView web;
	private String start;
	private String name;
	private int background;
	private boolean failed;

	@Override
	protected void onCreate(Bundle saved) {
		super.onCreate(saved);
		getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
		readConfig();

		web = new WebView(this);
		web.getSettings().setJavaScriptEnabled(true);
		web.getSettings().setDomStorageEnabled(true);
		web.getSettings().setMediaPlaybackRequiresUserGesture(false);
		web.setBackgroundColor(background);
		web.setWebChromeClient(new WebChromeClient());
		web.setWebViewClient(new WebViewClient() {
			@Override
			public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
				if (!req.isForMainFrame()) return;
				failed = true;
				String bg = String.format("#%06X", 0xFFFFFF & background);
				view.loadData("<body style='background:" + bg + ";color:#e6dccb;font:32px Georgia,serif;display:grid;place-items:center;height:90vh;margin:0;text-align:center'>"
						+ "<p>" + TextUtils.htmlEncode(name) + " is starting.<br><br>Press OK to try again.</p></body>", "text/html", "utf-8");
			}
		});
		setContentView(web);
		web.loadUrl(start);
		web.requestFocus();
	}

	private void readConfig() {
		Bundle meta = null;
		try {
			ActivityInfo info = getPackageManager().getActivityInfo(getComponentName(), PackageManager.GET_META_DATA);
			meta = info.metaData;
		} catch (PackageManager.NameNotFoundException ignored) {}
		if (meta == null) meta = new Bundle();
		name = meta.getString("family.name", "The app");
		start = meta.getString("family.start", "http://127.0.0.1/");
		// aapt2 stores "#rrggbb" meta-data as a colour int; accept either form.
		Object bg = meta.get("family.background");
		background = bg instanceof Integer ? (Integer) bg : Color.parseColor(bg instanceof String ? (String) bg : "#1c1814");
		int port = meta.getInt("family.port", 0);
		if (port > 0) {
			server = new LocalServer(getAssets(), port, new File(getFilesDir(), "offline"));
			try {
				server.start();
			} catch (Exception ignored) {}
		}
	}

	private void handleBack() {
		web.evaluateJavascript(BACK_JS, answer -> {
			if ("\"handled\"".equals(answer)) return;
			if ("\"exit\"".equals(answer)) {
				finish();
			} else if (web.canGoBack()) {
				web.goBack();
			} else {
				finish();
			}
		});
	}

	@Override
	public boolean dispatchKeyEvent(KeyEvent e) {
		int key = e.getKeyCode();
		if (failed && e.getAction() == KeyEvent.ACTION_UP
				&& (key == KeyEvent.KEYCODE_DPAD_CENTER || key == KeyEvent.KEYCODE_ENTER)) {
			failed = false;
			web.loadUrl(start);
			return true;
		}
		if (key == KeyEvent.KEYCODE_BACK) {
			if (e.getAction() == KeyEvent.ACTION_UP) handleBack();
			return true;
		}
		return super.dispatchKeyEvent(e);
	}

	@Override
	public void onBackPressed() {
		handleBack();
	}

	@Override
	public void onWindowFocusChanged(boolean focus) {
		super.onWindowFocusChanged(focus);
		if (focus) {
			getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
					| View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
					| View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
		}
	}

	@Override
	protected void onResume() {
		super.onResume();
		web.onResume();
	}

	@Override
	protected void onPause() {
		web.onPause();
		super.onPause();
	}

	@Override
	protected void onDestroy() {
		if (server != null) server.stop();
		super.onDestroy();
	}
}
