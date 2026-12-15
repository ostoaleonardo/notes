use engine::engine::Engine;
use engine::lifecycle::{
	PlanOutcome, PlanRequest, TemplateOutcome, TemplateRequest, UpdatePlan, UpdateRequest,
	save_template,
};
use engine::merge::NoteParts;
use engine::model::SaveOutcome;
use engine::ops::Repository as OpsRepository;
use engine::repository::{FsRepository, RepositoryFiles};
use engine::source::{FsSink, NoteSink};
use engine::state::RepositoryState;
use engine::versions::{RepositoryVersions, VersionLimits};
use std::fs;
use std::sync::Arc;
use tempfile::TempDir;

const FOLDER: &str = "Work";
const LIMITS: VersionLimits = VersionLimits {
	max_versions: Some(10),
	max_age_ms: Some(0),
};

struct Workspace {
	directory: TempDir,
	engine: Engine,
	files: FsRepository,
	versions: RepositoryVersions,
	state: RepositoryState,
}

impl Workspace {
	fn new() -> Self {
		let directory = TempDir::new().unwrap();
		let root = directory.path().join("repository");
		fs::create_dir_all(root.join(FOLDER)).unwrap();

		Self {
			engine: Engine::new(directory.path().join("index.db"), "en").unwrap(),
			files: FsRepository::new(&root),
			versions: RepositoryVersions::new(Arc::new(FsRepository::new(&root))),
			state: RepositoryState::new(Arc::new(FsRepository::new(&root))),
			directory,
		}
	}

	fn sink(&self) -> FsSink {
		FsSink::new(self.directory.path().join("repository"), FOLDER)
	}

	fn write(&self, filename: &str, text: &str) {
		fs::write(
			self.directory
				.path()
				.join("repository")
				.join(FOLDER)
				.join(filename),
			text,
		)
		.unwrap();
	}

	fn read(&self, filename: &str) -> Option<String> {
		self.files
			.read_text(&format!("{FOLDER}/{filename}"))
			.unwrap()
	}

	fn modified(&self, filename: &str) -> Option<i64> {
		self.sink()
			.stat(filename)
			.unwrap()
			.map(|stamp| stamp.modified)
	}

	fn plan(&self, previous: (&str, &str), title: &str) -> PlanOutcome {
		self.engine
			.plan_note_update(
				&self.files,
				&self.sink(),
				&PlanRequest {
					folder_path: FOLDER,
					previous_filename: previous.0,
					previous_title: previous.1,
					title,
				},
			)
			.unwrap()
	}
}

fn parts(body: &str) -> NoteParts {
	NoteParts {
		body: body.to_string(),
		tags: Vec::new(),
		properties_json: "{}".to_string(),
		raw_frontmatter: None,
		invalid_frontmatter: None,
	}
}

fn planned(outcome: PlanOutcome) -> UpdatePlan {
	match outcome {
		PlanOutcome::Planned(plan) => plan,
		PlanOutcome::DuplicateTitle => panic!("unexpected duplicate title"),
	}
}

struct Edit<'a> {
	filename: &'a str,
	title: &'a str,
	known_modified: Option<i64>,
	draft: NoteParts,
	original: NoteParts,
	has_base: bool,
}

impl Workspace {
	fn update(&self, edit: &Edit<'_>, plan: &UpdatePlan) -> engine::lifecycle::UpdateOutcome {
		let repository = OpsRepository {
			ops: &self.files,
			versions: &self.versions,
			state: &self.state,
		};

		self.engine
			.update_note(
				&repository,
				&self.sink(),
				&UpdateRequest {
					folder_path: FOLDER,
					previous_filename: edit.filename,
					previous_title: edit.title,
					known_modified: edit.known_modified,
					plan,
					draft: &edit.draft,
					original: &edit.original,
					has_base: edit.has_base,
					limits: LIMITS,
				},
			)
			.unwrap()
	}
}

mod plan_note_update {
	use super::*;

	#[test]
	fn keeps_the_filename_when_the_title_is_unchanged() {
		let workspace = Workspace::new();
		workspace.write("Plan.md", "text");

		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Plan"));

		assert_eq!(plan.filename, "Plan.md");
		assert_eq!(plan.path, "Work/Plan.md");
		assert!(!plan.renamed);
		assert_eq!(plan.modified, workspace.modified("Plan.md"));
	}

	#[test]
	fn reports_a_missing_file_without_a_modified_time() {
		let workspace = Workspace::new();

		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Plan"));

		assert_eq!(plan.modified, None);
		assert!(!plan.renamed);
	}

