// ============================================================
// DevShip AI - Polish Command
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { generatePolishFiles } from '../generators/readmeGenerator';

interface PolishOptions {
  path: string;
  force?: boolean;
}

export async function polishCommand(options: PolishOptions): Promise<void> {
  const targetPath = path.resolve(options.path || process.cwd());
  console.log(`✨ DevShip AI - GitHub 开源项目包装`);
  console.log(`   目标路径: ${targetPath}`);
  if (options.force) {
    console.log(`   ⚠️ 强制模式：将覆盖已有文件`);
  }
  console.log('');

  if (!fs.existsSync(targetPath)) {
    fs.mkdirSync(targetPath, { recursive: true });
  }

  const projectName = path.basename(targetPath);
  const results = generatePolishFiles(targetPath, projectName, options.force);

  for (const result of results) {
    if (result.action === 'created') {
      console.log(`   ✅ 已创建: ${result.file}`);
    } else if (result.action === 'skipped') {
      console.log(`   ⏭️ 已跳过: ${result.file} (${result.reason})`);
    } else {
      console.log(`   ❌ 错误: ${result.file} - ${result.reason}`);
    }
  }

  console.log('');
  console.log(`✨ 包装完成！运行 \`devship launch-check\` 进行发布前检查`);
}
