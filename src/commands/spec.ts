// ============================================================
// DevShip AI - Spec Command
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { writeMarkdownFiles } from '../generators/markdownGenerator';
import {
  generateSpec,
  generatePRD,
  generateArchitecture,
  generateRoadmap,
  generateTasks,
} from '../templates/specTemplate';

interface SpecOptions {
  path: string;
}

export async function specCommand(options: SpecOptions): Promise<void> {
  const targetPath = path.resolve(options.path || process.cwd());
  console.log(`📋 DevShip AI - 生成项目开发文档`);
  console.log(`   输出目录: ${targetPath}`);

  if (!fs.existsSync(targetPath)) {
    fs.mkdirSync(targetPath, { recursive: true });
  }

  const files = [
    { filename: 'SPEC.md', content: generateSpec() },
    { filename: 'PRD.md', content: generatePRD() },
    { filename: 'ARCHITECTURE.md', content: generateArchitecture() },
    { filename: 'ROADMAP.md', content: generateRoadmap() },
    { filename: 'TASKS.md', content: generateTasks() },
  ];

  const results = writeMarkdownFiles(targetPath, files, false);

  for (const result of results) {
    if (result.written) {
      console.log(`   ✅ 已生成: ${result.filePath}`);
    } else if (result.skipped) {
      console.log(`   ⏭️ 跳过(已存在): ${result.filePath}`);
    }
  }

  console.log('');
  console.log(`📋 下一步: 运行 \`devship codex-plan\` 生成 Codex 提示词`);
}
