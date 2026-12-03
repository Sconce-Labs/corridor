/**
 * @corridor/verify — client SDK for Corridor.
 *
 *   import { Corridor, TESTNET } from "@corridor/verify";
 *   const c = new Corridor(TESTNET);
 *   const policy = await c.getPolicy(corridorId);          // live
 *   const ok = await c.isCleared(corridorId, nullifier);   // live — the payout gate
 *   const w = c.buildWitness(cred, policy, disclosure, { corridorId, now });  // local
 *   const proof = await c.requestProof(w);                 // needs proverUrl (M3)
 *   await c.enter(corridorId, proof);                      // needs relayerUrl (M6)
 */
import type { Bytes32, CorridorConfig, CorridorPolicy, CredentialMaterial, DisclosureRequest, EligibilityWitness } from "./types.js";
export * from "./types.js";
export { TESTNET, TESTNET_M3, MAINNET, fromEnv, DisclosureTag } from "./networks.js";
export { buildWitness, statementMessage, credentialStatement, holderBinding, issuerIdOf, } from "./witness.js";
export { poseidon2, CONFORMANCE_VECTOR } from "./poseidon.js";
export { GRUMPKIN_P, GRUMPKIN_Q, SCHNORR_CHALLENGE_DST, randomIssuerKey, publicKey, sign, verify as verifySchnorrSignature, } from "./schnorr.js";
export { makeFixture, issueCredential, prepareCredentialRequest, assembleCredential, } from "./fixture.js";
export { SorobanReader } from "./soroban.js";
export type { PassRecord } from "./soroban.js";
export { verifyWitnessLocally } from "./verify-local.js";
export { PUBLIC_INPUT_NAMES, circuitInputs, enterOperation, submitEnter, } from "./enter.js";
export type { EnterResult } from "./enter.js";
export type { LocalCheck } from "./verify-local.js";
export * from "./hex.js";
export interface Proof {
    bytes: Uint8Array;
    publicInputs: Bytes32[];
}
export declare class Corridor {
    private readonly cfg;
    private readonly reader;
    constructor(cfg: CorridorConfig);
    /** Build from `CORRIDOR_*` env vars (falls back to testnet). */
    static fromEnv(env?: NodeJS.ProcessEnv): Corridor;
    /** Fetch a corridor's on-chain policy. */
    getPolicy(corridorId: Bytes32): Promise<CorridorPolicy>;
    /** The payout gate: has this nullifier been granted a pass on this corridor? */
    isCleared(corridorId: Bytes32, nullifier: Bytes32): Promise<boolean>;
    /** The full pass record (tag, ledger, timestamp, auditor blob), or null. */
    passRecord(corridorId: Bytes32, nullifier: Bytes32): Promise<import("./soroban.js").PassRecord | null>;
    /** Aggregate pass count for a corridor. */
    passes(corridorId: Bytes32): Promise<bigint>;
    /** Assemble the circuit witness locally. No network, no secrets leave. */
    buildWitness(cred: CredentialMaterial, policy: CorridorPolicy, req: DisclosureRequest, opts: {
        corridorId: Bytes32;
        now: number;
    }): EligibilityWitness;
    /** POST the witness to a prover. Never sends `privateInputs` to a server you
     *  don't control — point `proverUrl` at a local process. */
    requestProof(witness: EligibilityWitness): Promise<Proof>;
    /** Submit `enter` via the **fee-sponsoring transaction relayer** so the
     *  holder's Stellar account is never linked to the pass. This is NOT
     *  `corridor-relayer` (that syncs roots) — it is the service specced in
     *  corridor/docs/TX_RELAYER.md, which is not built yet. */
    enter(corridorId: Bytes32, proof: Proof): Promise<{
        txHash: string;
    }>;
}
/** One-call helper for corridor operators. */
export declare function isCleared(cfg: CorridorConfig, corridorId: Bytes32, nullifier: Bytes32): Promise<boolean>;
