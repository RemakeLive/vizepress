//! Versioned per-locale indexes. The builder and browser use the same tokenizer.
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
use unicode_normalization::{UnicodeNormalization, char::canonical_combining_class};

const PREFIX_MAGIC: &[u8] = b"VDI\x01";
const MAGIC: &[u8] = b"VDI\x02";
const EXCERPT: usize = 128;
#[derive(Debug, Deserialize, Serialize)]
pub struct Section {
    pub locale: String,
    pub route: String,
    pub anchor: String,
    pub title: String,
    pub titles: Vec<String>,
    pub text: String,
}
#[derive(Serialize, Deserialize)]
struct Stored {
    id: String,
    title: String,
    titles: Vec<String>,
    excerpt: String,
}
#[derive(Default, Serialize, Deserialize)]
pub struct Index {
    locale: String,
    docs: Vec<Stored>,
    // Delta-encoded document numbers plus a two-bit field rank.
    terms: BTreeMap<String, Vec<u32>>,
}
#[derive(Debug, Serialize)]
pub struct Hit<'a> {
    pub id: &'a str,
    pub title: &'a str,
    pub titles: &'a [String],
    pub excerpt: &'a str,
    pub offsets: Vec<(usize, usize)>,
    pub score: u32,
}

fn cjk(c: char) -> bool {
    matches!(c,'\u{3040}'..='\u{30ff}'|'\u{3400}'..='\u{9fff}'|'\u{f900}'..='\u{faff}'|'\u{20000}'..='\u{323af}')
}
fn fold(s: &str) -> String {
    // Preserve Japanese voiced consonants. Remove Latin accent marks only.
    let mut latin = false;
    s.nfkd()
        .filter(|&c| {
            if canonical_combining_class(c) == 0 {
                latin = c.is_ascii_alphabetic()
            }
            !latin || canonical_combining_class(c) == 0
        })
        .flat_map(char::to_lowercase)
        .collect::<String>()
        .nfc()
        .collect()
}
fn tokens(text: &str, query: bool) -> BTreeSet<String> {
    let mut out = BTreeSet::new();
    let mut word = String::new();
    let mut chars = fold(text).chars().collect::<Vec<_>>();
    chars.push(' ');
    let mut previous = None;
    for (i, &ch) in chars.iter().enumerate() {
        if !cjk(ch) && ch.is_alphanumeric() {
            previous = None;
            if word.len() < 96 {
                word.push(ch)
            }
            continue;
        }
        if !word.is_empty() {
            out.insert(std::mem::take(&mut word));
        }
        if cjk(ch) {
            if !query || (previous.is_none() && !chars.get(i + 1).is_some_and(|&c| cjk(c))) {
                out.insert(ch.to_string());
            }
            if let Some(prev) = previous {
                out.insert(format!("{prev}{ch}"));
            }
            previous = Some(ch);
        } else {
            previous = None
        }
    }
    out
}

fn plain(text: &str) -> String {
    text.split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace("&amp;", "&")
}
pub fn build(mut rows: Vec<Section>) -> Result<BTreeMap<String, Vec<u8>>, String> {
    rows.sort_by(|a, b| (&a.locale, &a.route, &a.anchor).cmp(&(&b.locale, &b.route, &b.anchor)));
    let mut indexes = BTreeMap::<String, Index>::new();
    for row in rows {
        if row.locale.is_empty()
            || !row
                .locale
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b"-_".contains(&b))
            || !row.route.starts_with('/')
            || row.route.starts_with("//")
            || row.route.contains(['#', '\\'])
        {
            return Err("invalid locale or route".into());
        }
        let index = indexes.entry(row.locale.clone()).or_insert_with(|| Index {
            locale: row.locale,
            ..Default::default()
        });
        let doc = u32::try_from(index.docs.len()).map_err(|_| "index too large")?;
        if doc > u32::MAX / 4 {
            return Err("index too large".into());
        }
        let id = if row.anchor.is_empty() {
            row.route
        } else {
            format!("{}#{}", row.route, row.anchor)
        };
        if index.docs.last().is_some_and(|d| d.id == id) {
            return Err(format!("duplicate section {id}"));
        }
        let title = plain(&row.title);
        let titles = row.titles.iter().map(|s| plain(s)).collect::<Vec<_>>();
        let body = plain(&row.text);
        let mut ranks = BTreeMap::new();
        for (text, rank) in [(&titles.join(" "), 1), (&body, 2), (&title, 3)] {
            for token in tokens(text, false) {
                ranks.insert(token, rank);
            }
        }
        for (token, rank) in ranks {
            index
                .terms
                .entry(token)
                .or_default()
                .push((doc << 2) | rank)
        }
        index.docs.push(Stored {
            id,
            title,
            titles,
            excerpt: body,
        });
    }
    indexes
        .into_iter()
        .map(|(locale, mut index)| {
            for list in index.terms.values_mut() {
                let mut prev = 0;
                for n in list {
                    let doc = *n >> 2;
                    *n -= prev << 2;
                    prev = doc;
                }
            }
            let mut data = MAGIC.to_vec();
            data.extend(postcard::to_allocvec(&index).map_err(|e| e.to_string())?);
            Ok((locale, data))
        })
        .collect()
}

