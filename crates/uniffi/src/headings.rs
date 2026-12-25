use crate::records::HeadingReport;

#[uniffi::export]
pub fn list_headings(text: String) -> Vec<HeadingReport> {
	engine::headings::find_headings(&text)
		.into_iter()
		.map(|heading| HeadingReport {
			level: heading.level as u64,
			text: heading.text,
		})
		.collect()
}
