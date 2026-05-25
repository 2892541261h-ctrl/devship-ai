// ============================================================
// DevShip AI - Project Detection
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { ProjectInfo } from '../types';

export function detectProject(projectPath: string): ProjectInfo {
  const hasPackageJson = fs.existsSync(path.join(projectPath, 'package.json'));
  const hasReadme = checkReadme(projectPath);
  const hasLicense = checkLicense(projectPath);
  const hasEnvExample = fs.existsSync(path.join(projectPath, '.env.example'));
  const packageManager = detectPackageManager(projectPath);

  let scripts: Record<string, string> = {};
  if (hasPackageJson) {
    try {
      const pkg = JSON.parse(
        fs.readFileSync(path.join(projectPath, 'package.json'), 'utf-8')
      );
      scripts = pkg.scripts || {};
    } catch {
      // package.json 无法解析
    }
  }

  let type = 'unknown';
  if (hasPackageJson) {
    type = 'nodejs';
  }

  return {
    type,
    hasPackageJson,
    hasReadme,
    hasLicense,
    hasEnvExample,
    packageManager,
    scripts,
  };
}

function checkReadme(projectPath: string): boolean {
  const readmeNames = ['README.md', 'readme.md', 'README', 'readme'];
  return readmeNames.some((name) =>
    fs.existsSync(path.join(projectPath, name))
  );
}

function checkLicense(projectPath: string): boolean {
  const licenseNames = [
    'LICENSE', 'LICENSE.md', 'LICENSE.txt',
    'license', 'license.md', 'license.txt',
  ];
  return licenseNames.some((name) =>
    fs.existsSync(path.join(projectPath, name))
  );
}

function detectPackageManager(projectPath: string): string {
  if (fs.existsSync(path.join(projectPath, 'pnpm-lock.yaml'))) return 'pnpm';
  if (fs.existsSync(path.join(projectPath, 'yarn.lock'))) return 'yarn';
  if (fs.existsSync(path.join(projectPath, 'package-lock.json'))) return 'npm';
  if (fs.existsSync(path.join(projectPath, 'bun.lockb'))) return 'bun';
  return 'npm'; // 默认
}
