// ============================================================
// DevShip AI - Runs List Command
// ============================================================

import * as path from 'path';
import { loadRunsIndex } from '../runner/runsIndex';

interface RunsOptions {
  path: string;
  limit?: string;
  json?: boolean;
}

export async function runsCommand(options: RunsOptions): Promise<void> {
  const workspace = path.resolve(options.path || process.cwd());
  const limit = parseInt(options.limit || '20', 10);

  const entries = loadRunsIndex(workspace);
  const recent = entries.slice(-limit).reverse();

  if (options.json) {
    console.log(JSON.stringify(recent, null, 2));
    return;
  }

  console.log(`📊 DevShip AI - 运行记录`);
  console.log(`   总数: ${entries.length}, 显示最近 ${Math.min(recent.length, limit)} 条`);
  console.log('');

  if (recent.length === 0) {
    console.log('   暂无运行记录');
    return;
  }

  console.log('┌──────────────────────────────────────────────────────────────────────────┐');
  console.log('│ Run ID                            │ Type    │ Agent    │ Status          │');
  console.log('├──────────────────────────────────────────────────────────────────────────┤');

  for (const entry of recent) {
    const id = entry.runId.padEnd(32);
    const type = entry.type.padEnd(7);
    const agent = entry.agent.padEnd(8);
    const status = entry.status.padEnd(15);
    console.log(`│ ${id} │ ${type} │ ${agent} │ ${status} │`);
  }

  console.log('└──────────────────────────────────────────────────────────────────────────┘');
  console.log('');
  console.log('💡 使用 devship show --run <runId> 查看详情');
  console.log('   devship show --run <runId> --gpt 查看 GPT 回流格式');
}
