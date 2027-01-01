use engine::links::{Move, retarget_body, sort_by_depth};

const FILES: [&str; 6] = [
	"a/pic.png",
	"b/pic.png",
	"trips/img/map.png",
	"trips/img/my map.png",
	"trips/cover.png",
	"logo.png",
];

fn retarget(body: &str, note: &str, from: &str, to: &str) -> Option<String> {
	let named = |name: &str| {
		let mut found: Vec<String> = FILES
			.iter()
			.filter(|path| path.rsplit('/').next() == Some(name))
			.map(|path| path.to_string())
			.collect();

		sort_by_depth(&mut found);
		found
	};

	retarget_body(body, note, &Move { from, to }, &named)
}

#[test]
fn rewrites_the_paths_that_name_a_renamed_folder() {
	let body = "![a](trips/img/map.png) ![[trips/img/map.png|60]] <img src=\"/trips/cover.png\">";

	assert_eq!(
		retarget(body, "Note.md", "trips", "travel").as_deref(),
		Some("![a](travel/img/map.png) ![[travel/img/map.png|60]] <img src=\"/travel/cover.png\">")
	);
}

#[test]
fn leaves_references_that_still_resolve() {
	let body = "![a](map.png) ![b](img/map.png) ![c](logo.png)";

	assert_eq!(retarget(body, "trips/Note.md", "trips", "travel"), None);
}

#[test]
fn keeps_a_markdown_path_escaped_or_inside_angle_brackets() {
	let body = "![a](trips/img/my%20map.png) ![b](<trips/img/my map.png>)";

	assert_eq!(
		retarget(body, "Note.md", "trips", "my trips").as_deref(),
		Some("![a](my%20trips/img/my%20map.png) ![b](<my trips/img/my map.png>)")
	);
}

#[test]
fn rewrites_the_definition_of_a_reference_image() {
	let body = "![a][map]\n\n[map]: trips/img/map.png";

	assert_eq!(
		retarget(body, "Note.md", "trips", "travel").as_deref(),
		Some("![a][map]\n\n[map]: travel/img/map.png")
	);
}

#[test]
fn rewrites_wiki_paths_inside_tables_and_keeps_the_size() {
	let body = "| ![[trips/img/map.png\\|60]] |";

	assert_eq!(
		retarget(body, "Note.md", "trips", "travel").as_deref(),
		Some("| ![[travel/img/map.png\\|60]] |")
	);
}

#[test]
fn keeps_pointing_at_the_same_file_when_a_note_moves_next_to_a_namesake() {
	assert_eq!(
		retarget("![a](pic.png)", "a/Note.md", "a/Note.md", "b/Note.md").as_deref(),
		Some("![a](a/pic.png)")
	);
}

#[test]
fn leaves_a_moved_note_whose_paths_still_resolve() {
	let body = "![a](../trips/cover.png) ![b](logo.png)";

	assert_eq!(
		retarget(body, "work/Note.md", "work/Note.md", "work/deep/Note.md"),
		None
	);
}

#[test]
fn leaves_code_and_remote_addresses_alone() {
	let body = "`![a](trips/cover.png)` ![b](https://a.dev/trips/cover.png)";

	assert_eq!(retarget(body, "Note.md", "trips", "travel"), None);
}

#[test]
fn rewrites_once_a_definition_shared_by_two_images() {
	let body = "![a][map] ![b][map]\n\n[map]: trips/img/map.png";

	assert_eq!(
		retarget(body, "Note.md", "trips", "travel").as_deref(),
		Some("![a][map] ![b][map]\n\n[map]: travel/img/map.png")
	);
}

#[test]
fn rewrites_the_note_links_that_name_a_renamed_folder() {
	let body = "[[Trips/Plan]] ![[trips/img/Day#A/B|x]] [[trips/Plan\\|y]] [[other/Plan]] [[Plan]] `[[trips/Plan]]`";

	assert_eq!(
		retarget(body, "Note.md", "trips", "travel").as_deref(),
		Some(
			"[[travel/Plan]] ![[travel/img/Day#A/B|x]] [[travel/Plan\\|y]] [[other/Plan]] [[Plan]] `[[trips/Plan]]`"
		)
	);
}
