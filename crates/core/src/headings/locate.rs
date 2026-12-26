#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LocatedHeading {
	pub level: usize,
	pub text: String,
	pub block: usize,
}
