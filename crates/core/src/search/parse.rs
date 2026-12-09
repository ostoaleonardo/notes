use super::constants::{
	HAS_FILES, HAS_IMAGES, IS_PINNED, OPERATOR_HAS, OPERATOR_IS, OPERATOR_TAG,
	QUERY_COMPARISON_OPERATORS, QUERY_ESCAPE, QUERY_GROUP_CLOSE, QUERY_GROUP_OPEN, QUERY_NEGATION,
	QUERY_NULL_KEYWORD, QUERY_OPERATOR_NAME_EXTRA, QUERY_OPERATOR_NAMES, QUERY_OPERATOR_SEPARATOR,
	QUERY_OR_KEYWORD, QUERY_PROPERTY_CLOSE, QUERY_PROPERTY_OPEN, QUERY_PROPERTY_SEPARATOR,
	QUERY_QUOTE, QUERY_REGEX_DELIMITER, QUERY_TASK_OPERATORS,
};
use super::js_values::{is_js_whitespace, js_trim};
use super::text_pattern::compile_pattern;
use serde_json::{Map, Value, json};

const TYPE_AND: &str = "and";
const TYPE_OR: &str = "or";
const TYPE_NOT: &str = "not";
const TYPE_TEXT: &str = "text";
const TYPE_REGEX: &str = "regex";
const TYPE_FILTER: &str = "filter";
const TYPE_PROPERTY: &str = "property";
const TYPE_COMPARE: &str = "compare";
const TYPE_NULL: &str = "null";

pub fn parse_query(source: &str) -> Value {
	Parser::new(source, false).parse()
}

struct Parser {
	chars: Vec<char>,
	offsets: Vec<usize>,
	pos: usize,
	property: bool,
}

fn is_space(character: Option<char>) -> bool {
	character.is_none_or(is_js_whitespace)
}

impl Parser {
	fn new(source: &str, property: bool) -> Self {
		let chars: Vec<char> = source.chars().collect();
		let mut offsets = Vec::with_capacity(chars.len() + 1);
		let mut total = 0;

		for character in &chars {
			offsets.push(total);
			total += character.len_utf16();
		}

		offsets.push(total);

		Self {
			chars,
			offsets,
			pos: 0,
			property,
		}
	}

	fn at(&self, index: usize) -> Option<char> {
		self.chars.get(index).copied()
	}

	fn current(&self) -> Option<char> {
		self.at(self.pos)
	}

	fn slice(&self, from: usize, to: usize) -> String {
		self.chars[from..to].iter().collect()
	}

	fn node(&self, kind: &str, start: usize, fields: Value) -> Value {
		self.node_to(kind, start, self.pos, fields)
	}

	fn node_to(&self, kind: &str, start: usize, end: usize, fields: Value) -> Value {
		let mut map = Map::new();

		map.insert("type".into(), json!(kind));
		map.insert("start".into(), json!(self.offsets[start]));
		map.insert("end".into(), json!(self.offsets[end]));
		map.insert("raw".into(), json!(self.slice(start, end)));

		if let Value::Object(extra) = fields {
			map.extend(extra);
		}

		Value::Object(map)
	}

	fn text(&self, value: String, start: usize, phrase: bool) -> Value {
		self.node(
			TYPE_TEXT,
			start,
			json!({ "value": value, "phrase": phrase }),
		)
	}

	fn skip_space(&mut self) {
		while self.pos < self.chars.len() && is_space(self.current()) {
			self.pos += 1;
		}
	}

	fn starts_with_at(&self, index: usize, text: &str) -> bool {
		text.chars()
			.enumerate()
			.all(|(offset, character)| self.at(index + offset) == Some(character))
	}

	fn at_keyword(&self) -> bool {
		if !self.starts_with_at(self.pos, QUERY_OR_KEYWORD) {
			return false;
		}

		let next = self.at(self.pos + QUERY_OR_KEYWORD.len());

		is_space(next) || next == Some(QUERY_GROUP_OPEN)
	}

	fn read_word(&mut self) -> String {
		let start = self.pos;

		while let Some(character) = self.current() {
			if is_space(Some(character))
				|| character == QUERY_GROUP_OPEN
				|| character == QUERY_GROUP_CLOSE
			{
				break;
			}

			self.pos += 1;
		}

		self.slice(start, self.pos)
	}

	fn read_quoted(&mut self) -> String {
		let mut value = String::new();
		self.pos += 1;

		while let Some(character) = self.current() {
			if character == QUERY_QUOTE {
				break;
			}

			if character == QUERY_ESCAPE && self.pos + 1 < self.chars.len() {
				self.pos += 1;
			}

			value.push(self.chars[self.pos]);
			self.pos += 1;
		}

		if self.current() == Some(QUERY_QUOTE) {
			self.pos += 1;
		}

		value
	}

