# DevShip AI

> 🧠 网页端 GPT 大脑 + 🔗 本地 Agent 桥接器

ChatGPT 网页端作为"大脑"（规划、拆任务、决定调用哪个 Agent），DevShip AI 作为本地桥接器接收 GPT 生成的 JSON 命令包，然后调用本地安装的 Codex CLI 或 cc-haha-kit 执行任务。

## DevShip AI 是什么

DevShip AI 是：
- ✅ 网页端 GPT 大脑 + 本地 Agent 桥接器
- ✅ Codex CLI 和 cc-haha-kit 的本地调度器
- ✅ JSON 命令包解析与安全校验器
- ✅ 本地项目健康检查工具

DevShip AI 不是：
- ❌ OpenAI API 客户端
- ❌ Anthropic API 客户端
- ❌ 普通项目生成器
- ❌ 鼠标键盘自动化工具

## 核心流程

```
ChatGPT 网页端生成 JSON 命令包
  → 用户复制到 DevShip
  → DevShip 本地解析校验
  → 用户确认
  → DevShip 调用 Codex / cc-haha-kit
  → 保存日志和报告
  → 用户把报告贴回 ChatGPT
  → ChatGPT 决定下一步
```

## 安装

```bash
npm install -g devship-ai
# 或本地开发
git clone <repo> && cd devship-ai && npm install && npm run build
```

## 核心命令（新）

| 命令 | 功能 |
|------|------|
| `devship agents` | 列出本地 Agent 状态 |
| `devship brain-template` | 生成 GPT 大脑提示词模板 |
| `devship command-example` | 生成示例 JSON 命令包 |
| `devship ingest --file <json> --dry-run` | 解析并预览 GPT 命令包 |
| `devship ingest --file <json> --yes` | 执行 GPT 命令包 |
| `devship run --agent <name> --task "..."` | 直接调用 Agent 执行任务 |
| `devship compare --agents codex,cc-haha-kit --task "..."` | 对比多个 Agent |
| `devship review --reviewer <name> --run <id>` | Agent 结果审查 |
| `devship serve` | 启动本地 Web 控制台 |
| `devship cc-haha-env --path <path>` | 检查 cc-haha .env 状态 |
| `devship kit-detect --path <path>` | 分析 kit 项目，输出推荐 Agent 配置 |
| `devship kit-init --path <path>` | 自动配置 cc-haha-kit agent |
| `devship agent-test --agent <name>` | Agent 最小只读连通性测试 |
| `devship runs` | 列出运行记录历史 |
| `devship show --run <id> --gpt` | 查看运行详情（可复制回 GPT） |

## 辅助命令（保留）

| 命令 | 功能 |
|------|------|
| `devship idea` | 项目想法蓝图 |
| `devship spec` | 开发文档生成 |
| `devship codex-plan` | Codex 提示词生成 |
| `devship doctor` | 项目健康检查 |
| `devship polish` | GitHub 开源包装 |
| `devship launch-check` | 发布前检查 |

## 支持的本地 Agent

- **Codex CLI** — OpenAI Codex，用于代码生成和审查
- **cc-haha-kit**（推荐）— 通过 cc-haha-external-identity-kit → cc-haha 的标准入口 `bin/claude-haha`
- **cc-haha-direct**（旧版，已禁用）— 直接调用 cli.tsx，可能因 MACRO/preload 问题失败
- **任意自定义 Agent** — 通过 `.devship/agents.json` 配置

## cc-haha 推荐接入方式

```
网页端 GPT → DevShip AI → cc-haha-external-identity-kit → cc-haha
```

推荐使用 kit 接入而非直接调用 cc-haha 源码入口，因为：
- `bin/claude-haha` 是 cc-haha 官方启动脚本，负责设置 CALLER_DIR、加载 .env
- kit 已包含 external identity prompt 补丁，确保身份配置生效
- 直接调用 cli.tsx 可能绕过 preload/宏注入，导致 `MACRO is not defined`

DevShip 不写死官方 `claude` 命令，也不假设存在 `claude -p`。网页端 GPT 只能输出结构化 JSON 命令包，不能包含 `command` 或 `args` 字段；底层命令和参数只来自本地 `.devship/agents.json`。`devship agents` 会同时检查 agent 命令、cc-haha env file、cc-haha CLI 入口文件是否存在，缺失时会显示 `部分可用` 或 `未找到`，不会直接崩溃。

## 快速开始

```bash
# 1. 查看本地 Agent
devship agents

# 2. 配置 cc-haha 通过 kit 接入
devship kit-detect --path "<path-to-cc-haha-external-identity-kit>"
devship kit-init --path "<path-to-cc-haha-external-identity-kit>" --agent-name cc-haha-kit

# 3. Agent 连通性测试
devship agent-test --agent cc-haha-kit --path .

# 4. 生成 GPT 提示词，粘贴到 ChatGPT
devship brain-template

# 5. ChatGPT 生成 JSON 命令包 → 预览
devship ingest --file examples/commands/read-only-review.json --dry-run

# 6. 确认执行
devship ingest --file examples/commands/read-only-review.json --yes

# 7. 查看运行记录
devship runs

# 8. 复制回 ChatGPT
devship show --run <runId> --gpt

# 9. 启动 Web 控制台 (可选)
devship serve
```

## GPT 反馈循环工作流

```
1. 网页端 ChatGPT 生成 JSON 命令包
2. 用户复制到本地，保存为 .json 文件
3. devship ingest --file command.json --dry-run  (预览)
4. devship ingest --file command.json --yes       (执行)
5. devship runs                                    (查看记录)
6. devship show --run <runId> --gpt               (获取 GPT 格式结果)
7. 复制 gpt-return.md 内容粘贴回网页端 ChatGPT
8. ChatGPT 根据结果决定下一步 → 重复步骤 1
```

## 开发

```bash
npm install
npm run build
npm run typecheck
node dist/index.js --help
```

## 技术栈

- TypeScript 5.x + Node.js
- Commander.js (CLI)
- child_process.spawn (Agent 调用)
- 本地 HTTP Server (Web 控制台)

## License

MIT
