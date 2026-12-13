use engine::attachments::{
	AttachmentEntry, AttachmentSetting, Location, decode_path, encode_path, file_kind, file_rows,
	find_file_index, is_attachment_entry, is_file_link_target, list_entries, media_entries,
	resolve_target, sanitize_folder_name,
};
use engine::collation::SortKeys;

fn entry(filename: &str, folder: &str) -> AttachmentEntry {
	let prefix = if folder.is_empty() {
		String::new()
	} else {
		format!("{folder}/")
	};

	AttachmentEntry {
		uri: format!("root/{prefix}{filename}"),
		filename: filename.to_string(),
		folder: folder.to_string(),
	}
}

fn setting(location: Location, folder_name: &str) -> AttachmentSetting {
	AttachmentSetting {
		location,
		folder_name: folder_name.to_string(),
	}
}

mod folder_name {
	use super::*;

	#[test]
	fn strips_invalid_characters() {
		assert_eq!(sanitize_folder_name(" a/b:c "), "abc");
	}

	#[test]
	fn falls_back_to_the_default_for_empty_and_dot_names() {
		assert_eq!(sanitize_folder_name(".."), "files");
		assert_eq!(sanitize_folder_name("."), "files");
		assert_eq!(sanitize_folder_name("   "), "files");
	}
}

mod settings_path {
	use super::*;

	#[test]
	fn decodes_the_repository_root() {
		assert_eq!(decode_path("/").location, Location::Repository);
	}

	#[test]
	fn decodes_the_same_folder() {
		assert_eq!(decode_path("./").location, Location::SameFolder);
	}

	#[test]
	fn decodes_a_subfolder_of_the_note_folder() {
		assert_eq!(
			decode_path("./media"),
			setting(Location::Subfolder, "media")
		);
	}

	#[test]
	fn decodes_a_folder_in_the_repository_root() {
		assert_eq!(decode_path("files"), setting(Location::Folder, "files"));
	}

	#[test]
	fn encodes_every_location_back_to_its_path() {
		let encode = |location| encode_path(&setting(location, "media"));

		assert_eq!(encode(Location::Repository), "/");
		assert_eq!(encode(Location::SameFolder), "./");
		assert_eq!(encode(Location::Subfolder), "./media");
		assert_eq!(encode(Location::Folder), "media");
	}

	#[test]
	fn sanitizes_the_folder_name_when_encoding() {
		assert_eq!(encode_path(&setting(Location::Folder, " a/b ")), "ab");
	}

	#[test]
	fn parses_unknown_locations_as_a_folder() {
		assert_eq!(Location::parse("nope"), Location::Folder);
		assert_eq!(Location::parse("same"), Location::SameFolder);
	}
}

mod target {
	use super::*;

	#[test]
	fn uses_the_repository_root_for_the_repository_location() {
		assert_eq!(
			resolve_target(&setting(Location::Repository, "files"), "notes"),
			""
		);
	}

	#[test]
	fn uses_the_note_folder_for_the_same_folder_location() {
		assert_eq!(
			resolve_target(&setting(Location::SameFolder, "files"), "notes"),
			"notes"
		);
	}

	#[test]
	fn nests_the_folder_inside_the_note_folder_for_a_subfolder() {
		assert_eq!(
			resolve_target(&setting(Location::Subfolder, "files"), "notes"),
			"notes/files"
		);
		assert_eq!(
			resolve_target(&setting(Location::Subfolder, "files"), ""),
			"files"
		);
	}

	#[test]
	fn puts_the_folder_in_the_repository_root_for_a_folder() {
		assert_eq!(
			resolve_target(&setting(Location::Folder, "files"), "notes"),
			"files"
		);
	}
}

mod walk_filter {
	use super::*;

	#[test]
	fn skips_hidden_names() {
		assert!(!is_attachment_entry(".notes", true));
		assert!(!is_attachment_entry(".hidden.png", false));
	}

	#[test]
	fn skips_note_files_ignoring_case() {
		assert!(!is_attachment_entry("a.md", false));
		assert!(!is_attachment_entry("a.MD", false));
	}

	#[test]
	fn keeps_directories_even_when_named_like_notes() {
		assert!(is_attachment_entry("folder.md", true));
	}

	#[test]
	fn keeps_other_files() {
		assert!(is_attachment_entry("photo.png", false));
	}
}

mod kinds {
	use super::*;

	#[test]
	fn detects_the_kind_from_the_extension_ignoring_case() {
		assert_eq!(file_kind("a.PNG"), Some("image"));
		assert_eq!(file_kind("a.m4a"), Some("audio"));
		assert_eq!(file_kind("a.mov"), Some("video"));
		assert_eq!(file_kind("a.pdf"), Some("pdf"));
		assert_eq!(file_kind("tags.TXT"), Some("text"));
	}

	#[test]
	fn returns_none_for_unsupported_files_and_names_without_extension() {
		assert_eq!(file_kind("a.md"), None);
		assert_eq!(file_kind("png"), None);
		assert_eq!(file_kind("a."), None);
	}

