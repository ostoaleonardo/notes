use crate::source::constants::{TEMP_PREFIX, TEMP_SUFFIX};
use std::fs::{self, File, OpenOptions};
use std::io::{self, ErrorKind, Write};
use std::path::Path;

pub(crate) fn replace(target: &Path, bytes: &[u8]) -> io::Result<()> {
	let name = target
		.file_name()
		.and_then(|name| name.to_str())
		.ok_or(ErrorKind::InvalidInput)?;
	let temporary = target.with_file_name(format!("{TEMP_PREFIX}{name}{TEMP_SUFFIX}"));
	let written = File::create(&temporary)
		.and_then(|file| fill(file, bytes))
		.and_then(|()| fs::rename(&temporary, target));

	written.inspect_err(|_| {
		let _ = fs::remove_file(&temporary);
	})
}

pub(crate) fn overwrite(target: &Path, bytes: &[u8]) -> io::Result<()> {
	fill(OpenOptions::new().write(true).open(target)?, bytes)
}

fn fill(mut file: File, bytes: &[u8]) -> io::Result<()> {
	file.write_all(bytes)?;
	file.set_len(bytes.len() as u64)?;
	file.sync_all()
}
