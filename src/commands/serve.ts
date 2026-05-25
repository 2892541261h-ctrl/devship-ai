// ============================================================
// DevShip AI - Serve Command (Local Web Console)
// ============================================================

import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import { AgentRegistry } from '../agents/AgentRegistry';
import { DevShipCommandPackage } from '../types';
import { URL } from 'url';

interface ServeOptions {
  port: string;
}

export async function serveCommand(options: ServeOptions): Promise<void> {
  const port = parseInt(options.port || '17361', 10);
  const workspace = process.cwd();

  console.log(`🌐 DevShip AI - 本地控制台`);
  console.log(`   地址: http://127.0.0.1:${port}`);
  console.log(`   工作区: ${workspace}`);
  console.log('');
  console.log('   ⚠️ 仅监听 127.0.0.1，不对外暴露');
  console.log('   ⚠️ 按 Ctrl+C 停止');
  console.log('');

  const server = http.createServer(async (req, res) => {
    try {
      if (req.url === '/' || req.url === '/index.html') {
        serveHtml(res, workspace);
      } else if (req.url === '/api/agents') {
        await serveAgentsApi(res, workspace);
      } else if (req.url === '/api/ingest' && req.method === 'POST') {
        await serveIngestApi(req, res, workspace);
      } else if (req.url === '/api/runs') {
        await serveRunsApi(res, workspace);
      } else if (req.url?.startsWith('/api/report/')) {
        await serveReportApi(req, res, workspace);
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
      }
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: String(err) }));
    }
  });

  server.listen(port, '127.0.0.1', () => {
    console.log(`✅ 服务器已启动: http://127.0.0.1:${port}`);
  });
}

function serveHtml(res: http.ServerResponse, workspace: string): void {
  const html = getConsoleHtml(workspace);
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

async function serveAgentsApi(res: http.ServerResponse, workspace: string): Promise<void> {
  const registry = new AgentRegistry(workspace);
  const agents = registry.listAgents();
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(agents));
}

async function serveIngestApi(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  workspace: string
): Promise<void> {
  let body = '';
  req.on('data', (chunk) => { body += chunk; });
  req.on('end', async () => {
    try {
      const parsed = JSON.parse(body);
      const isWrappedRequest = parsed && typeof parsed === 'object' && 'package' in parsed;
      const pkg: DevShipCommandPackage = isWrappedRequest ? parsed.package : parsed;
      const confirmed = isWrappedRequest && parsed.confirm === true;
      const registry = new AgentRegistry(workspace);
      const validation = validateServePackage(pkg, workspace, registry);

      if (validation.error) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: validation.error }));
        return;
      }

      const resolvedWorkspace = validation.resolvedWorkspace!;
      const plan = buildServePlan(pkg, resolvedWorkspace);

      if (!confirmed) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'preview',
          requiresConfirmation: true,
          message: '已解析执行计划，尚未执行。再次确认后才会运行。',
          plan,
        }));
        return;
      }

      let result;
      if (pkg.intent === 'run_agent' && pkg.agent) {
        result = await registry.runAgent(pkg.agent, {
          workspace: resolvedWorkspace,
          task: pkg.task,
          mode: pkg.mode,
          timeoutSeconds: pkg.timeoutSeconds,
          dryRun: false,
        });
      } else if (pkg.intent === 'doctor') {
        const { doctorCommand } = await import('./doctor');
        await doctorCommand({ path: resolvedWorkspace });
        result = { status: 'completed', message: 'doctor report generated' };
      } else {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: `不支持的 intent: ${pkg.intent}` }));
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'executed', plan, result }));
    } catch (err) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: String(err) }));
    }
  });
}

function validateServePackage(
  pkg: DevShipCommandPackage,
  workspace: string,
  registry: AgentRegistry
): { error?: string; resolvedWorkspace?: string } {
  if (!pkg || typeof pkg !== 'object') {
    return { error: 'JSON 必须是命令包对象' };
  }

  if (hasOwn(pkg, 'command') || hasOwn(pkg, 'args')) {
    return { error: '安全违规: JSON 不能包含 command/args 字段' };
  }

  if (pkg.schemaVersion !== 'devship.command.v1') {
    return { error: `不支持的 schemaVersion: ${pkg.schemaVersion}` };
  }

  const validIntents = ['run_agent', 'compare_agents', 'review_run', 'doctor'];
  if (!validIntents.includes(pkg.intent)) {
    return { error: `不支持的 intent: ${pkg.intent}` };
  }

  const resolvedWorkspace = path.resolve(workspace, pkg.workspace || '.');
  if (!fs.existsSync(resolvedWorkspace)) {
    return { error: `Workspace 不存在: ${resolvedWorkspace}` };
  }

  if (pkg.intent === 'run_agent') {
    if (!pkg.agent) return { error: 'run_agent intent 需要 agent 字段' };
    const agent = registry.getAgent(pkg.agent);
    if (!agent || !agent.enabled) {
      return { error: `Agent '${pkg.agent}' 未在 .devship/agents.json 中找到或未启用` };
    }
  }

  if (pkg.intent === 'compare_agents') {
    for (const name of pkg.compareAgents || ['codex', 'cc-haha-kit']) {
      const agent = registry.getAgent(name);
      if (!agent || !agent.enabled) {
        return { error: `Agent '${name}' 未在 .devship/agents.json 中找到或未启用` };
      }
    }
  }

  return { resolvedWorkspace };
}