	#[test]
	fn recognizes_file_link_targets_ignoring_the_anchor() {
		assert!(is_file_link_target("doc.pdf#page=2"));
		assert!(is_file_link_target(" photo.PNG "));
		assert!(!is_file_link_target("Note#Heading"));
	}
}

mod rows {
	use super::*;

	fn keys() -> SortKeys {
		SortKeys::new("en").unwrap()
	}

	#[test]
	fn splits_the_extension_and_sorts_by_name_then_folder() {
		let rows = file_rows(
			&[
				entry("b.png", ""),
				entry("a.photo.JPG", "z"),
				entry("a.photo.JPG", "y"),
			],
			&keys(),
		);

		let order: Vec<(&str, &str)> = rows
			.iter()
			.map(|row| (row.name.as_str(), row.folder.as_str()))
			.collect();

		assert_eq!(order, vec![("a.photo", "y"), ("a.photo", "z"), ("b", "")]);
		assert_eq!(rows[0].id, "file:root/y/a.photo.JPG");
		assert_eq!(rows[0].extension, "JPG");
		assert_eq!(rows[0].kind, "image");
		assert_eq!(rows[0].mime_type, "image/jpeg");
	}

	#[test]
	fn drops_names_without_a_supported_extension() {
		let rows = file_rows(
			&[
				entry("song.mp3", ""),
				entry("readme", ""),
				entry("data.bin", ""),
			],
			&keys(),
		);

		assert_eq!(rows.len(), 1);
		assert_eq!(rows[0].filename, "song.mp3");
	}

	#[test]
	fn returns_no_rows_when_there_are_no_files() {
		assert!(file_rows(&[], &keys()).is_empty());
	}

	#[test]
	fn sorts_accented_names_with_the_locale_collation() {
		let rows = file_rows(&[entry("zeta.png", ""), entry("Árbol.png", "")], &keys());

		assert_eq!(rows[0].name, "Árbol");
	}
}

mod media {
	use super::*;

	fn entries() -> Vec<AttachmentEntry> {
		vec![
			entry("pasted.png", ""),
			entry("doc.pdf", ""),
			entry("notes.txt", ""),
			entry("deep.JPG", "files"),
			entry("song.mp3", "files"),
			entry("pasted.png", "files"),
		]
	}

	#[test]
	fn keeps_the_first_uri_for_a_repeated_filename() {
		let found = media_entries(&entries());

		let pasted: Vec<&AttachmentEntry> = found
			.iter()
			.filter(|found| found.filename == "pasted.png")
			.collect();

		assert_eq!(pasted.len(), 1);
		assert_eq!(pasted[0].uri, "root/pasted.png");
	}

	#[test]
	fn includes_images_pdf_and_audio() {
		let names: Vec<String> = media_entries(&entries())
			.into_iter()
			.map(|found| found.filename)
			.collect();

		assert!(names.contains(&"deep.JPG".to_string()));
		assert!(names.contains(&"doc.pdf".to_string()));
		assert!(names.contains(&"song.mp3".to_string()));
	}

	#[test]
	fn skips_files_that_cannot_be_previewed() {
		let names: Vec<String> = media_entries(&entries())
			.into_iter()
			.map(|found| found.filename)
			.collect();

		assert!(!names.contains(&"notes.txt".to_string()));
	}
}

mod find_file {
	use super::*;

	const FILES: [(&str, &str); 3] = [
		("", "sample.pdf"),
		("docs", "sample.pdf"),
		("docs/deep", "Photo.JPG"),
	];

	#[test]
	fn matches_a_bare_filename_ignoring_case() {
		assert_eq!(find_file_index(FILES, "photo.jpg"), Some(2));
	}

	#[test]
	fn matches_a_relative_path_to_the_right_folder() {
		assert_eq!(find_file_index(FILES, "docs/sample.pdf"), Some(1));
	}

	#[test]
	fn does_not_match_a_partial_filename() {
		assert_eq!(find_file_index(FILES, "ample.pdf"), None);
	}
}

#[test]
fn the_walk_lists_files_of_nested_folders_without_notes_or_hidden_entries() {
	let root = tempfile::tempdir().unwrap();

	for path in [
		"root.pdf",
		"note.md",
		"files/photo.PNG",
		"files/other.MD",
		".trash/old.png",
		"files/.hidden.png",
		"año #1/50% de (a)!.png",
	] {
		let file = root.path().join(path);

		std::fs::create_dir_all(file.parent().unwrap()).unwrap();
		std::fs::write(file, "x").unwrap();
	}

	let base = root.path().to_str().unwrap();
	let found = list_entries(base);
	let names: Vec<(&str, &str)> = found
		.iter()
		.map(|entry| (entry.folder.as_str(), entry.filename.as_str()))
		.collect();

	assert_eq!(
		names,
		[
			("año #1", "50% de (a)!.png"),
			("files", "photo.PNG"),
			("", "root.pdf"),
		]
	);
	assert!(
		found[0]
			.uri
			.ends_with("/a%C3%B1o%20%231/50%25%20de%20(a)!.png")
	);
	assert!(found[0].uri.starts_with("file:///"));
}
