import { readFileSync } from "node:fs";

const path: string | undefined = Bun.argv[2];

if (path === undefined || path === "") {
  console.error("wc-lite: no file given");
  process.exit(1);
}

let text: string;
try {
  text = readFileSync(path, "utf8");
} catch {
  console.error(`wc-lite: cannot read ${path}`);
  process.exit(1);
}

const lines: number = (text.match(/\n/g) ?? []).length;
const words: number = (text.match(/\S+/g) ?? []).length;
const chars: number = text.length;

console.log(`${lines} ${words} ${chars}`);