// Keep a base character and its combining marks together. Folding a mark
// in isolation loses the Latin context that determines whether it survives.
fn units(text: &str) -> impl Iterator<Item = &str> {
    let mut chars = text.char_indices().peekable();
    std::iter::from_fn(move || {
        let (begin, _) = chars.next()?;
        while chars
            .next_if(|(_, c)| canonical_combining_class(*c) != 0)
            .is_some()
        {}
        let end = chars.peek().map_or(text.len(), |&(i, _)| i);
        Some(&text[begin..end])
    })
}

// Keep one copy of each section, never one snippet per posting. Only
// construct display windows for the highest-ranked results.
fn excerpt<'a>(body: &'a str, words: &BTreeSet<String>) -> &'a str {
    let count = body.chars().count();
    if count <= EXCERPT {
        return body;
    }
    let normalized = fold(body);
    let first = words.iter().filter_map(|word| normalized.find(word)).min();
    let mut start = 0;
    if let Some(offset) = first {
        let mut bytes = 0;
        let mut scalar = 0usize;
        for unit in units(body) {
            bytes += if unit.is_ascii() {
                unit.len()
            } else {
                fold(unit).len()
            };
            if bytes > offset {
                start = scalar.saturating_sub(EXCERPT / 3).min(count - EXCERPT);
                break;
            }
            scalar += unit.chars().count();
        }
    }
    let begin = body.char_indices().nth(start).map_or(0, |(i, _)| i);
    let rest = &body[begin..];
    &rest[..rest
        .char_indices()
        .nth(EXCERPT)
        .map_or(rest.len(), |(i, _)| i)]
}

