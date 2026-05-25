## 审查结果

### 总体评分: 6.5/10

DevShip AI 的主线定位已经清楚：Web GPT Brain 只生成结构化 JSON，本地 DevShip 解析校验后调用本机 Codex CLI / cc-haha，并把结果保存到 `runs/`。本轮审查前项目约 20% 完成；完成小范围安全修复后，当前评估约 35%。

项目可以作为“安全审查修复快照”提交 GitHub，但不建议标记为可发布版本。核心桥接链路已有雏形，仍缺少系统化测试、真实 cc-haha 路径配置和 compare/review 的完整端到端验证。

### 关键问题

1. cc-haha 仍未真正配置到可执行源码路径 - 严重程度: 高 - 当前 `bun` 在 PATH 中，但 `.devship/cc-haha/.env` 和 `.devship/cc-haha/src/entrypoints/cli.tsx` 不存在；已修复为 `部分可用`，后续需配置真实 cc-haha 路径或设置 `DEVSHIP_CC_HAHA_DIR` / `DEVSHIP_CC_HAHA_ENV_FILE` / `DEVSHIP_CC_HAHA_CLI_PATH`。
2. compare/review 尚未完成真实端到端验证 - 严重程度: 中 - `compare --dry-run` 和 `review --dry-run` 可运行，实际执行会受本机 agent 可用性影响；后续需要在 Codex/cc-haha 都可用时做真实运行测试。
3. 自动化测试缺失 - 严重程度: 中 - 安全拒绝、shell=false、serve preview/confirm 等关键行为目前靠手工烟测；建议下一阶段补 CLI 集成测试。

### 通过项

- `.devship/agents.json` 已存在并包含 `codex`、`cc-haha`、`cc-haha-desktop`。
- `cc-haha` 类型为 `custom`，没有写死官方 `claude` 命令，也没有假设 `claude -p`。
- `ingest` 会拒绝包含 `command` 或 `args` 字段的 JSON 命令包。
- `run` 的 agent 执行路径已改为 `child_process.spawn(command, args, { shell: false })`，不再拼接 shell 字符串执行。
- `serve` 监听 `127.0.0.1`，未发现 `0.0.0.0`、ngrok 或公网 tunnel。
- 未发现 PyAutoGUI、AutoHotkey、OCR、鼠标键盘模拟逻辑。
- `cc-haha-desktop` 标记为非交互不可自动执行，走 `manual_required` / task file 路径。

### 改进建议

- 为 `ingest` 增加恶意 JSON fixture 测试，覆盖 `command`、`args`、未知 schema、未知 intent、未知 agent。
- 为 `runCommand` 增加单元测试，断言 `shell: false`、timeout、stdout/stderr/exitCode/duration 字段。
- 为 `serve` 增加 API 测试，断言默认只 preview，只有 `{ confirm: true, package }` 才执行。
- 为 `compare` 增加实际 agent 不可用时的报告测试。

## 1. 总体结论

当前项目方向正确，安全边界比审查前更清晰：网页 GPT 无法覆盖本地 command/args；本地 agent 配置成为唯一命令来源；真实执行前可以发现 cc-haha 参数路径缺失。仍不适合发布给普通用户，适合继续在本机开发分支推进。

cc-haha 上游 README 显示其源码 CLI 使用 Bun 和 `.env` 运行，且项目现在偏桌面工作台方向；DevShip 因此不应按官方 Claude Code CLI 假设接入，应继续保持 custom agent 配置模式。参考: https://github.com/NanmiCoder/cc-haha/blob/main/README.en.md

## 2. 当前完成百分比

当前评估: 35%。

原因: 旧功能可运行，新桥接命令已成型，关键安全问题已修复；但缺少自动化测试、真实 cc-haha 配置、完整 compare/review 执行闭环和发布级文档。

## 3. 是否建议提交 GitHub

建议可以提交为普通开发 commit，标题类似:

`harden local agent bridge and add Codex review report`

不建议发布 release，不建议对外宣称 v0.2 完成。

## 4. 阻塞问题

- cc-haha 源码目录/env 文件未配置，当前只能显示 `部分可用`，不能真实执行 cc-haha。
- 没有测试套件，无法防止后续改动破坏安全约束。
- 本目录不是 git 仓库，无法在本地直接确认 git diff 或 commit 状态。

## 5. 高风险问题

- 已修复: agent 执行此前通过 `shell: true` 拼接命令字符串，存在命令注入风险。
- 已修复: `agents` 只检测 `bun`，没有检测 cc-haha env file 和 CLI 入口文件，导致误报就绪。
- 已修复: Web 控制台 `/api/ingest` 此前 POST 后直接执行，现在默认 preview，确认后才执行。

## 6. 中风险问题

- `compare_agents` 在 `ingest` 中仍提示使用 `devship compare`，没有直接执行 compare intent。
- `doctor` 等旧辅助功能仍使用命令字符串执行项目脚本；它不属于 GPT agent 桥接路径，但后续可单独收紧。
- 敏感信息脱敏是基础规则，无法覆盖所有可能的 secret 形态。

## 7. 低风险问题

- CLI 表格列宽对中文/emoji 不够精确，输出可读但不完美。
- `package.json` 仍是 `0.1.0`，CLI version 是 `0.2.0`，后续应统一版本。
- README 已补主线和安全说明，但仍需要更完整的 cc-haha 配置示例。

## 8. 已修复问题

