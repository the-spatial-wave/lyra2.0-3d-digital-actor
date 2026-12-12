// Valida un GLB con il Khronos glTF Validator e stampa un riepilogo.
import { validateBytes } from 'gltf-validator';
import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2];
const report = await validateBytes(new Uint8Array(readFileSync(file)), { maxIssues: 200 });
const { numErrors, numWarnings, numInfos, numHints, messages } = report.issues;
console.log({ numErrors, numWarnings, numInfos, numHints });
const counts = {};
for (const m of messages) counts[`${m.severity}:${m.code}`] = (counts[`${m.severity}:${m.code}`] || 0) + 1;
console.log(counts);
console.log(JSON.stringify(report.info, null, 1));
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(report, null, 1));
