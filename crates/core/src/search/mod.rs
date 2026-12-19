mod cache;
mod compiled;
mod constants;
mod ecmascript_regex;
mod evaluate;
mod highlight;
mod js_values;
mod nested_quantifier;
mod parse;
mod patterns;
mod prefilter;
mod query;
mod session;
mod sql;
mod text_pattern;
mod unindexed;
mod warm;

pub use cache::BodyCache;
pub use evaluate::{NoteView, frontmatter_joined};
pub use highlight::{Highlighter, Snippet};
pub use parse::parse_query;
pub use prefilter::{
	NoteIdMatch, Requirement, Sort, candidates_sql, compile_note_id_match, requirement_of,
};
pub use query::Node;
pub use session::{SearchRequest, SearchSession, SearchStep, plan};
pub use unindexed::UnindexedNote;
pub(crate) use unindexed::{Combined, combine};
pub use warm::{Warmup, statement as warm_statement};

use crate::error::Result;

pub struct Query {
	root: compiled::Compiled,
}

impl Query {
	pub fn compile(node: &Node) -> Result<Self> {
		Ok(Self {
			root: compiled::compile(node)?,
		})
	}

	pub fn matches(&self, note: &NoteView<'_>, match_case: bool) -> bool {
		evaluate::matches(&self.root, note, match_case)
	}
}
