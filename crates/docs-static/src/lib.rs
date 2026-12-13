//! Lossless dictionary for repeated tags in already verified static HTML.
//! Split only for compression. Matching does not change DOM semantics.
use std::collections::HashMap;

pub fn pack(html: &str) -> Option<(String, Vec<&str>)> {
    if html.len() < 2048 || html.contains('\x7f') {
        return None;
    }
    let chunks = || html.split_inclusive(['>', '\n']);
    let mut freq = HashMap::new();
    for chunk in chunks().filter(|s| s.len() >= 7 && s.len() <= 1024) {
        *freq.entry(chunk).or_insert(0usize) += 1;
    }
    let mut ranked: Vec<_> = freq.into_iter().filter(|(_, n)| *n >= 3).collect();
    ranked.sort_unstable_by_key(|(s, n)| (std::cmp::Reverse((s.len() - 2) * (n - 1)), *s));
    let dict: Vec<_> = ranked.into_iter().take(64).map(|(s, _)| s).collect();
    if dict.is_empty() {
        return None;
    }
    let codes: HashMap<_, _> = dict.iter().enumerate().map(|(i, &s)| (s, i)).collect();
    let mut body = String::with_capacity(html.len());
    for chunk in chunks() {
        if let Some(i) = codes.get(chunk) {
            body.push('\x7f');
            body.push((48 + *i as u8) as char);
        } else {
            body.push_str(chunk)
        }
    }
    Some((body, dict))
}

#[test]
fn unicode_and_sentinel() {
    let source = "<span>嗨</span>".repeat(400);
    let (body, dict) = pack(&source).unwrap();
    assert!(body.len() < source.len());
    assert_eq!(dict, vec!["嗨</span>"]);
    assert!(pack(&(source + "\x7f")).is_none());
}
