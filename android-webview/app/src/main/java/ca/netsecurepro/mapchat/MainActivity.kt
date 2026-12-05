package ca.netsecurepro.mapchat

import android.annotation.SuppressLint
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    inner class AI23NBridge {
        @JavascriptInterface
        fun verifyPasscode(pin: String): Boolean = pin == BuildConfig.APP_PASSCODE

        @JavascriptInterface
        fun execCli(command: String): String = "[AI23N-NATIVE-20.7] Exécution : $command"
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val webView = WebView(this)
        setContentView(webView)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = true
        }
        webView.webViewClient = WebViewClient()
        webView.webChromeClient = WebChromeClient()
        webView.addJavascriptInterface(AI23NBridge(), "AndroidBridge")
        webView.loadUrl("file:///android_asset/index.html")
    }
}
