import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = resolve(root, ".env");
const checkOnly = process.argv.includes("--check");

if (!existsSync(sourcePath)) {
  throw new Error("Missing project .env. Copy .env.example first.");
}

function readEnv(path) {
  const values = new Map();

  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match) values.set(match[1], match[2]);
  }

  return values;
}

function mergeEnv(path, values) {
  const lines = existsSync(path) ? readFileSync(path, "utf8").split(/\r?\n/) : [];
  const remaining = new Map(values);
  const merged = lines.map((line) => {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=/);
    if (!match || !remaining.has(match[1])) return line;

    const value = remaining.get(match[1]);
    remaining.delete(match[1]);
    return `${match[1]}=${value}`;
  });

  if (remaining.size) {
    if (merged.length && merged.at(-1) !== "") merged.push("");
    for (const [key, value] of remaining) merged.push(`${key}=${value}`);
  }

  const content = `${merged.join("\n").replace(/\n*$/, "")}\n`;
  if (!checkOnly) writeFileSync(path, content);
  return values.size;
}

const rootValues = readEnv(sourcePath);
const frontendValues = new Map(
  [...rootValues].filter(([key]) => key.startsWith("VITE_")),
);

for (const key of [
  "REVERB_APP_KEY",
  "REVERB_HOST",
  "REVERB_PORT",
  "REVERB_SCHEME",
]) {
  const value = rootValues.get(key);
  const viteKey = `VITE_${key}`;
  if (value && !frontendValues.has(viteKey)) frontendValues.set(viteKey, value);
}

const backendCount = mergeEnv(resolve(root, "backend/.env"), rootValues);
const frontendCount = mergeEnv(resolve(root, "frontend/.env"), frontendValues);
const action = checkOnly ? "would sync" : "synced";

console.log(`${action} ${backendCount} backend and ${frontendCount} frontend environment values.`);