	fn read_regex(&self) -> Option<(String, usize)> {
		let mut index = self.pos + 1;

		while index < self.chars.len() && self.chars[index] != QUERY_REGEX_DELIMITER {
			index += if self.chars[index] == QUERY_ESCAPE {
				2
			} else {
				1
			};
		}

		if self.at(index) != Some(QUERY_REGEX_DELIMITER) {
			return None;
		}

		let pattern = self.slice(self.pos + 1, index);
		let boundary = self.at(index + 1);
		let compiles =
			compile_pattern(&pattern, true).is_ok() && compile_pattern(&pattern, false).is_ok();

		if !compiles || index == self.pos + 1 {
			return None;
		}

		if !is_space(boundary) && boundary != Some(QUERY_GROUP_CLOSE) {
			return None;
		}

		Some((pattern, index + 1))
	}

	fn parse_regex(&mut self) -> Option<Value> {
		let start = self.pos;
		let (pattern, end) = self.read_regex()?;

		self.pos = end;

		Some(self.node(TYPE_REGEX, start, json!({ "pattern": pattern })))
	}

	fn parse_word(&mut self) -> Value {
		let start = self.pos;
		let word = self.read_word();

		if self.property {
			if let Some(operator) = QUERY_COMPARISON_OPERATORS
				.iter()
				.find(|entry| word.starts_with(**entry))
			{
				return self.node(
					TYPE_COMPARE,
					start,
					json!({ "operator": operator, "value": &word[operator.len()..] }),
				);
			}

			if word.to_lowercase() == QUERY_NULL_KEYWORD {
				return self.node(TYPE_NULL, start, json!({}));
			}
		}

		self.text(word, start, false)
	}

	fn parse_value(&mut self) -> Value {
		let start = self.pos;

		if self.current() == Some(QUERY_QUOTE) {
			let value = self.read_quoted();
			return self.text(value, start, true);
		}

		if self.current() == Some(QUERY_REGEX_DELIMITER)
			&& let Some(node) = self.parse_regex()
		{
			return node;
		}

		self.parse_word()
	}

	fn parse_operator(&mut self, name: &str, start: usize) -> Value {
		let mut argument = None;
		let character = self.current();

		if character == Some(QUERY_GROUP_OPEN) {
			self.pos += 1;
			argument = Some(self.parse_or());

			if self.current() == Some(QUERY_GROUP_CLOSE) {
				self.pos += 1;
			}
		} else if !is_space(character) && character != Some(QUERY_GROUP_CLOSE) {
			argument = Some(self.parse_value());
		}

		if !is_valid_argument(name, argument.as_ref()) {
			self.pos = start;
			let word = self.read_word();

			return self.text(word, start, false);
		}

		self.node(
			TYPE_FILTER,
			start,
			json!({ "name": name, "argument": argument }),
		)
	}

	fn find_property_end(&self) -> usize {
		let mut depth = 0i32;
		let mut quoted = false;

		for (index, &character) in self.chars.iter().enumerate().skip(self.pos) {
			if character == QUERY_QUOTE {
				quoted = !quoted;
			} else if !quoted && character == QUERY_PROPERTY_OPEN {
				depth += 1;
			} else if !quoted && character == QUERY_PROPERTY_CLOSE {
				depth -= 1;
			}

			if depth == 0 {
				return index;
			}
		}

		self.chars.len()
	}

	fn parse_property(&mut self) -> Value {
		let start = self.pos;
		let end = self.find_property_end();
		let inner: Vec<char> = self.chars[(self.pos + 1).min(end)..end].to_vec();
		let (key, value_source) = split_property(&inner);

		self.pos = (end + 1).min(self.chars.len());

		let name = js_trim(&key).to_lowercase();

		if name.is_empty() {
			let raw = self.slice(start, self.pos);
			return self.text(raw, start, false);
		}

		let expression = value_source.and_then(|source| {
			let parsed = Parser::new(&source, true).parse();
			let empty = parsed["children"].as_array().is_none_or(Vec::is_empty);

			(!empty).then_some(parsed)
		});

		self.node(
			TYPE_PROPERTY,
			start,
			json!({ "key": name, "expression": expression }),
		)
	}

