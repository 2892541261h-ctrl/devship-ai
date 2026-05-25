# CLAUDE.md

这是 devship-ai 项目的 Claude Code 配置文档。

## 项目简介

DevShip AI 是一个面向 AI 生成项目的本地交付助手 CLI 工具。帮助开发者把一个项目从"想法"推进到"可交付 GitHub 项目"。

## Claude Code 职责

Claude Code 负责以下任务：

1. **实现功能**：根据需求实现 CLI 命令和模块
2. **运行测试**：执行 `npm run build`、`npm run typecheck` 验证代码
3. **修复错误**：根据编译错误和运行时错误修复代码
4. **保持代码清晰**：遵循 TypeScript 严格模式，保持代码可读性

## 任务完成后总结格式

每次完成任务后，必须在回复中总结：

- **修改了哪些文件**：列出所有被修改/创建的文件路径
- **运行了哪些命令**：列出执行的终端命令
- **测试是否通过**：明确说明 build、typecheck、命令运行是否成功
- **还有哪些 TODO**：列出尚未完成的后续任务

## 项目结构

```
src/
  index.ts          # 入口
  cli.ts            # 命令路由
  commands/         # 命令实现
  generators/       # 内容生成器
  scanner/          # 项目扫描
  runner/           # 命令执行
  analyzers/        # 日志分析
  report/           # 报告生成
  templates/        # 静态模板
  types.ts          # 类型定义
```

## 开发规范

- 使用 TypeScript 严格模式
- 所有写入操作前检查文件是否存在
- 使用 path.join 处理跨平台路径
- HTML 报告不依赖外部 CDN
- 命令超时机制必须可靠
