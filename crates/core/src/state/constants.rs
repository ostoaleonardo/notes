pub const STATE_EXTENSION: &str = ".json";
pub const CORRUPT_SUFFIX: &str = ".corrupt";
pub const PATH_SEPARATOR: &str = "/";
pub const BACKSLASH: char = '\\';
pub const ERROR_INVALID_JSON: &str = "state file is not valid json";
pub const PINNED_FILE: &str = "pinned.json";
pub const RECENTS_FILE: &str = "recents.json";
pub const DRAWER_FILE: &str = "drawer.json";
pub const DAILY_NOTES_FILE: &str = "daily-notes.json";
pub const REPOSITORY_FILE: &str = "repository.json";
pub const ITEM_PATH_FIELD: &str = "path";
pub const RECENTS_ACTIVE_FIELD: &str = "active";
pub const RECENTS_LIST_FIELD: &str = "recents";
pub const DRAWER_COLLAPSED_FIELD: &str = "collapsed";
pub const DAILY_NOTES_FOLDER_FIELD: &str = "folder";
pub const NEW_FILE_FOLDER_FIELD: &str = "newFileFolderPath";
pub const ATTACHMENT_FOLDER_FIELD: &str = "attachmentFolderPath";
pub const SEARCHES_FILE: &str = "searches.json";
pub const DRAWER_SORT_FIELD: &str = "sort";
pub const DRAWER_TAG_SORT_FIELD: &str = "tagSort";
pub const DRAWER_VIEW_FIELD: &str = "view";
pub const SEARCHES_SORT_FIELD: &str = "sort";
pub const SEARCHES_MATCH_CASE_FIELD: &str = "matchCase";
pub const SEARCHES_MORE_CONTEXT_FIELD: &str = "moreContext";
pub const SEARCHES_SAVED_FIELD: &str = "saved";
pub const SEARCHES_RECENT_FIELD: &str = "recent";
pub const SEARCHES_QUERY_FIELD: &str = "query";
pub const DAILY_NOTES_FORMAT_FIELD: &str = "format";
pub const DAILY_NOTES_TEMPLATE_FIELD: &str = "template";
pub const DEFAULT_DAILY_NOTES_FORMAT: &str = "YYYY-MM-DD";
pub const NOTE_SORTS: [&str; 6] = [
	"name-asc",
	"name-desc",
	"modified-desc",
	"modified-asc",
	"created-desc",
	"created-asc",
];
pub const DEFAULT_NOTE_SORT: &str = "name-asc";
pub const TAG_SORTS: [&str; 4] = ["name-asc", "name-desc", "count-desc", "count-asc"];
pub const DEFAULT_TAG_SORT: &str = "name-asc";
pub const DRAWER_VIEWS: [&str; 4] = ["notes", "templates", "tags", "files"];
pub const DEFAULT_DRAWER_VIEW: &str = "notes";
pub const ITEM_TYPE_FIELD: &str = "type";
pub const ITEM_SUBPATH_FIELD: &str = "subpath";
pub const ITEM_TIME_FIELD: &str = "ctime";
pub const NOTE_ITEM_TYPE: &str = "file";
pub const RECENT_NOTES_LIMIT: usize = 10;
pub const RECENT_SEARCHES_LIMIT: usize = 5;
pub const APPEARANCE_FILE: &str = "appearance.json";
pub const FILE_RECOVERY_FILE: &str = "file-recovery.json";
pub const THEMES: [&str; 3] = ["light", "dark", "system"];
pub const DEFAULT_THEME: &str = "system";
pub const ACCENTS: [&str; 4] = ["white", "red", "yellow", "blue"];
pub const DEFAULT_ACCENT: &str = "white";
pub const HEADING_FONTS: [&str; 2] = ["ntype82", "geist"];
pub const DEFAULT_HEADING_FONT: &str = "ntype82";
pub const STARTUP_BEHAVIORS: [&str; 4] = ["home", "new", "last", "daily"];
pub const DEFAULT_STARTUP_BEHAVIOR: &str = "last";
pub const DELETE_BEHAVIORS: [&str; 2] = ["repository-trash", "permanent"];
pub const DEFAULT_DELETE_BEHAVIOR: &str = "repository-trash";
pub const FONT_SIZES: [&str; 4] = ["small", "default", "large", "extra_large"];
pub const DEFAULT_FONT_SIZE: &str = "default";
pub const LINE_WIDTHS: [&str; 3] = ["full", "wide", "narrow"];
pub const DEFAULT_LINE_WIDTH: &str = "full";
pub const TAB_SIZES: [u64; 3] = [2, 4, 8];
pub const DEFAULT_TAB_SIZE: u64 = 4;
pub const PDF_EMBEDS: [&str; 2] = ["embedded", "external"];
pub const DEFAULT_PDF_EMBED: &str = "external";
pub const NEW_FILE_LOCATIONS: [&str; 3] = ["root", "current", "folder"];
pub const DEFAULT_NEW_FILE_LOCATION: &str = "root";
pub const DEFAULT_ATTACHMENT_FOLDER: &str = "files";
pub const HISTORY_INTERVALS: [u64; 7] = [1, 2, 5, 10, 15, 30, 60];
pub const DEFAULT_HISTORY_INTERVAL: u64 = 5;
pub const HISTORY_RETENTIONS: [u64; 5] = [0, 7, 30, 90, 365];
pub const DEFAULT_HISTORY_RETENTION: u64 = 0;
pub const HISTORY_MAX_VERSIONS: [u64; 5] = [25, 50, 100, 200, 500];
pub const DEFAULT_HISTORY_MAX_VERSIONS: u64 = 200;
