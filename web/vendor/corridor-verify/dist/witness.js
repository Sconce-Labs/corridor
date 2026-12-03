/**
 * Build the Noir circuit witness (Option B) from credential material — an
 * issuer-signed statement — plus a corridor policy. No Merkle trees.
 */
import { PI_LEN } from "./types.js";
import { assertStrongSecret, bytes32ToBigInt, numberToWord, toBytes32 } from "./hex.js";
import { poseidon2 } from "./poseidon.js";
import { verify as verifySchnorr } from "./schnorr.js";
const MAX_TAG = 16;
/**
 * `Poseidon2(holder_secret, salt)` — the holder-hiding value the issuer signs
 * over. **The holder computes this and sends only the result to the issuer;**
 * the raw `holder_secret` never leaves the holder's device (an issuer who
 * learned it could derive every one of the holder's per-corridor nullifiers).
 */
export function holderBinding(holderSecret, salt) {
    return toBytes32(poseidon2([bytes32ToBigInt(holderSecret), bytes32ToBigInt(salt)]));
}
/**
 * The exact message an issuer's Schnorr signature covers:
 * `Poseidon2([holder_binding, tier, expiry, cred_epoch])`.
 */
export function statementMessage(holderBinding, tier, expiry, credEpoch) {
    return toBytes32(poseidon2([
        bytes32ToBigInt(holderBinding),
        BigInt(tier),
        BigInt(expiry),
        BigInt(credEpoch),
    ]));
}
/** The signed message for a fully-assembled credential (holder side). */
export function credentialStatement(cred) {
    return statementMessage(holderBinding(cred.holderSecret, cred.salt), cred.tier, cred.expiry, cred.credEpoch);
}
export function issuerIdOf(pubkeyX, pubkeyY) {
    return toBytes32(poseidon2([bytes32ToBigInt(pubkeyX), bytes32ToBigInt(pubkeyY)]));
}
export function buildWitness(cred, policy, req, opts) {
    if (req.disclosedTag >= MAX_TAG)
        throw new Error("disclosedTag must be < 16");
    if (cred.tier < policy.minTier)
        throw new Error("credential tier below corridor minimum");
    if (cred.expiry <= opts.now)
        throw new Error("credential expired");
    if (BigInt(cred.credEpoch) < policy.minCredEpoch)
        throw new Error("credential epoch is below the corridor's revocation floor");
    // a low-entropy holder secret makes the nullifier grindable (audit R2-L2/H5)
    assertStrongSecret(cred.holderSecret);
    const secret = bytes32ToBigInt(cred.holderSecret);
    const issuer = cred.issuer;
    const issuerId = issuerIdOf(issuer.pubkeyX, issuer.pubkeyY);
    // fail locally on a bad/forged signature before any proof is generated
    const message = credentialStatement(cred);
    if (!verifySchnorr({ x: issuer.pubkeyX, y: issuer.pubkeyY }, { sLo: issuer.sLo, sHi: issuer.sHi, eLo: issuer.eLo, eHi: issuer.eHi }, message)) {
        throw new Error("issuer signature does not verify over the credential statement");
    }
    if (req.auditorPubkey !== policy.auditorPubkey) {
        throw new Error("auditorPubkey must equal the corridor policy's auditor key");
    }
    const nullifier = poseidon2([secret, bytes32ToBigInt(opts.corridorId)]);
    const auditorBlob = poseidon2([
        bytes32ToBigInt(req.auditorPubkey),
        BigInt(cred.tier),
        bytes32ToBigInt(issuerId),
        nullifier,
        bytes32ToBigInt(req.auditorNonce),
    ]);
    const publicInputs = [
        opts.corridorId,
        numberToWord(policy.minTier),
        numberToWord(opts.now),
        toBytes32(nullifier),
        numberToWord(req.disclosedTag),
        issuerId,
        numberToWord(policy.minCredEpoch),
        req.auditorPubkey,
        toBytes32(auditorBlob),
    ];
    if (publicInputs.length !== PI_LEN)
        throw new Error("public input length mismatch");
    return {
        publicInputs,
        privateInputs: {
            holder_secret: cred.holderSecret,
            tier: cred.tier,
            expiry: cred.expiry,
            cred_epoch: cred.credEpoch,
            salt: cred.salt,
            issuer_pk_x: issuer.pubkeyX,
            issuer_pk_y: issuer.pubkeyY,
            sig_s_lo: issuer.sLo,
            sig_s_hi: issuer.sHi,
            sig_e_lo: issuer.eLo,
            sig_e_hi: issuer.eHi,
            auditor_nonce: req.auditorNonce,
        },
        issuerId,
        nullifier: toBytes32(nullifier),
        auditorBlob: toBytes32(auditorBlob),
    };
}
export { poseidon2 } from "./poseidon.js";
