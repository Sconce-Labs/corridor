/**
 * Re-run every check the Noir circuit performs, in TypeScript, against a
 * witness. Not a substitute for the ZK proof (it does not hide anything) — a
 * fast local sanity gate so a bad witness never reaches the prover.
 */
import type { EligibilityWitness } from "./types.js";
export interface LocalCheck {
    ok: boolean;
    failures: string[];
}
export declare function verifyWitnessLocally(w: EligibilityWitness): LocalCheck;
