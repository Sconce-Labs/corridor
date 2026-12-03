/**
 * Read-only Soroban calls against the deployed Corridor contracts. All of
 * these are simulation-only — no account, no fee, no signature.
 */
import { Account, Address, Contract, nativeToScVal, rpc, scValToNative, TransactionBuilder, } from "@stellar/stellar-sdk";
import { bytes32ToBuffer, bytesToHex } from "./hex.js";
// A well-formed but unfunded source account is enough for simulation.
const SIM_SOURCE = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const b32 = (hex) => nativeToScVal(bytes32ToBuffer(hex), { type: "bytes" });
export class SorobanReader {
    cfg;
    server;
    constructor(cfg) {
        this.cfg = cfg;
        this.server = new rpc.Server(cfg.rpcUrl, {
            allowHttp: cfg.rpcUrl.startsWith("http://"),
        });
    }
    async simulate(contractId, method, ...args) {
        const tx = new TransactionBuilder(new Account(SIM_SOURCE, "0"), {
            fee: "100",
            networkPassphrase: this.cfg.networkPassphrase,
        })
            .addOperation(new Contract(contractId).call(method, ...args))
            .setTimeout(30)
            .build();
        const sim = await this.server.simulateTransaction(tx);
        if (rpc.Api.isSimulationError(sim)) {
            return { error: sim.error };
        }
        return { value: scValToNative(sim.result.retval) };
    }
    /** Fetch a corridor's on-chain policy. Throws if it isn't registered. */
    async getPolicy(corridorId) {
        const r = await this.simulate(this.cfg.registryContractId, "get_policy", b32(corridorId));
        if ("error" in r)
            throw new Error(`get_policy: ${r.error}`);
        const p = r.value;
        return {
            operator: String(p.operator),
            acceptedIssuers: p.accepted_issuers.map((x) => `0x${bytesToHex(x)}`),
            minTier: Number(p.min_tier),
            requiredDisclosures: Number(p.required_disclosures),
            minCredEpoch: BigInt(p.min_cred_epoch),
            verifier: String(p.verifier),
            vkHash: `0x${bytesToHex(p.vk_hash)}`,
            auditorPubkey: `0x${bytesToHex(p.auditor_pubkey)}`,
            nowToleranceSecs: BigInt(p.now_tolerance_secs),
            paused: Boolean(p.paused),
        };
    }
    /** Has this nullifier been granted a pass on this corridor? (payout gate) */
    async isCleared(corridorId, nullifier) {
        const r = await this.simulate(this.cfg.attestationContractId, "is_cleared", b32(corridorId), b32(nullifier));
        if ("error" in r)
            throw new Error(`is_cleared: ${r.error}`);
        return Boolean(r.value);
    }
    /** Aggregate pass count for a corridor. */
    async passes(corridorId) {
        const r = await this.simulate(this.cfg.attestationContractId, "passes", b32(corridorId));
        if ("error" in r)
            throw new Error(`passes: ${r.error}`);
        return BigInt(r.value);
    }
    /** The full `PassRecord` for a granted nullifier, or null. */
    async passRecord(corridorId, nullifier) {
        const r = await this.simulate(this.cfg.attestationContractId, "pass_record", b32(corridorId), b32(nullifier));
        if ("error" in r)
            throw new Error(`pass_record: ${r.error}`);
        if (r.value == null)
            return null;
        const p = r.value;
        return {
            tag: Number(p.tag),
            ledger: Number(p.ledger),
            timestamp: BigInt(p.timestamp),
            auditorBlob: `0x${bytesToHex(p.auditor_blob)}`,
        };
    }
}
// Re-export for callers that want to build their own scvals.
export { Address, nativeToScVal, scValToNative };
