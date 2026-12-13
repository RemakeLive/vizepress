//! Offline compression of static assets. Consumers decide whether to keep variants.
use std::io::{self, Write};

pub fn precompress(bytes: &[u8], format: &str) -> io::Result<Vec<u8>> {
    match format {
        "gzip" => {
            let mut encoder =
                flate2::write::GzEncoder::new(Vec::new(), flate2::Compression::default());
            encoder.write_all(bytes)?;
            encoder.finish()
        }
        "br" => {
            let mut compressed = Vec::new();
            {
                let mut writer = brotli::CompressorWriter::new(&mut compressed, 4096, 5, 22);
                writer.write_all(bytes)?;
            }
            Ok(compressed)
        }
        _ => Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "Unknown asset format",
        )),
    }
}

#[test]
fn roundtrip() {
    use std::io::Read;
    let input = "hello 世界".repeat(1024);
    for format in ["gzip", "br"] {
        let data = precompress(input.as_bytes(), format).unwrap();
        assert!(data.len() < input.len());
        let mut output = String::new();
        if format == "gzip" {
            flate2::read::GzDecoder::new(&data[..])
                .read_to_string(&mut output)
                .unwrap();
        } else {
            brotli::Decompressor::new(&data[..], 4096)
                .read_to_string(&mut output)
                .unwrap();
        }
        assert_eq!(input, output);
    }
}
