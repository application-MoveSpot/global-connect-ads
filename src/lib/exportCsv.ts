import Papa from "papaparse";
import { neutralizeCsvRows } from "@/lib/security/csv";

export function downloadCsv(rows: Record<string, unknown>[], filename: string): void {
  const csv = Papa.unparse(neutralizeCsvRows(rows));
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