- `src/runner/runCommand.ts`: agent 执行改为 `spawn(command, args, shell:false)`，移除 shell 拼接。
- `src/agents/AgentConfigLoader.ts`: `agents` 可用性检测改为无 shell 的 `where.exe` / `which`，并验证 `--env-file` 和本地入口文件路径。
- `src/agents/AgentRegistry.ts`: 真实运行前检测 agent 可用性；不可用时写出结构化 `result.json` 和 `report.md`，不崩溃。
- `src/agents/CodexAgent.ts` / `src/agents/CustomAgent.ts`: 使用解析后的 command 与数组 args 执行，并写结构化结果。
- `src/commands/ingest.ts`: `command` / `args` 字段存在即拒绝，拒绝时设置非零退出码；补 compareAgents 校验和 mutate/high-risk 提示。
- `src/commands/serve.ts`: API 默认只 preview；只有 `{ confirm: true, package }` 才执行；继续拒绝 command/args。
- `README.md`: 明确主线、cc-haha custom agent、不得硬编码官方 Claude Code。

## 9. 未修复但建议后续处理的问题

- 增加 `tests/`，至少覆盖 ingest 安全、runCommand、serve API、agent availability。
- 增加 `.devship/agents.example.json`，展示 Windows 下 cc-haha 真实源码路径配置。
- 让 `ingest compare_agents` 调用 compare 实现，或在 schema 中明确该 intent 当前只预览。
- 给 `run` 增加 `--mode read_only|review|mutate` 并把 mode 写入 run report。
- 为 `runs/` 输出增加更系统的 secret scrubber 和最大日志尺寸策略。

## 10. 安全性评价

安全性从“有明显注入面”提升到“本地配置驱动 + 默认预览 + 无 shell agent 执行”。GPT JSON 不能传任意 shell command，底层命令/参数只来自 `.devship/agents.json`。当前主要剩余风险是 agent 自身能力很强，`mutate` 任务仍需要用户审慎确认。

## 11. agents.json 配置系统评价

- 默认结构覆盖 `codex`、`cc-haha`、`cc-haha-desktop`。
- `cc-haha` 是 `custom` agent，不是官方 claude agent。
- 支持 `{{task}}`、`{{taskFile}}`、`{{workspace}}`、`{{envFile}}`、`{{ccHahaCliPath}}`、`{{ccHahaDir}}` 占位符。
- 当前本机状态: `codex` 就绪，`cc-haha` 部分可用，`cc-haha-desktop` 未找到。

## 12. ingest 命令安全评价

- 拒绝未知 schemaVersion。
- 拒绝未知 intent。
- 拒绝本地 agents.json 中不存在或禁用的 agent。
- 默认只 dry-run，只有 `--yes` 执行。
- 恶意 JSON 测试包含 `command: powershell` 和 `args: Remove-Item ...`，结果为拒绝执行，退出码为 1。

## 13. run/compare/review 命令评价

- `run` 使用数组 args 和 `spawn`，不使用 `shell:true`。
- `run` 会保存 stdout/stderr/exitCode/duration/timedOut/status。
- command 路径或参数文件缺失时返回 `agent_unavailable`，并写入 report/result。
- `compare --dry-run` 默认比较 `codex` 和 `cc-haha`，说明会使用独立副本工作区。
- `review --dry-run` 能构建审查计划。
- compare/review 仍需真实 agent 可用后的端到端测试。

## 14. serve 安全评价

- 只监听 `127.0.0.1`。
- 未发现公网 tunnel、ngrok、`0.0.0.0`。
- HTML 无外部 CDN。
- 粘贴 JSON 后 API 默认返回 preview。
- 只有页面确认后才发送 `{ confirm: true, package }` 执行。
- Web API 同样拒绝 command/args。

## 15. 下一阶段建议

1. 配置真实 cc-haha 源码路径和 env 文件，确认 `devship agents` 从 `部分可用` 变为 `就绪`。
2. 增加 CLI/API 测试，先覆盖安全拒绝和不可用 agent 报告。
3. 在 Codex 和 cc-haha 都可用时，执行一次真实 read-only run、compare、review。
4. 明确 v0.2 schema 文档，把支持和暂不支持的 intent 写清楚。
5. 再考虑 GitHub 发布前，把版本号、README、示例配置、CI 全部补齐。

## 验证命令摘要

- `npm.cmd install`: 通过，0 vulnerabilities。
- `npm.cmd run build`: 通过。
- `npm.cmd run typecheck`: 通过。
- `node dist/index.js --help`: 通过。
- `node dist/index.js agents`: 通过，cc-haha 显示 `部分可用`。
- `node dist/index.js brain-template`: 通过，生成 `GPT_BRAIN_PROMPT.md`。
- `node dist/index.js command-example`: 通过，生成 examples/commands。
- `node dist/index.js ingest --file examples/commands/read-only-review.json --dry-run`: 通过。
- `node dist/index.js run --agent cc-haha --path . --task "只读取项目结构并总结，不要修改文件" --dry-run`: 通过，参数路径已解析。
- `node dist/index.js run --agent codex --path . --task "只读取项目结构并总结，不要修改文件" --dry-run`: 通过。
- `node dist/index.js doctor --path examples/broken-node-project`: 命令运行通过，示例项目健康评分 5/100，失败项符合 broken 示例预期。
- 恶意 JSON `command/args`: 拒绝执行，退出码 1。
- `serve` smoke test: 只监听 `127.0.0.1:17362`，默认 preview，恶意 JSON 返回 400，测试后已停止临时服务。
- 旧功能 `idea/spec/codex-plan/polish/launch-check`: 在 `.devship-smoke-old` 隔离目录中均通过，临时目录已清理。
