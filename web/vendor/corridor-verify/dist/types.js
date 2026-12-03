/**
 * Types shared across the SDK. The public-input layout mirrors
 * `corridor-contracts/crates/corridor_types` (`PI_*`) and
 * `corridor-circuits/corridor_eligibility/src/main.nr`. A change there is a
 * coordinated change here — see `corridor-contracts/ABI.md`.
 *
 * Option B (issuer-signed statements): no credential/revocation Merkle roots.
 */
export const PI_INDEX = {
    corridorId: 0,
    minTier: 1,
    now: 2,
    nullifier: 3,
    disclosedTag: 4,
    issuerId: 5,
    minCredEpoch: 6,
    auditorPubkey: 7,
    auditorBlob: 8,
};
export const PI_LEN = 9;
// Network presets live in `networks.ts`.
