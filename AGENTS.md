# AGENTS.md — Codex 审查指南（v2 更新）

本文档用于指导 Codex CLI 对 DevShip AI v0.2 项目进行代码审查。

## 项目概述

DevShip AI v0.2: 网页端 GPT 大脑 + 本地 Agent 桥接器 + 辅助工具链。

ChatGPT 网页端生成 JSON 命令包 → DevShip 本地解析校验 → 调用 Codex/cc-haha → 保存报告。

## 新增功能审查重点

### 1. Agent 配置系统 (.devship/agents.json)
- 默认配置是否正确生成
- Agent 配置是否可扩展
- 路径不存在时是否正确报告 "not found"
- 不会因配置问题而崩溃

### 2. Agent 桥接安全性
- `ingest` 命令是否拒绝包含 `command` 字段的 JSON
- `ingest` 命令是否拒绝包含 `args` 字段的 JSON
- 底层命令和参数是否只来自本地 agents.json
- `run` 命令是否正确使用 spawn

### 3. 命令执行可靠性
- `run` 是否正确使用 child_process.spawn
- 是否避免使用 shell: true 拼接命令
- cwd 是否正确设置为目标 workspace
- timeout 机制是否有效
- stdout/stderr 捕获是否可靠

### 4. CustomAgent 行为
- cc-haha 是否被正确配置为 custom agent
- 没有硬编码 official claude 路径
- supportsNonInteractive=false 时生成 task-for-agent.md
- cc-haha-desktop 提示用户手动操作而非尝试自动化

### 5. Web 控制台安全性
- serve 是否只监听 127.0.0.1
- 是否不做公网 tunnel
- 是否每个操作都需用户确认
- HTML 页面是否无外部 CDN

### 6. 旧功能保留
- idea, spec, codex-plan, doctor, polish, launch-check 是否仍然可运行
- 旧功能升级后无回归

## 审查输出格式

```
## 审查结果

### 总体评分: X/10

### 关键问题
1. [问题描述] - [严重程度: 高/中/低] - [建议修复]

### 通过项
- ...

### 改进建议
- ...
```
