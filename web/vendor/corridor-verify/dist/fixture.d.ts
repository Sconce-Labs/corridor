/**
 * The three sides of issuance, plus a test fixture.
 *
 *   holder:  prepareCredentialRequest(secret, salt, attrs)  →  CredentialRequest
 *   issuer:  issueCredential(issuerSk, request)             →  SignedStatement
 *   holder:  assembleCredential(secret, salt, statement)    →  CredentialMaterial
 *
 * The issuer only ever sees the blinded `holderBinding` — never `holderSecret`.
 */
import type { Bytes32, CredentialMaterial, CredentialRequest, SignedStatement } from "./types.js";
export interface CredentialAttrs {
    tier: number;
    expiry: number;
    credEpoch: number;
}
/** Holder side: blind the secret and package the attributes for the issuer. */
export declare function prepareCredentialRequest(holderSecret: Bytes32, salt: Bytes32, attrs: CredentialAttrs): CredentialRequest;
/**
 * Issuer side: sign a credential request. The issuer runs KYC out of band,
 * verifies the attributes, and signs — without ever seeing `holderSecret`.
 */
export declare function issueCredential(issuerPrivateKey: Bytes32, req: CredentialRequest): SignedStatement;
/**
 * Holder side: combine the local `{ holderSecret, salt }` with the issuer's
 * signed statement into the material the wallet stores. Throws if the
 * signature doesn't verify over this holder's binding.
 */
export declare function assembleCredential(holderSecret: Bytes32, salt: Bytes32, stmt: SignedStatement): CredentialMaterial;
export interface Fixture {
    issuerPrivateKey: Bytes32;
    credential: CredentialMaterial;
    /** `Poseidon2(pk.x, pk.y)` — put this in a policy's `acceptedIssuers`. */
    issuerId: Bytes32;
}
interface FixtureHolder extends CredentialAttrs {
    holderSecret: bigint;
    salt: bigint;
}
/**
 * Test/dev helper — runs all three sides (holder → issuer → holder) with a
 * deterministic holder. Real code never has both keys in one place.
 */
export declare function makeFixture(opts?: {
    holder?: Partial<FixtureHolder>;
    issuerPrivateKey?: Bytes32;
}): Fixture;
export {};
