# DevShip AI Run Result

| 项目 | 值 |
|------|----|
| runId | run-2026-05-25T13-30-51-u7bm8b |
| Agent | cc-haha |
| Type | agent-test |
| Workspace | D:\github项目\devship-ai |
| Status | failed |
| Exit Code | 1 |
| Duration | 8393ms |
| Timed Out | no |

## Task
只读取当前项目根目录文件列表，并用一句话总结项目用途。不要修改任何文件。

## STDOUT Summary
```
(empty)
```

## STDERR Summary
```
3861 |         ...sessionConfig,
3862 |         initialMessages,
3863 |         pendingHookMessages
3864 |       }, renderAndRun);
3865 |     }
3866 |   }).version(`${MACRO.VERSION} (Claude Code)`, '-v, --version', 'Output the version number');
                       ^
ReferenceError: MACRO is not defined
      at run (D:\AI\cc-haha\src\main.tsx:3866:17)
      at main (D:\AI\cc-haha\src\main.tsx:855:9)
      at main (D:\AI\cc-haha\src\entrypoints\cli.tsx:297:9)

Bun v1.3.14 (Windows x64)

```

## Report
See: runs/run-2026-05-25T13-30-51-u7bm8b/report.md

---
*此文件由 DevShip AI 自动生成，可直接复制回网页端 ChatGPT 继续对话*