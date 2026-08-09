#!/usr/bin/env node
import { checkVault } from "./scan.js";

function usage(): void {
  console.error("Usage: vaultport check <vault-path> [--format text|json]");
}

const [command, vaultPath, ...rest] = process.argv.slice(2);
if (command !== "check" || !vaultPath) {
  usage();
  process.exitCode = 2;
} else {
  const formatFlag = rest.find((value) => value.startsWith("--format="));
  const formatFromPair = rest.indexOf("--format");
  const format = formatFlag?.split("=", 2)[1] ?? (formatFromPair >= 0 ? rest[formatFromPair + 1] : "text");
  if (format !== "text" && format !== "json") {
    console.error("--format must be text or json.");
    process.exitCode = 2;
  } else {
    checkVault(vaultPath).then((report) => {
      if (format === "json") console.log(JSON.stringify(report, null, 2));
      else {
        console.log(`Checked ${report.scannedFiles} files: ${report.errors} error(s), ${report.warnings} warning(s).`);
        for (const finding of report.findings) console.log(`${finding.severity.toUpperCase()} ${finding.code} ${finding.path}: ${finding.message}`);
      }
      if (report.errors > 0) process.exitCode = 1;
    }).catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 2;
    });
  }
}
