use engine::links::{file_name_of, find_file};

const FILES: [&str; 4] = ["a.png", "work/a.png", "trips/a.png", "trips/img/b.png"];

fn files() -> Vec<String> {
	FILES.map(String::from).to_vec()
}

fn named(reference: &str) -> Vec<String> {
	let name = file_name_of(reference);

	files()
		.into_iter()
		.filter(|path| file_name_of(path) == name)
		.collect()
}

#[test]
fn prefers_the_file_next_to_the_note() {
	assert_eq!(
		find_file("trips/Note.md", "a.png", &named("a.png")),
		Some("trips/a.png")
	);
	assert_eq!(
		find_file("trips/Note.md", "img/b.png", &named("b.png")),
		Some("trips/img/b.png")
	);
}

#[test]
fn follows_the_parent_folder_and_the_repository_root() {
	let candidates = named("a.png");

	assert_eq!(
		find_file("trips/Note.md", "../work/a.png", &candidates),
		Some("work/a.png")
	);
	assert_eq!(
		find_file("trips/Note.md", "/a.png", &candidates),
		Some("a.png")
	);
	assert_eq!(find_file("Note.md", "a.png", &candidates), Some("a.png"));
	assert_eq!(
		find_file("trips/Note.md", "work/a.png", &candidates),
		Some("work/a.png")
	);
}

#[test]
fn finds_a_partial_path_and_a_bare_name_anywhere() {
	let candidates = named("b.png");

	assert_eq!(
		find_file("Note.md", "img/b.png", &candidates),
		Some("trips/img/b.png")
	);
	assert_eq!(
		find_file("Note.md", "b.png", &candidates),
		Some("trips/img/b.png")
	);
}

#[test]
fn ignores_the_case_the_reference_was_written_with() {
	let candidates = vec!["Folder/Here.png".to_string()];

	for reference in ["here.png", "HERE.PNG", "folder/here.png"] {
		assert_eq!(
			find_file("Note.md", reference, &candidates),
			Some("Folder/Here.png"),
			"{reference}"
		);
	}
}

#[test]
fn gives_nothing_for_a_path_that_does_not_exist() {
	assert_eq!(
		find_file("trips/Note.md", "other/a.png", &named("a.png")),
		None
	);
}
