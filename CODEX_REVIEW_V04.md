## 审查结果

### 总体评分: 7.5/10

DevShip AI v0.4 的核心方向正确：Web GPT Brain 只生成结构化 JSON，本地 DevShip 负责解析、预览、用户确认、调用本机 Codex / cc-haha-kit，并生成 `runs/` 与 `gpt-return.md` 供网页端 GPT 继续决策。

本轮审查发现并修复了几个 v0.4 关键问题：Windows `bash` 误选到 `WindowsApps\bash.exe`、示例命令包仍指向旧 `cc-haha`、真实 `.devship/agents.json` 与 `runs/` 被 Git 跟踪、`runs/index.json` 非原子写入、`gpt-return.md` 脱敏不足、`kit-detect` 可能误把验证脚本当 launcher。

### 当前完成百分比

当前评估: **70%**。

理由：cc-haha-kit 真实端到端已成功，主链路可用；但还缺自动化测试、版本号统一、compare 实际执行验证、并发索引锁、发布前 CI。

### 是否建议提交 GitHub

建议可以提交当前修复，但必须把本次 `git rm --cached` 的删除项一起提交，确保真实 `.devship/agents.json` 和历史 `runs/` 从仓库中移除。提交后可以 push 到 GitHub；未提交前不要 push。

## 阻塞问题

- **发布阻塞**: 当前 Git 状态包含大量 `runs/` 和 `.devship/agents.json` 的 staged deletion，这是正确清理动作，但必须 commit 后才真正从仓库移除。
- **发布阻塞**: 缺少自动化测试，安全边界仍依赖人工烟测。

## 高风险问题

1. **已修复: Windows bash 解析不稳定**
   - 失败现象: `agent-test` 首次解析到 `C:\Users\28925\AppData\Local\Microsoft\WindowsApps\bash.exe`，返回 `REGDB_E_CLASSNOTREG`，exitCode=1。
   - 修复: Windows 下 `bash` 优先选择 Git Bash，避开 WindowsApps WSL stub。
   - 复测: `agent-test --agent cc-haha-kit` 成功，runId=`run-2026-05-25T13-56-38-3s9rul`。

2. **已修复: 真实 agents.json 和 runs 被 Git 跟踪**
   - 执行: `git rm --cached -r -- .devship/agents.json runs`
   - 本地文件未删除。
   - `.gitignore` 已补 `.devship/agents.json`、`.devship/agents.backup.*.json`、`runs/`。

3. **已修复: 示例命令包仍使用旧 agent `cc-haha`**
   - `examples/commands/read-only-review.json` 已更新为 `cc-haha-kit`。
   - `command-example` 和 `brain-template` 源码也已同步。

## 中风险问题

- `runs/index.json` 现在使用临时文件后 rename 的原子写，能避免半写损坏；但多个进程同时 append 仍可能产生 lost update，后续需要文件锁或重试合并。
- `compare` 已默认 `codex,cc-haha-kit`，dry-run 正常；本轮未跑实际 compare，避免真实 agent 执行额外任务。
- `kit-detect` 仍包含 `D:\AI\cc-haha` 作为本机 fallback 逻辑，这是当前需求指定的本地回退路径；公开文档和 example 不再包含真实本机 agent 配置。
- `package.json` 是 `0.1.0`，CLI version 是 `0.3.0`，与 v0.4 项目状态不一致。

## 低风险问题

- `agents` 表格列宽对中文和长 agent 名称不完美，但详细检测信息已补齐。
- `doctor` 对 broken 示例项目会刷新示例报告文件，这是命令本身的预期输出。
- `cc-haha-direct` 仍保留为 disabled legacy agent，符合兼容要求，但 README 应继续强调推荐 `cc-haha-kit`。

## 已修复问题

- `.gitignore`: 补齐 `.env.*`、`!.env.example`、`runs/`、`.devship-workspaces/`、`.devship/agents.json`、`.devship/agents.backup.*.json`、`*.log` 等发布安全项。
- `.devship/agents.example.json`: 新增安全示例配置，不包含真实 `D:\AI\...` 本机路径。
- `AgentConfigLoader`: 默认配置升级为 `cc-haha-direct` disabled + `cc-haha-kit`；`cc-haha-kit` 检测 bash、launcher、env；Windows bash 优先 Git Bash。
- `kitDetect`: 区分 kit 验证脚本和真正任务 launcher；不会把 `verify-external-identity.ps1` 当开发任务 launcher；找不到 kit 时优雅报错。
- `kitInit`: 覆盖/添加 agent 前备份现有 `.devship/agents.json`；新建配置时保留默认 codex 和 legacy agent。
- `runsIndex`: 写入 `runs/index.json` 改为临时文件 + rename；`gpt-return.md` 隐藏本地 workspace。
- `runCommand`: 增强 OpenAI / Anthropic / DeepSeek / OpenRouter / MiniMax 风格 key、Bearer token、JWT、常见 secret 字段脱敏。
- `commandExample` / `brainTemplate` / examples: 默认 agent 改为 `cc-haha-kit`。
- `README.md` / `docs/usage.md`: 主线改为 Web GPT Brain + Local Agent Bridge + Codex + cc-haha-kit。

