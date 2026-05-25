// ============================================================
// DevShip AI - Codex Plan Command
// ============================================================

import { writeCodexPrompts } from '../generators/codexPromptGenerator';

interface CodexPlanOptions {
  path: string;
}

export async function codexPlanCommand(options: CodexPlanOptions): Promise<void> {
  const targetPath = options.path || process.cwd();
  console.log(`🤖 DevShip AI - 生成 Codex 审查提示词`);
  console.log(`   输出目录: ${targetPath}/codex-prompts/`);

  writeCodexPrompts(targetPath);

  console.log('');
  console.log(`📋 下一步: 将 codex-prompts/ 中的文件复制给 Codex 进行审查`);
}
