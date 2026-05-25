# DevShip AI 使用指南 v0.3

## GPT 反馈循环工作流（核心）

这是 DevShip AI v0.3 的核心使用流程：

```
   ┌──────────────────────────────────────────────┐
   │          网页端 ChatGPT (GPT Brain)           │
   │  规划任务 → 拆解步骤 → 决定调用哪个 Agent     │
   │  输出: 结构化 JSON 命令包                      │
   └──────────────┬───────────────────────────────┘
                  │ JSON 命令包
                  ▼
   ┌──────────────────────────────────────────────┐
   │            DevShip AI (本地桥接器)             │
   │  解析 → 校验 → 预览 → 用户确认 → 执行         │
   │  调用: Codex CLI / cc-haha-kit / 自定义 Agent │
   └──────────────┬───────────────────────────────┘
                  │ gpt-return.md
                  ▼
   ┌──────────────────────────────────────────────┐
   │          网页端 ChatGPT (GPT Brain)           │
   │  读取结果 → 分析 → 决定下一步                  │
   └──────────────────────────────────────────────┘
```

## 步骤详解

### 步骤 1: 生成 GPT 大脑提示词

```bash
devship brain-template
```

打开生成的 `GPT_BRAIN_PROMPT.md`，复制全部内容粘贴到网页端 ChatGPT 的系统提示/沟通上下文。

### 步骤 2: 网页端 ChatGPT 生成 JSON 命令包

向 ChatGPT 描述你的需求。ChatGPT 会返回结构化 JSON 命令包。

复制 JSON 保存到本地文件（例如 `command.json`）。

### 步骤 3: 预览命令包

```bash
devship ingest --file command.json --dry-run
```

DevShip 会：
- 校验 JSON 格式
- 校验 schemaVersion
- 校验 intent
- 校验 agent 是否可用
- 显示执行计划
- **不会实际执行**

### 步骤 4: 确认执行

```bash
devship ingest --file command.json --yes
```

DevShip 会：
- 调用指定的本地 Agent
- 捕获 stdout、stderr、exitCode
- 保存到 `runs/<runId>/` 目录
- 生成 `report.md`、`result.json`、`gpt-return.md`
- 更新 `runs/index.json`

### 步骤 5: 查看运行记录

```bash
devship runs
devship runs --limit 10
devship runs --json
```

### 步骤 6: 复制结果回 ChatGPT

```bash
devship show --run <runId> --gpt
```

将输出的 `gpt-return.md` 内容复制粘贴回网页端 ChatGPT，ChatGPT 会根据结果决定下一步。

### 步骤 7: 重复循环

ChatGPT 分析结果 → 生成新的命令包 → DevShip 执行 → 返回结果 → ChatGPT 下一步。

## 其他命令

### Agent 管理

```bash
# 查看 Agent 状态
devship agents

# cc-haha-kit 配置
devship kit-detect --path "<path-to-cc-haha-external-identity-kit>"
devship kit-init --path "<path-to-cc-haha-external-identity-kit>" --agent-name cc-haha-kit

# Agent 连通性测试
devship agent-test --agent cc-haha-kit --path . --timeout 120
```

### 直接调用 Agent

```bash
# 运行一个任务
devship run --agent cc-haha-kit --task "审查 src/index.ts" --path .

# 对比两个 Agent
devship compare --agents codex,cc-haha-kit --task "审查 README.md"

# Agent 审查 Agent
devship review --reviewer cc-haha-kit --run <runId>
```

### Web 控制台

```bash
devship serve
# 访问 http://127.0.0.1:17361
```

### 辅助命令

```bash
devship idea           # 生成 IDEA.md
devship spec           # 生成开发文档
devship codex-plan     # 生成 Codex 提示词
devship doctor         # 项目健康检查
devship polish         # GitHub 开源包装
devship launch-check   # 发布前检查
```

## 配置

编辑 `.devship/agents.json` 配置本地 Agent 的命令和参数。
