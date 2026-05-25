// ============================================================
// DevShip AI - Review Command
// ============================================================

import * as path from 'path';
import { AgentRegistry } from '../agents/AgentRegistry';

interface ReviewOptions {
  reviewer: string;
  run: string;
  path: string;
  dryRun?: boolean;
}

export async function reviewCommand(options: ReviewOptions): Promise<void> {
  const workspace = path.resolve(options.path || process.cwd());
  const reviewerName = options.reviewer;
  const targetRunId = options.run;
  const dryRun = options.dryRun || false;

  console.log(`🔍 DevShip AI - Agent 审查`);
  console.log(`   审查者: ${reviewerName}`);
  console.log(`   目标 Run: ${targetRunId}`);
  console.log(`   工作区: ${workspace}`);
  if (dryRun) console.log(`   Mode: DRY RUN`);
  console.log('');

  const registry = new AgentRegistry(workspace);

  if (dryRun) {
    console.log(`🔍 DRY RUN — 审查计划:`);
    console.log(`   1. 读取 runs/${targetRunId}/ 目录`);
    console.log(`   2. 构建审查 prompt`);
    console.log(`   3. 调用 ${reviewerName} 执行审查`);
    console.log(`   使用 --dry-run=false 实际执行`);
    return;
  }

  const result = await registry.runReview(reviewerName, targetRunId, {
    dryRun,
  });

  console.log(`📊 审查结果:`);
  console.log(`   Run ID: ${result.runId}`);
  console.log(`   Status: ${result.status}`);
  console.log(`   Exit Code: ${result.exitCode}`);
  console.log(`   Duration: ${result.duration}ms`);

  if (result.errorMessage) {
    console.log(`   Error: ${result.errorMessage}`);
  }

  if (result.stdout && result.stdout.length > 0) {
    console.log('');
    console.log(`   审查输出 (前 1000 字符):`);
    console.log(`   ${result.stdout.slice(0, 1000)}`);
  }
}
