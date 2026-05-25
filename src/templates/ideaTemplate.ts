// ============================================================
// DevShip AI - IDEA Template
// ============================================================

export function generateIdea(): string {
  return `# DevShip AI - 项目想法蓝图

## 一句话定位
DevShip AI 是一个面向 AI 生成项目的本地交付助手，帮助开发者把 AI 生成的项目从"想法"推进到"可交付 GitHub 项目"。

## 目标用户
- **AI 工具使用者**：使用 Claude Code、Codex CLI、Cursor 等 AI 编程工具的开发者
- **开源维护者**：希望快速规范化 AI 生成项目的开发者
- **技术团队**：需要统一 AI 项目交付标准的企业和团队
- **个人开发者**：希望提高 AI 生成项目质量的独立开发者

## 用户痛点
1. AI 生成的项目往往缺少 README、LICENSE 等规范化文件
2. 项目结构不统一，维护成本高
3. 缺少健康检查工具，无法快速了解项目状态
4. 从"能跑"到"能交付"之间存在差距
5. 发布到 GitHub 前缺少系统化的检查清单

## MVP 功能
1. **idea** - 生成项目想法蓝图 (IDEA.md)
2. **spec** - 根据 IDEA.md 生成开发文档 (SPEC.md, PRD.md, ARCHITECTURE.md)
3. **codex-plan** - 生成 Codex 任务提示词
4. **doctor** - 项目健康检查扫描
5. **polish** - 项目 GitHub 开源包装
6. **launch-check** - 发布前检查清单

## 技术栈建议
- TypeScript + Node.js
- Commander.js (CLI 框架)
- 本地文件系统操作
- 纯本地运行，不依赖外部 API

## 未来路线
- v0.2: 支持更多项目类型（Python、Rust）
- v0.3: 交互式 AI 增强（接可选 AI API）
- v0.4: VS Code 插件
- v0.5: Web Dashboard
- v1.0: 企业级项目交付平台
`;
}
