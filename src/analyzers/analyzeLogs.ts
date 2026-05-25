// ============================================================
// DevShip AI - Log Analyzer
// ============================================================

import { CommandResult, CheckResult, CheckStatus } from '../types';

export interface LogAnalysis {
  summary: string;
  errors: string[];
  warnings: string[];
  suggestions: string[];
}

/**
 * 分析命令执行结果，提取错误和警告。
 */
export function analyzeLogs(result: CommandResult): LogAnalysis {
  const errors: string[] = [];
  const warnings: string[] = [];
  const suggestions: string[] = [];

  // 检查 exit code
  if (result.exitCode !== 0 && result.exitCode !== null) {
    errors.push(`命令退出码: ${result.exitCode}`);
  }

  // 检查超时
  if (result.timedOut) {
    errors.push('命令执行超时');
    suggestions.push('检查是否有死循环或无限挂起的进程');
  }

  // 分析 stderr
  if (result.stderr) {
    const errLines = result.stderr.split('\n').filter(Boolean);
    for (const line of errLines) {
      const lower = line.toLowerCase();
      if (
        lower.includes('error') ||
        lower.includes('failed') ||
        lower.includes('cannot') ||
        lower.includes('not found')
      ) {
        if (!lower.includes('warning') && !lower.includes('optional')) {
          errors.push(line.trim());
        }
      }
      if (lower.includes('warn') || lower.includes('deprecated')) {
        warnings.push(line.trim());
      }
    }
  }

  // 分析 stdout
  if (result.stdout) {
    const outLines = result.stdout.split('\n').filter(Boolean);
    for (const line of outLines) {
      const lower = line.toLowerCase();
      if (lower.includes('error') || lower.includes('fail')) {
        if (!lower.includes('0 error') && !lower.includes('0 fail')) {
          errors.push(line.trim());
        }
      }
    }
  }

  // 生成建议
  if (result.exitCode === 1) {
    suggestions.push('检查 package.json 的 scripts 配置是否正确');
  }
  if (result.exitCode === 127) {
    suggestions.push('命令未找到，请确保依赖已安装 (npm install)');
  }

  const parts: string[] = [];
  if (result.timedOut) parts.push('⏱ 超时');
  else if (result.exitCode === 0) parts.push('✅ 成功');
  else if (result.exitCode === null) parts.push('⚠️ 被中断');
  else parts.push('❌ 失败');

  parts.push(`耗时 ${result.duration}ms`);

  return {
    summary: parts.join(' | '),
    errors: errors.slice(0, 10),
    warnings: warnings.slice(0, 5),
    suggestions: suggestions.slice(0, 5),
  };
}

/**
 * 根据命令结果生成 CheckResult
 */
export function commandToCheckResult(
  name: string,
  result: CommandResult,
  analysis: LogAnalysis
): CheckResult {
  let status: CheckStatus = 'PASS';
  if (result.timedOut) status = 'WARN';
  else if (result.exitCode !== 0 && result.exitCode !== null) status = 'FAIL';
  else if (analysis.errors.length > 0) status = 'WARN';

  return {
    name,
    status,
    message: analysis.summary,
    suggestion: analysis.suggestions.join('; ') || undefined,
    duration: result.duration,
  };
}
