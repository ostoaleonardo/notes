use regex::Regex;
use std::sync::LazyLock;

const WHITESPACE: &str =
	r"\s\u{00a0}\u{1680}\u{2000}-\u{200a}\u{2028}\u{2029}\u{202f}\u{205f}\u{3000}\u{feff}";
const INVALID_TAG_CHARS: &str = r"!-,.:-@\[-\^`{-~";

pub const FRONTMATTER_RAW_GROUP: usize = 1;
pub const INLINE_TAG_NAME_GROUP: usize = 2;
pub const WIKI_LINK_TARGET_GROUP: usize = 1;
pub const WIKI_LINK_SEPARATOR_GROUP: usize = 2;
pub const WIKI_LINK_ALIAS_GROUP: usize = 3;
pub const MARKDOWN_LINK_TARGET_GROUP: usize = 2;

fn compile(pattern: &str) -> Regex {
	Regex::new(pattern).expect("static pattern")
}

pub static FRONTMATTER: LazyLock<Regex> =
	LazyLock::new(|| compile(r"(?s)^---\r?\n(.*?)\r?\n---(?:\r?\n+|\z)"));

pub static INLINE_CODE: LazyLock<Regex> = LazyLock::new(|| compile(r"`[^`\n]*`"));

pub static INLINE_TAG: LazyLock<Regex> = LazyLock::new(|| {
	compile(&format!(
		"(^|[{WHITESPACE}])#([^{WHITESPACE}{INVALID_TAG_CHARS}]+)"
	))
});

pub static TAG_SEPARATOR: LazyLock<Regex> = LazyLock::new(|| compile(&format!("[,{WHITESPACE}]+")));

pub static WHITESPACE_RUN: LazyLock<Regex> = LazyLock::new(|| compile(&format!("[{WHITESPACE}]+")));

pub static INVALID_TAG_CHAR: LazyLock<Regex> =
	LazyLock::new(|| compile(&format!("[{INVALID_TAG_CHARS}]")));

pub static TRAILING_SLASHES: LazyLock<Regex> = LazyLock::new(|| compile(r"/+\z"));

pub static WIKI_LINK: LazyLock<Regex> =
	LazyLock::new(|| compile(r"\[\[([^\]|]+?)(?:(\\?\|)([^\]]+))?\]\]"));

pub static MARKDOWN_LINK: LazyLock<Regex> =
	LazyLock::new(|| compile(r"\[([^\]]*)\]\(wikilink://([^)]+)\)"));

pub static URL_SCHEME: LazyLock<Regex> =
	LazyLock::new(|| compile(r"^(?:[a-zA-Z][a-zA-Z0-9+.-]+:|//)"));

pub static HTML_SOURCE: LazyLock<Regex> = LazyLock::new(|| {
	compile(r#"(?i)<(?:img|audio|video|source)\b[^>]*?\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)')"#)
});

pub static YAML_NON_STRING: LazyLock<Regex> = LazyLock::new(|| {
	compile(concat!(
		r"^(?:~|null|Null|NULL|true|True|TRUE|false|False|FALSE",
		r"|[-+]?[0-9]+|0o[0-7]+|0x[0-9a-fA-F]+",
		r"|[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)(?:[eE][-+]?[0-9]+)?",
		r"|[-+]?\.(?:inf|Inf|INF)|\.(?:nan|NaN|NAN))$"
	))
});

pub const EMBED_TARGET_GROUP: usize = 1;
pub const HEADING_LEVEL_GROUP: usize = 1;
pub const HEADING_TEXT_GROUP: usize = 2;
pub const BLOCK_TRAILING_ID_GROUP: usize = 2;
pub const BLOCK_STANDALONE_ID_GROUP: usize = 1;

pub static EMBED: LazyLock<Regex> =
	LazyLock::new(|| compile(r"!\[\[([^\]|]+?)(?:\\?\|([^\]]+))?\]\]"));

pub static TABLE_DELIMITER: LazyLock<Regex> =
	LazyLock::new(|| compile(r"^[ \t>]*\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$"));

pub static HEADING_LINE: LazyLock<Regex> =
	LazyLock::new(|| compile(r"^(#{1,6})[ \t]+(.+?)(?:[ \t]+#+)?\s*$"));

pub static HEADING_PREFIX: LazyLock<Regex> = LazyLock::new(|| compile(r"^#{1,6}\s"));

pub static BLOCK_ID_TRAILING: LazyLock<Regex> =
	LazyLock::new(|| compile(r"(^|[ \t])\^([A-Za-z0-9-]+)[ \t]*$"));

pub static BLOCK_ID_STANDALONE: LazyLock<Regex> = LazyLock::new(|| compile(r"^\^([A-Za-z0-9-]+)$"));

pub static LIST_ITEM: LazyLock<Regex> = LazyLock::new(|| compile(r"^(\s*)(?:[-*+]|\d+[.)])\s+"));

pub static LINE_BREAK: LazyLock<Regex> = LazyLock::new(|| compile(r"\r\n?|\n"));

pub static TEMPLATE_VARIABLE: LazyLock<Regex> =
	LazyLock::new(|| compile(r"\{\{\s*(\w+)\s*(?::\s*([^}]*?))?\s*\}\}"));

pub static RAW_HTML_OPEN: LazyLock<Regex> =
	LazyLock::new(|| compile(r"(?i)^ {0,3}<(pre|script|style|textarea)(?:[\s>]|$)"));

pub static RAW_HTML_CLOSE: LazyLock<Regex> =
	LazyLock::new(|| compile(r"(?i)</(pre|script|style|textarea)>"));

pub static ROOT_LIST_MARKER: LazyLock<Regex> =
	LazyLock::new(|| compile(r"^(?:[-*+]|\d{1,9}[.)])(?:[ \t]|$)"));

pub static REFERENCE_DEFINITION: LazyLock<Regex> =
	LazyLock::new(|| compile(r"^ {0,3}\[[^\]^][^\]]*\]:[ \t]*\S"));

pub static FOOTNOTE_DEFINITION: LazyLock<Regex> =
	LazyLock::new(|| compile(r"^ {0,3}\[\^([^\]\s]+)\]:"));

pub static DEFINITION_LABEL: LazyLock<Regex> =
	LazyLock::new(|| compile(r"^ {0,3}\[(\^?)([^\]]+)\]:"));
pub static BRACKET_LABEL: LazyLock<Regex> = LazyLock::new(|| compile(r"\[(\^?)([^\]\n]+)\]"));
pub static FOOTNOTE_REFERENCE: LazyLock<Regex> = LazyLock::new(|| compile(r"\[\^([^\]\s]+)\]"));
