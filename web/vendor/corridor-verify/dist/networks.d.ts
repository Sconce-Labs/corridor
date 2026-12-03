import type { CorridorConfig } from "./types.js";
/**
 * Stellar testnet — the live Option B deployment in
 * corridor-contracts/deployments/testnet.json (redeployed 2026-09-10).
 */
export declare const TESTNET: CorridorConfig;
/**
 * Stellar testnet: the M3 stack (2026-10-06), whose corridor 0x…04 runs the
 * real UltraHonk verifier and accepts the test issuer of
 * scripts/gen-testnet-fixture.ts. Use it to prove and enter end to end.
 */
export declare const TESTNET_M3: CorridorConfig;
/** Placeholder — Corridor is not on Stellar mainnet yet. */
export declare const MAINNET: Omit<CorridorConfig, "registryContractId" | "attestationContractId">;
/** Build a config from `CORRIDOR_*` env vars, falling back to TESTNET. */
export declare function fromEnv(env?: NodeJS.ProcessEnv): CorridorConfig;
/**
 * Disclosure tag — a bounded **category label** for the corridor (`< 16`),
 * chosen by the app and published in the `PassRecord`.
 *
 * The circuit only range-checks it; it carries **no attestation** and is not
 * bound to the credential or the tier. Do not treat `PassRecord.tag` as a
 * verified attribute. (Audit R2-H1: `Tier*Pass` values were removed — nothing
 * bound them to the real tier.)
 */
export declare const DisclosureTag: {
    readonly Generic: 0;
    readonly Remittance: 1;
    readonly AidDisbursement: 2;
    readonly LendingPool: 3;
    readonly MerchantSettlement: 4;
    readonly Payroll: 5;
};
export type DisclosureTag = (typeof DisclosureTag)[keyof typeof DisclosureTag];
