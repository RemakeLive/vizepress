use std::{
    fs,
    io::{self, Read},
    path::PathBuf,
    time::Instant,
};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let folder = PathBuf::from(
        std::env::args_os()
            .nth(1)
            .ok_or("expected an output directory")?,
    );
    let start = Instant::now();
    let mut input = Vec::new();
    io::stdin().read_to_end(&mut input)?;
    let read = start.elapsed();
    let rows = serde_json::from_slice(&input)?;
    let parsed = start.elapsed();
    let indexes = docs_index::build(rows)?;
    let indexed = start.elapsed();
    fs::create_dir_all(folder.as_path())?;
    let mut bytes = 0;
    for (name, data) in indexes {
        bytes += data.len();
        fs::write(folder.join(format!("{name}.vdi")), data)?;
    }
    println!(
        "{}",
        serde_json::json!({"readUs":read.as_micros(),"parseUs":(parsed-read).as_micros(),"coreUs":(indexed-parsed).as_micros(),"writeUs":(start.elapsed()-indexed).as_micros(),"bytes":bytes})
    );
    Ok(())
}
