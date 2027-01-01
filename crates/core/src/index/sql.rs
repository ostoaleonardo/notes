pub const SCHEMA_VERSION: i64 = 2;
pub const LOCALE_META_KEY: &str = "collation_locale";

pub const PRAGMAS: [&str; 3] = [
	"PRAGMA journal_mode = WAL",
	"PRAGMA synchronous = NORMAL",
	"PRAGMA foreign_keys = ON",
];

pub const READ_VERSION: &str = "PRAGMA user_version";
pub const WRITE_VERSION_PREFIX: &str = "PRAGMA user_version = ";
pub const NOTE_EXTENSION_LENGTH: usize = 3;

pub mod metas_column {
	pub const FILENAME: usize = 0;
	pub const MODIFIED: usize = 1;
	pub const SIZE: usize = 2;
}

pub mod indexed_column {
	pub const FOLDER_PATH: usize = 0;
	pub const FILENAME: usize = 1;
	pub const MODIFIED: usize = 2;
}

pub const FIRST_COLUMN: usize = 0;

pub fn write_version() -> String {
	format!("{WRITE_VERSION_PREFIX}{SCHEMA_VERSION}")
}

pub const DROP_ORDER: &[&str] = &[
	"DROP TABLE IF EXISTS note_fts",
	"DROP TABLE IF EXISTS attachments",
	"DROP TABLE IF EXISTS file_refs",
	"DROP TABLE IF EXISTS properties",
	"DROP TABLE IF EXISTS markdown_links",
	"DROP TABLE IF EXISTS links",
	"DROP TABLE IF EXISTS tags",
	"DROP TABLE IF EXISTS notes",
	"DROP TABLE IF EXISTS folders",
	"DROP TABLE IF EXISTS meta",
];

pub const SCHEMA: &[&str] = &[
	"CREATE TABLE folders(
		folder_id INTEGER PRIMARY KEY,
		parent_id INTEGER REFERENCES folders(folder_id) ON DELETE CASCADE,
		name TEXT NOT NULL,
		UNIQUE(parent_id, name)
	)",
	"CREATE TABLE notes(
		note_id INTEGER PRIMARY KEY,
		folder_id INTEGER NOT NULL REFERENCES folders(folder_id) ON DELETE CASCADE,
		filename TEXT NOT NULL,
		title TEXT NOT NULL,
		sort_key TEXT NOT NULL,
		modified INTEGER NOT NULL,
		created INTEGER NOT NULL,
		size INTEGER NOT NULL,
		invalid_frontmatter INTEGER NOT NULL,
		frontmatter TEXT,
		UNIQUE(folder_id, filename)
	)",
	"CREATE TABLE tags(
		note_id INTEGER NOT NULL REFERENCES notes(note_id) ON DELETE CASCADE,
		position INTEGER NOT NULL,
		name TEXT NOT NULL,
		inline INTEGER NOT NULL,
		PRIMARY KEY(note_id, position)
	) WITHOUT ROWID",
	"CREATE TABLE links(
		note_id INTEGER NOT NULL REFERENCES notes(note_id) ON DELETE CASCADE,
		position INTEGER NOT NULL,
		text TEXT NOT NULL,
		name TEXT NOT NULL,
		anchor_name TEXT,
		PRIMARY KEY(note_id, position)
	) WITHOUT ROWID",
	"CREATE TABLE markdown_links(
		note_id INTEGER NOT NULL REFERENCES notes(note_id) ON DELETE CASCADE,
		position INTEGER NOT NULL,
		target TEXT NOT NULL,
		PRIMARY KEY(note_id, position)
	) WITHOUT ROWID",
	"CREATE TABLE file_refs(
		note_id INTEGER NOT NULL REFERENCES notes(note_id) ON DELETE CASCADE,
		position INTEGER NOT NULL,
		syntax TEXT NOT NULL,
		target TEXT NOT NULL,
		name TEXT NOT NULL,
		PRIMARY KEY(note_id, position)
	) WITHOUT ROWID",
	"CREATE TABLE attachments(
		folder_id INTEGER NOT NULL REFERENCES folders(folder_id) ON DELETE CASCADE,
		filename TEXT NOT NULL,
		name TEXT NOT NULL,
		PRIMARY KEY(folder_id, filename)
	) WITHOUT ROWID",
	"CREATE TABLE properties(
		note_id INTEGER NOT NULL REFERENCES notes(note_id) ON DELETE CASCADE,
		position INTEGER NOT NULL,
		key TEXT NOT NULL,
		value TEXT NOT NULL,
		PRIMARY KEY(note_id, position)
	) WITHOUT ROWID",
	"CREATE TABLE meta(key TEXT PRIMARY KEY, value TEXT NOT NULL)",
	"CREATE INDEX notes_sort_key ON notes(sort_key, note_id)",
	"CREATE INDEX notes_modified ON notes(modified, sort_key, note_id)",
	"CREATE INDEX tags_name ON tags(name COLLATE NOCASE)",
	"CREATE INDEX links_text ON links(text COLLATE NOCASE)",
	"CREATE INDEX links_name ON links(name)",
	"CREATE INDEX links_anchor_name ON links(anchor_name)",
	"CREATE INDEX markdown_links_target ON markdown_links(target)",
	"CREATE INDEX file_refs_name ON file_refs(name)",
	"CREATE INDEX attachments_name ON attachments(name)",
];

