// ============================================================
// DevShip AI - README Scanner
// ============================================================

import * as fs from 'fs';
import * as path from 'path';

export interface ReadmeScanResult {
  exists: boolean;
  path: string | null;
  size: number;
  hasTitle: boolean;
  hasInstallation: boolean;
  hasUsage: boolean;
  hasLicense: boolean;
  issues: string[];
}

export function scanReadme(projectPath: string): ReadmeScanResult {
  const readmeNames = ['README.md', 'readme.md', 'README', 'readme'];
  let readmePath: string | null = null;

  for (const name of readmeNames) {
    const fullPath = path.join(projectPath, name);
    if (fs.existsSync(fullPath)) {
      readmePath = fullPath;
      break;
    }
  }

  if (!readmePath) {
    return {
      exists: false,
      path: null,
      size: 0,
      hasTitle: false,
      hasInstallation: false,
      hasUsage: false,
      hasLicense: false,
      issues: ['缺少 README 文件，这是开源项目最基本的文件'],
    };
  }

  const content = fs.readFileSync(readmePath, 'utf-8');
  const stats = fs.statSync(readmePath);
  const issues: string[] = [];

  const hasTitle = /^#\s+.+/m.test(content);
  const hasInstallation = /install|安装|setup|配置/mi.test(content);
  const hasUsage = /usage|使用|example|示例/mi.test(content);
  const hasLicense = /license|许可/mi.test(content);

  if (!hasTitle) issues.push('README 缺少标题');
  if (!hasInstallation) issues.push('README 缺少安装说明');
  if (!hasUsage) issues.push('README 缺少使用示例');
  if (stats.size < 100) issues.push('README 内容过少（少于100字符）');

  return {
    exists: true,
    path: readmePath,
    size: stats.size,
    hasTitle,
    hasInstallation,
    hasUsage,
    hasLicense,
    issues,
  };
}
