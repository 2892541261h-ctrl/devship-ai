// ============================================================
// DevShip AI - Kit Detect Command
// ============================================================

import * as fs from 'fs';
import * as path from 'path';

interface KitDetectOptions {
  path: string;
}

interface KitDetectResult {
  kitPath: string;
  exists: boolean;
  hasPackageJson: boolean;
  packageJsonScripts: string[];
  packageJsonBin: string[];
  readmeCommands: string[];
  detectedEntries: string[];
  recommendedCommand: string;
  recommendedArgs: string[];
  recommendedCwdMode: string;
  recommendedAgentRoot: string;
  recommendedWorkspaceEnvVar: string;
  risks: string[];
}

export async function kitDetectCommand(options: KitDetectOptions): Promise<void> {
  const kitPath = path.resolve(options.path);
  console.log(`🔍 DevShip AI - Kit 自动探测`);
  console.log(`   路径: ${kitPath}`);
  console.log('');

  const result = analyzeKit(kitPath);
  printKitResult(result);
}

export function analyzeKit(kitPath: string): KitDetectResult {
  const exists = fs.existsSync(kitPath);

  if (!exists) {
    return {
      kitPath,
      exists: false,
      hasPackageJson: false,
      packageJsonScripts: [],
      packageJsonBin: [],
      readmeCommands: [],
      detectedEntries: [],
      recommendedCommand: '',
      recommendedArgs: [],
      recommendedCwdMode: 'workspace',
      recommendedAgentRoot: kitPath,
      recommendedWorkspaceEnvVar: 'CALLER_DIR',
      risks: ['Kit 路径不存在，无法分析'],
    };
  }

  // 1. package.json
  let hasPackageJson = false;
  let packageJsonScripts: string[] = [];
  let packageJsonBin: string[] = [];

  const pkgPath = path.join(kitPath, 'package.json');
  if (fs.existsSync(pkgPath)) {
    hasPackageJson = true;
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      if (pkg.scripts) packageJsonScripts = Object.keys(pkg.scripts);
      if (pkg.bin) {
        packageJsonBin =
          typeof pkg.bin === 'string'
            ? [pkg.bin]
            : Object.values(pkg.bin as Record<string, string>);
      }
    } catch { /* ignore */ }
  }

  // 2. README
  let readmeCommands: string[] = [];
  const readmeNames = ['README.md', 'README.en.md', 'README'];
  for (const name of readmeNames) {
    const p = path.join(kitPath, name);
    if (fs.existsSync(p)) {
      try {
        const content = fs.readFileSync(p, 'utf-8');
        readmeCommands = extractCommands(content);
      } catch { /* ignore */ }
      break;
    }
  }

  // 3. 扫描入口文件
  const detectedEntries = findEntries(kitPath);

  // 4. 推荐配置
  const ccHahaPath = detectCcHahaPath(kitPath);
  const recommended = buildRecommendedConfig(
    detectedEntries,
    kitPath,
    ccHahaPath
  );

  return {
    kitPath,
    exists: true,
    hasPackageJson,
    packageJsonScripts,
    packageJsonBin,
    readmeCommands,
    detectedEntries,
    ...recommended,
  };
}

function findEntries(dir: string): string[] {
  const entries: string[] = [];
  if (!fs.existsSync(dir)) return entries;

  function walk(current: string, depth: number) {
    if (depth > 3) return;
    try {
      const items = fs.readdirSync(current, { withFileTypes: true });
      for (const item of items) {
        const fullPath = path.join(current, item.name);
        if (item.isDirectory()) {
          if (['node_modules', '.git', 'dist'].includes(item.name)) continue;
          walk(fullPath, depth + 1);
        } else {
          const ext = path.extname(item.name).toLowerCase();
          if (['.ps1', '.cmd', '.bat', '.js', '.ts', '.sh'].includes(ext)) {
            entries.push(fullPath);
          }
        }
      }
    } catch { /* ignore */ }
  }

  walk(dir, 0);
  return entries;
}

function detectCcHahaPath(kitPath: string): string | null {
  // 常见位置
  const candidates = [
    path.join(path.dirname(kitPath), 'cc-haha'),
    'D:\\AI\\cc-haha',
  ];
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, 'bin', 'claude-haha'))) {
      return c;
    }
  }
  return null;
}