pub const INSERT_ROOT_FOLDER: &str = "INSERT INTO folders(parent_id, name) VALUES(NULL, '')";
pub const SELECT_ROOT_FOLDER: &str = "SELECT folder_id FROM folders WHERE parent_id IS NULL";
pub const SELECT_CHILD_FOLDER: &str =
	"SELECT folder_id FROM folders WHERE parent_id = ?1 AND name = ?2";
pub const INSERT_FOLDER: &str = "INSERT INTO folders(parent_id, name) VALUES(?1, ?2)";
pub const RENAME_FOLDER: &str = "UPDATE folders SET name = ?2 WHERE folder_id = ?1";
pub const DELETE_FOLDER: &str = "DELETE FROM folders WHERE folder_id = ?1";
pub const DELETE_CHILD_FOLDERS: &str = "DELETE FROM folders WHERE parent_id = ?1";
pub const FOLDER_PATH_SEPARATOR: char = '/';

pub const FOLDER_PATHS_CTE: &str = "WITH RECURSIVE folder_paths(folder_id, path) AS (
	SELECT folder_id, '' FROM folders WHERE parent_id IS NULL
	UNION ALL
	SELECT f.folder_id, CASE WHEN p.path = '' THEN f.name ELSE p.path || '/' || f.name END
	FROM folders f JOIN folder_paths p ON f.parent_id = p.folder_id
) ";

pub fn with_folder_paths(statement: &str) -> String {
	format!("{FOLDER_PATHS_CTE}{statement}")
}

pub const CREATE_FTS: &str = "CREATE VIRTUAL TABLE note_fts USING fts5(
	title,
	content,
	content='',
	contentless_delete=1,
	tokenize='trigram remove_diacritics 1'
)";

pub const SELECT_META: &str = "SELECT value FROM meta WHERE key = ?1";
pub const UPSERT_META: &str = "INSERT OR REPLACE INTO meta(key, value) VALUES(?1, ?2)";

pub const SELECT_METAS: &str = "SELECT filename, modified, size FROM notes WHERE folder_id = ?1";
pub const SELECT_INDEXED: &str = "SELECT p.path, n.filename, n.modified
	FROM notes n JOIN folder_paths p ON p.folder_id = n.folder_id";
pub const SELECT_NOTE_ID: &str = "SELECT note_id FROM notes WHERE folder_id = ?1 AND filename = ?2";
pub const SELECT_CREATED: &str = "SELECT created FROM notes WHERE folder_id = ?1 AND filename = ?2";
pub const SELECT_CREATED_BY_ID: &str = "SELECT created FROM notes WHERE note_id = ?1";
pub const DELETE_FTS: &str = "DELETE FROM note_fts WHERE rowid = ?1";
pub const DELETE_NOTE: &str = "DELETE FROM notes WHERE note_id = ?1";
pub const DELETE_FTS_BY_FOLDER_TREE: &str = "WITH RECURSIVE subtree(folder_id) AS (
	SELECT ?1
	UNION ALL
	SELECT f.folder_id FROM folders f JOIN subtree s ON f.parent_id = s.folder_id
)
DELETE FROM note_fts WHERE rowid IN (
	SELECT note_id FROM notes WHERE folder_id IN (SELECT folder_id FROM subtree)
)";
pub const DELETE_NOTES_BY_FOLDER: &str = "DELETE FROM notes WHERE folder_id = ?1";
pub const MARK_NOTES_STALE: &str = "UPDATE notes SET modified = 0 WHERE note_id IN (SELECT note_id FROM notes WHERE folder_id = ?1 LIMIT ?2)";

