// Writes transcript.json: the main path (first `next` each time) of the interview, for the printable TEXTBOOK.md.
// build.py runs in a Python-only container, so it reads this file instead of the .mjs data.
// Run `node export-transcript.mjs` after editing interview-data.mjs or arch-data.mjs; the node tests fail when it is stale.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { nodes, startId } from './interview-data.mjs';
import { stages } from './arch-data.mjs';
import { mainPath, PHASES } from './logic.mjs';

export function buildTranscript() {
  const { ids } = mainPath(nodes, startId);
  return {
    turns: ids.map((id, i) => {
      const n = nodes[id];
      return {
        n: i + 1, id, phase: PHASES[n.phase], timeHint: n.timeHint, stage: n.stage,
        stageTitle: stages.find((s) => s.n === n.stage).title,
        interviewer: n.interviewer, candidate: n.candidate, why: n.why, probing: n.probing, pitfalls: n.pitfalls,
      };
    }),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = fileURLToPath(new URL('./transcript.json', import.meta.url));
  writeFileSync(file, `${JSON.stringify(buildTranscript(), null, 1)}\n`);
  console.log(`Wrote transcript.json (${buildTranscript().turns.length} turns)`);
}
