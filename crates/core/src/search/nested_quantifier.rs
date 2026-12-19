use super::constants::{
	NESTED_BRACE_CLOSE, NESTED_BRACE_OPEN, NESTED_CLASS_CLOSE, NESTED_CLASS_OPEN,
	NESTED_COUNT_SEPARATOR, NESTED_ESCAPE, NESTED_GROUP_CLOSE, NESTED_GROUP_OPEN,
	NESTED_REPEAT_SYMBOLS,
};

fn skip_braces(characters: &mut std::iter::Peekable<std::str::Chars>) -> bool {
	let mut body = String::new();

	for character in characters.by_ref() {
		if character == NESTED_BRACE_CLOSE {
			break;
		}
		body.push(character);
	}

	let digits = body.replace(NESTED_COUNT_SEPARATOR, "");
	let repeats = body.contains(NESTED_COUNT_SEPARATOR) && body.ends_with(NESTED_COUNT_SEPARATOR);

	!digits.is_empty() && digits.chars().all(|digit| digit.is_ascii_digit()) && repeats
}

fn is_repeat(character: char, characters: &mut std::iter::Peekable<std::str::Chars>) -> bool {
	NESTED_REPEAT_SYMBOLS.contains(&character)
		|| (character == NESTED_BRACE_OPEN && skip_braces(characters))
}

pub fn has_nested_quantifier(source: &str) -> bool {
	let mut characters = source.chars().peekable();
	let mut groups: Vec<bool> = Vec::new();
	let mut in_class = false;

	while let Some(character) = characters.next() {
		match character {
			NESTED_ESCAPE => {
				characters.next();
			}
			NESTED_CLASS_CLOSE if in_class => in_class = false,
			_ if in_class => {}
			NESTED_CLASS_OPEN => in_class = true,
			NESTED_GROUP_OPEN => groups.push(false),
			NESTED_GROUP_CLOSE => {
				let inner = groups.pop().unwrap_or(false);
				let next = characters.peek().copied();
				let outer = match next {
					Some(next) if NESTED_REPEAT_SYMBOLS.contains(&next) => {
						characters.next();
						true
					}
					Some(NESTED_BRACE_OPEN) => {
						characters.next();
						skip_braces(&mut characters)
					}
					_ => false,
				};

				if inner && outer {
					return true;
				}
				if let Some(parent) = groups.last_mut() {
					*parent |= inner || outer;
				}
			}
			other if is_repeat(other, &mut characters) => {
				if let Some(current) = groups.last_mut() {
					*current = true;
				}
			}
			_ => {}
		}
	}

	false
}

#[cfg(test)]
mod tests {
	use super::has_nested_quantifier;

	#[test]
	fn detects_a_repeated_group_containing_a_repeat() {
		assert!(has_nested_quantifier(r"(a+)+\1$"));
		assert!(has_nested_quantifier("(a*)*"));
		assert!(has_nested_quantifier("(x(a+))+"));
		assert!(has_nested_quantifier("(a{2,})+"));
	}

	#[test]
	fn accepts_a_repeat_without_nesting() {
		assert!(!has_nested_quantifier(r"(a)\1"));
		assert!(!has_nested_quantifier("(a|b)+"));
		assert!(!has_nested_quantifier("a+b*"));
		assert!(!has_nested_quantifier("(?<=a)b+"));
		assert!(!has_nested_quantifier(r"[(+)]+"));
		assert!(!has_nested_quantifier(r"\(a+\)+"));
	}
}