## 未修复但建议后续处理的问题

- 为 `ingest`、`agent-test`、`kit-detect`、`runs/index.json`、`gpt-return.md` 增加自动化测试。
- 给 `runs/index.json` append 增加文件锁或 CAS 重试，避免并发 lost update。
- 统一 `package.json`、CLI `.version()` 和 README 的 v0.4 版本信息。
- `compare` 实际运行模式建议增加更明显的 read-only 提示和 codex unavailable fixture 测试。
- 考虑让 `kit-detect` 的 `D:\AI\cc-haha` fallback 可通过环境变量覆盖，并在输出中说明本机路径仅用于本地配置。

## kit-detect 评价

- 通过: kit 路径不存在时优雅报错。
- 通过: 能扫描到 `verify-external-identity.ps1`，并明确标为“仅用于验证身份配置，不作为开发任务 launcher”。
- 通过: 当 kit 无 launcher 时，合理回退到 `D:\AI\cc-haha\bin\claude-haha`。
- 通过: 输出推荐 command/args/cwdMode/agentRoot/envVar。
- 复测命令: `node dist/index.js kit-detect --path D:\AI\cc-haha-external-identity-kit`
- 结果: 推荐 `command: bash`，`args: ["D:\\AI\\cc-haha\\bin\\claude-haha","-p","{{task}}"]`。

## cc-haha-kit agent 配置评价

- 当前本地 `.devship/agents.json` 中 `cc-haha-kit` 使用 `bash` + `D:\AI\cc-haha\bin\claude-haha`，没有直接调用 `src/entrypoints/cli.tsx`。
- 旧 `cc-haha-direct` 已 disabled。
- GPT JSON 不能覆盖 command/args，`ingest` 会拒绝。
- 真实 `.devship/agents.json` 已从 Git 索引移除，并被 `.gitignore` 忽略。
- 已新增 `.devship/agents.example.json` 作为可提交示例。

## bash spawn 安全性评价

- `runCommand` 使用 `spawn(command, args, { shell:false })`，没有拼接 shell 字符串。
- `{{task}}` 作为独立参数传给 `claude-haha -p`，不进入 shell 拼接。
- Windows 下已修复 bash 路径选择，优先 Git Bash:
  - 成功使用: `C:\Users\28925\AppData\Local\hermes\git\bin\bash.exe`
  - 避免使用: `WindowsApps\bash.exe`
- `agents` 现在显示细分:
  - command found: bash
  - launcher found
  - env found
  - executable ready

## ingest 安全评价

- 默认只 dry-run preview。
- 只有 `--yes` 才执行。
- JSON 包含 `command` 或 `args` 会拒绝，退出码非 0。
- agent 必须存在于本地 `.devship/agents.json`。
- mutate/high risk 会显示风险提示。
- 恶意 JSON 测试结果: 拒绝执行，`EXIT_CODE=1`。

## compare 评价

- CLI 默认值是 `codex,cc-haha-kit`。
- dry-run 输出说明每个 agent 会在独立副本工作区执行。
- 代码路径会跳过 `node_modules`、`dist`、`.git`、`runs`、`.devship-workspaces`，避免两个 agent 同时修改原目录。
- 如果 agent 不可用，`AgentRegistry` 会返回 `agent_unavailable` / `agent_not_found`，compare report 会记录 status、exitCode、error。
- 本轮执行: `node dist/index.js compare --path D:\github项目\devship-ai --task "只读取项目结构并总结，不要修改文件" --timeout 120 --dry-run`，通过。

## runs/index.json 评价

- 已确认 `runs/index.json` 会追加运行记录。
- 已修复为原子写: 先写 `index.json.<pid>.<timestamp>.tmp`，再 `rename`。
- 最新 run 记录已追加:
  - runId: `run-2026-05-25T13-56-38-3s9rul`
  - status: `success`
  - gptReturnPath: `runs/run-2026-05-25T13-56-38-3s9rul/gpt-return.md`
