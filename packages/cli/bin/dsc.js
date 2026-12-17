#!/usr/bin/env node
import { main } from "../dist/dsc.js";

process.exitCode = await main(process.argv.slice(2), { cwd: process.cwd(), out: (line) => console.log(line) });
