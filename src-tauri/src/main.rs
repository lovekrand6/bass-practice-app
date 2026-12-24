// 윈도에서 콘솔 창이 같이 뜨지 않게
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{WebviewUrl, WebviewWindowBuilder};

// 화면을 http://localhost:포트 로 띄워요.
// 유튜브 플레이어는 tauri:// 같은 주소에서 오류 153을 내고,
// 저장 데이터(localStorage)도 주소가 고정돼야 유지돼서 이렇게 해요.
const PORT: u16 = 18765;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_localhost::Builder::new(PORT).build())
        .setup(|app| {
            let url = format!("http://localhost:{PORT}").parse().expect("url");
            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(url))
                .title("베이스 연습실")
                .inner_size(1320.0, 880.0)
                .min_inner_size(760.0, 560.0)
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("앱을 시작하지 못했어요");
}
