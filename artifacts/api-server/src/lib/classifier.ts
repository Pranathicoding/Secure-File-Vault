import path from "node:path";

const IMAGE_EXT = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg", ".heic", ".tiff"]);
const VIDEO_EXT = new Set([".mp4", ".avi", ".mov", ".mkv", ".webm", ".flv", ".wmv", ".m4v"]);
const AUDIO_EXT = new Set([".mp3", ".wav", ".ogg", ".flac", ".aac", ".m4a"]);
const PDF_EXT = new Set([".pdf"]);
const DOC_EXT = new Set([".doc", ".docx", ".odt", ".rtf", ".txt", ".md"]);
const SHEET_EXT = new Set([".xls", ".xlsx", ".csv", ".ods"]);
const SLIDE_EXT = new Set([".ppt", ".pptx", ".odp", ".key"]);
const ARCHIVE_EXT = new Set([".zip", ".rar", ".7z", ".tar", ".gz", ".bz2"]);
const CODE_EXT = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".py", ".java", ".c", ".cpp", ".h", ".hpp",
  ".cs", ".rb", ".go", ".rs", ".php", ".swift", ".kt", ".scala", ".sh",
  ".bash", ".sql", ".html", ".css", ".scss", ".vue", ".json", ".yaml", ".yml",
  ".toml", ".xml",
]);

const NAME_KEYWORDS: Array<{ category: string; words: string[] }> = [
  { category: "Resume", words: ["resume", "cv", "curriculum"] },
  { category: "Invoice", words: ["invoice", "bill", "receipt"] },
  { category: "Medical", words: ["medical", "prescription", "doctor", "rx", "health-record"] },
  { category: "Bank", words: ["bank", "statement", "account-statement"] },
  { category: "Notes", words: ["note", "notes", "memo", "journal"] },
];

export function classifyByName(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  const lower = filename.toLowerCase();

  for (const { category, words } of NAME_KEYWORDS) {
    if (words.some((w) => lower.includes(w))) {
      return category;
    }
  }

  if (IMAGE_EXT.has(ext)) return "Images";
  if (VIDEO_EXT.has(ext)) return "Videos";
  if (AUDIO_EXT.has(ext)) return "Audio";
  if (PDF_EXT.has(ext)) return "PDFs";
  if (CODE_EXT.has(ext)) return "Code";
  if (DOC_EXT.has(ext)) return "Documents";
  if (SHEET_EXT.has(ext)) return "Spreadsheets";
  if (SLIDE_EXT.has(ext)) return "Presentations";
  if (ARCHIVE_EXT.has(ext)) return "Archives";

  return "Others";
}

export const BUILTIN_CATEGORY_NAMES = new Set([
  "Images",
  "Videos",
  "Documents",
  "PDFs",
  "Code",
  "Resume",
  "Invoice",
  "Notes",
  "Others",
]);

export function isAutoCreated(category: string): boolean {
  return !BUILTIN_CATEGORY_NAMES.has(category);
}
