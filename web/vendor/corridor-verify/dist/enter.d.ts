/**
 * From a witness to a pass: the circuit's input map for a Noir prover, and
 * direct submission of `corridor_attestation.enter`.
 *
 * Submitting directly signs `enter` with an account the caller controls, so
 * that account is visible next to the pass on chain. That is fine for a demo
 * or an operator testing a corridor; holders who need unlinkability should
 * submit through the fee-sponsoring relayer (corridor/docs/TX_RELAYER.md).
 */
import { Contract, Keypair } from "@stellar/stellar-sdk";
import type { Bytes32, CorridorConfig, EligibilityWitness } from "./types.js";
/** The circuit's public parameters, in `PI_INDEX` order
 *  (`corridor-circuits/corridor_eligibility/src/main.nr`). */
export declare const PUBLIC_INPUT_NAMES: readonly ["corridor_id", "min_tier", "now", "nullifier", "disclosed_tag", "issuer_id", "min_cred_epoch", "auditor_pubkey", "auditor_blob"];
/**
 * The full input map for `corridor_eligibility`'s `main`, as Noir's
 * `noir.execute(inputs)` expects: every public input by name, plus the
 * private witness.
 */
export declare function circuitInputs(w: EligibilityWitness): Record<string, unknown>;
/** The `enter(corridor_id, proof, public_inputs)` operation. */
export declare function enterOperation(attestationContractId: string, corridorId: Bytes32, proof: Uint8Array, publicInputs: Bytes32[]): ReturnType<Contract["call"]>;
export interface EnterResult {
    txHash: string;
    /** The final `getTransaction` status: `SUCCESS` or `FAILED`. */
    status: string;
    ledger?: number;
}
/**
 * Build, simulate, sign and submit `enter`, then wait for the result.
 * `signer` pays the fee and is visible on chain (see the module note).
 * A simulation error, such as a used nullifier or an invalid proof, throws
 * with the contract's error.
 */
export declare function submitEnter(cfg: CorridorConfig, signer: Keypair, corridorId: Bytes32, proof: Uint8Array, publicInputs: Bytes32[], opts?: {
    timeoutSecs?: number;
}): Promise<EnterResult>;
