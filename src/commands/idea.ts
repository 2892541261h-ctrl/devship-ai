// ============================================================
// DevShip AI - Idea Command
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { generateIdea } from '../templates/ideaTemplate';

interface IdeaOptions {
  path: string;
}

export async function ideaCommand(options: IdeaOptions): Promise<void> {
  const targetPath = path.resolve(options.path || process.cwd());
  console.log(`💡 DevShip AI - 生成项目想法蓝图`);
  console.log(`   输出目录: ${targetPath}`);

  if (!fs.existsSync(targetPath)) {
    fs.mkdirSync(targetPath, { recursive: true });
  }

  const content = generateIdea();
  const filePath = path.join(targetPath, 'IDEA.md');

  fs.writeFileSync(filePath, content, 'utf-8');
  console.log(`   ✅ 已生成: ${filePath}`);
  console.log('');
  console.log(`📋 下一步: 运行 \`devship spec\` 根据 IDEA.md 生成开发文档`);
}
