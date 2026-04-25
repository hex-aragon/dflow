/**
 * Wallet bootstrap for Base Sepolia.
 *
 * Selection order:
 *   1. EOA mode  — BUYER_EOA_PRIVATE_KEY set → viem-based wallet (real on-chain)
 *   2. CDP mode  — CDP_API_KEY_* + CDP_WALLET_SECRET set → CDP Server Wallet
 *   3. DEMO mode — fallback, fake tx hashes for smooth offline demos
 */

import {
  createPublicClient,
  createWalletClient,
  http,
  parseUnits,
  formatUnits,
  encodeFunctionData,
  type Address,
  type Hash,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";

// Loose aliases to avoid leaking baseSepolia's op-stack chain generics
// (which differ from generic Client<…> at the type level).
export type EvmPublicClient = any;
export type EvmWalletClient = any;

export interface AgentWallet {
  getAddress(): string;
  getNetwork(): { networkId: string };
  getUsdcBalance(): Promise<number>;
  transferUsdc(to: string, amount: number): Promise<{
    tx_hash: string;
    block_number?: number;
  }>;
  /** Human-readable tag for the UI. */
  mode: "live" | "eoa" | "demo";
  /** Public client exposed for read-only chain calls (reputation registry etc). */
  getPublicClient?: () => EvmPublicClient;
  /** Wallet client (signer) for arbitrary contract writes. */
  getWalletClient?: () => EvmWalletClient;
  /** Identifier of the underlying signer ("AgentKit/ViemWalletProvider", etc). */
  getProviderName?: () => string;
}

export const BASE_SEPOLIA_USDC_ADDR = "0x036CbD53842c5426634e7929541eC2318f3dCF7e" as const;
export const WALLET_USDC_DECIMALS = 6;

const ERC20_ABI = [
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "owner", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "transfer",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

function randHex(bytes: number): string {
  const chars = "0123456789abcdef";
  let out = "";
  for (let i = 0; i < bytes * 2; i++) out += chars[Math.floor(Math.random() * 16)];
  return out;
}

declare global {
  // eslint-disable-next-line no-var
  var __styleagent_demo_wallet__: { address: string; balance: number } | undefined;
}

/** A fake, deterministic-looking wallet for demos. Persists across HMR. */
function makeDemoWallet(): AgentWallet {
  if (!globalThis.__styleagent_demo_wallet__) {
    const addr =
      process.env.BUYER_AGENT_WALLET_ADDRESS && process.env.BUYER_AGENT_WALLET_ADDRESS.startsWith("0x")
        ? process.env.BUYER_AGENT_WALLET_ADDRESS
        : `0x${randHex(20)}`;
    globalThis.__styleagent_demo_wallet__ = {
      address: addr,
      balance: Number(process.env.DEMO_WALLET_USDC ?? 137.5),
    };
  }
  const state = globalThis.__styleagent_demo_wallet__;

  return {
    mode: "demo",
    getAddress: () => state.address,
    getNetwork: () => ({ networkId: process.env.NETWORK_ID ?? "base-sepolia" }),
    getProviderName: () => "demo",
    async getUsdcBalance() {
      return Number(state.balance.toFixed(2));
    },
    async transferUsdc(_to, amount) {
      // Simulate network + confirmation delay (1.8 — 2.6s).
      await new Promise((r) => setTimeout(r, 1800 + Math.random() * 800));
      state.balance = Math.max(0, state.balance - amount);
      return {
        tx_hash: `0x${randHex(32)}`,
        block_number: 12_800_000 + Math.floor(Math.random() * 100_000),
      };
    },
  };
}

function hasCdpKeys(): boolean {
  return Boolean(
    process.env.CDP_API_KEY_ID &&
      process.env.CDP_API_KEY_SECRET &&
      process.env.CDP_WALLET_SECRET,
  );
}

function hasEoaKey(): boolean {
  const k = process.env.BUYER_EOA_PRIVATE_KEY;
  return Boolean(k && /^0x[0-9a-fA-F]{64}$/.test(k));
}

function makeEoaWallet(): AgentWallet {
  const pk = process.env.BUYER_EOA_PRIVATE_KEY as `0x${string}`;
  const account = privateKeyToAccount(pk);
  const rpcUrl = process.env.BASE_SEPOLIA_RPC_URL ?? "https://sepolia.base.org";

  const publicClient = createPublicClient({
    chain: baseSepolia,
    transport: http(rpcUrl),
  });
  const walletClient = createWalletClient({
    account,
    chain: baseSepolia,
    transport: http(rpcUrl),
  });

  // Wrap viem WalletClient in Coinbase AgentKit's ViemWalletProvider so the
  // on-chain settlement path actually runs through @coinbase/agentkit. Falls
  // back to raw viem if AgentKit isn't installed at runtime.
  let agentkitProvider: any = null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const ak = require("@coinbase/agentkit");
    if (ak?.ViemWalletProvider) {
      agentkitProvider = new ak.ViemWalletProvider(walletClient as any);
    }
  } catch {
    agentkitProvider = null;
  }

  const sendTx = async (to: Address, data: `0x${string}`): Promise<Hash> => {
    if (agentkitProvider) {
      return (await agentkitProvider.sendTransaction({
        to,
        data,
        value: 0n,
      })) as Hash;
    }
    return walletClient.sendTransaction({
      account,
      chain: baseSepolia,
      to,
      data,
    });
  };

  return {
    mode: "eoa",
    getAddress: () => account.address,
    getNetwork: () => ({ networkId: process.env.NETWORK_ID ?? "base-sepolia" }),
    getPublicClient: () => publicClient,
    getWalletClient: () => walletClient,
    getProviderName: () =>
      agentkitProvider ? "AgentKit/ViemWalletProvider" : "viem-direct",
    async getUsdcBalance() {
      const raw = (await publicClient.readContract({
        address: BASE_SEPOLIA_USDC_ADDR,
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [account.address],
      })) as bigint;
      return Number(formatUnits(raw, WALLET_USDC_DECIMALS));
    },
    async transferUsdc(to, amount) {
      const value = parseUnits(amount.toFixed(WALLET_USDC_DECIMALS), WALLET_USDC_DECIMALS);
      const data = encodeFunctionData({
        abi: ERC20_ABI,
        functionName: "transfer",
        args: [to as Address, value],
      });
      const hash = await sendTx(BASE_SEPOLIA_USDC_ADDR, data);
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      return {
        tx_hash: hash,
        block_number: Number(receipt.blockNumber),
      };
    },
  };
}

let cached: AgentWallet | null = null;

export async function getBuyerWallet(): Promise<AgentWallet> {
  if (cached) return cached;

  if (process.env.DEMO_MODE === "1") {
    cached = makeDemoWallet();
    return cached;
  }

  if (hasEoaKey()) {
    cached = makeEoaWallet();
    return cached;
  }

  if (!hasCdpKeys()) {
    cached = makeDemoWallet();
    return cached;
  }

  // Dynamic import so the package builds even without the agentkit installed.
  // @ts-ignore — optional peer; may not be installed
  const mod = (await import(/* webpackIgnore: true */ "@coinbase/agentkit").catch(() => null)) as
    | { CdpWalletProvider?: any }
    | null;
  if (!mod?.CdpWalletProvider) {
    cached = makeDemoWallet();
    return cached;
  }

  try {
    const provider = await mod.CdpWalletProvider.configureWithWallet({
      apiKeyId: process.env.CDP_API_KEY_ID!,
      apiKeySecret: process.env.CDP_API_KEY_SECRET!,
      walletSecret: process.env.CDP_WALLET_SECRET!,
      networkId: process.env.NETWORK_ID ?? "base-sepolia",
    });

    cached = {
      mode: "live",
      getAddress: () => provider.getAddress(),
      getNetwork: () => ({ networkId: provider.getNetwork()?.networkId ?? "base-sepolia" }),
      async getUsdcBalance() {
        try {
          const raw = (await provider.getBalance("usdc")) as bigint | number;
          const n = typeof raw === "bigint" ? Number(raw) : raw;
          return n / 1e6;
        } catch {
          return 0;
        }
      },
      async transferUsdc(to, amount) {
        const transfer = await provider.createTransfer({
          amount,
          assetId: "usdc",
          destination: to,
        });
        const receipt = await transfer.wait();
        return {
          tx_hash: receipt.getTransactionHash(),
          block_number: receipt.getBlockNumber?.(),
        };
      },
    };
    return cached;
  } catch {
    cached = makeDemoWallet();
    return cached;
  }
}

export async function getWalletInfo(w: AgentWallet): Promise<{
  address: string;
  network: string;
  usdc_balance: number;
  mode: "live" | "eoa" | "demo";
  provider: string;
}> {
  return {
    address: w.getAddress(),
    network: w.getNetwork().networkId,
    usdc_balance: await w.getUsdcBalance(),
    mode: w.mode,
    provider: w.getProviderName?.() ?? "unknown",
  };
}
