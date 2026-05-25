// ============================================================
// DevShip AI - HTML Report Generator (no external CDN)
// ============================================================

import { DoctorReport } from '../types';

export function generateHtmlReport(report: DoctorReport): string {
  const statusClass = (status: string): string => {
    switch (status) {
      case 'PASS': return 'pass';
      case 'FAIL': return 'fail';
      case 'WARN': return 'warn';
      case 'SKIP': return 'skip';
      default: return '';
    }
  };

  const statusEmoji = (status: string): string => {
    switch (status) {
      case 'PASS': return '✅ 通过';
      case 'FAIL': return '❌ 失败';
      case 'WARN': return '⚠️ 警告';
      case 'SKIP': return '⏭️ 跳过';
      default: return '❓';
    }
  };

  const scoreColor = report.healthScore >= 80 ? '#22c55e' : report.healthScore >= 50 ? '#eab308' : '#ef4444';

  const checkRows = report.checks
    .map(
      (c) => `
      <tr class="${statusClass(c.status)}">
        <td>${escapeHtml(c.name)}</td>
        <td>${statusEmoji(c.status)}</td>
        <td>${escapeHtml(c.message)}</td>
        <td>${c.suggestion ? escapeHtml(c.suggestion) : '-'}</td>
        ${c.duration ? `<td>${c.duration}ms</td>` : '<td>-</td>'}
      </tr>`
    )
    .join('');

  const commandDetails = Object.entries(report.commandResults)
    .map(
      ([name, result]) => `
      <details>
        <summary>${escapeHtml(name)} — 退出码: ${result.exitCode} | 耗时: ${result.duration}ms ${result.timedOut ? '⚠️ 超时' : ''}</summary>
        <div class="cmd-output">
          ${result.stdout ? `<pre class="stdout">${escapeHtml(result.stdout.slice(0, 1000))}</pre>` : '<p>无输出</p>'}
          ${result.stderr ? `<pre class="stderr">${escapeHtml(result.stderr.slice(0, 1000))}</pre>` : ''}
        </div>
      </details>`
    )
    .join('');

  const errorItems = report.errorSummary
    .map((e) => `<li>${escapeHtml(e)}</li>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>DevShip AI - 项目健康检查报告</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    background: #f8fafc;
    color: #1e293b;
    line-height: 1.6;
    padding: 20px;
  }
  .container { max-width: 960px; margin: 0 auto; }
  h1 { font-size: 1.8rem; margin-bottom: 0.5rem; color: #0f172a; }
  h2 { font-size: 1.4rem; margin: 1.5rem 0 0.75rem; color: #334155; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.25rem; }
  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 1rem 0; }
  .info-item { background: #fff; padding: 12px 16px; border-radius: 8px; border: 1px solid #e2e8f0; }
  .info-item .label { font-size: 0.8rem; color: #64748b; text-transform: uppercase; }
  .info-item .value { font-size: 1.1rem; font-weight: 600; }
  .score-circle {
    width: 120px; height: 120px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    margin: 1rem auto; font-size: 2.5rem; font-weight: 700;
    color: #fff; background: ${scoreColor};
  }
  table { width: 100%; border-collapse: collapse; margin: 1rem 0; background: #fff; border-radius: 8px; overflow: hidden; }
  th, td { padding: 10px 14px; text-align: left; border-bottom: 1px solid #e2e8f0; }
  th { background: #f1f5f9; font-weight: 600; font-size: 0.9rem; }
  tr.pass { background: #f0fdf4; }
  tr.fail { background: #fef2f2; }
  tr.warn { background: #fefce8; }
  tr.skip { background: #f8fafc; }
  details { background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin: 8px 0; }
  summary { cursor: pointer; font-weight: 600; }
  .cmd-output { margin-top: 8px; }
  pre { background: #1e293b; color: #e2e8f0; padding: 12px; border-radius: 6px; overflow-x: auto; font-size: 0.85rem; margin: 8px 0; }
  pre.stdout { border-left: 3px solid #22c55e; }
  pre.stderr { border-left: 3px solid #ef4444; }
  ul { padding-left: 20px; margin: 0.5rem 0; }
  .footer { text-align: center; color: #94a3b8; font-size: 0.85rem; margin-top: 2rem; padding: 1rem 0; border-top: 1px solid #e2e8f0; }
  .bar-container { background: #e2e8f0; border-radius: 10px; height: 20px; margin: 1rem 0; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 10px; transition: width 0.5s; background: ${scoreColor}; }
</style>
</head>
<body>
<div class="container">
  <h1>🔍 DevShip AI - 项目健康检查报告</h1>

  <h2>基本信息</h2>
  <div class="info-grid">
    <div class="info-item"><div class="label">项目路径</div><div class="value">${escapeHtml(report.projectPath)}</div></div>
    <div class="info-item"><div class="label">检测时间</div><div class="value">${report.timestamp}</div></div>
    <div class="info-item"><div class="label">项目类型</div><div class="value">${escapeHtml(report.projectType)}</div></div>
    <div class="info-item"><div class="label">包管理器</div><div class="value">${escapeHtml(report.packageManager)}</div></div>
  </div>

  <h2>健康评分</h2>
  <div class="score-circle">${report.healthScore}</div>
  <div class="bar-container"><div class="bar-fill" style="width:${report.healthScore}%"></div></div>

  <h2>检查结果</h2>
  <table>
    <thead>
      <tr>
        <th>检查项</th>
        <th>状态</th>
        <th>说明</th>
        <th>建议</th>
        <th>耗时</th>
      </tr>
    </thead>
    <tbody>
      ${checkRows}
    </tbody>
  </table>

  <h2>命令执行详情</h2>
  ${commandDetails || '<p>无命令执行记录</p>'}

  ${
    report.errorSummary.length > 0
      ? `<h2>❌ 错误摘要</h2><ul>${errorItems}</ul>`
      : '<h2>✅ 无严重错误</h2><p>所有检查项均通过或仅有警告。</p>'
  }

  <h2>修复建议</h2>
  <ul>
    ${report.checks.filter((c) => c.status === 'FAIL').map((c) => `<li><strong>${escapeHtml(c.name)}</strong>: ${escapeHtml(c.suggestion || c.message)}</li>`).join('') || '<li>✅ 无需修复</li>'}
  </ul>

  <div class="footer">
    <p>报告由 <strong>DevShip AI</strong> 生成 — ${report.timestamp}</p>
  </div>
</div>
</body>
</html>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
