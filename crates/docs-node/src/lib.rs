use napi::{Error, Result, bindgen_prelude::Buffer};
use napi_derive::napi;
use std::collections::HashMap;

/// One transfer per batch. A null entry asks the host for its own renderer.
#[napi]
pub fn render_batch(input: String) -> Result<String> {
    let sources: Vec<String> =
        serde_json::from_str(&input).map_err(|e| Error::from_reason(e.to_string()))?;
    let pages = sources
        .iter()
        .map(|s| docs_markdown::render(s))
        .collect::<Vec<_>>();
    serde_json::to_string(&pages).map_err(|e| Error::from_reason(e.to_string()))
}

#[napi]
pub fn build_indexes(input: String) -> Result<HashMap<String, Buffer>> {
    let records = serde_json::from_str(&input).map_err(|e| Error::from_reason(e.to_string()))?;
    let indexes = docs_index::build(records).map_err(Error::from_reason)?;
    Ok(indexes
        .into_iter()
        .map(|(key, bytes)| (key, bytes.into()))
        .collect())
}

#[napi]
pub fn echo_batch(input: String) -> String {
    input
}
