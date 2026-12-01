package io.github.shunshoudaxia.app;

import android.content.res.Configuration;
import android.graphics.Color;
import android.view.Window;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * 状态栏由 @capacitor/status-bar 管；这里补系统导航栏和系统深浅查询。
 * WebView 的 prefers-color-scheme 在部分华为机型不跟随系统，所以「随系统」读原生 uiMode。
 */
@CapacitorPlugin(name = "SystemBars")
public class SystemBarsPlugin extends Plugin {

    private boolean isSystemDark() {
        int mode = getContext().getResources().getConfiguration().uiMode
            & Configuration.UI_MODE_NIGHT_MASK;
        return mode == Configuration.UI_MODE_NIGHT_YES;
    }

    private JSObject nightPayload() {
        JSObject ret = new JSObject();
        ret.put("dark", isSystemDark());
        return ret;
    }

    @PluginMethod
    public void isSystemDark(PluginCall call) {
        call.resolve(nightPayload());
    }

    @Override
    protected void handleOnConfigurationChanged(Configuration newConfig) {
        super.handleOnConfigurationChanged(newConfig);
        notifyListeners("systemThemeChanged", nightPayload());
    }

    @PluginMethod
    public void setNavigationBar(PluginCall call) {
        String color = call.getString("color", "#000000");
        boolean light = Boolean.TRUE.equals(call.getBoolean("light", false));

        getActivity().runOnUiThread(() -> {
            Window window = getActivity().getWindow();
            window.setNavigationBarColor(Color.parseColor(color));
            WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(window, window.getDecorView());
            controller.setAppearanceLightNavigationBars(light);
        });
        call.resolve();
    }
}
