mod db;
mod files;

/// 顺手大匣 · 桌面外壳：Rust 侧只做薄命令层（SQLite 读写 + 备份落盘），业务逻辑全部在 src/core
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            db::init(&app.handle())?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            db::kv_all,
            db::kv_set,
            db::kv_remove,
            db::kv_clear,
            files::save_text
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