function buildRecommendedConfig(
  entries: string[],
  kitPath: string,
  ccHahaPath: string | null
): {
  recommendedCommand: string;
  recommendedArgs: string[];
  recommendedCwdMode: string;
  recommendedAgentRoot: string;
  recommendedWorkspaceEnvVar: string;
  risks: string[];
} {
  const risks: string[] = [];

  // 检查 cc-haha 的 bin/claude-haha
  if (ccHahaPath) {
    const bashScript = path.join(ccHahaPath, 'bin', 'claude-haha');
    if (fs.existsSync(bashScript)) {
      return {
        recommendedCommand: 'bash',
        recommendedArgs: [bashScript, '-p', '{{task}}'],
        recommendedCwdMode: 'workspace',
        recommendedAgentRoot: ccHahaPath,
        recommendedWorkspaceEnvVar: 'CALLER_DIR',
        risks: [
          '需要 bash (Git Bash) 在 PATH 中',
          'bin/claude-haha 内部会 cd 到 cc-haha 根目录并加载 .env',
          '任务文本会被当作主 prompt 发送给模型',
        ],
      };
    }
  }

  // 回退：检查 cmd/bat 入口
  const cmdEntry = entries.find((e) => /\.cmd$/i.test(e));
  if (cmdEntry) {
    return {
      recommendedCommand: 'cmd.exe',
      recommendedArgs: ['/c', cmdEntry, '{{task}}'],
      recommendedCwdMode: 'workspace',
      recommendedAgentRoot: kitPath,
      recommendedWorkspaceEnvVar: 'CALLER_DIR',
      risks: ['使用 .cmd 包装器', '需要 cmd.exe 支持'],
    };
  }

  // 回退：检查 ps1 入口
  const ps1Entry = entries.find((e) => /\.ps1$/i.test(e));
  if (ps1Entry) {
    return {
      recommendedCommand: 'powershell.exe',
      recommendedArgs: ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1Entry, '{{task}}'],
      recommendedCwdMode: 'workspace',
      recommendedAgentRoot: kitPath,
      recommendedWorkspaceEnvVar: 'CALLER_DIR',
      risks: ['PowerShell 脚本入口', '需要确认脚本接受命令行参数'],
    };
  }

  // 回退：检查 js/ts
  const jsEntry = entries.find(
    (e) => /\.(js|ts)$/i.test(e) && !e.includes('test')
  );
  if (jsEntry) {
    const isTypeScript = jsEntry.endsWith('.ts');
    return {
      recommendedCommand: isTypeScript ? 'bun' : 'node',
      recommendedArgs: [jsEntry, '{{task}}'],
      recommendedCwdMode: 'workspace',
      recommendedAgentRoot: kitPath,
      recommendedWorkspaceEnvVar: 'CALLER_DIR',
      risks: [
        isTypeScript ? 'TypeScript 脚本需要 bun 运行时' : 'Node.js 脚本入口',
        '入口可能不支持 -p 参数，需人工验证',
      ],
    };
  }

  // 完全回退
  risks.push('未找到可用入口脚本');
  return {
    recommendedCommand: '',
    recommendedArgs: [],
    recommendedCwdMode: 'workspace',
    recommendedAgentRoot: kitPath,
    recommendedWorkspaceEnvVar: 'CALLER_DIR',
    risks,
  };
}

function extractCommands(content: string): string[] {
  const commands: string[] = [];
  const codeBlockRegex = /```(?:powershell|bash|cmd)?\s*\n([\s\S]*?)```/g;
  let match;
  while ((match = codeBlockRegex.exec(content)) !== null) {
    const cmd = match[1].trim();
    if (cmd.length < 500) {
      commands.push(cmd);
    }
  }
  return commands.slice(0, 5);
}

function printKitResult(r: KitDetectResult): void {
  if (!r.exists) {
    console.log(`❌ Kit 路径不存在: ${r.kitPath}`);
    console.log(`   尝试: git clone https://github.com/2892541261h-ctrl/cc-haha-external-identity-kit.git ${r.kitPath}`);
    return;
  }

  console.log('┌──────────────────────────────────────────────────────┐');
  console.log(`│ Kit Path       │ ${truncate(r.kitPath, 40)} │`);
  console.log(`│ package.json   │ ${r.hasPackageJson ? '✅' : '❌'}                                         │`);
  console.log(`│ Scripts        │ ${r.packageJsonScripts.join(', ').padEnd(30) || '(无)'.padEnd(30)} │`);
  console.log(`│ Bin            │ ${r.packageJsonBin.join(', ').padEnd(30) || '(无)'.padEnd(30)} │`);
  console.log('└──────────────────────────────────────────────────────┘');
  console.log('');

  if (r.detectedEntries.length > 0) {
    console.log('📄 检测到的入口/脚本文件:');
    for (const e of r.detectedEntries.slice(0, 10)) {
      console.log(`   ${e}`);
    }
    console.log('');
  }

  if (r.readmeCommands.length > 0) {
    console.log('📋 README 中的推荐命令:');
    for (const c of r.readmeCommands.slice(0, 3)) {
      console.log(`   ${c.slice(0, 120)}`);
    }
    console.log('');
  }

  console.log('🎯 推荐 Agent 配置:');
  console.log(`   command:  ${r.recommendedCommand}`);
  console.log(`   args:     ${JSON.stringify(r.recommendedArgs)}`);
  console.log(`   cwdMode:  ${r.recommendedCwdMode}`);
  console.log(`   agentRoot: ${r.recommendedAgentRoot}`);
  console.log(`   envVar:   ${r.recommendedWorkspaceEnvVar}`);
  console.log('');

  if (r.risks.length > 0) {
    console.log('⚠️ 风险提示:');
    for (const risk of r.risks) {
      console.log(`   - ${risk}`);
    }
    console.log('');
  }

  console.log('💡 运行 devship kit-init 应用此配置到 agents.json');
}

function truncate(s: string, max: number): string {
  if (s.length <= max) return s.padEnd(max);
  return s.slice(0, max - 3) + '...';
}
