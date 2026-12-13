use crate::Engine;
use crate::attachments::{decode_attachment_path, encode_attachment_path, list_attachments};
use crate::records::{EngineError, MoveReport, NoteFieldsRequest, SaveReport, Value};
use crate::source::{ForeignReader, NoteReader};
use crate::templates::{check_title_format, format_date, render_template};
use engine::error::Error;
use engine::model::{self, FileStamp, NoteFile};
use engine::source::NoteReader as _;
use engine::syntax::NoteFields;
use std::sync::Arc;

type Kind = fn(&EngineError) -> bool;

const MOMENT: [i32; 9] = [2026, 12, 13, 9, 5, 0, 0, 0, 0];
const STAMP: FileStamp = FileStamp {
	modified: 1,
	size: 2,
};

fn failure(reason: &str) -> Error {
	Error::Io(std::io::Error::other(reason.to_string()))
}

fn lifted(error: EngineError) -> EngineError {
	let buffer = <EngineError as uniffi::LowerError<crate::UniFfiTag>>::lower_error(error);

	<EngineError as uniffi::Lift<crate::UniFfiTag>>::try_lift(buffer).unwrap()
}

fn request(properties_json: &str) -> NoteFieldsRequest {
	NoteFieldsRequest {
		tags: vec!["idea".to_string()],
		properties_json: properties_json.to_string(),
		invalid_frontmatter: None,
		raw_frontmatter: None,
	}
}

struct DeniedReader;

impl NoteReader for DeniedReader {
	fn read(&self, _paths: Vec<String>) -> Result<Vec<Option<String>>, EngineError> {
		Err(EngineError::from(failure("denied")))
	}
}

#[test]
fn every_core_error_keeps_its_kind_and_message_across_the_boundary() {
	let cases: [(Error, Kind); 5] = [
		(failure("denied"), |error| {
			matches!(error, EngineError::Io { .. })
		}),
		(Error::AlreadyExists("denied".into()), |error| {
			matches!(error, EngineError::AlreadyExists { .. })
		}),
		(Error::InvalidName("denied".into()), |error| {
			matches!(error, EngineError::InvalidName { .. })
		}),
		(Error::InvalidQuery("denied".into()), |error| {
			matches!(error, EngineError::InvalidQuery { .. })
		}),
		(
			Error::Collation {
				locale: "xx".into(),
				reason: "denied".into(),
			},
			|error| matches!(error, EngineError::Collation { .. }),
		),
	];

	for (core, is_expected) in cases {
		let error = lifted(EngineError::from(core));

		assert!(is_expected(&error), "{error:?}");
		assert!(error.to_string().contains("denied"));
	}
}

#[test]
fn a_failing_callback_reaches_the_core_as_an_error_with_its_message() {
	let reader = ForeignReader::new(Arc::new(DeniedReader));
	let note = NoteFile {
		folder_path: String::new(),
		filename: "a.md".to_string(),
		modified: 0,
		size: 0,
	};

	let error = reader.read(&[&note]).unwrap_err();

	assert!(error.to_string().contains("denied"));
}

#[test]
fn note_fields_accept_an_object_of_properties() {
	let fields = NoteFields::try_from(request(r#"{"done":true}"#)).unwrap();

	assert_eq!(fields.tags, ["idea"]);
	assert_eq!(fields.properties["done"], serde_json::Value::Bool(true));
}

#[test]
fn note_fields_reject_properties_that_are_not_an_object() {
	for text in ["[1]", "not json", ""] {
		assert!(NoteFields::try_from(request(text)).is_err(), "{text}");
	}
}

#[test]
fn query_values_survive_the_round_trip() {
	let values = [
		model::Value::Null,
		model::Value::Integer(7),
		model::Value::Real(1.5),
		model::Value::Text("a".to_string()),
	];

	for value in values {
		let back = model::Value::from(Value::from(value.clone()));

		assert_eq!(back, value);
	}
}

#[test]
fn save_and_move_outcomes_map_to_their_reports() {
	let conflict = SaveReport::from(model::SaveOutcome::Conflict { disk_modified: 9 });
	let failed = SaveReport::from(model::SaveOutcome::Failed("denied".to_string()));
	let moved = MoveReport::from(engine::ops::MoveOutcome::Moved(STAMP));

	assert!(matches!(
		conflict,
		SaveReport::Conflict { disk_modified: 9 }
	));
	assert!(matches!(failed, SaveReport::Failed { message } if message == "denied"));
	assert!(matches!(moved, MoveReport::Moved { .. }));
}

#[test]
fn unknown_connection_names_are_rejected_as_invalid_queries() {
	let folder = tempfile::tempdir().unwrap();
	let database = folder.path().join("index.db");
	let engine = Engine::new(database.display().to_string(), "en".to_string()).unwrap();

	let tab = engine.connection_pending("nope".to_string());
	let kind = engine.connection_origin_options("nope".to_string());

	assert!(matches!(tab, Err(EngineError::InvalidQuery { .. })));
	assert!(matches!(kind, Err(EngineError::InvalidQuery { .. })));
}

#[test]
fn attachment_listing_returns_files_and_media_without_notes() {
	let folder = tempfile::tempdir().unwrap();

	for name in ["photo.png", "list.txt", "note.md"] {
		std::fs::write(folder.path().join(name), "x").unwrap();
	}

	let listing = list_attachments(folder.path().display().to_string(), "en".to_string()).unwrap();
	let files: Vec<&str> = listing
		.files
		.iter()
		.map(|file| file.filename.as_str())
		.collect();
	let media: Vec<&str> = listing
		.media
		.iter()
		.map(|entry| entry.filename.as_str())
		.collect();

	assert_eq!(files, ["list.txt", "photo.png"]);
	assert_eq!(media, ["photo.png"]);
}

#[test]
fn an_attachment_location_survives_encoding_and_decoding() {
	for location in ["repository", "same", "subfolder", "folder"] {
		let path = encode_attachment_path(location.to_string(), "assets".to_string());

		assert_eq!(decode_attachment_path(path).location, location);
	}
}

#[test]
fn templates_are_left_untouched_when_the_moment_is_invalid() {
	let text = render_template(
		"{{date}}".to_string(),
		"Title".to_string(),
		vec![2026],
		"en".to_string(),
		"YYYY".to_string(),
		"HH".to_string(),
	);
	let date = format_date(
		vec![],
		"en".to_string(),
		"YYYY".to_string(),
		"YYYY".to_string(),
	);

	assert_eq!(text, "{{date}}");
	assert_eq!(date, "");
}

#[test]
fn a_blank_date_pattern_uses_the_fallback() {
	let date = format_date(
		MOMENT.to_vec(),
		"en".to_string(),
		"  ".to_string(),
		"YYYY-MM-DD".to_string(),
	);

	assert_eq!(date, "2026-12-13");
}

#[test]
fn a_valid_title_format_reports_no_issue() {
	let issue = check_title_format("YYYY-MM-DD".to_string(), "en".to_string());

	assert_eq!(issue, "");
}
