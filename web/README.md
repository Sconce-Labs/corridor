# corridor-web

The public site for Corridor — what it is, how it works, live testnet state,
**Get a pass** (the holder flow, end to end, in the browser), and an operator
**clearance checker** that calls `corridor_attestation.is_cleared` read-only.

Deployed to Vercel from the repo root (`../vercel.json` builds this directory).

```bash
npm install
npm run dev        # local dev server
npm run build      # -> dist/
npm run preview    # serve the build
npm run typecheck
```

## Layout

| File | Role |
|------|------|
| `src/App.tsx` | the whole page — hero, how-it-works, live panel, checker, privacy, footer |
| `src/corridor.ts` | read-only Soroban client (RPC simulation, no wallet) |
| `src/config.ts` | contract addresses — **keep in sync with `corridor-contracts/deployments/testnet.json`** |
| `src/GetAPass.tsx`, `src/pass.ts` | Get a pass: secret → test-issuer credential → witness → Noir 1.0.0-beta.9 + bb.js 0.87.0 UltraHonk proof (keccak) → `enter` from a friendbot account → `is_cleared`. Loaded on demand |
| `src/corridor_eligibility.json` | `nargo compile` (1.0.0-beta.9) of corridor-circuits `corridor_eligibility` at `59c7da5`; its keccak verification key is byte-identical to the one corridor `0x…04` pins |
| `vendor/corridor-verify/` | a built `@corridor/verify`, refreshed with `scripts/vendor-sdk.sh <corridor-sdk checkout>`; `package.json` records the SDK commit |
| `src/Logo.tsx` | the Corridor mark, inlined |
| `public/favicon.svg` | copied from `../assets/favicon.svg` |

After a testnet redeploy, update `src/config.ts` (and `corridor-sdk/src/networks.ts`).
