use std::fs;
use std::path::PathBuf;

/// 把文本写到系统下载目录。桌面端 WebView2 不会给 blob: 链接弹保存框，
/// 所以备份导出改走 Rust 侧落盘，再回传绝对路径给前端提示。
#[tauri::command]
pub fn save_text(app: tauri::AppHandle, name: String, content: String) -> Result<String, String> {
    use tauri::Manager;

    let dir = app
        .path()
        .download_dir()
        .map_err(|e| format!("找不到下载目录：{e}"))?;
    fs::create_dir_all(&dir).map_err(|e| format!("创建下载目录失败：{e}"))?;

    // 文件名来自前端（含日期），只挡路径分隔符，避免写到目录外
    let safe = name.replace(['/', '\\'], "-");
    let path: PathBuf = dir.join(safe);
    fs::write(&path, content).map_err(|e| format!("写入失败：{e}"))?;
    Ok(path.to_string_lossy().to_string())
}
