import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

interface RunResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

const dir: string = mkdtempSync(join(tmpdir(), "wc-lite-"));
const scriptPath: string = join(import.meta.dir, "wc-lite.ts");
let fixtureCount = 0;

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

async function run(path?: string): Promise<RunResult> {
  const args: string[] =
    path === undefined ? [process.execPath, scriptPath] : [process.execPath, scriptPath, path];
  const proc = Bun.spawn(args, { stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([
    Bun.readableStreamToText(proc.stdout),
    Bun.readableStreamToText(proc.stderr),
    proc.exited,
  ]);
  return { exitCode, stdout, stderr };
}

function fixture(text: string): string {
  const path: string = join(dir, `fixture-${fixtureCount++}.txt`);
  writeFileSync(path, text);
  return path;
}

const cases: Array<[string, string]> = [
  ["one two\nthree\n", "2 3 14"],
  ["a b", "0 2 3"],
  ["", "0 0 0"],
  ["  a\t\tb  \n\n c\n", "3 3 13"],
];

test.each(cases)("counts %p as %p", async (input: string, expected: string) => {
  const result = await run(fixture(input));
  expect(result).toEqual({ exitCode: 0, stdout: `${expected}\n`, stderr: "" });
});

test("missing file", async () => {
  const path: string = join(dir, "does-not-exist.txt");
  const result = await run(path);
  expect(result).toEqual({ exitCode: 1, stdout: "", stderr: `wc-lite: cannot read ${path}\n` });
});

test("no argument", async () => {
  const result = await run();
  expect(result).toEqual({ exitCode: 1, stdout: "", stderr: "wc-lite: no file given\n" });
});
