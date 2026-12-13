//! A deliberately narrow, event-based Markdown renderer. The caller owns
//! routing, heading decoration, dead-link checks and the compatibility fallback.
use pulldown_cmark::{Event, Options, Parser, Tag, TagEnd, html};
use serde::Serialize;
use serde_json::{Map, Value};
use std::collections::BTreeSet;

#[derive(Debug, Serialize)]
pub struct Heading {
    pub level: u8,
    pub id: String,
    pub title: String,
    pub text: String,
}
#[derive(Debug, Serialize)]
pub struct Document {
    pub frontmatter: Map<String, Value>,
    pub offset: usize,
    pub html: String,
    pub headings: Vec<Heading>,
    pub links: Vec<(String, usize)>,
}

// Accept a provably simple subset of YAML. Complex YAML stays in gray-matter.
fn metadata(src: &str) -> Option<(Map<String, Value>, &str)> {
    let mut fields = Map::new();
    let Some(rest) = src.strip_prefix("---\n") else {
        return Some((fields, src));
    };
    let (yaml, body) = rest.split_once("\n---\n")?;
    for line in yaml.lines() {
        let (key, value) = line.split_once(": ")?;
        if key.is_empty()
            || !key.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_')
            || fields.contains_key(key)
            || key == "__proto__"
        {
            return None;
        }
        let v = if value.starts_with('"') && value.ends_with('"') {
            Value::String(serde_json::from_str(value).ok()?)
        } else if matches!(value, "true" | "false") {
            Value::Bool(value == "true")
        } else if value
            .parse::<i32>()
            .ok()
            .is_some_and(|v| v.to_string() == value)
        {
            Value::Number(value.parse::<i32>().ok()?.into())
        } else if value.starts_with(|c: char| c.is_ascii_alphabetic())
            && value
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b".-_".contains(&b))
            && !matches!(
                value.to_lowercase().as_str(),
                "null" | "true" | "false" | "yes" | "no" | "on" | "off"
            )
        {
            Value::String(value.into())
        } else {
            return None;
        };
        fields.insert(key.into(), v);
    }
    Some((fields, body))
}

pub fn render(source: &str) -> Option<Document> {
    let (frontmatter, body) = metadata(source)?;
    if body.contains(['<', '|', '\r', '\\'])
        || [
            ":::", "~~~", "```", "{{", "}}", "![", "$$", "[[", "[^", "~~", "==", "@include",
            "- [ ]", "- [x]",
        ]
        .iter()
        .any(|m| body.contains(m))
    {
        return None;
    }
    if body.lines().any(|line| {
        !line.starts_with('#')
            && (line.contains("{.") || line.contains("{#") || line.ends_with('}'))
    }) {
        return None;
    }
    let mut ids = BTreeSet::new();
    let mut events = Vec::new();
    let mut headings: Vec<Heading> = vec![];
    let mut links = vec![];
    let mut title = false;
    for (event, range) in
        Parser::new_ext(body, Options::ENABLE_HEADING_ATTRIBUTES).into_offset_iter()
    {
        match &event {
            Event::Start(Tag::Heading {
                level,
                id: Some(id),
                classes,
                attrs,
            }) if !title && classes.is_empty() && attrs.is_empty() => {
                if !id
                    .bytes()
                    .all(|b| b.is_ascii_alphanumeric() || b"_-".contains(&b))
                    || id.is_empty()
                    || !ids.insert(id.to_string())
                {
                    return None;
                }
                title = true;
                headings.push(Heading {
                    level: *level as u8,
                    id: id.to_string(),
                    title: String::new(),
                    text: String::new(),
                });
            }
            Event::Text(text) if title => {
                if text.contains(['&', '<', '>', '"', '{', '}']) {
                    return None;
                }
                headings.last_mut()?.title.push_str(text);
            }
            Event::End(TagEnd::Heading(_)) => {
                if headings.last()?.title.is_empty() {
                    return None;
                }
                title = false;
            }
            _ if title => return None,
            Event::Start(Tag::Link {
                dest_url, title, ..
            }) => {
                if !title.is_empty()
                    || dest_url.is_empty()
                    || !dest_url
                        .bytes()
                        .all(|b| b.is_ascii_alphanumeric() || b"/#-_.:".contains(&b))
                    || !(dest_url.starts_with("https://")
                        || (!dest_url.contains(':')
                            && !dest_url.starts_with('/')
                            && dest_url.split('#').next()?.ends_with(".md")))
                {
                    return None;
                }
                links.push((
                    dest_url.to_string(),
                    1 + body[..range.start].bytes().filter(|&c| c == b'\n').count(),
                ));
            }
            Event::Text(text) | Event::Code(text) => {
                if text.contains("://") || text.contains("www.") || text.contains(":smile:") {
                    return None;
                }
                let h = headings.last_mut()?;
                h.text.push_str(text);
                h.text.push(' ');
            }
            Event::Start(
                Tag::Paragraph | Tag::List(_) | Tag::Item | Tag::Strong | Tag::Emphasis,
            )
            | Event::End(_)
            | Event::SoftBreak => {}
            _ => return None,
        }
        events.push(event)
    }
    if headings.first()?.level != 1 {
        return None;
    }
    let mut rendered = String::new();
    html::push_html(&mut rendered, events.into_iter());
    Some(Document {
        frontmatter,
        offset: source.len() - body.len(),
        html: rendered,
        headings,
        links,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn projection() {
        let doc = render(
            "---\ntitle: \"Tools\"\norder: 2\n---\n# Installation {#start}\n\nUse [tools](a.md).\n",
        )
        .unwrap();
        assert_eq!(doc.frontmatter["order"], 2);
        assert_eq!(doc.headings[0].id, "start");
        assert!(doc.headings[0].text.contains("tools"));
        assert_eq!(doc.links[0], ("a.md".into(), 3));
        assert!(doc.html.contains("<p>Use"));
    }
    #[test]
    fn fallback() {
        for body in [
            "<Vue />",
            "<!--@include: x-->",
            "```ts\n1\n```",
            "$$x$$",
            "## Unlabelled",
            "::: note",
            "## Repeat {#start}",
            "![a](pic.png)",
            "[unsafe](javascript:alert)",
        ] {
            assert!(
                render(&format!("# Test {{#start}}\n\n{body}\n")).is_none(),
                "{body}"
            )
        }
    }
}
