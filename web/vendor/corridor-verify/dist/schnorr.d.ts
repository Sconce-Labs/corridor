/**
 * Grumpkin Schnorr signatures with a Poseidon2 challenge — the exact scheme
 * `noir-lang/schnorr` v0.4.0 verifies in-circuit, and the scheme a Corridor
 * issuer uses to sign credential statements.
 *
 *   e   = Poseidon2(DST, R.x, A.x, A.y, message)          (a BN254 Fr element)
 *   R   = k·G                                              (Grumpkin point)
 *   s   = (k − e·d) mod q                                  (Grumpkin scalar)
 *   sig = (s, e)   verified as   s·G + e·A == R, e' == e
 *
 * Grumpkin: y² = x³ − 17 over Fp = BN254 Fr; scalar field q = BN254 Fq.
 */
import type { Bytes32 } from "./types.js";
/** BN254 Fr — Grumpkin's base field. */
export declare const GRUMPKIN_P = 21888242871839275222246405745257275088548364400416034343698204186575808495617n;
/** BN254 Fq — Grumpkin's scalar field. */
export declare const GRUMPKIN_Q = 21888242871839275222246405745257275088696311157297823662689037894645226208583n;
/** `poseidon2_hash_bytes("schnorr_grumpkin_poseidon2")`, pinned to
 *  `noir-lang/schnorr` v0.4.0's `SCHNORR_CHALLENGE_DST`. */
export declare const SCHNORR_CHALLENGE_DST = 1039724458310855835854085587815411796074386164731432807240139482077033366318n;
declare const GrumpkinPoint: import("@noble/curves/abstract/weierstrass.js").WeierstrassPointCons<bigint>;
export { GrumpkinPoint };
export interface SchnorrPublicKey {
    x: Bytes32;
    y: Bytes32;
}
export interface SchnorrSignature {
    /** response scalar s, as (lo, hi) 128-bit limbs */
    sLo: Bytes32;
    sHi: Bytes32;
    /** challenge e (a Poseidon2 output), as (lo, hi) 128-bit limbs */
    eLo: Bytes32;
    eHi: Bytes32;
}
/** Random private key scalar in [1, q). */
export declare function randomIssuerKey(): Bytes32;
export declare function publicKey(privateKey: Bytes32): SchnorrPublicKey;
/**
 * Sign a single-field message with the in-circuit scheme.
 *
 * The nonce is derived deterministically from (private key, message, counter)
 * — EdDSA-style — so a given key never reuses a nonce across messages (nonce
 * reuse leaks the key) and fixtures are byte-stable across regenerations.
 */
export declare function sign(privateKey: Bytes32, message: Bytes32): SchnorrSignature;
/** Verify — mirrors `schnorr::verify_signature`. For SDK self-checks. */
export declare function verify(pk: SchnorrPublicKey, sig: SchnorrSignature, message: Bytes32): boolean;
