// ============================================================
// DevShip AI - Spec Templates (SPEC, PRD, ARCHITECTURE, ROADMAP, TASKS)
// ============================================================

export function generateSpec(): string {
  return `# DevShip AI - 技术规格说明书 (SPEC)

## 1. 项目概述
DevShip AI 是一个 CLI 工具，帮开发者从"想法"到"可交付 GitHub 项目"。

## 2. 系统架构

\`\`\`
用户 → CLI (devship) → 命令路由
                         ├── idea      → IDEA.md
                         ├── spec      → SPEC.md / PRD.md / ARCHITECTURE.md
                         ├── codex-plan → codex-prompts/
                         ├── doctor    → doctor-report.md / doctor-report.html
                         ├── polish    → GitHub 规范化文件
                         └── launch-check → 发布材料
\`\`\`

## 3. 技术选型
- **运行时**: Node.js >= 18
- **语言**: TypeScript 5.x
- **CLI 框架**: Commander.js 12.x
- **构建**: tsc
- **包管理**: npm

## 4. 数据流
1. 用户输入 CLI 命令
2. Commander.js 解析参数，路由到对应命令处理函数
3. 命令函数调用 generator / scanner / runner 模块
4. 结果输出到文件系统

## 5. 模块职责
| 模块 | 职责 |
|------|------|
| cli.ts | 命令注册与参数解析 |
| commands/ | 各命令的业务逻辑 |
| generators/ | 内容生成器 |
| scanner/ | 项目扫描与检测 |
| runner/ | 命令执行（子进程） |
| analyzers/ | 日志分析与诊断 |
| report/ | 报告生成（Markdown + HTML） |
| templates/ | 静态模板 |
`;
}

export function generatePRD(): string {
  return `# DevShip AI - 产品需求文档 (PRD)

## 产品目标
让 AI 生成的项目在 5 分钟内达到"可交付 GitHub 项目"的标准。

## 核心指标
- CLI 安装后首次生成文档 < 1 秒
- doctor 扫描 < 30 秒
- 文件生成准确率 100%（不误删、不覆盖）

## 功能需求 (Phase 1)

### F1: idea - 项目想法蓝图
- 输入：无
- 输出：IDEA.md
- 优先级：P0

### F2: spec - 开发文档生成
- 输入：IDEA.md
- 输出：SPEC.md, PRD.md, ARCHITECTURE.md, ROADMAP.md, TASKS.md
- 优先级：P0

### F3: codex-plan - Codex 提示词
- 输入：TASKS.md
- 输出：codex-prompts/ 目录
- 优先级：P1

### F4: doctor - 项目健康检查
- 输入：项目路径
- 输出：doctor-report.md, doctor-report.html
- 优先级：P0

### F5: polish - GitHub 开源包装
- 输入：项目路径
- 输出：README, LICENSE, CONTRIBUTING, CHANGELOG 等
- 优先级：P1

### F6: launch-check - 发布前检查
- 输入：无
- 输出：LAUNCH_CHECKLIST.md, RELEASE_NOTES.md 等
- 优先级：P1

## 非功能需求
- 纯本地运行，不连网
- Windows/macOS/Linux 兼容
- 所有生成文件 UTF-8 编码
- HTML 报告不依赖外部 CDN
`;
}

export function generateArchitecture(): string {
  return `# DevShip AI - 架构设计文档 (ARCHITECTURE)

## 分层架构

\`\`\`
┌─────────────────────────────────────┐
│           CLI Layer (cli.ts)        │
│         Commander.js 路由           │
├─────────────────────────────────────┤
│        Command Layer (commands/)    │
│   idea | spec | doctor | polish     │
│   codex-plan | launch-check         │
├─────────────────────────────────────┤
│          Domain Layer               │
│  ┌───────────┐  ┌────────────────┐  │
│  │ Generators│  │   Scanner      │  │
│  ├───────────┤  ├────────────────┤  │
│  │ - MD Gen  │  │ - detectProject│  │
│  │ - Codex   │  │ - detectPM     │  │
│  │ - README  │  │ - detectScripts│  │
│  │ - Launch  │  │ - envScanner   │  │
│  └───────────┘  │ - readmeScanner│  │
│                  └────────────────┘  │
│  ┌───────────┐  ┌────────────────┐  │
│  │  Runner   │  │   Analyzers    │  │
│  │ runCmd()  │  │ analyzeLogs()  │  │
│  └───────────┘  └────────────────┘  │
│  ┌────────────────────────────────┐  │
│  │          Report                │  │
│  │  markdownReport / htmlReport   │  │
│  └────────────────────────────────┘  │
├─────────────────────────────────────┤
│        Template Layer               │
│    idea | spec | readme | license   │
│         githubActions               │
├─────────────────────────────────────┤
│        Infrastructure               │
│     Node.js fs / path / child_process│
└─────────────────────────────────────┘
\`\`\`

## 设计原则
1. **单一职责**：每个模块只做一件事
2. **零外部依赖（运行时）**：仅依赖 Commander.js
3. **文件安全**：写入前检查文件存在性
4. **跨平台**：使用 path.join，避免硬编码路径分隔符
`;
}

export function generateRoadmap(): string {
  return `# DevShip AI - 路线图 (ROADMAP)

## Phase 1: MVP (当前) - 完成度 15%
- [x] CLI 框架搭建
- [x] idea 命令
- [x] spec 命令
- [x] codex-plan 命令
- [x] doctor 命令
- [x] polish 命令
- [x] launch-check 命令

## Phase 2: 增强 (目标 30%)
- [ ] 支持 Python 项目检测
- [ ] 支持 Rust 项目检测
- [ ] 交互式问卷（idea 命令）
- [ ] 自定义模板
- [ ] 配置文件 (.devshiprc)

## Phase 3: 智能 (目标 50%)
- [ ] 可选 AI API 集成
- [ ] 智能错误诊断
- [ ] 自动修复建议
- [ ] 性能基准测试

## Phase 4: 生态 (目标 80%)
- [ ] VS Code 扩展
- [ ] GitHub Action
- [ ] Web Dashboard
- [ ] 插件系统

## Phase 5: 企业 (目标 100%)
- [ ] 团队协作
- [ ] CI/CD 深度集成
- [ ] 合规检查
- [ ] 企业级报告
`;
}

export function generateTasks(): string {
  return `# DevShip AI - 任务清单 (TASKS)

## 已完成
- [x] 项目骨架搭建 (package.json, tsconfig, 目录结构)
- [x] CLI 命令路由 (Commander.js)
- [x] idea 命令 (生成 IDEA.md)
- [x] spec 命令 (生成开发文档)
- [x] codex-plan 命令 (生成 Codex 提示词)
- [x] doctor 命令 (项目健康检查)
- [x] polish 命令 (GitHub 开源包装)
- [x] launch-check 命令 (发布前检查)
- [x] 模板系统
- [x] 生成器系统
- [x] 扫描器系统
- [x] 报告系统 (Markdown + HTML)
- [x] 示例项目

## 待完成 (Phase 2)
- [ ] Python 项目支持
- [ ] 自定义配置
- [ ] 单元测试
- [ ] CI 集成
- [ ] npm 发布
`;
}