	fn parse_primary(&mut self) -> Value {
		let start = self.pos;
		let character = self.current();

		if character == Some(QUERY_GROUP_OPEN) {
			self.pos += 1;
			let mut group = self.parse_or();

			if self.current() == Some(QUERY_GROUP_CLOSE) {
				self.pos += 1;
			}

			if let Value::Object(map) = &mut group {
				map.insert("start".into(), json!(self.offsets[start]));
				map.insert("end".into(), json!(self.offsets[self.pos]));
				map.insert("raw".into(), json!(self.slice(start, self.pos)));
			}

			return group;
		}

		if character == Some(QUERY_PROPERTY_OPEN) {
			return self.parse_property();
		}

		if character == Some(QUERY_QUOTE) {
			let value = self.read_quoted();
			return self.text(value, start, true);
		}

		if character == Some(QUERY_REGEX_DELIMITER) {
			return match self.parse_regex() {
				Some(node) => node,
				None => self.parse_word(),
			};
		}

		if let Some((name, length)) = self.operator_prefix()
			&& QUERY_OPERATOR_NAMES.contains(&name.as_str())
		{
			self.pos += length;
			return self.parse_operator(&name, start);
		}

		self.parse_word()
	}

	fn operator_prefix(&self) -> Option<(String, usize)> {
		let mut index = self.pos;

		while let Some(character) = self.at(index) {
			if character.is_ascii_alphabetic() || character == QUERY_OPERATOR_NAME_EXTRA {
				index += 1;
			} else {
				break;
			}
		}

		if index == self.pos || self.at(index) != Some(QUERY_OPERATOR_SEPARATOR) {
			return None;
		}

		Some((
			self.slice(self.pos, index).to_lowercase(),
			index + 1 - self.pos,
		))
	}

	fn parse_unary(&mut self) -> Value {
		let start = self.pos;
		let next = self.at(self.pos + 1);

		if self.current() == Some(QUERY_NEGATION)
			&& !is_space(next)
			&& next != Some(QUERY_GROUP_CLOSE)
		{
			self.pos += 1;
			let child = self.parse_unary();

			return self.node(TYPE_NOT, start, json!({ "child": child }));
		}

		self.parse_primary()
	}

	fn parse_and(&mut self) -> Value {
		let start = self.pos;
		let mut children = Vec::new();

		loop {
			self.skip_space();

			if self.pos >= self.chars.len()
				|| self.current() == Some(QUERY_GROUP_CLOSE)
				|| self.at_keyword()
			{
				break;
			}

			children.push(self.parse_unary());
		}

		if children.len() == 1 {
			return children.remove(0);
		}

		self.node(TYPE_AND, start, json!({ "children": children }))
	}

	fn parse_or(&mut self) -> Value {
		let start = self.pos;
		let mut branches = vec![self.parse_and()];

		self.skip_space();

		while self.at_keyword() {
			self.pos += QUERY_OR_KEYWORD.len();
			branches.push(self.parse_and());
			self.skip_space();
		}

		if branches.len() == 1 {
			return branches.remove(0);
		}

		let mut filled: Vec<Value> = branches.into_iter().filter(|b| !is_empty_and(b)).collect();

		match filled.len() {
			0 => self.node(TYPE_AND, start, json!({ "children": [] })),
			1 => filled.remove(0),
			_ => self.node(TYPE_OR, start, json!({ "children": filled })),
		}
	}

	fn parse(&mut self) -> Value {
		let mut children = Vec::new();

		while self.pos < self.chars.len() {
			let node = self.parse_or();

			if node["type"] == TYPE_AND {
				if let Some(inner) = node["children"].as_array() {
					children.extend(inner.iter().cloned());
				}
			} else {
				children.push(node);
			}

			if self.current() == Some(QUERY_GROUP_CLOSE) {
				self.pos += 1;
			}
		}

		let source = self.slice(0, self.chars.len());

		json!({
			"type": TYPE_AND,
			"start": 0,
			"end": self.offsets[self.chars.len()],
			"raw": source,
			"children": children,
		})
	}
}

fn is_empty_and(node: &Value) -> bool {
	node["type"] == TYPE_AND && node["children"].as_array().is_none_or(Vec::is_empty)
}

fn split_property(inner: &[char]) -> (String, Option<String>) {
	let mut quoted = false;

	for (index, character) in inner.iter().enumerate() {
		if *character == QUERY_QUOTE {
			quoted = !quoted;
		}

		if !quoted && *character == QUERY_PROPERTY_SEPARATOR {
			return (
				inner[..index].iter().collect(),
				Some(inner[index + 1..].iter().collect()),
			);
		}
	}

	(inner.iter().collect(), None)
}

fn is_valid_argument(name: &str, argument: Option<&Value>) -> bool {
	let Some(argument) = argument else {
		return QUERY_TASK_OPERATORS.contains(&name);
	};

	let value = argument["value"].as_str();

	match name {
		OPERATOR_HAS => matches!(value, Some(HAS_IMAGES | HAS_FILES)),
		OPERATOR_IS => matches!(value, Some(IS_PINNED)),
		OPERATOR_TAG => argument["type"] == TYPE_TEXT && value.is_some_and(|text| !text.is_empty()),
		_ => true,
	}
}
