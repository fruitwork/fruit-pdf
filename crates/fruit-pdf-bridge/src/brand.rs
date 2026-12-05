//! The brand the editor shows: Fruit PDF's name in place of PdfCraft's, and none of ArtCraft's
//! marks or community links (vendor/UPSTREAM-PATCHES.md, P2).

use pdfcraft_ui_egui::brand::HostBrand;

/// The app's product name: one constant, used by the editor, its pages and the manifest.
pub const PDF_APP_NAME: &str = "Fruit PDF";

/// Fruit PDF's brand for the editor.
pub const FRUIT_PDF: HostBrand = HostBrand {
    name: PDF_APP_NAME,
    about: "Fruit PDF is part of Fruit.work and is built on PdfCraft (MIT OR Apache-2.0). Not affiliated with ArtCraft or Adobe.",
};

/// Set the brand before the editor starts. Idempotent.
pub fn install() {
    let _ = pdfcraft_ui_egui::brand::set(FRUIT_PDF);
}

#[cfg(test)]
mod tests {
    #[test]
    fn installs_once_and_names_the_app_fruit_pdf() {
        super::install();
        super::install();
        assert_eq!(pdfcraft_ui_egui::brand::name(), "Fruit PDF");
        assert!(!pdfcraft_ui_egui::brand::community(), "ArtCraft's community links are hidden");
        assert!(pdfcraft_ui_egui::brand::hides("help.discord"));
    }
}
