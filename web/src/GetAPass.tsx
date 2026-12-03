import { useState } from "react";
import { PASS_CORRIDOR_ID, stellarExpertTx } from "./config";
import type { PassResult, StepEvent, StepId } from "./pass";

const STEPS: { id: StepId; title: string; who: string }[] = [
  { id: "secret", title: "Make a holder secret and blind it", who: "You" },
  { id: "issue", title: "Get the blinded request signed", who: "Test issuer" },
  { id: "witness", title: "Read the corridor’s policy and build the witness", who: "You" },
  { id: "prove", title: "Prove eligibility in zero knowledge", who: "You" },
  { id: "fund", title: "Create a throwaway testnet account", who: "Friendbot" },
  { id: "enter", title: "Submit the proof to corridor_attestation.enter", who: "Stellar" },
  { id: "check", title: "Ask is_cleared, as an operator would", who: "Stellar" },
];

const fmt = (ms?: number) => (ms === undefined ? "" : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);
const short = (h: string) => `${h.slice(0, 12)}…${h.slice(-8)}`;

export function GetAPass() {
  const [events, setEvents] = useState<Partial<Record<StepId, StepEvent>>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PassResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [replay, setReplay] = useState<string | null>(null);
  const [replaying, setReplaying] = useState(false);

  async function run() {
    setBusy(true);
    setEvents({});
    setResult(null);
    setError(null);
    setReplay(null);
    try {
      // Loaded on demand: the prover's WebAssembly is several MB.
      const { getPass } = await import("./pass");
      const r = await getPass((e) => setEvents((prev) => ({ ...prev, [e.id]: e })));
      setResult(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function tryReplay() {
    if (!result) return;
    setReplaying(true);
    setReplay(await result.replay());
    setReplaying(false);
  }

  return (
    <section className="band" id="pass">
      <div className="wrap">
        <h2>Get a pass</h2>
        <p className="sub">
          Run the holder’s side of Corridor in this tab. A real zero-knowledge
          proof is generated here and verified on chain by the UltraHonk
          verifier, and corridor <code>0x…04</code> on testnet grants a pass.
          Your holder secret never leaves the page.
        </p>

        <div className="grid-2">
          <div className="card">
            <ol className="pass-steps">
              {STEPS.map((s) => {
                const e = events[s.id];
                return (
                  <li key={s.id} className={`pass-step ${e?.state ?? "idle"}`}>
                    <span className="pass-mark" aria-hidden="true">
                      {e?.state === "done" ? "✓" : e?.state === "failed" ? "✕" : e?.state === "running" ? <span className="spin" /> : "·"}
                    </span>
                    <div>
                      <div>
                        {s.title} <span className="muted">· {s.who}</span>
                        {e?.ms !== undefined && <span className="muted pass-time"> {fmt(e.ms)}</span>}
                      </div>
                      {e?.detail && <div className="muted pass-detail">{e.detail}</div>}
                    </div>
                  </li>
                );
              })}
            </ol>
            <button className="btn btn-primary" onClick={run} disabled={busy} type="button">
              {busy ? (
                <>
                  <span className="spin" /> working…
                </>
              ) : result ? (
                "Get another pass"
              ) : (
                "Get a pass"
              )}
            </button>
            {busy && events.prove?.state === "running" && (
              <p className="muted pass-detail">Proving takes from a few seconds to a minute, depending on this device.</p>
            )}

            {result && (
              <div className={"result " + (result.cleared ? "ok" : "no")}>
                <strong>{result.cleared ? "✓ Pass granted and cleared" : "✗ Entered, but not cleared"}</strong>
                <div className="muted" style={{ marginTop: 6 }}>
                  nullifier <code>{short(result.nullifier)}</code>
                  <br />
                  transaction{" "}
                  <a href={stellarExpertTx(result.txHash)} target="_blank" rel="noreferrer">
                    {short(result.txHash)}
                  </a>
                  <br />
                  proof {result.proofBytes.toLocaleString("en-US")} bytes, made in {fmt(result.proveMs)}
                </div>
                <button className="btn" onClick={tryReplay} disabled={replaying} type="button" style={{ marginTop: 10 }}>
                  {replaying ? "submitting again…" : "Replay this proof"}
                </button>
                {replay && <div className="muted" style={{ marginTop: 6 }}>{replay}</div>}
              </div>
            )}
            {error && !result && (
              <div className="result err">
                <strong>Stopped</strong>
                <div className="muted" style={{ marginTop: 6 }}>{error}</div>
              </div>
            )}
          </div>

          <div className="card">
            <h3>What is real here</h3>
            <p className="muted">
              The proof, the on-chain verification and the pass are real. The
              circuit checks the issuer’s Schnorr signature, the tier, expiry and
              revocation floor, and derives a one-time nullifier,{" "}
              <code>Poseidon2(holder_secret, corridor_id)</code>, without
              revealing any of them.
            </p>
            <p className="muted">
              <strong>The issuer is a test key.</strong> Corridor{" "}
              <code>{short(PASS_CORRIDOR_ID)}</code> accepts the SDK’s published
              test issuer, so anyone can get a demo pass. A real corridor
              accepts only licensed issuers, which sign after doing KYC.
            </p>
            <p className="muted">
              <strong>The account is visible.</strong> A throwaway account pays
              for <code>enter</code>, and it appears next to the pass on chain.
              In production a fee-sponsoring relayer submits instead (milestone
              M6), so no holder account is linked.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
