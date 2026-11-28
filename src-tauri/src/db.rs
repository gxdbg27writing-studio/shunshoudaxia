use std::collections::HashMap;
use std::sync::Mutex;

use rusqlite::Connection;
use tauri::{Manager, State};

pub struct Db(pub Mutex<Connection>);

const SCHEMA: &str = "PRAGMA journal_mode=WAL;
     CREATE TABLE IF NOT EXISTS kv (
         key   TEXT PRIMARY KEY,
         value TEXT NOT NULL
     );";

pub fn ensure_schema(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch(SCHEMA)
}

pub fn load_all(conn: &Connection) -> rusqlite::Result<HashMap<String, String>> {
    let mut stmt = conn.prepare("SELECT key, value FROM kv")?;
    let rows = stmt.query_map([], |row| {
        Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
    })?;

    let mut out = HashMap::new();
    for row in rows {
        let (k, v) = row?;
        out.insert(k, v);
    }
    Ok(out)
}

pub fn upsert(conn: &Connection, key: &str, value: &str) -> rusqlite::Result<()> {
    conn.execute(
        "INSERT INTO kv (key, value) VALUES (?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        rusqlite::params![key, value],
    )?;
    Ok(())
}

pub fn delete(conn: &Connection, key: &str) -> rusqlite::Result<()> {
    conn.execute("DELETE FROM kv WHERE key = ?1", rusqlite::params![key])?;
    Ok(())
}

pub fn clear(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute("DELETE FROM kv", [])?;
    Ok(())
}

/// 打开（必要时创建）应用数据目录下的 app.db，并建 kv 表。
pub fn init(app: &tauri::AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let dir = app.path().app_data_dir()?;
    std::fs::create_dir_all(&dir)?;
    let conn = Connection::open(dir.join("app.db"))?;
    ensure_schema(&conn)?;
    app.manage(Db(Mutex::new(conn)));
    Ok(())
}

#[tauri::command]
pub fn kv_all(db: State<'_, Db>) -> Result<HashMap<String, String>, String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    load_all(&conn).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn kv_set(db: State<'_, Db>, key: String, value: String) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    upsert(&conn, &key, &value).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn kv_remove(db: State<'_, Db>, key: String) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    delete(&conn, &key).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn kv_clear(db: State<'_, Db>) -> Result<(), String> {
    let conn = db.0.lock().map_err(|e| e.to_string())?;
    clear(&conn).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn conn() -> Connection {
        let c = Connection::open_in_memory().unwrap();
        ensure_schema(&c).unwrap();
        c
    }

    #[test]
    fn write_then_read() {
        let c = conn();
        upsert(&c, "shelf.items", "[{\"id\":\"a1\"}]").unwrap();
        let all = load_all(&c).unwrap();
        assert_eq!(all.get("shelf.items").unwrap(), "[{\"id\":\"a1\"}]");
    }

    #[test]
    fn upsert_overwrites() {
        let c = conn();
        upsert(&c, "ui.scale", "\"small\"").unwrap();
        upsert(&c, "ui.scale", "\"large\"").unwrap();
        assert_eq!(load_all(&c).unwrap().len(), 1);
        assert_eq!(load_all(&c).unwrap().get("ui.scale").unwrap(), "\"large\"");
    }

    #[test]
    fn delete_and_clear() {
        let c = conn();
        upsert(&c, "a", "1").unwrap();
        upsert(&c, "b", "2").unwrap();
        delete(&c, "a").unwrap();
        assert_eq!(load_all(&c).unwrap().len(), 1);
        clear(&c).unwrap();
        assert!(load_all(&c).unwrap().is_empty());
    }

    #[test]
    fn schema_is_idempotent() {
        let c = conn();
        ensure_schema(&c).unwrap();
        upsert(&c, "k", "v").unwrap();
        assert_eq!(load_all(&c).unwrap()["k"], "v");
    }
}