	#[test]
	fn renames_the_file_when_the_title_changes() {
		let workspace = Workspace::new();
		workspace.write("Plan.md", "text");

		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Roadmap"));

		assert_eq!(plan.filename, "Roadmap.md");
		assert!(plan.renamed);
	}

	#[test]
	fn refuses_a_title_that_another_note_already_owns() {
		let workspace = Workspace::new();
		workspace.write("Plan.md", "text");
		workspace.write("Roadmap.md", "other");

		assert_eq!(
			workspace.plan(("Plan.md", "Plan"), "Roadmap"),
			PlanOutcome::DuplicateTitle
		);
	}

	#[test]
	fn refuses_a_title_that_only_changes_the_capitalization() {
		let workspace = Workspace::new();
		workspace.write("Plan.md", "text");

		assert_eq!(
			workspace.plan(("Plan.md", "Plan"), "PLAN"),
			PlanOutcome::DuplicateTitle
		);
	}

	#[test]
	fn renames_when_a_letter_changes_along_with_the_capitalization() {
		let workspace = Workspace::new();
		workspace.write("plan.md", "text");

		let plan = planned(workspace.plan(("plan.md", "plan"), "Plans"));

		assert_eq!(plan.filename, "Plans.md");
	}

	#[test]
	fn ignores_folders_and_other_files_when_checking_names() {
		let workspace = Workspace::new();
		workspace.write("Plan.md", "text");
		workspace.write("Roadmap.txt", "other");

		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Roadmap"));

		assert_eq!(plan.filename, "Roadmap.md");
	}
}

mod create_note {
	use super::*;

	#[test]
	fn writes_the_note_with_a_free_name() {
		let workspace = Workspace::new();
		workspace.write("Plan.md", "existing");

		let outcome = workspace
			.engine
			.create_note(
				&workspace.files,
				&workspace.sink(),
				FOLDER,
				"Plan",
				&parts("# Plan"),
			)
			.unwrap();

		assert_eq!(outcome.filename, "Plan (2).md");
		assert_eq!(outcome.path, "Work/Plan (2).md");
		assert!(matches!(outcome.saved, SaveOutcome::Saved(_)));
		assert_eq!(workspace.read("Plan (2).md").as_deref(), Some("# Plan"));
	}

	#[test]
	fn writes_the_tags_as_frontmatter() {
		let workspace = Workspace::new();
		let mut note = parts("body");
		note.tags = vec!["work".to_string()];

		workspace
			.engine
			.create_note(&workspace.files, &workspace.sink(), FOLDER, "Tagged", &note)
			.unwrap();

		let text = workspace.read("Tagged.md").unwrap();

		assert!(text.starts_with("---\n"));
		assert!(text.contains("work"));
		assert!(text.ends_with("body"));
	}
}

mod update_note {
	use super::*;

	fn opened(workspace: &Workspace, body: &str) -> (Option<i64>, NoteParts) {
		workspace.write("Plan.md", body);

		(workspace.modified("Plan.md"), parts(body))
	}

	fn edit<'a>(known: Option<i64>, draft: &str, original: NoteParts, has_base: bool) -> Edit<'a> {
		Edit {
			filename: "Plan.md",
			title: "Plan",
			known_modified: known,
			draft: parts(draft),
			original,
			has_base,
		}
	}

	#[test]
	fn writes_the_draft_when_the_file_did_not_change() {
		let workspace = Workspace::new();
		let (known, original) = opened(&workspace, "a\nb\nc");
		let edit = edit(known, "A\nb\nc", original, true);
		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Plan"));

		let outcome = workspace.update(&edit, &plan);

		assert!(matches!(outcome.saved, SaveOutcome::Saved(_)));
		assert_eq!(outcome.merged, None);
		assert_eq!(workspace.read("Plan.md").as_deref(), Some("A\nb\nc"));
	}

