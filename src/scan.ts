import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { CheckReport, Finding } from "./types.js";

const ignoredDirectories = new Set([".git", ".obsidian", "node_modules"]);
const invalidPortableCharacters = /[<>:"|?*\u0000-\u001F]/;
const maximumPortablePathLength = 240;

interface VaultFile {
  absolute: string;
  relative: string;
}

const posix = (value: string) => value.split(path.sep).join("/");

async function walk(root: string, current = root): Promise<VaultFile[]> {
  const entries = await readdir(current, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const absolute = path.join(current, entry.name);
    if (entry.isDirectory()) {
      return ignoredDirectories.has(entry.name) ? [] : walk(root, absolute);
    }
    return entry.isFile() ? [{ absolute, relative: posix(path.relative(root, absolute)) }] : [];
  }));
  return nested.flat();
}

function addFinding(findings: Finding[], code: string, severity: Finding["severity"], file: string, message: string): void {
  findings.push({ code, severity, path: file, message });
}

function normaliseTarget(target: string): string {
  return target.trim().replace(/^<|>$/g, "").split("#", 1)[0]!.replace(/%20/g, " ");
}

function isExternal(target: string): boolean {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(target);
}

function buildLookup(files: VaultFile[]): { exact: Set<string>; byBasename: Map<string, string[]> } {
  const exact = new Set(files.map((file) => file.relative));
  const byBasename = new Map<string, string[]>();
  for (const file of files) {
    const values = byBasename.get(path.posix.basename(file.relative)) ?? [];
    values.push(file.relative);
    byBasename.set(path.posix.basename(file.relative), values);
  }
  return { exact, byBasename };
}

export function findCaseCollisionFindings(paths: string[]): Finding[] {
  const collisions = new Map<string, string[]>();
  for (const value of paths) {
    const key = value.toLocaleLowerCase("en-US");
    const values = collisions.get(key) ?? [];
    values.push(value);
    collisions.set(key, values);
  }
  const findings: Finding[] = [];
  for (const values of collisions.values()) {
    if (values.length > 1) {
      for (const value of values) addFinding(findings, "VP006", "error", value, `Case-insensitive path collision: ${values.join(", ")}`);
    }
  }
  return findings;
}

function resolveWikiLink(target: string, source: string, lookup: ReturnType<typeof buildLookup>): "ok" | "missing" | "ambiguous" {
  const requested = normaliseTarget(target);
  if (!requested || isExternal(requested)) return "ok";
  const candidates = new Set<string>();
  const withExtension = path.posix.extname(requested) ? requested : `${requested}.md`;
  candidates.add(path.posix.normalize(withExtension));
  candidates.add(path.posix.normalize(path.posix.join(path.posix.dirname(source), withExtension)));
  for (const candidate of candidates) if (lookup.exact.has(candidate)) return "ok";
  if (!requested.includes("/")) {
    const name = path.posix.extname(requested) ? requested : `${requested}.md`;
    const matches = lookup.byBasename.get(name) ?? [];
    return matches.length === 1 ? "ok" : matches.length > 1 ? "ambiguous" : "missing";
  }
  return "missing";
}

function resolveMarkdownLink(target: string, source: string, lookup: ReturnType<typeof buildLookup>): boolean {
  const requested = normaliseTarget(target);
  if (!requested || isExternal(requested)) return true;
  const candidate = path.posix.normalize(path.posix.join(path.posix.dirname(source), requested));
  return lookup.exact.has(candidate);
}

async function inspectLinks(file: VaultFile, lookup: ReturnType<typeof buildLookup>, findings: Finding[]): Promise<void> {
  if (!file.relative.toLowerCase().endsWith(".md")) return;
  const content = await readFile(file.absolute, "utf8");
  const wikiPattern = /!?\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g;
  for (const match of content.matchAll(wikiPattern)) {
    const state = resolveWikiLink(match[1]!, file.relative, lookup);
    if (state === "missing") addFinding(findings, "VP001", "error", file.relative, `Broken wiki link: ${match[1]}`);
    if (state === "ambiguous") addFinding(findings, "VP002", "warning", file.relative, `Ambiguous wiki link: ${match[1]}`);
  }
  const markdownPattern = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+[^)]*)?\)/g;
  for (const match of content.matchAll(markdownPattern)) {
    if (!resolveMarkdownLink(match[1]!, file.relative, lookup)) {
      addFinding(findings, "VP003", "error", file.relative, `Broken Markdown link or embed: ${match[1]}`);
    }
  }
}

export async function checkVault(root: string): Promise<CheckReport> {
  const resolvedRoot = path.resolve(root);
  const files = await walk(resolvedRoot);
  const findings: Finding[] = [];
  for (const file of files) {
    if (invalidPortableCharacters.test(file.relative)) addFinding(findings, "VP004", "warning", file.relative, "Path contains characters unsupported on Windows.");
    if (file.relative.length > maximumPortablePathLength) addFinding(findings, "VP005", "warning", file.relative, `Path exceeds ${maximumPortablePathLength} characters.`);
  }
  findings.push(...findCaseCollisionFindings(files.map((file) => file.relative)));
  const lookup = buildLookup(files);
  await Promise.all(files.map((file) => inspectLinks(file, lookup, findings)));
  const errors = findings.filter((finding) => finding.severity === "error").length;
  return { root: resolvedRoot, scannedFiles: files.length, findings, errors, warnings: findings.length - errors };
}
