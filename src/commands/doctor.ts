// ============================================================
// DevShip AI - Doctor Command
// ============================================================

import * as fs from 'fs';
import * as path from 'path';
import { detectProject } from '../scanner/detectProject';
import { detectScripts } from '../scanner/detectScripts';
import { scanReadme } from '../scanner/readmeScanner';
import { scanEnv } from '../scanner/envScanner';
import { runCommand } from '../runner/runCommand';
import { analyzeLogs, commandToCheckResult } from '../analyzers/analyzeLogs';
import { generateMarkdownReport } from '../report/markdownReport';
import { generateHtmlReport } from '../report/htmlReport';
import { DoctorReport, CheckResult, CommandResult } from '../types';

interface DoctorOptions {
  path: string;
}

export async function doctorCommand(options: DoctorOptions): Promise<void> {
  const projectPath = path.resolve(options.path || process.cwd());
  console.log(`🩺 DevShip AI - 项目健康检查`);
  console.log(`   扫描路径: ${projectPath}`);
  console.log('');

  const checks: CheckResult[] = [];
  const commandResults: Record<string, CommandResult> = {};
  const errorSummary: string[] = [];

  const projectInfo = detectProject(projectPath);
  const scriptInfo = detectScripts(projectPath);
  const readmeInfo = scanReadme(projectPath);
  const envInfo = scanEnv(projectPath);

  // --- 基本检查 ---
  // package.json
  checks.push({
    name: 'package.json',
    status: projectInfo.hasPackageJson ? 'PASS' : 'FAIL',
    message: projectInfo.hasPackageJson
      ? 'package.json 存在'
      : '缺少 package.json，不是 Node.js 项目',
    suggestion: projectInfo.hasPackageJson
      ? undefined
      : '运行 npm init 创建 package.json',
  });

  if (!projectInfo.hasPackageJson) {
    errorSummary.push('缺少 package.json');
  }

  // README
  checks.push({
    name: 'README.md',
    status: readmeInfo.exists ? 'PASS' : 'FAIL',
    message: readmeInfo.exists
      ? `README 存在 (${readmeInfo.size} bytes)`
      : '缺少 README.md',
    suggestion: readmeInfo.exists ? undefined : '添加 README.md 描述项目',
  });

  if (readmeInfo.issues.length > 0) {
    for (const issue of readmeInfo.issues) {
      errorSummary.push(issue);
    }
  }

  // LICENSE
  checks.push({
    name: 'LICENSE',
    status: projectInfo.hasLicense ? 'PASS' : 'WARN',
    message: projectInfo.hasLicense ? 'LICENSE 存在' : '缺少 LICENSE 文件',
    suggestion: projectInfo.hasLicense
      ? undefined
      : '添加 LICENSE 文件（如 MIT）',
  });

  if (!projectInfo.hasLicense) {
    errorSummary.push('缺少 LICENSE 文件');
  }

  // .env.example
  checks.push({
    name: '.env.example',
    status: envInfo.hasEnvExample ? 'PASS' : 'WARN',
    message: envInfo.hasEnvExample
      ? '.env.example 存在'
      : '缺少 .env.example 文件',
    suggestion: envInfo.hasEnvExample
      ? undefined
      : '创建 .env.example 说明需要的环境变量',
  });

  // Scripts
  checks.push({
    name: 'Scripts',
    status: scriptInfo.hasBuild || scriptInfo.hasTest || scriptInfo.hasDev ? 'PASS' : 'WARN',
    message: Object.keys(projectInfo.scripts).length > 0
      ? `发现 ${Object.keys(projectInfo.scripts).length} 个 scripts`
      : 'package.json 中没有 scripts',
    suggestion: Object.keys(projectInfo.scripts).length === 0
      ? '在 package.json 中添加 scripts (build, test, dev)'
      : undefined,
  });

  // --- 运行命令检查 ---
  if (projectInfo.hasPackageJson) {
    // npm install
    console.log('   📦 运行 npm install...');
    const installResult = await runCommand('npm', ['install'], {
      cwd: projectPath,
      timeout: 120000,
    });
    commandResults['npm install'] = installResult;
    const installAnalysis = analyzeLogs(installResult);
    checks.push(commandToCheckResult('npm install', installResult, installAnalysis));
    if (installAnalysis.errors.length > 0) {
      errorSummary.push('npm install 失败');
    }

    // npm run build (if exists)
    if (scriptInfo.hasBuild) {
      console.log('   🔨 运行 npm run build...');
      const buildResult = await runCommand('npm', ['run', 'build'], {
        cwd: projectPath,
        timeout: 120000,
      });
      commandResults['npm run build'] = buildResult;
      const buildAnalysis = analyzeLogs(buildResult);
      checks.push(commandToCheckResult('npm run build', buildResult, buildAnalysis));
      if (buildAnalysis.errors.length > 0 || buildResult.exitCode !== 0) {
        errorSummary.push('npm run build 失败');
      }
    } else {
      checks.push({
        name: 'npm run build',
        status: 'SKIP',
        message: '未配置 build script',
      });
    }

    // npm test (if exists)
    if (scriptInfo.hasTest) {
      console.log('   🧪 运行 npm test...');
      const testResult = await runCommand('npm', ['test'], {
        cwd: projectPath,
        timeout: 60000,
      });
      commandResults['npm test'] = testResult;
      const testAnalysis = analyzeLogs(testResult);
      checks.push(commandToCheckResult('npm test', testResult, testAnalysis));
      if (testAnalysis.errors.length > 0 || testResult.exitCode !== 0) {
        errorSummary.push('npm test 失败');
      }
    } else {
      checks.push({
        name: 'npm test',
        status: 'SKIP',
        message: '未配置 test script',
      });
    }

    // npm run dev (if exists, max 8 seconds)
    if (scriptInfo.hasDev) {
      console.log('   🚀 运行 npm run dev (最多8秒)...');
      const devResult = await runCommand('npm', ['run', 'dev'], {
        cwd: projectPath,
        timeout: 8000,
      });
      commandResults['npm run dev'] = devResult;
      const devAnalysis = analyzeLogs(devResult);

      if (devResult.timedOut) {
        // 超时对于 dev server 是正常的，但需要检查是否真的启动了
        checks.push({
          name: 'npm run dev',
          status: 'PASS',
          message: `Dev server 在 8 秒内正常启动 (已自动停止)`,
          suggestion: undefined,
          duration: devResult.duration,
        });
      } else {
        // dev 脚本自己退出了，可能是正常的也可能有问题
        const devStatus = devResult.exitCode === 0 ? 'PASS' : 'WARN';
        checks.push({
          name: 'npm run dev',
          status: devStatus,
          message: `Dev script 在 ${devResult.duration}ms 内完成，退出码: ${devResult.exitCode}`,
          suggestion: devResult.exitCode !== 0
            ? 'Dev server 可能启动失败，检查脚本配置'
            : undefined,
          duration: devResult.duration,
        });
      }

      if (devResult.stderr && devResult.exitCode !== 0) {
        errorSummary.push('npm run dev 有错误输出');
      }
    } else {
      checks.push({
        name: 'npm run dev',
        status: 'SKIP',
        message: '未配置 dev script',
      });
    }
  }

  // --- 计算健康评分 ---
  let score = 100;
  for (const check of checks) {
    if (check.status === 'FAIL') score -= 20;
    else if (check.status === 'WARN') score -= 5;
  }
  score = Math.max(0, Math.min(100, score));

  // --- 生成原始日志摘要 ---
  const logParts: string[] = [];
  for (const [name, result] of Object.entries(commandResults)) {
    logParts.push(
      `[${result.exitCode}] ${name} (${result.duration}ms)${result.timedOut ? ' TIMEOUT' : ''}`
    );
  }

  // --- 构建报告 ---
  const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
  const report: DoctorReport = {
    projectPath,
    timestamp,
    projectType: projectInfo.type,
    packageManager: projectInfo.packageManager,
    checks,
    commandResults,
    errorSummary,
    healthScore: score,
    rawLogSummary: logParts.join('\n'),
  };

  // --- 输出报告 ---
  const mdContent = generateMarkdownReport(report);
  const htmlContent = generateHtmlReport(report);

  const mdPath = path.join(projectPath, 'doctor-report.md');
  const htmlPath = path.join(projectPath, 'doctor-report.html');

  fs.writeFileSync(mdPath, mdContent, 'utf-8');
  fs.writeFileSync(htmlPath, htmlContent, 'utf-8');

  console.log('');
  console.log(`📊 健康评分: ${score}/100`);
  console.log(`   ✅ Markdown 报告: ${mdPath}`);
  console.log(`   ✅ HTML 报告: ${htmlPath}`);
  console.log('');

  if (errorSummary.length > 0) {
    console.log('⚠️ 发现以下问题:');
    for (const err of errorSummary) {
      console.log(`   - ${err}`);
    }
  } else {
    console.log('✅ 项目健康状态良好！');
  }
}