- 剩余风险: 并发 append 仍可能 lost update，列为中风险。

## gpt-return.md 脱敏评价

- `gpt-return.md` 适合复制回网页端 GPT。
- 本地 workspace 已显示为 `(local workspace redacted)`。
- stdout/stderr 已截断摘要。
- 已增强脱敏规则:
  - OpenAI `sk-...`
  - Anthropic `sk-ant-...`
  - OpenRouter `sk-or-v1-...`
  - Bearer token
  - JWT
  - 常见 `api_key` / `token` / `secret` / `password` / provider API key 字段
- 本轮最新 `gpt-return.md` 未发现 API key、`.env` 内容或本地绝对 workspace 路径泄露。

## GitHub 发布前安全评价

- `.gitignore` 已包含要求项。
- `.devship/agents.example.json` 已提供。
- `.devship/agents.json` 已从索引移除并被忽略。
- `runs/` 已从索引移除并被忽略。
- `git ls-files .devship/agents.json runs` 结果为空。
- `git ls-files | findstr /i ".env agents.json runs stdout stderr gpt-return .log"` 不再显示真实 `.devship/agents.json` 或 `runs/` 文件。
- 公开文档不再包含真实 `D:\AI\cc-haha` 使用路径；源码保留 `D:\AI\cc-haha` fallback 是本轮需求指定行为。

## 下一阶段建议

1. 立即 commit 本轮安全修复和 `git rm --cached` 删除项。
2. 增加最小测试套件，先覆盖 ingest 恶意 JSON、bash path 选择、kit-detect launcher 判断、gpt-return 脱敏。
3. 做一次实际 compare，并记录 codex unavailable 的 fixture 行为。
4. 统一版本号到 v0.4。
5. 发布前执行 `git ls-files` 安全检查，确认没有 `.env`、真实 agents、runs、gpt-return、log 文件。

## 实际运行命令摘要

- `npm.cmd install`: 通过，0 vulnerabilities。
- `npm.cmd run build`: 通过。
- `npm.cmd run typecheck`: 通过。
- `node dist/index.js agents`: 通过，cc-haha-kit 显示 ready，细分 bash/launcher/env。
- `node dist/index.js kit-detect --path D:\AI\cc-haha-external-identity-kit`: 通过。
- `node dist/index.js agent-test --agent cc-haha-kit --path D:\github项目\devship-ai --timeout 120`: 首次失败后修复 bash 选择；复测成功。
- `node dist/index.js runs`: 通过。
- `node dist/index.js show --run run-2026-05-25T13-56-38-3s9rul --gpt`: 通过。
- `node dist/index.js compare --path D:\github项目\devship-ai --task "只读取项目结构并总结，不要修改文件" --timeout 120 --dry-run`: 通过。
- `node dist/index.js ingest --file examples\commands\read-only-review.json --dry-run`: 修复示例 agent 后通过。
- 恶意 JSON ingest: 拒绝，退出码 1。
- mutate/high risk dry-run: 显示风险提示。
- 旧功能烟测: `idea/spec/codex-plan/polish/launch-check` 在隔离目录通过；`doctor --path examples/broken-node-project` 通过运行，broken 示例健康评分 5/100。

## 修改文件摘要

- `.gitignore`
- `.devship/agents.example.json`
- `README.md`
- `docs/usage.md`
- `GPT_BRAIN_PROMPT.md`
- `examples/commands/*.json`
- `src/agents/AgentConfigLoader.ts`
- `src/agents/AgentRegistry.ts`
- `src/commands/agentTest.ts`
- `src/commands/agents.ts`
- `src/commands/brainTemplate.ts`
- `src/commands/commandExample.ts`
- `src/commands/compare.ts`
- `src/commands/ingest.ts`
- `src/commands/kitDetect.ts`
- `src/commands/kitInit.ts`
- `src/commands/serve.ts`
- `src/runner/runCommand.ts`
- `src/runner/runsIndex.ts`
- Git 索引移除: `.devship/agents.json`、`runs/`

## 是否可以 git commit / push

- **可以 git commit**: 可以，且建议提交。
- **可以 push 到 GitHub**: commit 后可以 push；未 commit 前不要 push。
- commit 前建议再次确认:
  - `git ls-files .devship/agents.json runs` 输出为空。
  - `.devship/agents.example.json` 被 add。
  - `runs/` 和真实 `.devship/agents.json` 只保留在本地。
