//! Reverse reachability over arbitrary identifiers. Cycles are allowed.
use std::collections::{BTreeMap, BTreeSet};
pub type Graph = BTreeMap<String, Vec<String>>;

pub fn affected(graph: Graph, mut changed: Vec<String>) -> BTreeSet<String> {
    let mut parents = BTreeMap::<_, Vec<_>>::new();
    for (owner, inputs) in graph {
        for input in inputs {
            parents.entry(input).or_default().push(owner.clone());
        }
    }
    let mut seen = BTreeSet::new();
    while let Some(id) = changed.pop() {
        if seen.insert(id.clone()) {
            changed.extend(parents.remove(&id).unwrap_or_default());
        }
    }
    seen
}

#[test]
fn cycles_and_shared_inputs() {
    let edges = Graph::from([
        ("a".into(), vec!["b".into()]),
        ("b".into(), vec!["a".into()]),
        ("c".into(), vec!["b".into()]),
    ]);
    assert_eq!(affected(edges, vec!["a".into()]).len(), 3);
}
