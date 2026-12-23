// The help text. Someone with nothing but the installed CLI, a person or an agent, should be
// able to use it correctly from `--help` alone: what a command does, whether it can move money,
// who is meant to run it, one example, what it prints and how it exits. Every command gets the
// same sections in the same order, through explain(), so a reader learns where to look once.

import type { Command } from "commander";
const WIDTH = 100;

export interface Explanation {
  /** Whether the command can move money, and under what condition. */
  money: string;
  /** Owner, agent, or either; and what that means here. */
  who: string;
  examples: string[];
  /** What goes to stdout, with and without --json. */
  prints: string;
  /** The codes this command can exit with. */
  exits: string;
  /** Anything else a reader needs before running it. */
  notes?: string[];
  examplesFirst?: boolean;
}

/** Add the standard sections to a command's --help. */
export function explain(command: Command, e: Explanation): Command {
  const examples = ["Example:", ...e.examples.map((example) => `  $ ${example}`)];
  const lines = [
    "",
    ...(e.examplesFirst ? [...examples, ""] : []),
    ...(e.notes ?? []).flatMap((note) => [...wrapKeepingLines(note), ""]),
    ...wrap(`Moves money: ${e.money}`, "  "),
    ...wrap(`Run by: ${e.who}`, "  "),
    ...(e.examplesFirst ? [] : examples),
    ...wrap(`Prints: ${e.prints}`, "  "),
    ...wrap(`Exit codes: ${e.exits} (the full table: superstables --help)`, "  "),
  ];
  command.addHelpText("after", lines.join("\n"));
  return command;
}

/** Wrap each line of `text` on its own, so its line breaks and indentation stay; a wrapped line continues at its own indent. */
function wrapKeepingLines(text: string): string[] {
  return text.split("\n").flatMap((line) => {
    const indent = /^\s*/.exec(line)![0];
    const out = wrap(line, indent, WIDTH);
    return out.length ? [indent + out[0]!, ...out.slice(1)] : [""];
  });
}

/** Greedy word wrap; continuation lines take `indent`. */
export function wrap(text: string, indent: string, width = WIDTH): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && (line + " " + word).length > width) {
      out.push(line);
      line = indent + word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) out.push(line);
  return out;
}

export const EXIT_CODE_TABLE = `Exit codes:
  0  done or pending (check state and final)
  1  failed (check the transaction and next before retrying)
  2  bad input
  3  refused
  4  paid, not delivered. Do not pay again.
  5  unknown. Do not pay again. Check status and receipts for pay, reconcile or wait for budget.`;

export const MAIN_HELP = `
Mainnet by default. --testnet uses test tokens. The agent can request approval. Only the owner approves.

Budgets
  The owner grants an on-chain limit. The agent key signs purchases within it.
  superstables budget setup --rail evm --key-store os-keychain
  superstables budget --help                            all budget commands and next steps

Single purchase on superstables.com
  The owner signs in and approves one purchase from any device.
  superstables budget find --once --testnet --chain base-sepolia
  superstables budget buy-once --testnet --service superstables-demo-market-data --param asset=BTC --max 0.01

Single purchase on your machine
  The owner approves each payment in their wallet. \`superstables setup\` is for pay only.
  superstables setup                                    owner, once
  superstables doctor
  superstables find "btc price"
  superstables quote --testnet 'https://www.superstables.com/api/demo/market?asset=BTC'
  superstables pay --testnet <quote-id>
  superstables status --testnet <attempt-id>

Output and configuration
  With --json, commands that support it write one JSON value to stdout and progress to stderr.
  See docs/install.md#environment-variables for settings and environment variables.

${EXIT_CODE_TABLE}
`;
