export type Severity = "error" | "warning";

export interface Finding {
  code: string;
  severity: Severity;
  path: string;
  message: string;
}

export interface CheckReport {
  root: string;
  scannedFiles: number;
  findings: Finding[];
  errors: number;
  warnings: number;
}
