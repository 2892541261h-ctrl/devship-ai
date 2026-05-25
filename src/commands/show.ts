// ============================================================
// DevShip AI - Show Run Detail Command
// ============================================================

import * as fs from 'fs';
import * as path from 'path';

interface ShowOptions {
  run: string;
  path: string;
  json?: boolean;
  gpt?: boolean;
}

export async function showCommand(options: ShowOptions): Promise<void> {
  const workspace = path.resolve(options.path || process.cwd());
  const runId = options.run;
  const runDir = path.join(workspace, 'runs', runId);

  if (!fs.existsSync(runDir)) {
    console.error(`❌ Run '${runId}' 不存在`);
    console.error(`   路径: ${runDir}`);
    console.error(`   运行 devship runs 查看所有记录`);
    return;
  }

  if (options.gpt) {
    const gptPath = path.join(runDir, 'gpt-return.md');
    if (fs.existsSync(gptPath)) {
      const content = fs.readFileSync(gptPath, 'utf-8');
      console.log(content);
      console.log('');
      console.log('---');
      console.log('📋 复制以上内容回网页端 ChatGPT 继续对话');
    } else {
      console.error('❌ gpt-return.md 不存在');
    }
    return;
  }

  if (options.json) {
    const resultPath = path.join(runDir, 'result.json');
    if (fs.existsSync(resultPath)) {
      const content = fs.readFileSync(resultPath, 'utf-8');
      console.log(content);
    } else {
      console.error('❌ result.json 不存在');
    }
    return;
  }

  // 默认模式：读取 report.md 摘要
  const reportPath = path.join(runDir, 'report.md');
  const taskPath = path.join(runDir, 'task.md');
  const resultPath = path.join(runDir, 'result.json');

  console.log(`📄 Run: ${runId}`);
  console.log(`   目录: ${runDir}`);
  console.log('');

  // 任务
  if (fs.existsSync(taskPath)) {
    const task = fs.readFileSync(taskPath, 'utf-8');
    console.log(`📋 任务`);
    console.log(task.slice(0, 300));
    console.log('');
  }

  // 结果摘要
  if (fs.existsSync(resultPath)) {
    try {
      const result = JSON.parse(fs.readFileSync(resultPath, 'utf-8'));
      console.log(`📊 结果摘要`);
      console.log(`   Status: ${result.status}`);
      console.log(`   Exit Code: ${result.exitCode}`);
      console.log(`   Duration: ${result.duration}ms`);
      if (result.errorMessage) {
        console.log(`   Error: ${result.errorMessage}`);
      }
      console.log('');
    } catch {
      // ignore parse error
    }
  }

  // 文件列表
  console.log('📁 运行目录文件:');
  const files = fs.readdirSync(runDir);
  for (const f of files) {
    const stat = fs.statSync(path.join(runDir, f));
    console.log(`   ${f} (${stat.size} bytes)`);
  }

  console.log('');
  console.log('💡 devship show --run <runId> --gpt 查看 GPT 回流格式');
}