	#[test]
	fn renames_the_file_and_moves_its_history() {
		let workspace = Workspace::new();
		let (known, original) = opened(&workspace, "text");
		let mut renaming = edit(known, "text", original, true);
		renaming.title = "Plan";
		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Roadmap"));

		workspace
			.versions
			.commit(
				"Work/Plan.md",
				&engine::versions::NewVersion {
					id: "old",
					title: "Plan",
					created_at: 1,
					content: "older",
					max_versions: 10,
					max_age_ms: 0,
				},
			)
			.unwrap();

		let outcome = workspace.update(&renaming, &plan);

		assert!(matches!(outcome.saved, SaveOutcome::Saved(_)));
		assert_eq!(workspace.read("Plan.md"), None);
		assert_eq!(workspace.read("Roadmap.md").as_deref(), Some("text"));
		assert!(
			workspace
				.versions
				.read("Work/Roadmap.md")
				.unwrap()
				.is_some()
		);
		assert!(workspace.versions.read("Work/Plan.md").unwrap().is_none());
	}

	#[test]
	fn rewrites_the_state_paths_of_a_renamed_note() {
		let workspace = Workspace::new();
		let (known, original) = opened(&workspace, "text");
		let renaming = edit(known, "text", original, true);
		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Roadmap"));

		workspace
			.state
			.write(
				"pinned.json",
				r#"[{"path":"Work/Plan.md"},{"path":"Work/Other.md"}]"#,
			)
			.unwrap();
		workspace.update(&renaming, &plan);

		assert_eq!(
			workspace.state.read("pinned.json").unwrap().as_deref(),
			Some(r#"[{"path":"Work/Roadmap.md"},{"path":"Work/Other.md"}]"#)
		);
	}

	#[test]
	fn leaves_the_state_paths_alone_when_the_title_is_unchanged() {
		let workspace = Workspace::new();
		let (known, original) = opened(&workspace, "a\nb");
		let editing = edit(known, "A\nb", original, true);
		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Plan"));
		let pinned = r#"[{"path":"Work/Plan.md"}]"#;

		workspace.state.write("pinned.json", pinned).unwrap();
		workspace.update(&editing, &plan);

		assert_eq!(
			workspace.state.read("pinned.json").unwrap().as_deref(),
			Some(pinned)
		);
	}

	#[test]
	fn combines_edits_made_in_different_parts_of_the_note() {
		let workspace = Workspace::new();
		let (known, original) = opened(&workspace, "a\nb\nc");
		workspace.write("Plan.md", "a\nb\nC");
		let edit = edit(known.map(|value| value - 1000), "A\nb\nc", original, true);
		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Plan"));

		let outcome = workspace.update(&edit, &plan);

		assert_eq!(outcome.merged.unwrap().body, "A\nb\nC");
		assert_eq!(workspace.read("Plan.md").as_deref(), Some("A\nb\nC"));
		assert!(!outcome.kept_version_failed);
	}

	#[test]
	fn writes_the_draft_when_only_the_timestamp_changed() {
		let workspace = Workspace::new();
		let (known, original) = opened(&workspace, "a\nb\nc");
		let edit = edit(known.map(|value| value - 1000), "A\nb\nc", original, true);
		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Plan"));

		let outcome = workspace.update(&edit, &plan);

		assert_eq!(outcome.merged, None);
		assert_eq!(workspace.read("Plan.md").as_deref(), Some("A\nb\nc"));
	}

	#[test]
	fn takes_the_disk_text_when_the_draft_was_not_edited() {
		let workspace = Workspace::new();
		let (known, original) = opened(&workspace, "a\nb\nc");
		workspace.write("Plan.md", "outside");
		let edit = edit(known.map(|value| value - 1000), "a\nb\nc", original, true);
		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Plan"));

		let outcome = workspace.update(&edit, &plan);

		assert_eq!(outcome.merged.unwrap().body, "outside");
		assert_eq!(workspace.read("Plan.md").as_deref(), Some("outside"));
	}

	#[test]
	fn keeps_the_external_text_in_the_history_when_the_base_is_unknown() {
		let workspace = Workspace::new();
		let (known, original) = opened(&workspace, "a\nb\nc");
		workspace.write("Plan.md", "outside edit");
		let edit = edit(known.map(|value| value - 1000), "my draft", original, false);
		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Plan"));

		let outcome = workspace.update(&edit, &plan);

		assert_eq!(outcome.merged, None);
		assert_eq!(workspace.read("Plan.md").as_deref(), Some("my draft"));
		assert!(
			workspace
				.versions
				.read("Work/Plan.md")
				.unwrap()
				.unwrap()
				.contains("outside edit")
		);
	}

	#[test]
	fn keeps_the_draft_and_the_external_text_when_both_edit_the_same_lines() {
		let workspace = Workspace::new();
		let (known, original) = opened(&workspace, "a\nb\nc");
		workspace.write("Plan.md", "a\nX\nc");
		let edit = edit(known.map(|value| value - 1000), "a\nY\nc", original, true);
		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Plan"));

		let outcome = workspace.update(&edit, &plan);

		assert_eq!(outcome.merged.unwrap().body, "a\nY\nc");
		assert_eq!(workspace.read("Plan.md").as_deref(), Some("a\nY\nc"));
		assert!(
			workspace
				.versions
				.read("Work/Plan.md")
				.unwrap()
				.unwrap()
				.contains("a\\nX\\nc")
		);
	}

	#[test]
	fn reuses_the_previous_raw_frontmatter_when_the_draft_has_none() {
		let workspace = Workspace::new();
		let text = "---\ntags: [work]\n---\nbody";
		workspace.write("Plan.md", text);
		let mut original = parts("body");
		original.tags = vec!["work".to_string()];
		original.properties_json = "{}".to_string();
		original.raw_frontmatter = Some("tags: [work]".to_string());
		let mut edit = edit(
			workspace.modified("Plan.md"),
			"body changed",
			original,
			true,
		);
		edit.draft.tags = vec!["work".to_string()];
		let plan = planned(workspace.plan(("Plan.md", "Plan"), "Plan"));

		workspace.update(&edit, &plan);

		assert_eq!(
			workspace.read("Plan.md").as_deref(),
			Some("---\ntags: [work]\n---\n\nbody changed")
		);
	}
}

mod template_save {
	use super::*;

