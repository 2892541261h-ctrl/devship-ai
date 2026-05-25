# cc-haha Run Report - run-2026-05-25T13-30-51-u7bm8b

## 状态: ❌ failed

## 基本信息
- Agent: cc-haha
- Type: custom
- Command: C:\Users\28925\AppData\Roaming\npm\bun.cmd --env-file=D:\AI\cc-haha\.env D:\AI\cc-haha\src\entrypoints\cli.tsx -p 只读取当前项目根目录文件列表，并用一句话总结项目用途。不要修改任何文件。
- Exit Code: 1
- Duration: 8393ms

## STDOUT
```

```

## STDERR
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

---
*由 DevShip AI 生成*