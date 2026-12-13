//! Content stamps for a local, trusted build cache.
use std::{collections::BTreeMap, fs, path::Path};

pub fn digest(bytes: &[u8]) -> String {
    blake3::hash(bytes).to_hex().to_string()
}

pub fn snapshot(paths: Vec<String>) -> BTreeMap<String, Option<String>> {
    paths
        .into_iter()
        .map(|path| {
            let stamp = fs::read(Path::new(&path)).ok().map(|bytes| digest(&bytes));
            (path, stamp)
        })
        .collect()
}

#[test]
fn missing_and_empty_are_distinct() {
    assert_eq!(snapshot(vec!["".into()])[""], None);
    assert_ne!(digest(b""), digest(b"1"));
}
