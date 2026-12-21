use napi::{Error, Result, bindgen_prelude::Buffer};
use napi_derive::napi;
use std::collections::HashMap;

/// One transfer per batch. A null entry asks the host for its own renderer.
#[napi(catch_unwind)]
pub fn render_batch(input: String) -> Result<String> {
    let sources: Vec<String> =
        serde_json::from_str(&input).map_err(|e| Error::from_reason(e.to_string()))?;
    let pages = sources
        .iter()
        .map(|s| docs_markdown::render(s))
        .collect::<Vec<_>>();
    serde_json::to_string(&pages).map_err(|e| Error::from_reason(e.to_string()))
}

#[napi(catch_unwind)]
pub fn build_indexes(input: String) -> Result<HashMap<String, Buffer>> {
    let records = serde_json::from_str(&input).map_err(|e| Error::from_reason(e.to_string()))?;
    let indexes = docs_index::build(records).map_err(Error::from_reason)?;
    Ok(indexes
        .into_iter()
        .map(|(key, bytes)| (key, bytes.into()))
        .collect())
}

#[napi(catch_unwind)]
pub fn echo_batch(input: String) -> String {
    input
}

fn json_error(error: serde_json::Error) -> Error {
    Error::from_reason(error.to_string())
}

#[napi(catch_unwind)]
pub fn snapshot(paths: Vec<String>) -> Result<String> {
    serde_json::to_string(&docs_cache::snapshot(paths)).map_err(json_error)
}

#[napi(catch_unwind)]
pub fn affected(edges: String, changes: Vec<String>) -> Result<Vec<String>> {
    let graph = serde_json::from_str(&edges).map_err(json_error)?;
    Ok(docs_graph::affected(graph, changes).into_iter().collect())
}

#[napi(catch_unwind)]
pub fn pack_blocks(blocks: Vec<String>) -> Result<String> {
    let output: Vec<_> = blocks.iter().map(|s| docs_static::pack(s)).collect();
    serde_json::to_string(&output).map_err(json_error)
}

#[napi(catch_unwind)]
pub fn compress_locale(data: String) -> Result<Buffer> {
    docs_index::compress_locale(data.as_bytes())
        .map(Buffer::from)
        .map_err(|e| Error::from_reason(e.to_string()))
}

#[napi(catch_unwind)]
pub fn output_hashes(data: Vec<Buffer>) -> Vec<String> {
    data.iter().map(|bytes| docs_cache::digest(bytes)).collect()
}

#[napi(catch_unwind)]
pub fn precompress(data: Buffer, format: String) -> Result<Buffer> {
    docs_assets::precompress(&data, &format)
        .map(Buffer::from)
        .map_err(|e| Error::from_reason(e.to_string()))
}
