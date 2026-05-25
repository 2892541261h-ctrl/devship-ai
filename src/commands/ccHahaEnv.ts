// ============================================================
// DevShip AI - cc-haha-env Command
// ============================================================

import * as fs from 'fs';
import * as path from 'path';

interface CcHahaEnvOptions {
  path: string;
  initTemplate?: boolean;
}

export async function ccHahaEnvCommand(options: CcHahaEnvOptions): Promise<void> {
  const projectPath = path.resolve(options.path);
  console.log(`🔧 DevShip AI - cc-haha .env 检查`);
  console.log(`   路径: ${projectPath}`);
  console.log('');

  // 1. 检查路径是否存在
  if (!fs.existsSync(projectPath)) {
    console.error(`❌ cc-haha 项目路径不存在: ${projectPath}`);
    console.error(`   请确认路径是否正确`);
    return;
  }

  // 2. 检查 .env
  const envPath = path.join(projectPath, '.env');
  const envExists = fs.existsSync(envPath);

  // 3. 检查模板文件
  const templateNames = ['.env.example', '.env.sample', '.env.template'];
  let templatePath: string | null = null;
  let templateFound = false;

  for (const name of templateNames) {
    const fullPath = path.join(projectPath, name);
    if (fs.existsSync(fullPath)) {
      templatePath = fullPath;
      templateFound = true;
      break;
    }
  }

  // 4. 报告状态
  console.log('┌──────────────────────────────────────────┐');
  console.log(`│ 检查项                 │ 状态              │`);
  console.log('├──────────────────────────────────────────┤');
  console.log(`│ 项目路径               │ ${statusStr(fs.existsSync(projectPath))}  │`);
  console.log(`│ .env 存在              │ ${statusStr(envExists)}  │`);
  console.log(`│ .env.example 存在      │ ${statusStr(templateFound)}  │`);
  console.log('└──────────────────────────────────────────┘');
  console.log('');

  if (envExists) {
    // .env 已存在，不覆盖，但显示变量名
    console.log('✅ .env 已存在');
    try {
      const content = fs.readFileSync(envPath, 'utf-8');
      const varNames = extractVarNames(content);
      console.log(`   检测到 ${varNames.length} 个变量:`);
      for (const name of varNames) {
        console.log(`   - ${name}`);
      }
    } catch {
      console.log('   (无法读取变量名)');
    }
    return;
  }

  // .env 不存在
  if (options.initTemplate) {
    if (templateFound && templatePath) {
      // 从模板复制
      console.log(`📝 从 ${path.basename(templatePath)} 生成 .env (仅占位值，不含真实 API key)`);
      try {
        const templateContent = fs.readFileSync(templatePath, 'utf-8');
        // 确保所有 API key 行被注释
        const sanitized = sanitizeEnvContent(templateContent);
        fs.writeFileSync(envPath, sanitized, 'utf-8');
        console.log(`   ✅ 已生成: ${envPath}`);
        console.log(`   ⚠️ 此为模板副本，需手动填入真实 API key 才能调用模型`);

        // 列出需要用户补填的字段
        const vars = extractVarNames(sanitized);
        const keyVars = vars.filter((v) =>
          v.toUpperCase().includes('KEY') ||
          v.toUpperCase().includes('TOKEN') ||
          v.toUpperCase().includes('AUTH') ||
          v.toUpperCase().includes('SECRET')
        );
        if (keyVars.length > 0) {
          console.log('');
          console.log('   🔑 需要用户手动填写以下密钥字段:');
          for (const v of keyVars) {
            console.log(`   - ${v}`);
          }
        }
      } catch (err) {
        console.error(`   ❌ 生成 .env 失败: ${err}`);
      }
    } else {
      // 无模板，生成最小模板
      console.log('📝 未找到 .env.example，生成最小模板 .env.example.generated');
      const generatedPath = path.join(projectPath, '.env.example.generated');
      const minimal = [
        '# ============================================================',
        '# DevShip AI 自动生成的最小配置模板',
        '# 未找到 .env.example 原始模板，以下为推断字段',
        '# ============================================================',
        '',
        '# 认证 Token (必填)',
        '# ANTHROPIC_AUTH_TOKEN=your_api_key_here',
        '',
        '# API 地址',
        '# ANTHROPIC_BASE_URL=https://api.example.com',
        '',
        '# 模型名称',
        '# ANTHROPIC_MODEL=your_model_name',
        '',
        '# 通用设置',
        'DISABLE_TELEMETRY=1',
        'CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1',
      ].join('\n');
      fs.writeFileSync(generatedPath, minimal, 'utf-8');
      console.log(`   ✅ 已生成: ${generatedPath}`);
      console.log('   ⚠️ 此模板为推断字段，请手动补全后重命名为 .env');
    }
  } else {
    console.log('💡 运行以下命令初始化 .env:');
    console.log(`   devship cc-haha-env --path "${projectPath}" --init-template`);
  }
}

function statusStr(ok: boolean): string {
  return ok ? '✅ 存在' : '❌ 缺失';
}

function extractVarNames(content: string): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  const lines = content.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#') || trimmed === '') continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const name = trimmed.slice(0, eqIdx).trim();
      if (!seen.has(name)) {
        seen.add(name);
        names.push(name);
      }
    }
  }
  return names;
}

function sanitizeEnvContent(content: string): string {
  const lines = content.split('\n');
  const result: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    // 把含 KEY/TOKEN/AUTH 且未注释的行注释掉
    if (
      !trimmed.startsWith('#') &&
      trimmed.includes('=') &&
      (trimmed.toUpperCase().includes('KEY') ||
        trimmed.toUpperCase().includes('TOKEN') ||
        trimmed.toUpperCase().includes('AUTH') ||
        trimmed.toUpperCase().includes('SECRET'))
    ) {
      result.push(`# ${trimmed}`);
    } else {
      result.push(line);
    }
  }
  return result.join('\n');
}
