/**
 * Read-only Soroban calls against the deployed Corridor contracts. All of
 * these are simulation-only — no account, no fee, no signature.
 */
import { Address, nativeToScVal, scValToNative } from "@stellar/stellar-sdk";
import type { Bytes32, CorridorConfig, CorridorPolicy } from "./types.js";
export declare class SorobanReader {
    private readonly cfg;
    private readonly server;
    constructor(cfg: CorridorConfig);
    private simulate;
    /** Fetch a corridor's on-chain policy. Throws if it isn't registered. */
    getPolicy(corridorId: Bytes32): Promise<CorridorPolicy>;
    /** Has this nullifier been granted a pass on this corridor? (payout gate) */
    isCleared(corridorId: Bytes32, nullifier: Bytes32): Promise<boolean>;
    /** Aggregate pass count for a corridor. */
    passes(corridorId: Bytes32): Promise<bigint>;
    /** The full `PassRecord` for a granted nullifier, or null. */
    passRecord(corridorId: Bytes32, nullifier: Bytes32): Promise<PassRecord | null>;
}
export interface PassRecord {
    tag: number;
    ledger: number;
    timestamp: bigint;
    auditorBlob: Bytes32;
}
export { Address, nativeToScVal, scValToNative };
