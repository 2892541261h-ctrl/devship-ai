// ============================================================
// DevShip AI - README Template
// ============================================================

export function generateReadme(projectName: string = 'devship-ai'): string {
  return `# ${projectName}

> 由 DevShip AI 生成与维护

## 简介
DevShip AI 是一个面向 AI 生成项目的本地交付助手，帮助开发者把一个项目从"想法"推进到"可交付 GitHub 项目"。

## 安装

\`\`\`bash
npm install -g devship-ai
\`\`\`

## 使用

\`\`\`bash
# 生成项目想法蓝图
devship idea

# 生成开发文档
devship spec

# 生成 Codex 提示词
devship codex-plan

# 项目健康检查
devship doctor

# GitHub 开源包装
devship polish

# 发布前检查
devship launch-check
\`\`\`

## 核心流程
\`\`\`
Idea → Spec → Codex Plan → Doctor → Polish → Launch Check
\`\`\`

## 开发

\`\`\`bash
# 安装依赖
npm install

# 构建
npm run build

# 开发模式
npm run dev -- idea

# 类型检查
npm run typecheck
\`\`\`

## 技术栈
- TypeScript
- Node.js
- Commander.js

## License
MIT
`;
}
