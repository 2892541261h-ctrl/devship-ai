# DevShip AI

> 🧠 网页端 GPT 大脑 + 🔗 本地 Agent 桥接器

ChatGPT 网页端作为"大脑"（规划、拆任务、决定调用哪个 Agent），DevShip AI 作为本地桥接器接收 GPT 生成的 JSON 命令包，然后调用本地安装的 Codex CLI 或 cc-haha 执行任务。

## DevShip AI 是什么

DevShip AI 是：
- ✅ 网页端 GPT 大脑 + 本地 Agent 桥接器
- ✅ Codex CLI 和 cc-haha 的本地调度器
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
  → DevShip 调用 Codex / cc-haha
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
| `devship compare --agents codex,cc-haha --task "..."` | 对比多个 Agent |
| `devship review --reviewer <name> --run <id>` | Agent 结果审查 |
| `devship serve` | 启动本地 Web 控制台 |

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
- **cc-haha** — 本地 Claude Code 替代品（https://github.com/NanmiCoder/cc-haha.git），通过 `.devship/agents.json` 作为 `custom` agent 接入
- **任意自定义 Agent** — 通过 `.devship/agents.json` 配置

DevShip 不写死官方 `claude` 命令，也不假设存在 `claude -p`。网页端 GPT 只能输出结构化 JSON 命令包，不能包含 `command` 或 `args` 字段；底层命令和参数只来自本地 `.devship/agents.json`。`devship agents` 会同时检查 agent 命令、cc-haha env file、cc-haha CLI 入口文件是否存在，缺失时会显示 `部分可用` 或 `未找到`，不会直接崩溃。

## 快速开始

```bash
# 1. 查看本地 Agent
devship agents

# 2. 编辑 .devship/agents.json 配置 cc-haha 路径
# 3. 生成 GPT 提示词，粘贴到 ChatGPT
devship brain-template

# 4. 生成示例命令包
devship command-example

# 5. 预览命令包
devship ingest --file examples/commands/read-only-review.json --dry-run

# 6. 确认执行
devship ingest --file examples/commands/read-only-review.json --yes

# 7. 启动 Web 控制台 (可选)
devship serve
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
