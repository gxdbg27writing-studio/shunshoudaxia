//! 调试用：直接读 app.db 里的 kv 表，确认落盘内容。
//! 用法：cargo run --example dump -- "C:\Users\<你>\AppData\Roaming\io.github.shunshoudaxia.shunshoudaxia\app.db"

fn main() {
    let path = match std::env::args().nth(1) {
        Some(p) => p,
        None => {
            eprintln!("usage: cargo run --example dump -- <path-to-app.db>");
            std::process::exit(2);
        }
    };

    let conn = rusqlite::Connection::open(&path).expect("打不开数据库");
    let tables: Vec<String> = conn
        .prepare("SELECT name FROM sqlite_master WHERE type='table'")
        .unwrap()
        .query_map([], |r| r.get::<_, String>(0))
        .unwrap()
        .filter_map(Result::ok)
        .collect();
    println!("表: {:?}", tables);

    let mut stmt = conn.prepare("SELECT key, value FROM kv").expect("kv 表不存在");
    let rows = stmt
        .query_map([], |r| {
            Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?))
        })
        .unwrap();
    let mut n = 0;
    for row in rows.filter_map(Result::ok) {
        n += 1;
        println!("{} = {}", row.0, row.1);
    }
    println!("共 {} 行", n);
}