fn highlight(text: &str, words: &BTreeSet<String>) -> Vec<(usize, usize)> {
    // JS slices by UTF-16 code unit. Map normalized matches back to the exact
    // original characters, including compatibility expansions and emoji.
    let mut map = Vec::new();
    let mut normalized = String::new();
    let mut pos = 0;
    for unit in units(text) {
        let folded = fold(unit);
        let end = pos + unit.encode_utf16().count();
        map.extend(std::iter::repeat_n((pos, end), folded.len()));
        normalized.push_str(&folded);
        pos = end;
    }
    let mut hits = Vec::new();
    for word in words {
        for (i, _) in normalized.match_indices(word) {
            hits.push((map[i].0, map[i + word.len() - 1].1));
        }
    }
    hits.sort_unstable();
    let mut spans: Vec<(usize, usize)> = vec![];
    for (a, b) in hits {
        if let Some(last) = spans.last_mut()
            && a <= last.1
        {
            last.1 = last.1.max(b)
        } else {
            spans.push((a, b))
        }
    }
    spans
}
impl Index {
    pub fn load(bytes: &[u8]) -> Result<Self, &'static str> {
        let data = bytes
            .strip_prefix(MAGIC)
            .or_else(|| bytes.strip_prefix(PREFIX_MAGIC))
            .ok_or("unsupported index")?;
        let (index, tail) =
            postcard::take_from_bytes::<Index>(data).map_err(|_| "invalid index")?;
        if !tail.is_empty() {
            return Err("trailing data");
        }
        for posts in index.terms.values() {
            let mut doc = 0usize;
            for &encoded in posts {
                doc = doc
                    .checked_add((encoded >> 2) as usize)
                    .ok_or("bad posting")?;
                if doc >= index.docs.len() {
                    return Err("bad posting");
                }
            }
        }
        Ok(index)
    }
    pub fn locale(&self) -> &str {
        &self.locale
    }
    pub fn query(&self, q: &str) -> Vec<Hit<'_>> {
        let words = tokens(&q.chars().take(160).collect::<String>(), true);
        let mut scores = vec![0u32; self.docs.len()];
        for word in &words {
            let mut best = vec![0u32; self.docs.len()];
            for (term, posts) in self
                .terms
                .range(word.clone()..)
                .take_while(|(k, _)| k.starts_with(word))
                .take(64)
            {
                let mut doc = 0usize;
                for &p in posts {
                    doc += (p >> 2) as usize;
                    let weight = if p & 3 == 3 { 4 } else { p & 3 };
                    best[doc] = best[doc].max(weight * if term == word { 4 } else { 1 });
                }
            }
            for (sum, score) in scores.iter_mut().zip(best) {
                if score > 0 {
                    *sum += 32 + score
                }
            }
        }
        let mut ranks = scores
            .iter()
            .enumerate()
            .filter(|&(_, v)| *v != 0)
            .collect::<Vec<_>>();
        ranks.sort_unstable_by_key(|&(doc, &score)| (std::cmp::Reverse(score), doc));
        ranks
            .into_iter()
            .take(16)
            .map(|(doc, &score)| {
                let d = &self.docs[doc];
                let excerpt = excerpt(&d.excerpt, &words);
                Hit {
                    id: &d.id,
                    title: &d.title,
                    titles: &d.titles,
                    excerpt,
                    offsets: highlight(excerpt, &words),
                    score,
                }
            })
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn section(locale: &str, text: &str) -> Section {
        Section {
            locale: locale.into(),
            route: format!("/{locale}/intro.html"),
            anchor: "setup".into(),
            title: "Guide".into(),
            titles: vec![],
            text: text.into(),
        }
    }
    #[test]
    fn languages() {
        for (language, text, q) in [
            ("fr", "😀 Préférences", "preferences"),
            ("es", "Configuración", "configuracion"),
            ("pt", "Conexão", "conexao"),
            ("ja", "自動化ガイド", "ガイド"),
            ("zh", "使用自动化管理", "自动化"),
            ("en", "Setup", "set"),
        ] {
            let data = build(vec![section(language, text)]).unwrap();
            let index = Index::load(&data[language]).unwrap();
            let result = &index.query(q)[0];
            assert!(result.id.ends_with("#setup"));
            assert!(!result.offsets.is_empty());
            if language == "fr" {
                assert_eq!(result.offsets, [(3, 14)]);
            }
        }
    }
    #[test]
    fn order_and_format() {
        let a = build(vec![section("en", "alpha"), section("ja", "beta")]).unwrap();
        let b = build(vec![section("ja", "beta"), section("en", "alpha")]).unwrap();
        assert_eq!(a, b);
        assert!(Index::load(&a["en"]).unwrap().query("beta").is_empty());
        assert!(Index::load(&a["en"][1..]).is_err());
        assert!(build(vec![section("en", "x"), section("en", "y")]).is_err());
        assert!(build(vec![section("../", "x")]).is_err());
    }
    #[test]
    fn full_sections_require_a_windowing_reader() {
        let mut bytes = build(vec![section("en", "short")])
            .unwrap()
            .remove("en")
            .unwrap();
        assert!(bytes.strip_prefix(PREFIX_MAGIC).is_none());
        bytes[3] = 1;
        assert_eq!(
            Index::load(&bytes).unwrap().query("short")[0].excerpt,
            "short"
        );
        bytes[3] = 3;
        assert!(Index::load(&bytes).is_err());
    }

    #[test]
    fn decomposed_marks_keep_their_original_offsets() {
        let term = "pre\u{301}fe\u{301}rences";
        let body = format!("{} 😀 {term} {}", "e\u{301} ".repeat(400), "x ".repeat(90));
        let data = build(vec![section("fr", &body)]).unwrap();
        let index = Index::load(&data["fr"]).unwrap();
        let hits = index.query("preferences");
        let hit = &hits[0];
        assert!(hit.excerpt.contains(term));
        let (a, b) = hit.offsets[0];
        let units: Vec<_> = hit.excerpt.encode_utf16().collect();
        assert_eq!(String::from_utf16(&units[a..b]).unwrap(), term);
    }

    #[test]
    fn bounded() {
        let data = build(vec![section("en", &format!("{} keyword", "é".repeat(200)))]).unwrap();
        let index = Index::load(&data["en"]).unwrap();
        let hits = index.query("keyword");
        assert_eq!(hits[0].excerpt.chars().count(), EXCERPT);
        assert!(hits[0].excerpt.ends_with("keyword"));
        for (term, query) in [("Préférences", "preferences"), ("設定", "設定")] {
            let body = format!("{} {term} {}", "😀".repeat(300), "後".repeat(300));
            let data = build(vec![section("fr", &body)]).unwrap();
            let index = Index::load(&data["fr"]).unwrap();
            let hits = index.query(query);
            let hit = &hits[0];
            let (a, b) = hit.offsets[0];
            let units: Vec<_> = hit.excerpt.encode_utf16().collect();
            assert_eq!(String::from_utf16(&units[a..b]).unwrap(), term);
            assert_eq!(hit.excerpt.chars().count(), EXCERPT);
        }
    }
}

/// Opaque transport for an existing locale index. No schema coupling.
#[cfg(feature = "transport")]
pub fn compress_locale(data: &[u8]) -> std::io::Result<Vec<u8>> {
    use flate2::{Compression, write::GzEncoder};
    use std::io::Write;
    let mut stream = GzEncoder::new(Vec::new(), Compression::default());
    stream.write_all(data)?;
    stream.finish()
}