pub const INSERT_NOTE: &str = "INSERT INTO notes(
	folder_id, filename, title, sort_key, modified, size, invalid_frontmatter, frontmatter, created
) VALUES(?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)";
pub const INSERT_TAG: &str =
	"INSERT INTO tags(note_id, position, name, inline) VALUES(?1,?2,?3,?4)";
pub const INSERT_LINK: &str =
	"INSERT INTO links(note_id, position, text, name, anchor_name) VALUES(?1,?2,?3,?4,?5)";
pub const INSERT_MARKDOWN_LINK: &str =
	"INSERT INTO markdown_links(note_id, position, target) VALUES(?1,?2,?3)";
pub const INSERT_FILE_REF: &str =
	"INSERT INTO file_refs(note_id, position, syntax, target, name) VALUES(?1,?2,?3,?4,?5)";
pub const INSERT_ATTACHMENT: &str =
	"INSERT INTO attachments(folder_id, filename, name) VALUES(?1,?2,?3)";
pub const SELECT_ATTACHMENTS: &str = "SELECT p.path, a.filename
	FROM attachments a JOIN folder_paths p ON p.folder_id = a.folder_id";
pub const SELECT_ATTACHMENTS_BY_NAME: &str = "SELECT p.path, a.filename
	FROM attachments a JOIN folder_paths p ON p.folder_id = a.folder_id
	WHERE a.name = ?1";
pub const SELECT_FILE_REF_NAMES: &str = "SELECT p.path, n.filename, r.name, n.modified
	FROM file_refs r JOIN notes n ON n.note_id = r.note_id
	JOIN folder_paths p ON p.folder_id = n.folder_id";
pub const SELECT_FOLDER_LINKS: &str = "SELECT p.path, n.filename, l.text, n.modified
	FROM links l JOIN notes n ON n.note_id = l.note_id
	JOIN folder_paths p ON p.folder_id = n.folder_id
	WHERE instr(l.text, '/') > 0";
pub const DELETE_ALL_ATTACHMENTS: &str = "DELETE FROM attachments";

pub mod file_ref_column {
	pub const FOLDER: usize = 0;
	pub const FILENAME: usize = 1;
	pub const NAME: usize = 2;
	pub const MODIFIED: usize = 3;
}

pub mod attachment_column {
	pub const FOLDER: usize = 0;
	pub const FILENAME: usize = 1;
}

pub fn file_path(folder: &str, filename: &str) -> String {
	if folder.is_empty() {
		filename.to_string()
	} else {
		format!("{folder}{FOLDER_PATH_SEPARATOR}{filename}")
	}
}
pub const DELETE_ATTACHMENTS: &str = "DELETE FROM attachments WHERE folder_id = ?1";
pub const INSERT_PROPERTY: &str =
	"INSERT INTO properties(note_id, position, key, value) VALUES(?1,?2,?3,?4)";
pub const INSERT_FTS: &str = "INSERT INTO note_fts(rowid, title, content) VALUES(?1,?2,?3)";

