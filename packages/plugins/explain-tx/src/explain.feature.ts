import type { Feature, FeatureContext, FeatureResult } from "@cryptx/core";
import { explainTransaction } from "@cryptx/core";

/**
 * Explain-tx feature implementation.
 */
export class ExplainTxFeature implements Feature {
  id = "explain-tx";
  name = "Explain Transaction";

  supports(chainId: string): boolean {
    // Supports all chains
    return true;
  }

  async execute(context: FeatureContext): Promise<FeatureResult> {
    const { chain, args } = context;

    const txHash = args.hash as string;
    if (!txHash) {
      return {
        success: false,
        data: null,
        error: "Transaction hash is required",
      };
    }

    try {
      // Get transaction from chain adapter
      const transaction = await chain.getTransaction(txHash);

      if (!transaction) {
        return {
          success: false,
          data: null,
          error: `Transaction ${txHash} not found`,
        };
      }

      // Get related tokens (if any)
      const tokens: unknown[] = [];
      for (const movement of transaction.movements) {
        if (movement.token.address) {
          const token = await chain.getToken(movement.token.address);
          if (token) {
            tokens.push(token);
          }
        }
      }

      // Explain transaction
      const explanation = await explainTransaction(transaction, tokens as any);

      return {
        success: true,
        data: {
          transaction,
          explanation,
        },
      };
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
