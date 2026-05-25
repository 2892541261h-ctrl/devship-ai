#!/usr/bin/env node
// ============================================================
// DevShip AI - Main Entry Point
// ============================================================

import { program } from './cli';

async function main() {
  try {
    await program.parseAsync(process.argv);
  } catch (error) {
    console.error('❌ DevShip AI 运行出错:', error);
    process.exit(1);
  }
}

main();