function buildServePlan(pkg: DevShipCommandPackage, resolvedWorkspace: string): Record<string, unknown> {
  return {
    commandId: pkg.commandId,
    intent: pkg.intent,
    agent: pkg.agent || pkg.reviewerAgent || null,
    compareAgents: pkg.compareAgents || null,
    workspace: resolvedWorkspace,
    mode: pkg.mode,
    riskLevel: pkg.riskLevel,
    timeoutSeconds: pkg.timeoutSeconds,
    task: pkg.task,
  };
}

function hasOwn(value: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

async function serveRunsApi(res: http.ServerResponse, workspace: string): Promise<void> {
  const runsDir = path.join(workspace, 'runs');
  const runs: any[] = [];
  if (fs.existsSync(runsDir)) {
    const entries = fs.readdirSync(runsDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        const runDir = path.join(runsDir, entry.name);
        runs.push({ runId: entry.name, path: runDir });
      }
    }
  }
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(runs));
}

async function serveReportApi(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  workspace: string
): Promise<void> {
  const runId = req.url?.split('/report/')[1];
  if (!runId) {
    res.writeHead(400);
    res.end('Missing runId');
    return;
  }

  const reportPath = path.join(workspace, 'runs', runId, 'report.md');
  if (!fs.existsSync(reportPath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Report not found');
    return;
  }

  const content = fs.readFileSync(reportPath, 'utf-8');
  res.writeHead(200, { 'Content-Type': 'text/markdown; charset=utf-8' });
  res.end(content);
}

function getConsoleHtml(workspace: string): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>DevShip AI Console</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#0f172a; color:#e2e8f0; min-height:100vh; }
  .header { background:#1e293b; padding:16px 24px; border-bottom:1px solid #334155; }
  .header h1 { font-size:1.4rem; color:#38bdf8; }
  .header .sub { font-size:0.8rem; color:#94a3b8; }
  .container { max-width:1200px; margin:0 auto; padding:24px; display:grid; grid-template-columns:1fr 1fr; gap:24px; }
  .panel { background:#1e293b; border-radius:12px; padding:20px; border:1px solid #334155; }
  .panel h2 { font-size:1.1rem; margin-bottom:16px; color:#38bdf8; }
  .agent-card { background:#0f172a; border-radius:8px; padding:12px; margin-bottom:8px; border-left:4px solid #334155; }
  .agent-card.ready { border-left-color:#22c55e; }
  .agent-card.disabled { border-left-color:#94a3b8; opacity:0.6; }
  .agent-card.not-found { border-left-color:#ef4444; }
  .status-dot { display:inline-block; width:8px; height:8px; border-radius:50%; margin-right:8px; }
  .status-dot.ready { background:#22c55e; }
  .status-dot.not-found { background:#ef4444; }
  .status-dot.disabled { background:#94a3b8; }
  textarea { width:100%; height:200px; background:#0f172a; color:#e2e8f0; border:1px solid #334155; border-radius:8px; padding:12px; font-family:monospace; font-size:0.8rem; resize:vertical; }
  button { background:#38bdf8; color:#0f172a; border:none; border-radius:8px; padding:10px 20px; cursor:pointer; font-weight:600; font-size:0.9rem; }
  button:hover { background:#7dd3fc; }
  button:disabled { background:#475569; cursor:not-allowed; }
  #output { background:#0f172a; border-radius:8px; padding:12px; margin-top:12px; font-family:monospace; font-size:0.8rem; white-space:pre-wrap; max-height:300px; overflow-y:auto; }
  .full-width { grid-column:1/-1; }
  .runs-list { max-height:300px; overflow-y:auto; }
  .run-item { padding:8px; border-bottom:1px solid #334155; cursor:pointer; font-size:0.85rem; }
  .run-item:hover { background:#334155; }
</style>
</head>
<body>
<div class="header">
  <h1>🛳️ DevShip AI Console</h1>
  <div class="sub">Workspace: ${workspace.replace(/</g, '&lt;')} | Port: 17361</div>
</div>
<div class="container">
  <div class="panel" id="agents-panel">
    <h2>🤖 Agents</h2>
    <div id="agents-list">加载中...</div>
  </div>
  <div class="panel">
    <h2>📥 粘贴 GPT JSON 命令包</h2>
    <textarea id="json-input" placeholder="从 ChatGPT 复制 JSON 命令包粘贴到这里..."></textarea>
    <div style="margin-top:12px">
      <button onclick="previewJson()" style="background:#475569;color:#e2e8f0">🔍 仅预览</button>
      <button onclick="executeJson()" style="margin-left:8px">▶️ 确认执行</button>
    </div>
    <div id="output"></div>
  </div>
  <div class="panel full-width">
    <h2>📊 Runs</h2>
    <div class="runs-list" id="runs-list">加载中...</div>
  </div>
</div>
<script>
async function loadAgents() {
  try {
    const res = await fetch('/api/agents');
    const data = await res.json();
    const list = document.getElementById('agents-list');
    if (data.length === 0) {
      list.innerHTML = '<p style="color:#94a3b8">未配置 Agent</p>';
      return;
    }
    list.innerHTML = data.map(a => {
      let cls = 'agent-card';
      let dot = '';
      if (!a.config.enabled) { cls += ' disabled'; dot = '<span class="status-dot disabled"></span>'; }
      else if (a.available) { cls += ' ready'; dot = '<span class="status-dot ready"></span>'; }
      else { cls += ' not-found'; dot = '<span class="status-dot not-found"></span>'; }
      return '<div class="' + cls + '">' +
        dot + '<strong>' + a.config.name + '</strong> (' + a.config.type + ') ' +
        (a.config.enabled ? (a.available ? '✅' : (a.status === 'partial_available' ? '⚠️ ' : '❌ ') + a.reason) : '⏸ 禁用') +
        '<br><span style="font-size:0.75rem;color:#94a3b8">' + (a.config.description || '') + '</span>' +
        '</div>';
    }).join('');
  } catch(e) {
    document.getElementById('agents-list').innerHTML = '<p style="color:#ef4444">加载失败: ' + e.message + '</p>';
  }
}
async function loadRuns() {
  try {
    const res = await fetch('/api/runs');
    const data = await res.json();
    const list = document.getElementById('runs-list');
    if (data.length === 0) {
      list.innerHTML = '<p style="color:#94a3b8">暂无运行记录</p>';
      return;
    }
    list.innerHTML = data.map(r =>
      '<div class="run-item" onclick="loadReport(' + JSON.stringify(r.runId) + ')">' +
      '📄 ' + r.runId +
      '</div>'
    ).join('');
  } catch(e) {
    document.getElementById('runs-list').innerHTML = '<p style="color:#ef4444">加载失败</p>';
  }
}
async function loadReport(runId) {
  try {
    const res = await fetch('/api/report/' + runId);
    const text = await res.text();
    document.getElementById('output').textContent = text;
  } catch(e) {
    document.getElementById('output').textContent = '加载失败: ' + e.message;
  }
}
async function executeJson() {
  const json = document.getElementById('json-input').value;
  if (!json.trim()) { alert('请先粘贴 JSON'); return; }
  const out = document.getElementById('output');
  try {
    const pkg = JSON.parse(json);
    const preview = await fetch('/api/ingest', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(pkg)
    });
    const previewData = await preview.json();
    if (!preview.ok) {
      out.textContent = JSON.stringify(previewData, null, 2);
      return;
    }
    out.textContent = JSON.stringify(previewData, null, 2);
    if (!confirm('确认执行该计划？DevShip 将调用本地 agents.json 中配置的 agent。')) {
      return;
    }
    out.textContent = '执行中...';
    const res = await fetch('/api/ingest', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({confirm: true, package: pkg})
    });
    const data = await res.json();
    out.textContent = JSON.stringify(data, null, 2);
    loadRuns();
  } catch(e) {
    out.textContent = '错误: ' + e.message;
  }
}
async function previewJson() {
  const json = document.getElementById('json-input').value;
  if (!json.trim()) { alert('请先粘贴 JSON'); return; }
  try {
    const pkg = JSON.parse(json);
    const res = await fetch('/api/ingest', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(pkg)
    });
    const data = await res.json();
    document.getElementById('output').textContent = JSON.stringify(data, null, 2);
  } catch(e) {
    document.getElementById('output').textContent = 'JSON 解析失败: ' + e.message;
  }
}
loadAgents();
loadRuns();
</script>
</body>
</html>`;
}
