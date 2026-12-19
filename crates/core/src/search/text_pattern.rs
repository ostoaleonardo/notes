use super::constants::{
	ECMASCRIPT_FLAGS_INSENSITIVE, ECMASCRIPT_FLAGS_SENSITIVE, NESTED_QUANTIFIER_ERROR,
};
use super::ecmascript_regex;
use super::nested_quantifier::has_nested_quantifier;
use crate::error::{Error, Result};

pub trait TextPattern: Send + Sync {
	fn is_match(&self, text: &str) -> bool;
	fn find_all(&self, text: &str) -> Vec<(usize, usize)>;
}

impl TextPattern for regex::Regex {
	fn is_match(&self, text: &str) -> bool {
		regex::Regex::is_match(self, text)
	}

	fn find_all(&self, text: &str) -> Vec<(usize, usize)> {
		self.find_iter(text)
			.map(|found| (found.start(), found.end()))
			.collect()
	}
}

struct Backtracking(regress::Regex);

impl TextPattern for Backtracking {
	fn is_match(&self, text: &str) -> bool {
		self.0.find(text).is_some()
	}

	fn find_all(&self, text: &str) -> Vec<(usize, usize)> {
		self.0
			.find_iter(text)
			.map(|found| (found.start(), found.end()))
			.collect()
	}
}

pub fn compile_pattern(source: &str, insensitive: bool) -> Result<Box<dyn TextPattern>> {
	if let Ok(fast) = ecmascript_regex::compile(source, insensitive) {
		return Ok(Box::new(fast));
	}

	if has_nested_quantifier(source) {
		return Err(Error::InvalidQuery(NESTED_QUANTIFIER_ERROR.to_string()));
	}

	let flags = if insensitive {
		ECMASCRIPT_FLAGS_INSENSITIVE
	} else {
		ECMASCRIPT_FLAGS_SENSITIVE
	};

	regress::Regex::with_flags(source, flags)
		.map(|engine| Box::new(Backtracking(engine)) as Box<dyn TextPattern>)
		.map_err(|error| Error::InvalidQuery(error.to_string()))
}
