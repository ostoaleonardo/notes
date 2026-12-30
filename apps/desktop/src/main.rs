fn main() {
	tauri::Builder::default()
		.run(tauri::generate_context!())
		.expect("failed to run the desktop app");
}
