/**
 * Stellar testnet — the live Option B deployment in
 * corridor-contracts/deployments/testnet.json (redeployed 2026-09-10).
 */
export const TESTNET = {
    rpcUrl: "https://soroban-testnet.stellar.org",
    networkPassphrase: "Test SDF Network ; September 2015",
    registryContractId: "CDGMQ24E6OIBZB3EKJN5TUA5POYE6D5FNBL2II6SRLTYF32TE4HIEXJ6",
    attestationContractId: "CCHWKVRCEKPJHEXREP5SCZ4TEKNBFYEFYA2VR3SET5AMG4WOC76LDL4K",
};
/**
 * Stellar testnet: the M3 stack (2026-10-06), whose corridor 0x…04 runs the
 * real UltraHonk verifier and accepts the test issuer of
 * scripts/gen-testnet-fixture.ts. Use it to prove and enter end to end.
 */
export const TESTNET_M3 = {
    rpcUrl: "https://soroban-testnet.stellar.org",
    networkPassphrase: "Test SDF Network ; September 2015",
    registryContractId: "CDNVUEYOSIJE56XUVS432PJ3OUR32MA7WQXOLFMOTKC7RWFPW66ILABX",
    attestationContractId: "CCB4AQDGWYM27UPOGHL4RMBG7RWSP23ZZCRYU7LYWWLI4N4IMEEIRMPA",
};
/** Placeholder — Corridor is not on Stellar mainnet yet. */
export const MAINNET = {
    rpcUrl: "https://mainnet.sorobanrpc.com",
    networkPassphrase: "Public Global Stellar Network ; September 2015",
};
/** Build a config from `CORRIDOR_*` env vars, falling back to TESTNET. */
export function fromEnv(env = process.env) {
    return {
        rpcUrl: env.CORRIDOR_RPC_URL ?? TESTNET.rpcUrl,
        networkPassphrase: env.CORRIDOR_NETWORK_PASSPHRASE ?? TESTNET.networkPassphrase,
        registryContractId: env.CORRIDOR_REGISTRY_ID ?? TESTNET.registryContractId,
        attestationContractId: env.CORRIDOR_ATTESTATION_ID ?? TESTNET.attestationContractId,
        relayerUrl: env.CORRIDOR_RELAYER_URL || undefined,
        proverUrl: env.CORRIDOR_PROVER_URL || undefined,
    };
}
/**
 * Disclosure tag — a bounded **category label** for the corridor (`< 16`),
 * chosen by the app and published in the `PassRecord`.
 *
 * The circuit only range-checks it; it carries **no attestation** and is not
 * bound to the credential or the tier. Do not treat `PassRecord.tag` as a
 * verified attribute. (Audit R2-H1: `Tier*Pass` values were removed — nothing
 * bound them to the real tier.)
 */
export const DisclosureTag = {
    Generic: 0,
    Remittance: 1,
    AidDisbursement: 2,
    LendingPool: 3,
    MerchantSettlement: 4,
    Payroll: 5,
};
