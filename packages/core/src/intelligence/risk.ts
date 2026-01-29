import type { Transaction } from "../primitives/transaction.js";

/**
 * Risk level.
 */
export type RiskLevel = "low" | "medium" | "high";

/**
 * Risk assessment for a transaction.
 */
export interface RiskAssessment {
  level: RiskLevel;
  flags: string[];
  score: number; // 0-100, higher is riskier
}

/**
 * Assesses risk for a transaction.
 */
export function assessRisk(transaction: Transaction): RiskAssessment {
  const flags: string[] = [];
  let score = 0;

  // Check transaction status
  if (transaction.status === "failed") {
    flags.push("Transaction failed");
    score += 30;
  }

  // Check for high fees
  const feeAmount = parseFloat(transaction.fees.amount) || 0;
  if (feeAmount > 0.1) {
    flags.push("High transaction fees");
    score += 10;
  }

  // Check for large transfers
  const totalValue = transaction.movements.reduce((sum, m) => {
    const amount = parseFloat(m.amount) || 0;
    return sum + amount;
  }, 0);

  if (totalValue > 10000) {
    flags.push("Large value transfer");
    score += 20;
  }

  if (totalValue > 100000) {
    flags.push("Very large value transfer");
    score += 30;
  }

  // Determine risk level
  let level: RiskLevel = "low";
  if (score >= 50) {
    level = "high";
  } else if (score >= 20) {
    level = "medium";
  }

  return {
    level,
    flags,
    score: Math.min(100, score),
  };
}
