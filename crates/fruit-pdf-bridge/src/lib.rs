//! Fruit PDF's editor in the browser.
//!
//! PdfCraft's egui editor (`pdfcraft-ui-egui`, vendored at `vendor/pdfcraft`) mounted on a canvas
//! in a host page, with a small JavaScript API (`FruitPdfEditor`, wasm32 only):
//!
//! - `FruitPdfEditor.mount(canvasId)` starts the editor under the Fruit PDF brand;
//! - `open(bytes, name)` opens a PDF; `save()` resolves to the document's bytes; `isDirty()`;
//! - `automation({tool, args})` runs one of PdfCraft's tools (the schemas in
//!   `specs/epics/fruit-pdf-app/pdf-tools.json`) on the open document and shows the
//!   result in place; `undo()` steps back through those runs;
//! - events on the canvas: `fruit-pdf:ready`, `fruit-pdf:dirty` (`{dirty}`), `fruit-pdf:save`
//!   (`{name, bytes}`, when the user saves), `fruit-pdf:error` (`{message}`).
//!
//! [`executor`] and [`host`] are the platform-independent part, tested natively. [`PdfHost`]
//! implements `fruit_host::HostBridge` (fruit-core's `contracts-v*` release), the contract every
//! Fruit.work app bridge implements.

pub mod brand;
pub mod executor;
pub mod host;

pub use host::PdfHost;

#[cfg(target_arch = "wasm32")]
mod web;
