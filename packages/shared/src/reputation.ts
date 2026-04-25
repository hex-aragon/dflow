/**
 * ERC-8004-style ReputationRegistry client.
 * Reads agent reputation and records new interactions on Base Sepolia.
 *
 * Contract: see contracts/src/ReputationRegistry.sol
 */

import { encodeFunctionData, parseUnits, type Address, type Hash } from "viem";
import type { AgentWallet } from "./wallet";
import { WALLET_USDC_DECIMALS } from "./wallet";

export const REPUTATION_REGISTRY_ABI = [
  {
    type: "function",
    name: "recordInteraction",
    stateMutability: "nonpayable",
    inputs: [
      { name: "sellerAgent", type: "address" },
      { name: "amountUsdc6", type: "uint128" },
      { name: "paymentTxHash", type: "bytes32" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "getReputation",
    stateMutability: "view",
    inputs: [{ name: "agent", type: "address" }],
    outputs: [
      { name: "interactionCount", type: "uint64" },
      { name: "totalVolumeUsdc6", type: "uint128" },
    ],
  },
] as const;

export interface AgentReputation {
  interactionCount: number;
  totalVolumeUsdc: number;
  agent: string;
  registry: string;
  registry_explorer_url: string;
}

function getRegistryAddress(): Address | null {
  const a = process.env.REPUTATION_REGISTRY_ADDRESS;
  if (!a || !/^0x[0-9a-fA-F]{40}$/.test(a)) return null;
  return a as Address;
}

export function isReputationEnabled(): boolean {
  return Boolean(getRegistryAddress());
}

const BASESCAN_ADDR = "https://sepolia.basescan.org/address/";

export async function getAgentReputation(
  wallet: AgentWallet,
  agent: string,
  opts?: { minBlock?: bigint; retries?: number },
): Promise<AgentReputation | null> {
  const registry = getRegistryAddress();
  if (!registry) return null;
  const pub = wallet.getPublicClient?.();
  if (!pub) return null;
  const retries = opts?.retries ?? 0;
  let attempt = 0;
  while (true) {
    try {
      // If caller knows the block they wrote in, force the read against it
      // to dodge stale RPC replicas.
      const blockTag = opts?.minBlock ? { blockNumber: opts.minBlock } : {};
      const [count, volRaw] = (await pub.readContract({
        address: registry,
        abi: REPUTATION_REGISTRY_ABI,
        functionName: "getReputation",
        args: [agent as Address],
        ...blockTag,
      })) as [bigint, bigint];
      return {
        interactionCount: Number(count),
        totalVolumeUsdc: Number(volRaw) / 10 ** WALLET_USDC_DECIMALS,
        agent,
        registry,
        registry_explorer_url: `${BASESCAN_ADDR}${registry}`,
      };
    } catch {
      if (attempt++ >= retries) return null;
      await new Promise((r) => setTimeout(r, 800));
    }
  }
}

export interface RecordInteractionResult {
  tx_hash: string;
  explorer_url: string;
  registry: string;
  block_number?: number;
}

export async function recordInteraction(
  wallet: AgentWallet,
  sellerAgent: string,
  amountUsdc: number,
  paymentTxHash: string,
): Promise<RecordInteractionResult | null> {
  const registry = getRegistryAddress();
  if (!registry) return null;
  const pub = wallet.getPublicClient?.();
  const wal = wallet.getWalletClient?.();
  if (!pub || !wal) return null;

  const amount6 = parseUnits(amountUsdc.toFixed(WALLET_USDC_DECIMALS), WALLET_USDC_DECIMALS);
  const txBytes32 = paymentTxHash.startsWith("0x")
    ? (paymentTxHash as `0x${string}`)
    : (`0x${paymentTxHash}` as `0x${string}`);

  const data = encodeFunctionData({
    abi: REPUTATION_REGISTRY_ABI,
    functionName: "recordInteraction",
    args: [sellerAgent as Address, amount6, txBytes32],
  });

  const hash: Hash = await wal.sendTransaction({
    account: wal.account,
    chain: wal.chain,
    to: registry,
    data,
  });
  const receipt = await pub.waitForTransactionReceipt({ hash });
  return {
    tx_hash: hash,
    explorer_url: `https://sepolia.basescan.org/tx/${hash}`,
    registry,
    block_number: Number(receipt.blockNumber),
  };
}
