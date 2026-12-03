/** Lowercase hex of `bytes`, without a prefix. Works in browsers and Node. */
export function bytesToHex(bytes) {
    let out = "";
    for (const b of bytes)
        out += b.toString(16).padStart(2, "0");
    return out;
}
/** Bytes of a hex string (an optional `0x` prefix is ignored). */
export function hexToBytes(hex) {
    const h = hex.replace(/^0x/, "");
    if (h.length % 2 !== 0 || /[^0-9a-fA-F]/.test(h))
        throw new Error(`not hex: ${hex}`);
    const out = new Uint8Array(h.length / 2);
    for (let i = 0; i < out.length; i++)
        out[i] = parseInt(h.slice(2 * i, 2 * i + 2), 16);
    return out;
}
/** 32 bytes from the platform CSPRNG (`crypto.getRandomValues`: browsers, Node ≥ 19). */
export function randomBytes32() {
    const c = globalThis.crypto;
    if (!c?.getRandomValues)
        throw new Error("no crypto.getRandomValues: a CSPRNG is required");
    return c.getRandomValues(new Uint8Array(32));
}
/** BN254 scalar field modulus — values must be reduced below this. */
export const BN254_FR = 21888242871839275222246405745257275088548364400416034343698204186575808495617n;
export function toBytes32(v) {
    let hex;
    if (v instanceof Uint8Array) {
        hex = bytesToHex(v);
    }
    else if (typeof v === "string") {
        hex = v.replace(/^0x/, "");
    }
    else {
        hex = BigInt(v).toString(16);
    }
    if (hex.length > 64)
        throw new Error(`value does not fit in 32 bytes: ${hex}`);
    return `0x${hex.padStart(64, "0")}`;
}
/** The 32 bytes of a word. (Named for history: it returns a `Uint8Array`,
 *  which a Node `Buffer` also is.) */
export function bytes32ToBuffer(b) {
    return hexToBytes(b.replace(/^0x/, "").padStart(64, "0"));
}
export function bytes32ToBigInt(b) {
    return BigInt(b.startsWith("0x") ? b : `0x${b}`);
}
/** Big-endian integer in the low bytes of a 32-byte word (matches
 *  `corridor_types::word_to_u64` / `word_to_u32`). */
export function numberToWord(n) {
    return toBytes32(BigInt(n));
}
export function isBytes32(s) {
    return /^0x[0-9a-fA-F]{64}$/.test(s);
}
/** A random field element (< BN254_FR), 32-byte hex. Use for salt / nonce. */
export function randomFieldElement() {
    let v;
    do {
        v = BigInt(`0x${bytesToHex(randomBytes32())}`);
    } while (v >= BN254_FR);
    return toBytes32(v);
}
/**
 * A fresh holder secret. **Load-bearing for privacy** — it blinds the credential
 * commitment and the nullifier is `Poseidon2(secret, corridorId)`, so a
 * low-entropy secret is grindable (link a holder across corridors, or brute a
 * target nullifier). Always generate it here, never from a user passphrase or a
 * weak seed. There is no recovery — store it securely.
 */
export const randomSecret = randomFieldElement;
/** Throw if a purported holder secret is obviously low-entropy (audit H5). A
 *  soft guard for issuer/wallet code — not a substitute for using randomSecret. */
export function assertStrongSecret(s) {
    const v = bytes32ToBigInt(s);
    if (v < 1n << 200n) {
        throw new Error("holder secret has < 200 bits — use randomSecret(); low-entropy secrets are grindable");
    }
}
