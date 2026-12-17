// Node 20 でも src/ の TypeScript を実行するためのローダー。
// Node 24 の型除去と registerHooks に依存せず、既存の devDependency である
// typescript で .ts/.tsx/.mts をその場でトランスパイルする。
//   - "@/..." を src/... に解決する(tsconfig の paths と同じ)
//   - 拡張子なしの相対 import に .ts / .tsx を補う
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");

function withExtension(absPath) {
  for (const candidate of [absPath, `${absPath}.ts`, `${absPath}.tsx`, path.join(absPath, "index.ts")]) {
    if (existsSync(candidate) && !candidate.endsWith(path.sep)) {
      if (candidate === absPath && !/\.(ts|tsx|mts|js|mjs|json)$/.test(candidate)) continue;
      return candidate;
    }
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  let target = null;
  if (specifier.startsWith("@/")) {
    target = withExtension(path.join(SRC, specifier.slice(2)));
  } else if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    context.parentURL?.startsWith("file:") &&
    !context.parentURL.includes("/node_modules/")
  ) {
    const base = path.dirname(fileURLToPath(context.parentURL));
    target = withExtension(path.resolve(base, specifier));
  }
  if (target) {
    return { url: pathToFileURL(target).href, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.startsWith("file:") && /\.(ts|tsx|mts)$/.test(url)) {
    const filename = fileURLToPath(url);
    const source = readFileSync(filename, "utf8");
    const { outputText } = ts.transpileModule(source, {
      fileName: filename,
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  }
  return nextLoad(url, context);
}
