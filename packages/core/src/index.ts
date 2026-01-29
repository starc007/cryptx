export type ExplainResult = {
  summary: string;
};

export type SwapParams = {
  // placeholder for v1
};

export type SwapResult = {
  // placeholder for v1
};

export type WalletSummary = {
  // placeholder for v1
};

/**
 * Core facade. The CLI should depend on this class only.
 * Features, chains, and intelligence remain behind this interface.
 */
export class CryptXCore {
  async explainTx(_hash: string): Promise<ExplainResult> {
    throw new Error("Not implemented");
  }

  async swap(_params: SwapParams): Promise<SwapResult> {
    throw new Error("Not implemented");
  }

  async getWalletSummary(): Promise<WalletSummary> {
    throw new Error("Not implemented");
  }
}
