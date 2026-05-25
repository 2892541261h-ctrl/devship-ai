// ============================================================
// DevShip AI - Launch Check Command
// ============================================================

import * as path from 'path';
import { generateLaunchFiles } from '../generators/launchGenerator';

interface LaunchCheckOptions {
  path: string;
}

export async function launchCheckCommand(options: LaunchCheckOptions): Promise<void> {
  const targetPath = path.resolve(options.path || process.cwd());
  console.log(`🚀 DevShip AI - 发布前检查材料生成`);
  console.log(`   输出目录: ${targetPath}`);
  console.log('');

  generateLaunchFiles(targetPath);

  console.log('');
  console.log(`🚀 发布准备完成！`);
  console.log('');
  console.log(`📋 发布前检查步骤:`);
  console.log(`   1. 阅读 LAUNCH_CHECKLIST.md`);
  console.log(`   2. 确认所有检查项通过`);
  console.log(`   3. 更新 CHANGELOG.md`);
  console.log(`   4. 创建 git tag`);
  console.log(`   5. 发布到 GitHub`);
}
