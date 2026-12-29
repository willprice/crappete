import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

interface Outcome {
  summary: string;
  scenario: 'Baseline' | { Mutant: { name: string; package: string } };
}
interface Results {
  total_mutants: number;
  caught: number;
  missed: number;
  timeout: number;
  unviable: number;
  cargo_mutants_version: string;
  outcomes: Outcome[];
}

const directory = process.env.MUTANTS_OUTPUT ?? 'mutants.out';
const resultsPath = join(directory, 'outcomes.json');
const exitCode = process.env.MUTANTS_EXIT_CODE ?? 'unknown';
let report = '# Rust mutation testing\n\n';
report += `cargo-mutants exit code: **${exitCode}**\n\n`;

if (existsSync(resultsPath)) {
  const results = JSON.parse(readFileSync(resultsPath, 'utf8')) as Results;
  report += `Tool version: ${results.cargo_mutants_version}\n\n`;
  report += '| Outcome | Count |\n| --- | ---: |\n';
  for (const [label, count] of [
    ['Caught', results.caught],
    ['Missed', results.missed],
    ['Timed out', results.timeout],
    ['Unviable', results.unviable],
    ['Total', results.total_mutants],
  ]) {
    report += `| ${label} | ${count} |\n`;
  }
  const viable = results.caught + results.missed;
  if (viable > 0) {
    report += `\nCaught / completed viable mutants: **${((100 * results.caught) / viable).toFixed(1)}%**.\n`;
  }
  for (const [summary, heading] of [
    ['MissedMutant', 'Surviving mutations'],
    ['Timeout', 'Timed-out mutations'],
  ]) {
    const outcomes = results.outcomes.filter(
      (outcome) => outcome.summary === summary && outcome.scenario !== 'Baseline',
    );
    if (outcomes.length) {
      report += `\n## ${heading}\n\n`;
      for (const outcome of outcomes) {
        if (outcome.scenario !== 'Baseline') {
          report += `- ${outcome.scenario.Mutant.name.replaceAll('`', "'")}\n`;
        }
      }
    }
  }
  writeFileSync(join(directory, 'report.md'), report);
} else {
  report += 'No mutation results were produced. Check the mutation step log.\n';
}

console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
}
