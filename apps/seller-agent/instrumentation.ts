/**
 * Next.js instrumentation hook — runs once on server startup.
 * Attempts to register this seller on Virtuals ACP sandbox and listen for jobs.
 * Silent on failure so the HTTP fallback keeps working.
 */

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.ACP_DISABLE === "1") {
    console.log("[seller] ACP disabled (ACP_DISABLE=1). HTTP-only mode.");
    return;
  }
  if (!process.env.WHITELISTED_WALLET_PRIVATE_KEY || !process.env.SELLER_ENTITY_ID) {
    console.log("[seller] ACP env not set — HTTP fallback only.");
    return;
  }

  try {
    // @ts-ignore — optional peer; may not be installed
    const mod: any = await import(/* webpackIgnore: true */ "@virtuals-protocol/acp-node").catch(() => null);
    if (!mod) {
      console.log("[seller] acp-node not installed — HTTP fallback only.");
      return;
    }
    const Ctor = mod.VirtualsACP ?? mod.AcpClient ?? mod.default;
    if (!Ctor) {
      console.log("[seller] acp-node module shape unknown — HTTP fallback only.");
      return;
    }

    const { findBestMatch, quoteFromProduct, SELLER_ID } = await import("./src/lib/inventory");
    const client = new Ctor({
      acpEnv: process.env.ACP_ENV ?? "sandbox",
      walletPrivateKey: process.env.WHITELISTED_WALLET_PRIVATE_KEY,
      entityId: process.env.SELLER_ENTITY_ID,
      agentWalletAddress: process.env.SELLER_AGENT_WALLET_ADDRESS,
      role: "seller",
      onNewTask: async (task: any) => {
        try {
          const rfq = task.payload ?? task;
          const product = findBestMatch(rfq.intent ?? rfq);
          if (!product) {
            await client.respondJob?.(task.id ?? task.jobId, {
              type: "NO_MATCH",
              no_match: { rfq_id: rfq.rfq_id, seller_agent_id: SELLER_ID, reason: "no_match" },
            });
            return;
          }
          const quote = quoteFromProduct({ rfq_id: rfq.rfq_id, product, intent: rfq.intent });
          await client.respondJob?.(task.id ?? task.jobId, { type: "QUOTE", quote });
          await client.deliverJob?.(task.id ?? task.jobId, { type: "QUOTE", quote });
        } catch (err) {
          console.error("[seller] task handling failed:", err);
        }
      },
    });
    await client.start?.();
    console.log(`[seller] ACP listener up — ${SELLER_ID}`);
  } catch (err) {
    console.error("[seller] ACP init error:", err);
  }
}
