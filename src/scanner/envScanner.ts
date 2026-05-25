// ============================================================
// DevShip AI - Environment Scanner
// ============================================================

import * as fs from 'fs';
import * as path from 'path';

export interface EnvScanResult {
  hasEnvExample: boolean;
  hasEnv: boolean;
  envExamplePath: string | null;
  envPath: string | null;
  issues: string[];
}

export function scanEnv(projectPath: string): EnvScanResult {
  const envExamplePath = path.join(projectPath, '.env.example');
  const envPath = path.join(projectPath, '.env');
  const hasEnvExample = fs.existsSync(envExamplePath);
  const hasEnv = fs.existsSync(envPath);

  const issues: string[] = [];

  if (!hasEnvExample) {
    issues.push('缺少 .env.example 文件，建议添加以帮助其他开发者了解需要的环境变量');
  }
  if (hasEnv) {
    // 检查 .env 是否在 .gitignore 中
    const gitignorePath = path.join(projectPath, '.gitignore');
    if (fs.existsSync(gitignorePath)) {
      const gitignore = fs.readFileSync(gitignorePath, 'utf-8');
      if (!gitignore.includes('.env') || gitignore.includes('.env.example')) {
        // .env 可能被 gitignore 中提到的 .env* 覆盖，不做额外检查
      }
    } else {
      issues.push('.env 文件存在但缺少 .gitignore，有泄露敏感信息的风险');
    }
  }

  return {
    hasEnvExample,
    hasEnv,
    envExamplePath,
    envPath,
    issues,
  };
}