	const TEMPLATE: &str = "---\ndate: {{date}}\n---\n\n\n# {{title}}  \n";

	fn save(workspace: &Workspace, title: Option<&str>) -> TemplateOutcome {
		let repository = OpsRepository {
			ops: &workspace.files,
			versions: &workspace.versions,
			state: &workspace.state,
		};

		save_template(
			&repository,
			&workspace.sink(),
			&TemplateRequest {
				folder_path: FOLDER,
				filename: "Plan.md",
				title,
				text: TEMPLATE,
			},
		)
		.unwrap()
	}

	#[test]
	fn writes_the_text_exactly_as_typed() {
		let workspace = Workspace::new();
		workspace.write("Plan.md", "old");

		let outcome = save(&workspace, None);

		assert!(matches!(outcome, TemplateOutcome::Saved { .. }));
		assert_eq!(workspace.read("Plan.md").as_deref(), Some(TEMPLATE));
	}

	#[test]
	fn renames_the_file_with_its_history_and_state_paths() {
		let workspace = Workspace::new();
		workspace.write("Plan.md", "old");
		workspace
			.versions
			.commit(
				"Work/Plan.md",
				&engine::versions::NewVersion {
					id: "old",
					title: "Plan",
					created_at: 1,
					content: "older",
					max_versions: 10,
					max_age_ms: 0,
				},
			)
			.unwrap();
		workspace
			.state
			.write("pinned.json", r#"[{"path":"Work/Plan.md"}]"#)
			.unwrap();

		let outcome = save(&workspace, Some("Roadmap"));

		assert!(matches!(
			outcome,
			TemplateOutcome::Saved { ref path, .. } if path == "Work/Roadmap.md"
		));
		assert_eq!(workspace.read("Plan.md"), None);
		assert_eq!(workspace.read("Roadmap.md").as_deref(), Some(TEMPLATE));
		assert!(workspace.versions.read("Work/Plan.md").unwrap().is_none());
		assert!(
			workspace
				.versions
				.read("Work/Roadmap.md")
				.unwrap()
				.is_some()
		);
		assert_eq!(
			workspace.state.read("pinned.json").unwrap().as_deref(),
			Some(r#"[{"path":"Work/Roadmap.md"}]"#)
		);
	}

	#[test]
	fn refuses_a_taken_or_case_only_name_without_writing() {
		let workspace = Workspace::new();
		workspace.write("Plan.md", "old");
		workspace.write("Roadmap.md", "other");

		assert_eq!(
			save(&workspace, Some("Roadmap")),
			TemplateOutcome::DuplicateTitle
		);
		assert_eq!(
			save(&workspace, Some("PLAN")),
			TemplateOutcome::DuplicateTitle
		);
		assert_eq!(workspace.read("Plan.md").as_deref(), Some("old"));
	}

	#[test]
	fn does_not_recreate_a_deleted_template() {
		let workspace = Workspace::new();

		assert_eq!(save(&workspace, None), TemplateOutcome::Missing);
		assert_eq!(workspace.read("Plan.md"), None);
	}
}
