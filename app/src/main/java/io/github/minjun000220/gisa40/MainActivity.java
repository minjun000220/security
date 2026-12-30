package io.github.minjun000220.gisa40;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;

/** 앱 안의 학습 화면(assets)을 WebView로 보여 준다. */
public class MainActivity extends Activity {
    private static final String HOST = "app.local";
    private FrameLayout root;
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.bg));
        if (Build.VERSION.SDK_INT >= 30) {
            // 상태 표시줄·내비게이션 바·키보드에 화면이 가리지 않게 여백을 둔다
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, in) -> {
                Insets b = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        open(state);
    }

    private void open(Bundle state) {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.bg));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100); // 글자 크기는 앱 안의 버튼으로 조절한다
        web.setWebChromeClient(new WebChromeClient()); // confirm() 대화상자
        web.setWebViewClient(new Client());
        root.addView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl("https://" + HOST + "/index.html");
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    private final class Client extends WebViewClient {
        /** app.local 요청은 네트워크 대신 assets에서 읽는다. */
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            if (!HOST.equals(r.getUrl().getHost())) return null;
            String path = r.getUrl().getPath() == null ? "" : r.getUrl().getPath().replaceFirst("^/", "");
            String type = path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css" : "text/html";
            try {
                return new WebResourceResponse(type, "UTF-8", getAssets().open(path));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
            }
        }

        /** 메모리 부족 등으로 화면 프로세스가 죽으면 앱을 닫지 않고 화면을 다시 만든다. 진도는 이미 저장돼 있다. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v == web) {
                root.removeView(v);
                v.destroy();
                open(null);
            }
            return true;
        }

        /** 바깥 링크는 기기의 브라우저로 연다. */
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (HOST.equals(r.getUrl().getHost())) return false;
            if ("https".equals(r.getUrl().getScheme())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                } catch (ActivityNotFoundException e) {
                    Toast.makeText(MainActivity.this, "링크를 열 브라우저가 없습니다", Toast.LENGTH_SHORT).show();
                }
            }
            return true;
        }
    }
}
