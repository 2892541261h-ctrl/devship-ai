// ============================================================
// DevShip AI - Script Detection
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { ScriptInfo } from '../types';

export function detectScripts(projectPath: string): ScriptInfo {
  const pkgPath = path.join(projectPath, 'package.json');

  if (!fs.existsSync(pkgPath)) {
    return {
      hasBuild: false,
      buildScript: '',
      hasTest: false,
      testScript: '',
      hasDev: false,
      devScript: '',
    };
  }

  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    const scripts: Record<string, string> = pkg.scripts || {};

    const buildScript = scripts.build || '';
    const testScript = scripts.test || '';
    const devScript = scripts.dev || '';

    return {
      hasBuild: !!buildScript,
      buildScript,
      hasTest: !!testScript,
      testScript,
      hasDev: !!devScript,
      devScript,
    };
  } catch {
    return {
      hasBuild: false,
      buildScript: '',
      hasTest: false,
      testScript: '',
      hasDev: false,
      devScript: '',
    };
  }
}
