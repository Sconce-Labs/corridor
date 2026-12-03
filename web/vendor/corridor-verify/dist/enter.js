/**
 * From a witness to a pass: the circuit's input map for a Noir prover, and
 * direct submission of `corridor_attestation.enter`.
 *
 * Submitting directly signs `enter` with an account the caller controls, so
 * that account is visible next to the pass on chain. That is fine for a demo
 * or an operator testing a corridor; holders who need unlinkability should
 * submit through the fee-sponsoring relayer (corridor/docs/TX_RELAYER.md).
 */
import { Buffer } from "buffer";
import { Contract, rpc, TransactionBuilder, xdr } from "@stellar/stellar-sdk";
import { PI_LEN } from "./types.js";
import { bytes32ToBuffer } from "./hex.js";
/** The circuit's public parameters, in `PI_INDEX` order
 *  (`corridor-circuits/corridor_eligibility/src/main.nr`). */
export const PUBLIC_INPUT_NAMES = [
    "corridor_id",
    "min_tier",
    "now",
    "nullifier",
    "disclosed_tag",
    "issuer_id",
    "min_cred_epoch",
    "auditor_pubkey",
    "auditor_blob",
];
/**
 * The full input map for `corridor_eligibility`'s `main`, as Noir's
 * `noir.execute(inputs)` expects: every public input by name, plus the
 * private witness.
 */
export function circuitInputs(w) {
    if (w.publicInputs.length !== PI_LEN)
        throw new Error("public input length mismatch");
    const pub = Object.fromEntries(PUBLIC_INPUT_NAMES.map((n, i) => [n, w.publicInputs[i]]));
    return { ...pub, ...w.privateInputs };
}
const word = (hex) => xdr.ScVal.scvBytes(Buffer.from(bytes32ToBuffer(hex)));
/** The `enter(corridor_id, proof, public_inputs)` operation. */
export function enterOperation(attestationContractId, corridorId, proof, publicInputs) {
    return new Contract(attestationContractId).call("enter", word(corridorId), xdr.ScVal.scvBytes(Buffer.from(proof)), xdr.ScVal.scvVec(publicInputs.map(word)));
}
/**
 * Build, simulate, sign and submit `enter`, then wait for the result.
 * `signer` pays the fee and is visible on chain (see the module note).
 * A simulation error, such as a used nullifier or an invalid proof, throws
 * with the contract's error.
 */
export async function submitEnter(cfg, signer, corridorId, proof, publicInputs, opts = {}) {
    const server = new rpc.Server(cfg.rpcUrl, {
        allowHttp: cfg.rpcUrl.startsWith("http://"),
    });
    const account = await server.getAccount(signer.publicKey());
    const built = new TransactionBuilder(account, {
        fee: "1000000",
        networkPassphrase: cfg.networkPassphrase,
    })
        .addOperation(enterOperation(cfg.attestationContractId, corridorId, proof, publicInputs))
        .setTimeout(120)
        .build();
    const tx = await server.prepareTransaction(built);
    tx.sign(signer);
    const sent = await server.sendTransaction(tx);
    if (sent.status === "ERROR") {
        throw new Error(`enter rejected: ${sent.errorResult?.toXDR("base64") ?? "no result"}`);
    }
    const deadline = Date.now() + (opts.timeoutSecs ?? 60) * 1000;
    for (;;) {
        const r = await server.getTransaction(sent.hash);
        if (r.status !== rpc.Api.GetTransactionStatus.NOT_FOUND) {
            return { txHash: sent.hash, status: r.status, ledger: r.ledger };
        }
        if (Date.now() > deadline)
            return { txHash: sent.hash, status: "PENDING" };
        await new Promise((res) => setTimeout(res, 1500));
    }
}
