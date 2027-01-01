use crate::convert::{count_u32, millis_u64};
use crate::engine::Engine;
use crate::error::Result;
use crate::model::{NoteFile, NoteInput, ScannedFile, SourceFile, SyncStats};
use crate::source::NoteSource;
use crate::source::constants::{INDEX_BATCH_SIZE, PIPELINE_DEPTH};
use std::sync::mpsc;
use std::thread;
use std::time::Instant;

type Batch<'a> = (&'a [&'a SourceFile], Vec<Option<String>>, u64);

impl Engine {
	pub fn sync(
		&self,
		folder_path: &str,
		source: &dyn NoteSource,
		progress: &(dyn Fn(u32, u32) + Sync),
	) -> Result<SyncStats> {
		let scan_start = Instant::now();
		let scanned = source.scan()?;
		let known: Vec<ScannedFile> = scanned.iter().map(ScannedFile::from).collect();
		let plan = self.plan(folder_path, &known)?;
		let changed: Vec<&SourceFile> = plan
			.changed
			.iter()
			.map(|&position| &scanned[position as usize])
			.collect();
		let attachments = source.attachments()?;
		let scan_ms = elapsed_ms(scan_start);

		self.sync_attachments(folder_path, &attachments)?;

		if !plan.removed.is_empty() {
			self.remove(folder_path, &plan.removed)?;
		}

		let created = if changed.is_empty() {
			Vec::new()
		} else {
			source.created(&changed)?
		};
		let total = count_u32(changed.len());
		let mut stats = SyncStats {
			total: plan.unchanged + plan.added + plan.updated,
			added: plan.added,
			updated: plan.updated,
			removed: count_u32(plan.removed.len()),
			unchanged: plan.unchanged,
			scan_ms,
			..SyncStats::default()
		};

		progress(0, total);

		let (sender, receiver) = mpsc::sync_channel::<Result<Batch>>(PIPELINE_DEPTH);

		let pending = changed.as_slice();

		thread::scope(|scope| -> Result<()> {
			scope.spawn(move || {
				for batch in pending.chunks(INDEX_BATCH_SIZE) {
					let read_start = Instant::now();
					let files: Vec<NoteFile> = batch
						.iter()
						.map(|file| NoteFile::new(folder_path, file))
						.collect();
					let references: Vec<&NoteFile> = files.iter().collect();
					let message = source
						.read(&references)
						.map(|texts| (batch, texts, elapsed_ms(read_start)));
					let failed = message.is_err();

					if sender.send(message).is_err() || failed {
						break;
					}
				}
			});

			let mut done = 0;
			let mut created = created.into_iter();

			for message in receiver {
				let (batch, texts, read_ms) = message?;
				let inputs: Vec<NoteInput> = batch
					.iter()
					.zip(texts)
					.map(|(file, text)| (file, text, created.next().flatten()))
					.filter_map(|(file, text, created)| {
						text.map(|text| NoteInput {
							created,
							..NoteInput::from_file(file, text)
						})
					})
					.collect();

				stats.unreadable += count_u32(batch.len() - inputs.len());
				stats.read_ms += read_ms;

				let report = self.write(folder_path, inputs)?;

				stats.parse_ms += report.parse_ms;
				stats.write_ms += report.write_ms;
				done += count_u32(batch.len());
				progress(done, total);
			}

			Ok(())
		})?;

		Ok(stats)
	}
}

fn elapsed_ms(start: Instant) -> u64 {
	millis_u64(start.elapsed())
}
