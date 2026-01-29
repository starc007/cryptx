import Table from "cli-table3";
import chalk from "chalk";

/**
 * Creates a formatted table for displaying data.
 */
export function createTable(
  headers: string[],
  options?: { colWidths?: number[] }
): Table.Table {
  return new Table({
    head: headers.map((h) => chalk.cyan.bold(h)),
    style: {
      head: [],
      border: ["gray"],
    },
    colWidths: options?.colWidths,
  });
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
