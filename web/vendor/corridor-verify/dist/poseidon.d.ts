/**
 * Poseidon2 over BN254, via `@zkpassport/poseidon2`.
 *
 * Byte-identical to the circuit's `noir-lang/poseidon` v0.3.0 and Soroban's
 * `rs-soroban-poseidon`, pinned by the shared vectors below (asserted here in
 * `poseidon.test.ts`, in corridor-circuits/src/conformance.nr, and in
 * corridor-contracts/crates/poseidon_conformance). See
 * corridor-contracts/ABI.md "Hash conformance".
 */
export declare function poseidon2(inputs: bigint[]): bigint;
/**
 * Pinned cross-implementation vectors, 32-byte canonical hex — keyed by input
 * arity. `poseidon2([1, 2, …, n]) === CONFORMANCE_VECTORS[n]`.
 */
export declare const CONFORMANCE_VECTORS: Record<number, string>;
/** @deprecated use `CONFORMANCE_VECTORS[2]`. */
export declare const CONFORMANCE_VECTOR: string | undefined;
