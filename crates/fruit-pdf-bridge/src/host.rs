//! Fruit PDF as a `fruit-host` bridge (`fruit_host::HostBridge`, from fruit-core's
//! `contracts-v*` release).
//!
//! [`PdfHost`] is the platform-independent half: it holds the open document, runs PdfCraft's
//! tools on it through the [`Executor`] (so the session executor of FC7/FP5 and the browser share
//! one code path), tracks unsaved changes and raises the host's events. The browser side
//! ([`crate::web`]) drives the same state from the editor's canvas; navigation, find and view
//! state live there, as they need the mounted editor.

use fruit_host::{AutomationCall, AutomationResult, BridgeError, Capabilities, HostBrand, HostBridge, HostEvent};
use serde_json::Value;

use crate::executor::{Executor, Snapshot};

/// The open document and what has happened to it since it was opened or saved.
#[derive(Default)]
pub struct PdfHost {
    current: Option<(String, Snapshot)>,
    dirty: bool,
    executor: Executor,
    events: Vec<HostEvent>,
    brand: Option<HostBrand>,
}

impl PdfHost {
    pub fn new() -> Self {
        Self::default()
    }

    /// The brand the host last set, if any.
    pub fn host_brand(&self) -> Option<&HostBrand> {
        self.brand.as_ref()
    }

    fn set_dirty(&mut self, dirty: bool) {
        if self.dirty != dirty {
            self.dirty = dirty;
            self.events.push(HostEvent::Dirty(dirty));
        }
    }
}

impl HostBridge for PdfHost {
    fn capabilities(&self) -> Capabilities {
        Capabilities { save: true, automation: true, find: false, view_state: false }
    }

    fn open_bytes(&mut self, document_id: &str, bytes: &[u8]) -> Result<(), BridgeError> {
        if !bytes.starts_with(b"%PDF") {
            return Err(BridgeError::new("invalid_document", "not a PDF"));
        }
        self.executor.clear();
        self.current = Some((document_id.to_owned(), Snapshot { name: format!("{document_id}.pdf"), bytes: bytes.to_vec() }));
        self.dirty = false;
        self.events.push(HostEvent::Opened { document_id: document_id.to_owned() });
        Ok(())
    }

    fn save(&mut self) -> Result<Vec<u8>, BridgeError> {
        let (_, snapshot) = self.current.as_ref().ok_or_else(|| BridgeError::new("no_document", "no document is open"))?;
        let bytes = snapshot.bytes.clone();
        self.set_dirty(false);
        Ok(bytes)
    }

    fn is_dirty(&self) -> bool {
        self.dirty
    }

    fn automation(&mut self, call: AutomationCall) -> AutomationResult {
        let fail = |call_id: String, error: &str, message: String| AutomationResult::Err { call_id, error: error.into(), message };
        let Some((_, snapshot)) = self.current.as_ref() else {
            return fail(call.call_id, "no_document", "no document is open".into());
        };
        let args: Value = match serde_json::from_str(&call.input_json) {
            Ok(v) => v,
            Err(e) => return fail(call.call_id, "invalid_arguments", e.to_string()),
        };
        match self.executor.run(snapshot, &call.tool, args) {
            Ok(outcome) => {
                if let Some(changed) = outcome.changed
                    && let Some((_, current)) = self.current.as_mut()
                {
                    *current = changed;
                    self.set_dirty(true);
                }
                AutomationResult::Ok { call_id: call.call_id, output_json: outcome.result.to_string() }
            }
            Err(message) => fail(call.call_id, "tool_failed", message),
        }
    }

    fn events(&mut self) -> Vec<HostEvent> {
        std::mem::take(&mut self.events)
    }

    fn brand(&mut self, brand: HostBrand) {
        crate::brand::install();
        self.brand = Some(brand);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use fruit_host::Theme;

    /// A one-page generated PDF (no real document).
    fn pdf() -> Vec<u8> {
        let objects = [
            "<< /Type /Catalog /Pages 2 0 R >>",
            "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
            "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >>",
        ];
        let mut out = String::from("%PDF-1.7\n");
        let mut offsets = Vec::new();
        for (i, o) in objects.iter().enumerate() {
            offsets.push(out.len());
            out.push_str(&format!("{} 0 obj\n{o}\nendobj\n", i + 1));
        }
        let xref = out.len();
        out.push_str(&format!("xref\n0 {}\n0000000000 65535 f \n", objects.len() + 1));
        for o in offsets {
            out.push_str(&format!("{o:010} 00000 n \n"));
        }
        out.push_str(&format!("trailer\n<< /Size {} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n", objects.len() + 1));
        out.into_bytes()
    }

    fn call(tool: &str, input: &str) -> AutomationCall {
        AutomationCall { call_id: "c1".into(), tool: tool.into(), input_json: input.into() }
    }

    #[test]
    fn open_runs_a_tool_marks_dirty_and_saves() {
        let mut host = PdfHost::new();
        assert!(host.capabilities().automation);
        host.open_bytes("doc_1", &pdf()).map_err(|e| e.to_string()).unwrap_or_else(|e| panic!("{e}"));
        assert!(!host.is_dirty());
        match host.automation(call("page_rotate", r#"{"pages":[1],"degrees":90}"#)) {
            AutomationResult::Ok { call_id, .. } => assert_eq!(call_id, "c1"),
            AutomationResult::Err { message, .. } => panic!("page_rotate failed: {message}"),
        }
        assert!(host.is_dirty());
        let saved = host.save().unwrap_or_else(|e| panic!("{e}"));
        assert!(saved.starts_with(b"%PDF"));
        assert!(!host.is_dirty());
        let events = host.events();
        assert_eq!(events.first(), Some(&HostEvent::Opened { document_id: "doc_1".into() }));
        assert!(events.contains(&HostEvent::Dirty(true)) && events.contains(&HostEvent::Dirty(false)));
        assert!(host.events().is_empty());
    }

    #[test]
    fn refuses_bad_input_and_file_tools() {
        let mut host = PdfHost::new();
        assert_eq!(host.save().err().map(|e| e.code), Some("no_document".into()));
        assert_eq!(host.open_bytes("doc_1", b"not a pdf").err().map(|e| e.code), Some("invalid_document".into()));
        host.open_bytes("doc_1", &pdf()).unwrap_or_else(|e| panic!("{e}"));
        assert!(matches!(host.automation(call("page_rotate", "{")), AutomationResult::Err { ref error, .. } if error == "invalid_arguments"));
        assert!(
            matches!(host.automation(call("doc_save", r#"{"path":"/tmp/x.pdf"}"#)), AutomationResult::Err { ref error, .. } if error == "tool_failed")
        );
        assert!(!host.is_dirty());
        assert_eq!(host.find("x").err().map(|e| e.code), Some("unsupported".into()));
    }

    #[test]
    fn brand_installs_fruit_pdf() {
        let mut host = PdfHost::new();
        host.brand(HostBrand { product_name: "Fruit.work".into(), accent: "#e11d48".into(), theme: Theme::Light });
        assert_eq!(pdfcraft_ui_egui::brand::name(), crate::brand::PDF_APP_NAME);
        assert_eq!(host.host_brand().map(|b| b.theme), Some(Theme::Light));
    }
}
