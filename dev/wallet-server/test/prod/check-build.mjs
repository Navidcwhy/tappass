import { makeDb, fingerprints, PROD } from "/home/claude/wallet-spike/test/prod/build.mjs";
const { db, made } = await makeDb();
const fp = await fingerprints(db);
let bad = 0;
for (const [n, want] of Object.entries(PROD)) {
  const ok = fp[n] === want;
  if (!ok) bad++;
  console.log(ok ? "OK " : "FEL", n.padEnd(26), fp[n], want, made[n]);
}
console.log(bad ? `${bad} skiljer sig` : "alla lika med produktionen");
