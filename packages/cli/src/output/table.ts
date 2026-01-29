import Table from "cli-table3";
import chalk from "chalk";

/**
 * Creates a formatted table for displaying data.
 */
export function createTable(
  headers: string[],
  options?: { colWidths?: number[] }
): Table.Table {
  // Ensure headers are valid strings
  const validHeaders = headers
    .map((h) => String(h || ""))
    .filter((h) => h.length > 0);

  if (validHeaders.length === 0) {
    throw new Error("Table must have at least one header");
  }

  const table = new Table({
    head: validHeaders,
    style: {
      head: [],
      border: ["gray"],
    },
    colWidths: options?.colWidths,
  });
  return table;
}

/**
 * Creates a simple table without headers.
 */
export function createSimpleTable(options?: {
  colWidths?: number[];
}): Table.Table {
  return new Table({
    style: {
      border: ["gray"],
    },
    colWidths: options?.colWidths,
  });
}
