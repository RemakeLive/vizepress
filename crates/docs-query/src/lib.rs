//! Browser-only ABI. The module owns both buffers and accepts no raw pointers.
//! JS writes into the returned range, then copies results before the next call.
use docs_index::Index;
use std::cell::RefCell;
#[derive(Default)]
struct Query {
    input: Vec<u8>,
    output: Vec<u8>,
    index: Option<Index>,
}
thread_local! {static STATE: RefCell<Query> = RefCell::default();}

#[unsafe(no_mangle)]
pub extern "C" fn reserve(n: usize) -> *mut u8 {
    STATE.with_borrow_mut(|q| {
        q.input.resize(n, 0);
        q.input.as_mut_ptr()
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn load() -> bool {
    STATE.with_borrow_mut(|q| {
        q.index = Index::load(&q.input).ok();
        q.input = Vec::new();
        q.index.is_some()
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn search() -> usize {
    STATE.with_borrow_mut(|q| {
        q.output.clear();
        if let (Some(idx), Ok(text)) = (&q.index, std::str::from_utf8(&q.input))
            && serde_json::to_writer(&mut q.output, &idx.query(text)).is_err()
        {
            q.output.clear()
        }
        q.output.len()
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn result() -> *const u8 {
    STATE.with_borrow(|q| q.output.as_ptr())
}
