// ============================================================
// DevShip AI - Markdown Report Generator
// ============================================================

import { DoctorReport } from '../types';

export function generateMarkdownReport(report: DoctorReport): string {
  const lines: string[] = [];

  lines.push(`# DevShip AI - 项目健康检查报告`);
  lines.push('');
  lines.push(`## 基本信息`);
  lines.push('');
  lines.push(`| 项目 | 详情 |`);
  lines.push(`|------|------|`);
  lines.push(`| 项目路径 | \`${report.projectPath}\` |`);
  lines.push(`| 检测时间 | ${report.timestamp} |`);
  lines.push(`| 项目类型 | ${report.projectType} |`);
  lines.push(`| 包管理器 | ${report.packageManager} |`);
  lines.push(`| 健康评分 | **${report.healthScore}/100** |`);
  lines.push('');

  // 评分条形图
  const bar = generateHealthBar(report.healthScore);
  lines.push(`\`\`\``);
  lines.push(`${bar}`);
  lines.push(`\`\`\``);
  lines.push('');

  // 检查结果
  lines.push(`## 检查结果`);
  lines.push('');
  lines.push(`| 检查项 | 状态 | 说明 | 建议 |`);
  lines.push(`|--------|------|------|------|`);

  for (const check of report.checks) {
    const statusEmoji = statusToEmoji(check.status);
    const message = escapeMarkdown(check.message);
    const suggestion = check.suggestion ? escapeMarkdown(check.suggestion) : '-';
    lines.push(`| ${check.name} | ${statusEmoji} | ${message} | ${suggestion} |`);
  }

  lines.push('');

  // 命令执行结果
  lines.push(`## 命令执行详情`);
  lines.push('');

  for (const [name, result] of Object.entries(report.commandResults)) {
    lines.push(`### ${name}`);
    lines.push('');
    lines.push(`- **命令**: \`${result.command}\``);
    lines.push(`- **退出码**: ${result.exitCode}`);
    lines.push(`- **耗时**: ${result.duration}ms`);
    if (result.timedOut) {
      lines.push(`- **状态**: ⚠️ 超时`);
    }
    if (result.stdout.trim()) {
      lines.push(`- **stdout**:`);
      lines.push(`\`\`\``);
      lines.push(result.stdout.slice(0, 1000));
      lines.push(`\`\`\``);
    }
    if (result.stderr.trim()) {
      lines.push(`- **stderr**:`);
      lines.push(`\`\`\``);
      lines.push(result.stderr.slice(0, 1000));
      lines.push(`\`\`\``);
    }
    lines.push('');
  }

  // 错误摘要
  if (report.errorSummary.length > 0) {
    lines.push(`## 错误摘要`);
    lines.push('');
    for (const err of report.errorSummary) {
      lines.push(`- ❌ ${escapeMarkdown(err)}`);
    }
    lines.push('');
  }

  // 修复建议
  lines.push(`## 修复建议`);
  lines.push('');
  const failChecks = report.checks.filter((c) => c.status === 'FAIL');
  if (failChecks.length === 0) {
    lines.push(`✅ 所有检查项通过，无需修复。`);
  } else {
    for (const check of failChecks) {
      lines.push(`### ${check.name}`);
      lines.push('');
      lines.push(`**问题**: ${escapeMarkdown(check.message)}`);
      if (check.suggestion) {
        lines.push(`**建议**: ${escapeMarkdown(check.suggestion)}`);
      }
      lines.push('');
    }
  }

  // 原始日志摘要
  lines.push(`## 原始日志摘要`);
  lines.push('');
  lines.push(report.rawLogSummary);

  lines.push('');
  lines.push(`---`);
  lines.push(`*报告由 DevShip AI 生成 - ${report.timestamp}*`);

  return lines.join('\n');
}

function escapeMarkdown(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function statusToEmoji(status: string): string {
  switch (status) {
    case 'PASS': return '✅ 通过';
    case 'FAIL': return '❌ 失败';
    case 'WARN': return '⚠️ 警告';
    case 'SKIP': return '⏭️ 跳过';
    default: return '❓';
  }
}

function generateHealthBar(score: number): string {
  const total = 20;
  const filled = Math.round((score / 100) * total);
  const empty = total - filled;
  const color = score >= 80 ? '🟢' : score >= 50 ? '🟡' : '🔴';
  return `[${'█'.repeat(filled)}${'░'.repeat(empty)}] ${score}/100 ${color}`;
}
