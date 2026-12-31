fn main() {
    let config = slint_build::CompilerConfiguration::new()
        .with_include_paths(vec!["ui".into()]);

    slint_build::compile_with_config("ui/main.slint", config)
        .expect("Failed to compile PrismBox Slint UI");

    // Embed the multi-resolution Windows .ico into PrismBox.exe for Explorer, taskbar, and Alt+Tab.
    #[cfg(windows)]
    {
        let icon_path = "assets/prismbox-icon.ico";
        println!("cargo:rerun-if-changed={icon_path}");
        if std::path::Path::new(icon_path).exists() {
            let mut res = winresource::WindowsResource::new();
            res.set_icon(icon_path);
            res.set("ProductName", "PrismBox");
            res.set(
                "FileDescription",
                "Lightweight multi-session sandbox browser & media downloader",
            );
            res.compile()
                .expect("Failed to embed Windows icon resource into PrismBox.exe");
        }
    }
}
