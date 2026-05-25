// ============================================================
// DevShip AI - Package Manager Detection
// ============================================================

import * as fs from 'fs';
import * as path from 'path';

export interface PackageManagerInfo {
  name: string;
  command: string;
  lockFile: string | null;
}

export function detectPackageManager(projectPath: string): PackageManagerInfo {
  const checks: PackageManagerInfo[] = [
    { name: 'pnpm', command: 'pnpm', lockFile: 'pnpm-lock.yaml' },
    { name: 'yarn', command: 'yarn', lockFile: 'yarn.lock' },
    { name: 'npm', command: 'npm', lockFile: 'package-lock.json' },
    { name: 'bun', command: 'bun', lockFile: 'bun.lockb' },
  ];

  for (const pm of checks) {
    if (pm.lockFile && fs.existsSync(path.join(projectPath, pm.lockFile))) {
      return pm;
    }
  }

  // 默认 npm
  return { name: 'npm', command: 'npm', lockFile: null };
}
