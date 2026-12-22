#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle, Manager, WebviewUrl, WebviewWindowBuilder, WindowEvent,
};

fn show(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| show(app)))
        .setup(|app| {
            let url = "https://www.youtube.com".parse().unwrap();
            // Keep login and cache beside the app, not on C:.
            let data = std::env::current_exe()?.parent().unwrap().join("data");
            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(url))
                .data_directory(data)
                .title("YT Desk")
                .inner_size(1280.0, 800.0)
                .min_inner_size(640.0, 480.0)
                .initialization_script(include_str!("inject.js"))
                .initialization_script(include_str!("ui.js"))
                .build()?;

            let open = MenuItem::with_id(app, "open", "Open YT Desk", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&open, &quit])?;
            TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("YT Desk")
                .menu(&menu)
                .on_menu_event(|app, e| match e.id.as_ref() {
                    "open" => show(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .build(app)?;
            Ok(())
        })
        // Closing the window keeps audio playing; quit from the tray.
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("failed to run YT Desk");
}
