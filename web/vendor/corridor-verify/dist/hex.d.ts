import type { Bytes32 } from "./types.js";
/** Lowercase hex of `bytes`, without a prefix. Works in browsers and Node. */
export declare function bytesToHex(bytes: Uint8Array): string;
/** Bytes of a hex string (an optional `0x` prefix is ignored). */
export declare function hexToBytes(hex: string): Uint8Array;
/** 32 bytes from the platform CSPRNG (`crypto.getRandomValues`: browsers, Node ≥ 19). */
export declare function randomBytes32(): Uint8Array;
/** BN254 scalar field modulus — values must be reduced below this. */
export declare const BN254_FR = 21888242871839275222246405745257275088548364400416034343698204186575808495617n;
export declare function toBytes32(v: bigint | number | Uint8Array | string): Bytes32;
/** The 32 bytes of a word. (Named for history: it returns a `Uint8Array`,
 *  which a Node `Buffer` also is.) */
export declare function bytes32ToBuffer(b: Bytes32): Uint8Array;
export declare function bytes32ToBigInt(b: Bytes32): bigint;
/** Big-endian integer in the low bytes of a 32-byte word (matches
 *  `corridor_types::word_to_u64` / `word_to_u32`). */
export declare function numberToWord(n: bigint | number): Bytes32;
export declare function isBytes32(s: string): s is Bytes32;
/** A random field element (< BN254_FR), 32-byte hex. Use for salt / nonce. */
export declare function randomFieldElement(): Bytes32;
/**
 * A fresh holder secret. **Load-bearing for privacy** — it blinds the credential
 * commitment and the nullifier is `Poseidon2(secret, corridorId)`, so a
 * low-entropy secret is grindable (link a holder across corridors, or brute a
 * target nullifier). Always generate it here, never from a user passphrase or a
 * weak seed. There is no recovery — store it securely.
 */
export declare const randomSecret: typeof randomFieldElement;
/** Throw if a purported holder secret is obviously low-entropy (audit H5). A
 *  soft guard for issuer/wallet code — not a substitute for using randomSecret. */
export declare function assertStrongSecret(s: Bytes32): void;
