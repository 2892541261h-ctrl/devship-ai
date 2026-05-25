// ============================================================
// DevShip AI - Markdown File Generator
// ============================================================

import * as fs from 'fs';
import * as path from 'path';

/**
 * Safely write a markdown file.
 * If the file already exists, it will not overwrite unless force is true.
 * Returns the file path if written, or null if skipped.
 */
export function writeMarkdownFile(
  basePath: string,
  filename: string,
  content: string,
  force: boolean = false
): { filePath: string; written: boolean; skipped: boolean } {
  const filePath = path.join(basePath, filename);

  if (fs.existsSync(filePath) && !force) {
    return { filePath, written: false, skipped: true };
  }

  // Ensure the directory exists
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(filePath, content, 'utf-8');
  return { filePath, written: true, skipped: false };
}

/**
 * Safely write multiple markdown files at once.
 */
export function writeMarkdownFiles(
  basePath: string,
  files: Array<{ filename: string; content: string }>,
  force: boolean = false
): Array<{ filePath: string; written: boolean; skipped: boolean }> {
  return files.map(({ filename, content }) =>
    writeMarkdownFile(basePath, filename, content, force)
  );
}
