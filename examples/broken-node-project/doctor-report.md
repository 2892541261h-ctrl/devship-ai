# DevShip AI - 项目健康检查报告

## 基本信息

| 项目 | 详情 |
|------|------|
| 项目路径 | `D:\github项目\devship-ai\examples\broken-node-project` |
| 检测时间 | 2026-05-25 14:00:36 |
| 项目类型 | nodejs |
| 包管理器 | npm |
| 健康评分 | **5/100** |

```
[█░░░░░░░░░░░░░░░░░░░] 5/100 🔴
```

## 检查结果

| 检查项 | 状态 | 说明 | 建议 |
|--------|------|------|------|
| package.json | ✅ 通过 | package.json 存在 | - |
| README.md | ❌ 失败 | 缺少 README.md | 添加 README.md 描述项目 |
| LICENSE | ⚠️ 警告 | 缺少 LICENSE 文件 | 添加 LICENSE 文件（如 MIT） |
| .env.example | ⚠️ 警告 | 缺少 .env.example 文件 | 创建 .env.example 说明需要的环境变量 |
| Scripts | ✅ 通过 | 发现 3 个 scripts | - |
| npm install | ❌ 失败 | ❌ 失败 \| 耗时 6ms | - |
| npm run build | ❌ 失败 | ❌ 失败 \| 耗时 2ms | - |
| npm test | ❌ 失败 | ❌ 失败 \| 耗时 2ms | - |
| npm run dev | ⚠️ 警告 | Dev script 在 3ms 内完成，退出码: -1 | Dev server 可能启动失败，检查脚本配置 |

## 命令执行详情

### npm install

- **命令**: `npm install`
- **退出码**: -1
- **耗时**: 6ms
- **stderr**:
```

spawn npm ENOENT
```

### npm run build

- **命令**: `npm run build`
- **退出码**: -1
- **耗时**: 2ms
- **stderr**:
```

spawn npm ENOENT
```

### npm test

- **命令**: `npm test`
- **退出码**: -1
- **耗时**: 2ms
- **stderr**:
```

spawn npm ENOENT
```

### npm run dev

- **命令**: `npm run dev`
- **退出码**: -1
- **耗时**: 3ms
- **stderr**:
```

spawn npm ENOENT
```

## 错误摘要

- ❌ 缺少 README 文件，这是开源项目最基本的文件
- ❌ 缺少 LICENSE 文件
- ❌ npm install 失败
- ❌ npm run build 失败
- ❌ npm test 失败
- ❌ npm run dev 有错误输出

## 修复建议

### README.md

**问题**: 缺少 README.md
**建议**: 添加 README.md 描述项目

### npm install

**问题**: ❌ 失败 \| 耗时 6ms

### npm run build

**问题**: ❌ 失败 \| 耗时 2ms

### npm test

**问题**: ❌ 失败 \| 耗时 2ms

## 原始日志摘要

[-1] npm install (6ms)
[-1] npm run build (2ms)
[-1] npm test (2ms)
[-1] npm run dev (3ms)

---
*报告由 DevShip AI 生成 - 2026-05-25 14:00:36*