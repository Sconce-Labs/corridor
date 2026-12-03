/**
 * Re-run every check the Noir circuit performs, in TypeScript, against a
 * witness. Not a substitute for the ZK proof (it does not hide anything) — a
 * fast local sanity gate so a bad witness never reaches the prover.
 */
import { PI_INDEX } from "./types.js";
import { bytes32ToBigInt, toBytes32 } from "./hex.js";
import { poseidon2 } from "./poseidon.js";
import { verify as verifySchnorr } from "./schnorr.js";
export function verifyWitnessLocally(w) {
    const failures = [];
    const pub = w.publicInputs.map(bytes32ToBigInt);
    const p = w.privateInputs;
    const secret = bytes32ToBigInt(p.holder_secret);
    // 1. the issuer signed { holderBinding, tier, expiry, credEpoch }
    const holderBinding = poseidon2([secret, bytes32ToBigInt(p.salt)]);
    const message = toBytes32(poseidon2([holderBinding, BigInt(p.tier), BigInt(p.expiry), BigInt(p.cred_epoch)]));
    const sigOk = verifySchnorr({ x: p.issuer_pk_x, y: p.issuer_pk_y }, {
        sLo: p.sig_s_lo,
        sHi: p.sig_s_hi,
        eLo: p.sig_e_lo,
        eHi: p.sig_e_hi,
    }, message);
    if (!sigOk)
        failures.push("bad issuer signature");
    // 2. issuer_id is that key
    const issuerId = poseidon2([
        bytes32ToBigInt(p.issuer_pk_x),
        bytes32ToBigInt(p.issuer_pk_y),
    ]);
    if (issuerId !== pub[PI_INDEX.issuerId])
        failures.push("issuer id mismatch");
    // 3/4 tier + expiry
    if (BigInt(p.tier) < pub[PI_INDEX.minTier])
        failures.push("tier below minimum");
    if (BigInt(p.expiry) <= pub[PI_INDEX.now])
        failures.push("credential expired");
    // 5 bulk revocation
    if (BigInt(p.cred_epoch) < pub[PI_INDEX.minCredEpoch])
        failures.push("credential epoch revoked");
    // 6 nullifier
    const expectedNullifier = poseidon2([secret, pub[PI_INDEX.corridorId]]);
    if (expectedNullifier !== pub[PI_INDEX.nullifier])
        failures.push("bad nullifier");
    // 7 tag bound
    if (pub[PI_INDEX.disclosedTag] >= 16n)
        failures.push("tag out of range");
    // 8 auditor blob binding
    const expectedBlob = poseidon2([
        pub[PI_INDEX.auditorPubkey],
        BigInt(p.tier),
        issuerId,
        pub[PI_INDEX.nullifier],
        bytes32ToBigInt(p.auditor_nonce),
    ]);
    if (expectedBlob !== pub[PI_INDEX.auditorBlob])
        failures.push("auditor blob mismatch");
    return { ok: failures.length === 0, failures };
}
