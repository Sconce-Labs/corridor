/**
 * Build the Noir circuit witness (Option B) from credential material — an
 * issuer-signed statement — plus a corridor policy. No Merkle trees.
 */
import type { Bytes32, CorridorPolicy, CredentialMaterial, DisclosureRequest, EligibilityWitness } from "./types.js";
/**
 * `Poseidon2(holder_secret, salt)` — the holder-hiding value the issuer signs
 * over. **The holder computes this and sends only the result to the issuer;**
 * the raw `holder_secret` never leaves the holder's device (an issuer who
 * learned it could derive every one of the holder's per-corridor nullifiers).
 */
export declare function holderBinding(holderSecret: Bytes32, salt: Bytes32): Bytes32;
/**
 * The exact message an issuer's Schnorr signature covers:
 * `Poseidon2([holder_binding, tier, expiry, cred_epoch])`.
 */
export declare function statementMessage(holderBinding: Bytes32, tier: number, expiry: number, credEpoch: number): Bytes32;
/** The signed message for a fully-assembled credential (holder side). */
export declare function credentialStatement(cred: CredentialMaterial): Bytes32;
export declare function issuerIdOf(pubkeyX: Bytes32, pubkeyY: Bytes32): Bytes32;
export declare function buildWitness(cred: CredentialMaterial, policy: CorridorPolicy, req: DisclosureRequest, opts: {
    corridorId: Bytes32;
    now: number;
}): EligibilityWitness;
export { poseidon2 } from "./poseidon.js";
