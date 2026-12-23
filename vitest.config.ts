import { readFileSync } from "node:fs";
import { relative } from "node:path";
import { defineConfig } from "vitest/config";
import { BaseSequencer, type TestSpecification } from "vitest/node";

// Seconds each test file took (scripts/test-durations.mjs writes it). The suite is limited by its total time over the workers,
// so the longest files go first and the workers finish together. Without this, a run with no vitest cache of the last run's
// times (a fresh install, CI) starts the largest files by size first and ends with one worker on a long file, about 80 s later.
// A file not listed yet goes first, in vitest's own order, since it may be long.
const DURATIONS: Record<string, number> = JSON.parse(readFileSync(new URL("./test/durations.json", import.meta.url), "utf8"));
class LongestFirst extends BaseSequencer {
  async sort(files: TestSpecification[]) {
    const seconds = (f: TestSpecification) => DURATIONS[relative(f.project.config.root, f.moduleId)] ?? Infinity;
    return (await super.sort(files)).sort((a, b) => seconds(b) - seconds(a) || 0);
  }
}

// Test files that start the CLI or other processes and take ten seconds or more on the CI runner.
// `npm run test:fast` skips them; `npm test` and the CI full workflow (nightly and on demand) run everything. A new test file is fast until it is listed here.
// test/budget/guidance.test.ts and test/cli/cli.test.ts are slow but stay in the fast run: they hold the --help and guide text to the
// commands, so a wording change breaks them, and `superstables-release ship` runs the fast tests before a release.
const SLOW = [
  "test/budget/agent-binding.test.ts",
  "test/budget/agent-key-store.test.ts",
  "test/budget/approvals-takeover-generation.test.ts",
  "test/budget/approvals-token.test.ts",
  "test/budget/cli-approval-abandon.test.ts",
  "test/budget/approve-reset.test.ts",
  "test/budget/chain-gate.test.ts",
  "test/budget/chain-guard.test.ts",
  "test/budget/cli-hosted-rails.test.ts",
  "test/budget/cli-hosted-resume.test.ts",
  "test/budget/cli-hosted.test.ts",
  "test/budget/cli-once.test.ts",
  "test/budget/cli.test.ts",
  "test/budget/evm-purchase-checks.test.ts",
  "test/budget/evm-rpc-order.test.ts",
  "test/budget/evm-quorum.test.ts",
  "test/budget/hosted-cancel.test.ts",
  "test/budget/hosted-sink-fuzz.test.ts",
  "test/budget/hosted-sink.test.ts",
  "test/budget/hosted.test.ts",
  "test/budget/journal-durability.test.ts",
  "test/budget/journal-shape.test.ts",
  "test/budget/journal-unreadable.test.ts",
  "test/budget/link-gate.test.ts",
  "test/budget/lock-macos-side-effects.test.ts",
  "test/budget/lock-recovery.test.ts",
  "test/budget/once-not-final.test.ts",
  "test/budget/operation-races.test.ts",
  "test/budget/owner-finality.test.ts",
  "test/budget/owner-page-facts-rails.test.ts",
  "test/budget/owner-rpc.test.ts",
  "test/budget/read-caps-cli.test.ts",
  "test/budget/recovery-cli.test.ts",
  "test/budget/revoke-always.test.ts",
  "test/budget/rotate.test.ts",
  "test/budget/rpc-error-text.test.ts",
  "test/budget/setup-owner.test.ts",
  "test/budget/site-anchor.test.ts",
  "test/budget/solana-tempo-quorum.test.ts",
  "test/budget/tempo-challenges.test.ts",
  "test/budget/tempo-push.test.ts",
  "test/budget/tempo-rpc.test.ts",
  "test/cli/owner-settings-command.test.ts",
  "test/cli/wallet-encrypted.test.ts",
  "test/cli/owner-settings-sign.test.ts",
  "test/cli/seller.test.ts",
  "test/core/browser-signer.test.ts",
  "test/core/rpc-quorum-status-cli.test.ts",
  "test/core/wallet-public-rpc.test.ts",
  "test/core/wallet-signer-cancel.test.ts",
  "test/scripts/supply-chain-pack.test.ts",
  "test/wallet/daemon-gate.test.ts",
];

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    setupFiles: ["test/setup-offline.ts"],
    exclude: [
      ...(process.env.SUPERSTABLES_LIVE ? [] : ["test/live/**"]),
      ...(process.env.SUPERSTABLES_TEST_TIER === "fast" ? SLOW : []),
    ],
    testTimeout: 20_000,
    hookTimeout: 20_000,
    sequence: { sequencer: LongestFirst },
  },
});
