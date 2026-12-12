use crate::syntax::patterns::LINE_BREAK;

pub struct Line<'a> {
	pub text: &'a str,
	pub start: usize,
}

pub fn split_lines(text: &str) -> Vec<Line<'_>> {
	let mut lines = Vec::new();
	let mut start = 0;

	for found in LINE_BREAK.find_iter(text) {
		lines.push(Line {
			text: &text[start..found.start()],
			start,
		});
		start = found.end();
	}

	lines.push(Line {
		text: &text[start..],
		start,
	});

	lines
}
