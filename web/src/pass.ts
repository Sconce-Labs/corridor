// "Get a pass": the whole holder flow, in this browser tab, on testnet.
//
//   1. holder  — a fresh secret from the CSPRNG, blinded before it leaves
//   2. issuer  — the published TEST issuer signs the blinded request
//   3. holder  — assemble the credential, build the witness for corridor 0x…04
//   4. prove   — Noir 1.0.0-beta.9 + Barretenberg 0.87.0 UltraHonk (keccak),
//                the toolchain the on-chain verifier is pinned to
//   5. enter   — a throwaway friendbot-funded account submits enter()
//   6. check   — is_cleared(corridor, nullifier) reads true
//
// Loaded on demand: none of this (or the prover's WebAssembly) is fetched
// until someone presses the button.

import { Keypair } from "@stellar/stellar-sdk";
import { Noir } from "@noir-lang/noir_js";
import { UltraHonkBackend } from "@aztec/bb.js";
import {
  Corridor,
  GRUMPKIN_P,
  assembleCredential,
  circuitInputs,
  issueCredential,
  issuerIdOf,
  prepareCredentialRequest,
  publicKey,
  randomFieldElement,
  randomSecret,
  submitEnter,
  toBytes32,
  type Bytes32,
  type CorridorConfig,
} from "@corridor/verify";
import circuit from "./corridor_eligibility.json";
import { FRIENDBOT_URL, M3, NETWORK, PASS_CORRIDOR_ID } from "./config";

export type StepId = "secret" | "issue" | "witness" | "prove" | "fund" | "enter" | "check";

export interface StepEvent {
  id: StepId;
  state: "running" | "done" | "failed";
  detail?: string;
  ms?: number;
}

export interface PassResult {
  nullifier: Bytes32;
  issuerId: Bytes32;
  proofBytes: number;
  txHash: string;
  account: string;
  cleared: boolean;
  proveMs: number;
  /** Submit the same proof again. Resolves with the contract's rejection. */
  replay: () => Promise<string>;
}

// The SDK's published test issuer (corridor-sdk scripts/gen-testnet-fixture.ts).
// Corridor 0x…04 on testnet accepts it, so anyone can get a demo pass there.
// A real corridor accepts only licensed issuers, whose keys are never public.
const TEST_ISSUER_KEY = toBytes32(
  0x1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6e7f809n % GRUMPKIN_P,
);

const CFG: CorridorConfig = {
  rpcUrl: NETWORK.rpcUrl,
  networkPassphrase: NETWORK.passphrase,
  registryContractId: M3.registry,
  attestationContractId: M3.attestation,
};

const short = (h: string) => `${h.slice(0, 10)}…${h.slice(-6)}`;

export async function getPass(emit: (e: StepEvent) => void): Promise<PassResult> {
  const step = async <T>(id: StepId, run: () => Promise<T> | T, detail: (v: T) => string) => {
    const t = performance.now();
    emit({ id, state: "running" });
    try {
      const v = await run();
      emit({ id, state: "done", detail: detail(v), ms: performance.now() - t });
      return v;
    } catch (e) {
      emit({ id, state: "failed", detail: e instanceof Error ? e.message : String(e) });
      throw e;
    }
  };
  const corridor = new Corridor(CFG);
  const now = Math.floor(Date.now() / 1000);

  const holder = await step(
    "secret",
    () => {
      const holderSecret = randomSecret();
      const salt = randomFieldElement();
      const request = prepareCredentialRequest(holderSecret, salt, {
        tier: 4,
        expiry: now + 14 * 86_400,
        credEpoch: 7,
      });
      return { holderSecret, salt, request };
    },
    (h) => `blinded binding ${short(h.request.holderBinding)}; the secret stays in this tab`,
  );

  const statement = await step(
    "issue",
    () => issueCredential(TEST_ISSUER_KEY, holder.request),
    (s) => `signed tier ${s.tier}, expires in 14 days, by issuer ${short(issuerIdOf(s.issuer.pubkeyX, s.issuer.pubkeyY))}`,
  );

  const witness = await step(
    "witness",
    async () => {
      const credential = assembleCredential(holder.holderSecret, holder.salt, statement);
      const policy = await corridor.getPolicy(PASS_CORRIDOR_ID);
      return corridor.buildWitness(
        credential,
        policy,
        { disclosedTag: 2, auditorPubkey: policy.auditorPubkey, auditorNonce: randomFieldElement() },
        { corridorId: PASS_CORRIDOR_ID, now },
      );
    },
    (w) => `policy read from the registry; nullifier ${short(w.nullifier)}`,
  );

  let proveMs = 0;
  const proof = await step(
    "prove",
    async () => {
      const t = performance.now();
      const { witness: solved } = await new Noir(circuit as never).execute(circuitInputs(witness) as never);
      const backend = new UltraHonkBackend(circuit.bytecode, { threads: navigator.hardwareConcurrency || 1 });
      try {
        const p = await backend.generateProof(solved, { keccak: true });
        if (!(await backend.verifyProof(p, { keccak: true }))) throw new Error("the proof did not verify locally");
        proveMs = performance.now() - t;
        return p;
      } finally {
        await backend.destroy();
      }
    },
    (p) => `${p.proof.length.toLocaleString("en-US")}-byte UltraHonk proof, checked locally`,
  );

  const signer = await step(
    "fund",
    async () => {
      const kp = Keypair.random();
      const res = await fetch(`${FRIENDBOT_URL}/?addr=${kp.publicKey()}`);
      if (!res.ok) throw new Error(`friendbot ${res.status}`);
      return kp;
    },
    (kp) => `throwaway account ${short(kp.publicKey())}, funded by friendbot`,
  );

  const entered = await step(
    "enter",
    async () => {
      const r = await submitEnter(CFG, signer, PASS_CORRIDOR_ID, proof.proof, witness.publicInputs);
      if (r.status !== "SUCCESS") throw new Error(`enter ${r.status.toLowerCase()} (tx ${r.txHash})`);
      return r;
    },
    (r) => `PassGranted in ledger ${r.ledger}`,
  );

  const cleared = await step(
    "check",
    () => corridor.isCleared(PASS_CORRIDOR_ID, witness.nullifier),
    (ok) => (ok ? "is_cleared returns true" : "is_cleared returned false"),
  );

  return {
    nullifier: witness.nullifier,
    issuerId: issuerIdOf(publicKey(TEST_ISSUER_KEY).x, publicKey(TEST_ISSUER_KEY).y),
    proofBytes: proof.proof.length,
    txHash: entered.txHash,
    account: signer.publicKey(),
    cleared,
    proveMs,
    replay: async () => {
      try {
        const r = await submitEnter(CFG, signer, PASS_CORRIDOR_ID, proof.proof, witness.publicInputs);
        return r.status === "SUCCESS" ? "unexpected: the replay was accepted" : `rejected on chain (${r.status})`;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return /Contract, #12\b/.test(msg) ? "rejected: NullifierUsed (contract error #12)" : `rejected: ${msg.slice(0, 160)}`;
      }
    },
  };
}
