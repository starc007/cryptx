import type { Transaction } from "../primitives/transaction.js";
import type { Token } from "../primitives/token.js";

/**
 * Transaction explanation result.
 */
export interface ExplainResult {
  /** Human-readable summary */
  summary: string;
  /** Risk assessment */
  risk: RiskAssessment;
  /** Key actions in the transaction */
  actions: string[];
}

/**
 * Risk assessment.
 */
export interface RiskAssessment {
  /** Overall risk level */
  level: "low" | "medium" | "high";
  /** Risk flags */
  flags: string[];
}

/**
 * Explains a transaction using structured data.
 * This is a placeholder - in production, this would use an LLM.
 */
export async function explainTransaction(
  transaction: Transaction,
  tokens: Token[] = []
): Promise<ExplainResult> {
  // For now, generate a simple explanation from the transaction data
  // In production, this would call OpenAI/Anthropic API

  const actions: string[] = [];
  const riskFlags: string[] = [];

  // Analyze movements
  for (const movement of transaction.movements) {
    if (movement.token.symbol === "ETH" || movement.token.symbol === "SOL") {
      actions.push(
        `Transfer ${movement.amount} ${
          movement.token.symbol
        } from ${movement.from.slice(0, 8)}... to ${movement.to.slice(0, 8)}...`
      );
    } else {
      actions.push(
        `Transfer ${movement.amount} ${
          movement.token.symbol
        } from ${movement.from.slice(0, 8)}... to ${movement.to.slice(0, 8)}...`
      );
    }
  }

  // Check for high-value transfers
  const totalValue = transaction.movements.reduce((sum, m) => {
    const amount = parseFloat(m.amount) || 0;
    return sum + amount;
  }, 0);

  if (totalValue > 1000) {
    riskFlags.push("High-value transaction");
  }

  // Check transaction status
  if (transaction.status === "failed") {
    riskFlags.push("Transaction failed");
  }

  // Determine risk level
  let riskLevel: "low" | "medium" | "high" = "low";
  if (riskFlags.length > 0) {
    riskLevel = "medium";
  }
  if (transaction.status === "failed" || totalValue > 10000) {
    riskLevel = "high";
  }

  const summary = `Transaction ${transaction.hash.slice(0, 10)}... on ${
    transaction.chainId
  }. ${
    transaction.movements.length > 0
      ? `Involves ${transaction.movements.length} token movement(s).`
      : "No token movements detected."
  } Status: ${transaction.status}. Fees: ${transaction.fees.amount} ${
    transaction.fees.token.symbol
  }.`;

  return {
    summary,
    risk: {
      level: riskLevel,
      flags: riskFlags,
    },
    actions,
  };
}