pub const BACKLINK_BY_NAME_HEAD: &str = "SELECT DISTINCT p.path, n.filename
	FROM links l JOIN notes n ON n.note_id = l.note_id
	JOIN folder_paths p ON p.folder_id = n.folder_id
	WHERE l.name IN (";
pub const BACKLINK_BY_NAME_MIDDLE: &str = ") OR l.anchor_name IN (";
pub const BACKLINK_BY_NAME_TAIL: &str = ")";
pub const BACKLINK_BY_MARKDOWN: &str = "SELECT DISTINCT p.path, n.filename
	FROM markdown_links m JOIN notes n ON n.note_id = m.note_id
	JOIN folder_paths p ON p.folder_id = n.folder_id
	WHERE m.target = ?1";
pub const LINK_NOTES: &str = "SELECT p.path, n.filename, n.title, a.value
	FROM notes n JOIN folder_paths p ON p.folder_id = n.folder_id
	LEFT JOIN properties a ON a.note_id = n.note_id AND a.key = 'aliases'";
pub const CONNECTION_NOTES: &str = "SELECT n.note_id, p.path, n.filename, n.title, a.value
	FROM notes n JOIN folder_paths p ON p.folder_id = n.folder_id
	LEFT JOIN properties a ON a.note_id = n.note_id AND a.key = 'aliases'
	ORDER BY n.note_id";
pub const CONNECTION_TAGS: &str =
	"SELECT note_id, name FROM tags WHERE inline = 0 ORDER BY note_id, position";
pub const CONNECTION_LINKS: &str = "SELECT note_id, text FROM links ORDER BY note_id, position";

pub mod connection_column {
	pub const NOTE_ID: usize = 0;
	pub const PATH: usize = 1;
	pub const FILENAME: usize = 2;
	pub const TITLE: usize = 3;
	pub const ALIASES: usize = 4;
	pub const VALUE: usize = 1;
}

pub const MENTION_CANDIDATES: &str = "SELECT p.path, n.filename
	FROM note_fts JOIN notes n ON n.note_id = note_fts.rowid
	JOIN folder_paths p ON p.folder_id = n.folder_id
	WHERE note_fts MATCH ?1";

pub const PLACEHOLDER: &str = "?";
pub const PLACEHOLDER_SEPARATOR: &str = ",";
pub const FTS_QUOTE: &str = "\"";
pub const FTS_ESCAPED_QUOTE: &str = "\"\"";
pub const FTS_OR: &str = " OR ";
pub const MIN_TRIGRAM_LENGTH: usize = 3;

pub mod link_note_column {
	pub const FOLDER_PATH: usize = 0;
	pub const FILENAME: usize = 1;
	pub const TITLE: usize = 2;
	pub const ALIASES: usize = 3;
}

pub mod ref_column {
	pub const FOLDER_PATH: usize = 0;
	pub const FILENAME: usize = 1;
}

pub fn placeholders(count: usize, offset: usize) -> String {
	(offset + 1..=offset + count)
		.map(|index| format!("{PLACEHOLDER}{index}"))
		.collect::<Vec<_>>()
		.join(PLACEHOLDER_SEPARATOR)
}

pub const LIST_NOTES: &str = "SELECT n.note_id, p.path, n.filename, n.title, n.modified,
	n.invalid_frontmatter, n.frontmatter, n.created
	FROM notes n JOIN folder_paths p ON p.folder_id = n.folder_id ORDER BY n.note_id";
pub const LIST_TAGS: &str = "SELECT note_id, name, inline FROM tags ORDER BY note_id, position";
pub const LIST_PROPERTIES: &str =
	"SELECT note_id, key, value FROM properties ORDER BY note_id, position";
pub const LIST_LINKS: &str = "SELECT note_id, text FROM links ORDER BY note_id, position";

pub mod list_note_column {
	pub const NOTE_ID: usize = 0;
	pub const FOLDER_PATH: usize = 1;
	pub const FILENAME: usize = 2;
	pub const TITLE: usize = 3;
	pub const MODIFIED: usize = 4;
	pub const INVALID_FRONTMATTER: usize = 5;
	pub const FRONTMATTER: usize = 6;
	pub const CREATED: usize = 7;
}

pub mod list_child_column {
	pub const NOTE_ID: usize = 0;
	pub const FIRST: usize = 1;
	pub const SECOND: usize = 2;
}

pub const FACET_TAGS_HEAD: &str = "SELECT note_id, name FROM tags WHERE note_id IN (";
pub const FACET_TAGS_TAIL: &str = ") ORDER BY note_id, position";
pub const FACET_PROPERTIES_HEAD: &str =
	"SELECT note_id, key, value FROM properties WHERE note_id IN (";
pub const FACET_PROPERTIES_TAIL: &str = ") ORDER BY note_id, position";
pub const FACET_PLACEHOLDER: &str = "?";
pub const FACET_SEPARATOR: &str = ",";

pub mod candidate_column {
	pub const NOTE_ID: usize = 0;
	pub const FOLDER_PATH: usize = 1;
	pub const FILENAME: usize = 2;
	pub const MODIFIED: usize = 3;
	pub const SIZE: usize = 4;
	pub const TITLE: usize = 5;
	pub const CREATED: usize = 6;
}

pub mod facet_column {
	pub const NOTE_ID: usize = 0;
	pub const NAME: usize = 1;
	pub const VALUE: usize = 2;
}
