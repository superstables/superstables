# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.4.9] - Clearer CLI help and budget recovery

- Shortened CLI help and clarified when to wait, reconcile a purchase or check a partially completed budget approval.

## [1.4.8] - Updated client guides and CLI help

- Clarified mainnet key storage, Tempo payments and Robinhood Chain settlement in the guides. The uninstall instructions now warn about funds on all chains.

- Corrected CLI examples for budget setup and testnet purchases. The guides now distinguish the chains and tokens available through the CLI and through HTTP and MCP on superstables.com.

## [1.4.7] - Budget purchase checks on a rate-limited RPC

### Fixed

- **Budget purchases on a rate-limited RPC:** `budget buy` and `budget reconcile` on EVM chains now read the transaction the seller named and accept it only when its receipt on chain carries the purchase's own authorization and transfer. Rate-limited log searches could leave a settled purchase `unknown`.
- **`budget buy` settlement checks:** EVM purchases use shorter log searches and show progress while checking payment on chain. Unresolved payments remain `unknown`; run `budget reconcile` again later.

### Changed

- **`unknown` says where to look:** unresolved EVM settlement checks now include the agent's explorer address in `next`, plus the seller's transaction when provided.
- **Skill:** Base (mainnet) budget setup explains gas, the expected finality wait and checking the agent's address in the wallet.

## [1.4.6] - Budget fee token and stablecoin list

### Changed

- **Tempo mainnet:** Available again, with budgets in OUSD (`--chain tempo`).
- **The agent pays its Tempo network fee in the budget token:** The keychain counts a fee the account pays against the key's limit on the fee token, so a fee in any other token fails with `SpendingLimitExceeded`. `budget buy` now names the budget token as the fee token, and refuses (before anything is sent) a signed payment that names another or none, unless the seller pays the fee. Before, an owner whose wallet set another fee token could not pay from the budget.
- **`pay` takes OUSD:** The default policy's `stablecoins` list is `[USDC, pathUSD, OUSD, USDG]`. A `policy.yaml` that writes its own list keeps it; add OUSD there to pay in it.

### Fixed

- **Tempo grant and revoke fee check:** With no fee token set in the owner's FeeManager, the check before the link follows Tempo's own order since T13: pathUSD if it covers the fee, else OUSD. Before, an owner with only OUSD was refused. With a fee token set, that token must cover the fee, as on chain.
- **`budget status` on Tempo:** reads the remaining amount in the chain's token (it read only amounts printed in pathUSD).

## [1.4.5] - Smart-account budgets and Base lookups

### Fixed

- **Smart-account budget steps:** Accept MetaMask delegated calls on Base, Arc, Arbitrum One, Polygon, Ethereum and Robinhood Chain with each chain's pinned contract code.
- **Base payment lookups:** `status` and budget steps can again search up to a day of Base and Base Sepolia blocks. After the move to 0.2-second blocks, the limit had fallen to about 2 hours 24 minutes.

## [1.4.4] - Mainnet chains

### Changed

- **Tempo mainnet:** Temporarily disabled; it will be turned back on soon. Tempo Moderato with `--testnet` is unchanged.

## [1.4.3] - Budget steps waiting for finality

`budget wait` says when a budget step is in a block and waiting for finality.

### Fixed

- **`budget wait` on a step in a block:** While superstables.com reports a budget step in a block that is not final yet, `wait` answers `landed` (exit 0, `final: false`), not `unknown` (exit 5). `reason` names the block and the chain, and how long the chain usually takes after inclusion to make it final: for example, "in block 38514772 on Base, waiting for finality: Base usually takes about 20 minutes after inclusion to make it final". `next` says the owner has nothing to do and to run `wait` again later. The time comes from superstables.com when it sends one, else from the client's own measured times.

### Changed

- **Finality times:** Measured again on 19 Nov 2026: Base about 20 minutes, Arbitrum One and Robinhood Chain about 17, Ethereum about 16.

## [1.4.2] - Mainnet by default

Mainnet by default; `--testnet` makes a run testnet-only.

### Changed

- **Mainnet by default:** The client uses mainnets with no setting: Base, Tempo and Solana are the default chains. `--testnet` (or `SUPERSTABLES_TESTNET=1`) makes a run testnet-only, with test tokens; without it a testnet chain is refused, and the refusal names the flag. `SUPERSTABLES_ALLOW_MAINNET` is no longer read. Existing testnet budgets need `--testnet` on every command, and commands the client prints for a testnet carry it. A mainnet budget's agent key must be in the OS keychain, so a first `budget setup` on a mainnet needs `--key-store os-keychain`, as the refusal says. An invalid `SUPERSTABLES_TESTNET` refuses every chain.
- **Skill and plugin:** A single purchase through the connector can be on a mainnet, and the owner approves it in their wallet. The skill uses a testnet only when the owner asks for one, with `--testnet`, and still names the network and the amount before the owner approves.
- **Mainnet notes removed:** The local approval pages no longer show a note under a mainnet payment, and messages to the owner no longer add a line after the mainnet amount. The network and the amount stay. On a testnet the line is "This uses test tokens."
- **Testnet-only commands:** `seller top-up` (Base Sepolia) and Solana `budget rotate` (devnet) say to run again with `--testnet`.

## [1.4.1] - Mainnet quote label and find notes

Testnet by default. Only the operator opens mainnet, with `SUPERSTABLES_ALLOW_MAINNET=1`; agents never set it.

### Fixed

- **Mainnet quotes:** With the operator's switch on, `quote` names a mainnet's network with "(mainnet)", as it names a testnet's with "(testnet)". For example: `Base (mainnet)`.
- **Hidden listings in `find`:** The note under `find` says why listings are not shown. When the index does not record the request parameters that `pay` needs (`pay: with params`), the note says so. It no longer blames the switch while the switch is on. A listing on a mainnet is shown or hidden by the same rule as a listing on a testnet. `find --all` lists every listing.

### Changed

- **Mainnet wording:** Messages to the owner, the approval pages, `--help` and the skill name a mainnet the way wallets do, with the amount and token: for example, `5 USDC on Base (mainnet).` The agent still names the mainnet and the amount before the owner approves. Testnets keep `(testnet)` and say they use test tokens.
- **Network named once:** A message to the owner about an approval, a Single purchase, a spent budget or a settled payment names the mainnet once, next to the amount, and then says only the operator turns mainnet on.

## [1.4.0] - Mainnet behind the operator switch, purchase reports

Testnet by default. Only the operator opens mainnet, with `SUPERSTABLES_ALLOW_MAINNET=1`; agents never set it. Payments there move real money, and this client's tests have made none on a mainnet yet.

### Added

- **Mainnet:** With the switch on, `pay` and Budgets support the mainnets listed in [Mainnet](docs/security.md#mainnet): Base, Arc, Arbitrum One, Polygon, SKALE Base, Ethereum and Robinhood Chain on the EVM rail, Tempo on the Tempo rail and Solana on the Solana rail. On SKALE Base and Robinhood Chain, you name your own RPC node first (`superstables owner settings rpc`). The approval pages say when the money is real. A mainnet agent key must be in the OS keychain (`setup --key-store os-keychain`).
- **Purchase reports:** After a budget purchase settles, the client reports it to the linked site when the site supports reports. A failed report leaves the purchase result unchanged. Set `SUPERSTABLES_PURCHASE_REPORTS=off` to stop reporting. See [what is sent](docs/budget.md#approve-on-superstablescom-instead).
- **Tempo:** The Tempo budget can sign requests to the site with its agent key, as the EVM and Solana budgets do.

### Changed

- **Mainnet checks:** The per-chain approval in the manifest, the mainnet caps and the chain list in the owner's signed settings no longer apply. With the switch on, a mainnet still has to pass the chain gate: the chain id, the token's facts, a finality profile, RPCs that can decide a verdict, and the pause. Your spending policy and budget limits still apply.
- **Budgets on Tempo and Solana mainnet:** With the switch on, `--rail tempo --chain tempo` and `--rail solana --chain solana` hold budgets in real pathUSD and USDC. A Tempo mainnet agent key lives only in the OS keychain: `setup --rail tempo --chain tempo --key-store os-keychain` creates it there and records its address in a separate file, so a Tempo Moderato key file is not touched. Mainnet has no faucet: the owner adds the tokens to their wallet.
- **Single purchase on mainnet:** With the switch on, `buy-once` also pays on Base, Arc and Robinhood Chain when superstables.com lists a service there. A pause stops a new purchase before its request is created. A mainnet purchase read after the switch is turned off still shows its own chain, and is reported paid only when this client reads the payment on that chain.
- **Agents on mainnet:** With the switch on, the skill lets an agent pay on a mainnet when the owner asks for that chain, or for a service on it, and the agent says the money is real before the owner approves. With the switch off, the agent refuses a mainnet and offers a testnet. Agents still never set the switch.

## [1.3.0] - Setup and status commands, update guidance

Testnet only.

### Added

- **First run:** Claude Code can start with `/superstables:setup` or check an account and budget with `/superstables:status`.

### Changed

- **Getting started:** The README lists the install routes together, and the plugin has its own guide.
- **Connector tools:** The skill now names the tools to list and cancel purchase requests.
- **Budget purchase refusals:** When an EVM seller asks more than the ceiling, the result says what happened and how to find another service.
- **Updates:** Interactive `superstables doctor` checks npm for a newer release; `SUPERSTABLES_NO_UPDATE_CHECK=1` disables the check. The install guide explains how to update or remove each install.

### Fixed

- The CLI reports that it needs Node 22 or newer when started on an older Node version. Packaged launchers also show this message on Node 8 and 10.

## [1.2.0] - One skill, mainnet signing disabled

Testnet by default.

### Changed

- **Mainnet signing:** Signing on a mainnet chain now also needs a checked mainnet manifest that says signing is live and approves the chain, and it stops while mainnet is paused (`SUPERSTABLES_MAINNET_PAUSE`, or a `mainnet-paused` file in the client's home folder). An approved chain has a cap for one payment or grant and a cap for any 24 hours. This release ships the manifest off, so no mainnet chain is signable, with or without `SUPERSTABLES_ALLOW_MAINNET`. Testnets are unaffected.
- **Skill zip:** `superstables-skill-<version>.zip` now ships the same `superstables` skill as the plugin, so there is one skill, and it unpacks to `superstables/`.

## [1.1.3] - Approval link timeouts and final transactions

Testnet only.

### Fixed

- **Approval links on superstables.com:** When creating approval links directly, `superstables budget setup`, `grant`, `fund-agent` and `revoke` now ask the site for the `--timeout` you gave, up to one hour, instead of always using its 10-minute window. When the site adjusts the request to its own limits, the CLI relays its notice. Sites that do not advertise support keep the previous behaviour. Requests prepared with `--sign-only` keep the site's default window.
- **Budget commands while the chain makes a transaction final:** `budget wait` on an owner command that landed (`state: "landed"`, or a `setup` with a landed step) now returns `final: false` and `chain_final: false`, and its `next` no longer says there is nothing to do: the owner has nothing more to approve, and the next owner command should start only once the chain has made it final. A new owner command refused while an earlier command is checking a reported transaction now says so in `reason` and `next`, instead of saying the approval waits for the owner.

## [1.1.2] - Removable spend caps and Budgets-first help

Testnet only.

### Upgrade

- **Policy migration:** in a `policy.yaml` that sets any rule, a `caps.per_call` or `caps.per_day` that is missing, `null`, `~` or blank now removes that cap; previously it used the default. Such a file with no `caps` section has no caps. To keep those limits, write them as amounts before upgrading. A missing file, or one that is empty or only comments, keeps the default caps, and `quote`, `doctor` and a policy refusal now say so.

### Changed

- **Spend policy:** `setup` writes the starting limits (0.05 USDC per payment, 1 USDC per UTC day) with a line saying how to change or remove them, and prints them. A policy refusal names the rule that refused (`caps.per_call`, `caps.per_day` or `kill_switch`) and says how to change it.
- **CLI help:** `superstables --help` now describes Budgets first, then Single purchase on your machine (`pay`) and Single purchase on superstables.com (`budget buy-once`). `owner settings sign` also lists your enabled chains among what your wallet signs. `budget recover` now says stranded funds instead of stranded USDC, since on Robinhood Chain Testnet it returns USDG.
- **Single purchase on superstables.com:** help and docs now describe owner-approved purchases and optional account limits. New accounts have no limits; where owner controls are shown, the owner can set per-payment and per-day limits up to 1,000 each or leave them unset. Budgets approved on superstables.com go up to 1,000 in the chain's test token, or less where an owner-set limit applies.
- **Docs and skills:** the plugin descriptions mention Budgets. The skills have the agent show the account wallet line with a budget approval link, and tell chat apps to point owners to Claude Code, Codex or another agent that can run commands. The install page says the Get started prompt installs the plugin in Claude Code and Codex, and the skill zip in other agents that run commands. The budget guide lists Robinhood Chain Testnet among the chains for approval on superstables.com.

## [1.1.1] - Chat-app guidance and single purchase limits

Testnet only.

### Changed

- **Docs and skill text:** Cursor is no longer offered in the README or install guide; use the Get started prompt in other agents that run commands. The README calls the app Claude; its plugin zip remains `superstables-plugin-claude-apps-<version>.zip`.
- **Chat apps:** the README and install guide now explain how Grok Bot connects through the connector and what it can and can't do. The skill directs chat apps to request purchases through the connector only and show the account's wallet line with every approval link.
- **Single purchase limits:** docs and skills clarify the limits on superstables.com: 0.05 per payment and 1 per day, counting USDC, USDG and pathUSD token units together across chains. Owners cannot change these limits on the site today. `budget buy-once --help` now lists Robinhood Chain Testnet and USDG.

## [1.1.0] - Plugin installation and budget guidance

Testnet only.

### Changed

- **Plugin zips:** this release attaches one plugin zip per app, each with a `.sha256` file, and the plugin has the same name, description and icon in every app. Installation is checked in Claude Code and Codex. The README gives the installation steps and explains how to replace an older local marketplace.
- **Budgets through the connector:** the plugin skill now uses available connector tools to find budget services, check listed prices, read status and follow approvals. Setup, grants and budget purchases still need the CLI on your machine; chat apps are instructed to decline those operations. The skills treat the amount you specify as the whole budget and require your agreement before requesting a single purchase after a budget purchase is refused.
- **Single purchase and approval links:** the plugin skill uses the connector first and shows the account wallet line when the connector returns one with a purchase or budget-request approval link. It follows purchase status in the same turn when the app can show the link before the turn ends; otherwise it waits for you to say you approved. For a purchase on the wrong account, it explains how to reconnect; Codex also needs a new session.

### Fixed

- **Older EVM owner records:** `budget doctor` identifies a stale owner address in the agent key file and gives the setup command to repair it. Rotation stops before retiring the key when that mismatch is found. Setup removes the stale line once the recorded owner is backed by a signature.
- On Base Sepolia, budget and owner-action messages now say a block usually takes about 20 minutes to become final, and `budget wait` explains that an earlier `unknown` does not establish failure. The finality check is unchanged.
- `superstables budget doctor` now fails when it finds an owner key file for the selected rail, whatever its permissions, and no longer opens it.

## [1.0.0] - Agent plugin, seller tools and safer payments

Testnet by default. The mainnet gate is controlled by SUPERSTABLES_ALLOW_MAINNET; leave it unset for now. No mainnet chain is payable in this release, even with the switch enabled.

### Upgrade and recovery

- **Custom approval sites and RPCs:** `SUPERSTABLES_ALLOW_SITE` is no longer read. Use `superstables owner settings` in the owner's terminal to allow another approval site or configure trusted RPCs. Environment variables alone no longer authorize replacements for owner actions or an unpaid verdict. See [owner settings](https://github.com/superstables/superstables/blob/v1.0.0/docs/install.md#owner-settings).
- **Spend policies:** run `superstables policy show`. Invalid rules now stop payments; caps require plain decimals with at most six decimal places. Empty files and omitted caps use the defaults: 0.05 USDC per payment and 1 USDC per day. Your account's `~/.superstables/policy.yaml` also applies when another policy or client home is selected. Policy remains a software check, editable by a process running as you.
- **Seller terms:** use HTTPS, except for HTTP on this machine, including for `SUPERSTABLES_INDEX_URL`, `SUPERSTABLES_CATALOGUE_URL` and `SUPERSTABLES_DEMO_SERVICE_URL`. Retake older EVM quotes. EVM budget purchases now accept authorization lifetimes of 30–600 seconds. Tempo budget purchases refuse malformed, reused or overly long challenges and unsupported payment routes; custom RPCs must answer for the expected testnet.
- **Local wallet and approval links:** new local-wallet keys are encrypted by default; unattended initialization needs an explicit `wallet init --no-passphrase`. `wallet encrypt` converts an existing key; version 0.4.0 cannot read encrypted keys. Restart `wallet serve` after upgrading or encrypting: agents now use a private socket by default. Over SSH, use `wallet serve --tcp`, its printed forwarding command and `SUPERSTABLES_WALLET_URL` on the agent's side. Browser-wallet approvals now choose a port per client home: replace fixed 4412 forwarding with the port printed by `pay`. Capture the approval link when printed; `status` and new records no longer repeat it. See [local-wallet setup](https://github.com/superstables/superstables/blob/v1.0.0/docs/install.md#the-local-wallet-for-a-machine-with-no-browser).
- **Files:** unsafe home, payment-record, wallet and budget folders are refused before writes. Inspect the named folder before applying the reported permission fix. The local wallet's agent token must be a private regular file. `doctor` reports unreadable record lines, which are skipped and do not count toward the daily cap.
- **Scripts and recovery:** owner actions can return `landed`, exit 0, with `final: false`; check finality before granting again. An empty EVM or Solana budget is not proof of revocation. Revoke and recovery may need an owner transaction and gas even when the allowance reads zero. Unclear cancellations, unreadable journals and inconclusive chain reads answer `unknown` (exit 5): check the original operation before paying again. For an existing EVM or Solana key with no recorded owner, run `budget setup --hosted` to link first, then grant separately. Older Tempo journals are not repaired by upgrading. A paid Single purchase on superstables.com holds the next purchase until chain finality unless the owner stops waiting. See [results and owner recovery](https://github.com/superstables/superstables/blob/v1.0.0/budget/CLI.md).
- **Stopped budget approvals:** `budget wait` can resume recorded EVM `setup`, `grant`, `revoke` and `fund-agent` requests on superstables.com after their worker stops. It reuses the request and preserves payment evidence. Unresolved approvals remain `unknown` and block other owner commands on that chain. Agents must stop and ask the owner. An owner can give up a background approval with `budget wait --id ID --abandon` in their terminal: this frees the chain but neither cancels the request on the site nor undoes a transaction. Tempo and Solana do not resume this way. See [approval recovery and replacement limits](https://github.com/superstables/superstables/blob/v1.0.0/docs/cli-budget.md#superstables-budget-wait).
- **SDK callers:** pass `amountAtomic`, `decimals` and `spentTodayAtomic` to `evaluatePolicy`; a missing daily total now refuses a capped payment. Decimal inputs are deprecated. Keep `Money.amount` and `Money.atomic` consistent, pass token decimals to `toAtomic` and `fromAtomic`, and stop reading `runner` from SDK attempts and `attempts --json`. Handle `SellerUnreachableError` from `detect()` instead of `TypeError` when a seller cannot be reached. See [SDK migration details](https://github.com/superstables/superstables/blob/v1.0.0/docs/sdk.md#spend-policy-amounts).

### Added

- **Mainnet switch:** `SUPERSTABLES_ALLOW_MAINNET` is the operator's switch for mainnet, off unless set. `1` or `true` turns it on. Unset, empty, `0` or `false` keep it off. Any other value, such as `yes` or `TRUE`, is an error that names the variable and refuses every mainnet. Every refusal of a mainnet in `quote`, `pay` and `superstables budget` names it. Agents never set it. The switch alone signs nothing: the chain must also be enabled in your signed owner settings and meet the chain gate's prerequisites. No mainnet chain is payable in this release, so the switch unlocks none yet. See [what mainnet still needs](https://github.com/superstables/superstables/blob/v1.0.0/docs/security.md#what-mainnet-still-needs).
- **Budget key protection:** EVM and Solana agent keys use files unless you opt into the OS keychain on macOS or Linux with `budget setup --key-store os-keychain`. `budget rotate --rail evm` or `--rail solana` retires the old address locally, obtains final revocation, handles open purchases and returns recoverable funds before connecting a replacement. Start with `--plan`; grant the new key separately. Revocation ends the old key's spending permission, not its control of funds already withdrawn. Keychain storage does not protect against code running as you while it is unlocked. See [key replacement](https://github.com/superstables/superstables/blob/v1.0.0/docs/security.md#replacing-a-key).
- **Agent plugin:** the [plugin package](https://github.com/superstables/superstables/tree/v1.0.0/plugin) includes one Superstables skill for using the connector and CLI, including Budgets. It configures remote MCP tools at `https://mcp.superstables.com` for finding services, requesting single purchases and reading their status, plus the budget tools described below. An account member approves and signs single purchases on superstables.com. The plugin ships through GitHub, separately from npm.
- **Budget requests signed on your machine, sent through the connector:** on EVM chains with approvals on superstables.com, `budget setup --hosted`, `grant`, `revoke` and `fund-agent` now support `--sign-only`. The agent key signs the approval request for the connector to send unchanged within five minutes. `budget wait --site-request` checks the agent and signed terms before adopting the request and following its outcome. If the signature expires before adoption, the outcome remains unknown: the connector may already have sent it. See [signed requests and recovery](https://github.com/superstables/superstables/blob/v1.0.0/budget/CLI.md#signed-here-sent-by-the-connector).
- **Budget requests from the agent plugin:** when the signed-in connector offers `submit_budget_request`, the skill routes EVM budget setup and grant requests for approval on superstables.com through it. The agent signs on your machine with `--sign-only`; the owner approves on superstables.com, and `budget wait --site-request` follows the outcome. For revocation, `request_budget_revoke` returns the owner's link to revoke on superstables.com. Without the required connector tool, the CLI uses the direct path.
- **Signed settings:** `superstables owner settings sign` records your wallet's signature over settings, policy and retired keys. For approvals using that wallet, a changed policy is refused until signed again. Approval pages show more of the seller, policy, chain and raw wallet amounts; the local wallet adds an explicit payment confirmation and `wallet open` to reopen its page.
- **Seller referrals:** eligible `budget buy` and `pay` requests carry referral headers tied to the signed payment. EVM EIP-3009 payments carry the referral in their nonce; Solana and Tempo use a memo. EVM Permit2 payments and seller-fixed Solana memos carry no referral token. Receipts record attribution, never the token. `SUPERSTABLES_REFERRALS=off` disables referrals for new payments and budget operations; retries under an existing `--op` keep their recorded attribution. See [referral formats and limits](https://github.com/superstables/superstables/blob/v1.0.0/docs/seller-referrals.md#what-the-client-sends).
- **Seller integration:** `@superstables/client/seller` reads referral headers and verifies tokens against the site's published keys. A valid token alone does not prove a purchase. `demo-service` can publish a listing claim challenge when `SUPERSTABLES_CLAIM_CHALLENGE` is set; it is off by default. See [seller referrals](https://github.com/superstables/superstables/blob/v1.0.0/docs/seller-referrals.md).
- **Seller credit:** `superstables seller credit` shows prepaid credit, recent top-ups and credit entries. `seller top-up <amount>` adds 1–1000 USDC on Base Sepolia through the usual signer, spend policy and owner approval. It checks the top-up and payment terms before signing. Another top-up is blocked while an earlier one remains unresolved: check `seller credit` and `status <attempt>` before proceeding. The seller API key goes only to the trusted site, is not printed or saved, and responses echoing it are discarded. Other sites, including staging and this machine, need owner permission. See [credit, top-up recovery and site settings](https://github.com/superstables/superstables/blob/v1.0.0/docs/seller-referrals.md#credit-and-top-ups).
- **Budget auto recovery:** with your recovery policy on superstables.com enabled, an eligible EVM or Solana budget purchase can read payment terms up to three times, then switch to the same seller on another chain. The client checks the allowance, `--max` and the site-supplied price and margin. It does not ask for approval of each switch or send the request to a different seller. Without recovery, terms are read once. Orders recorded by earlier development builds remain `unknown`; check their recorded transactions on chain before doing anything else.

### Changed and fixed

- Budget recovery waits for final evidence before returning a price that could still settle. EVM purchases sharing an agent key and chain take turns on this machine: a second `budget buy` waits up to 10 minutes, then refuses with exit 3 and nothing signed if still blocked. Arc Testnet blocks new purchases while an earlier price remains unresolved. Tempo prechecks include owner-paid network fees when they can be estimated.
- Default RPCs for budget approvals and recovery on your machine now support finalized-state reads on Arbitrum Sepolia and Robinhood Chain Testnet. Base Sepolia budget setup and grants tolerate larger gaps between RPCs' finalized blocks. Missing or conflicting required evidence still blocks confirmation. See [RPC rules and exceptions](https://github.com/superstables/superstables/blob/v1.0.0/docs/security.md#which-rpc-is-believed).
- Retrying a budget setup on superstables.com can now replace an expired link once the site confirms expiry and there is no evidence of a send. The existing agent key is kept.
- The chain check after a payment retries briefly when an endpoint lags, without paying again. A differing block hash is reported as removed only once finality reaches that block; inconclusive reads remain unchecked.
- Spend policies use exact integer comparisons, including in the local wallet, which rechecks policy when approving. Stopped unsigned payments release reservations only after the process is proven gone. Discovery explains hidden listings, owner handoffs include expiry and account guidance, and account refusals direct owners to a wallet linked to their account.
- Payment records are flushed before submission; approval pages, seller responses, journals and external text receive stricter checks. Zod is updated to 4.6.6, including x402's payment validation, in installs from npm and the skill zip; installs from git still use x402's zod 3. The npm package locks its production dependencies with `npm-shrinkwrap.json`. Builds include software bills of materials and a way to compare release artifacts with their source; npm provenance is not included. See [build verification](https://github.com/superstables/superstables/blob/v1.0.0/docs/install.md#checking-a-build-against-its-commit).
- **Stopped or unreadable approvals:** when `budget wait` restarts an approval, only the newest restart can record its result; an existing result is preserved. Refused flags for existing approvals and unreadable records return `unknown` (exit 5, not final). Records lost or damaged during `budget wait`, including `--abandon`, are left as found. Check superstables.com and wallet activity before retrying. Do not start another purchase for that request.

## [0.4.1] - Arc Testnet RPC address

Testnet only.

### Fixed

- Arc Testnet checks, approvals and purchases work again. The client's default Arc Testnet RPC address, `rpc.testnet.arc.network`, no longer resolves, so `budget doctor`, grants and purchases on Arc failed. The default is now `rpc.testnet.arc.io`. If you set your own Arc RPC address, nothing changes for you.

## [0.4.0] - Robinhood Chain Testnet and Sign in with Solana

Testnet only.

### Upgrade and recovery

The client now needs Node 22 or newer. Node 20 reached end of life on 30 April 2026 and is no longer supported.

Stop all older client processes, including agents, servers and approval processes, and upgrade every install before restarting.

Ordinary payment lock recovery now requires proof that its processes have stopped; unverifiable locks need an explicit owner override. Recovery also covers cap locks, approval locks and single-purchase runners. Agents must stop and ask the owner. Recovery keeps payment evidence; check the original payment next. See [owner recovery instructions](https://github.com/superstables/superstables/blob/v0.4.0/budget/CLI.md#operation-lock-recovery).

For `pay`, owners whose `policy.yaml` explicitly lists allowed stablecoins must add `USDG` if they want to allow it. Defaults include it.

For scripts that read exit codes: once a payment may have moved, or an owner's wallet was asked to send, the client answers `unknown` (exit 5) where it answered `waiting_owner` (exit 0), `failed` (exit 1) or `refused_precheck` (exit 3). An approval still open answers `unknown` with `final: false`, so test `final`, not the exit code. From then on, an owner command answers `failed` only with chain proof that its transaction did not take effect, named in the new `proof` field. Treat `unknown` as "do not pay again" and follow the next step the result names. See [exit codes](https://github.com/superstables/superstables/blob/v0.4.0/budget/CLI.md#exit-codes-same-on-every-rail).

### Added

- Budgets and Single purchase now support Robinhood Chain Testnet, `robinhood-testnet`, on your machine and on superstables.com, using Paxos test USDG. Budgets need ETH for gas; for single purchases, the seller or facilitator pays gas. `pay` caps count USDC, pathUSD and USDG together. See [Budgets](https://superstables.com/docs/client/budget).
- The client supports owners using Sign in with Solana on superstables.com. Solana accounts support only Solana agents, budgets and single purchases, using the wallet they signed in with. Signing in grants no spending authority. See [Single purchase](https://superstables.com/docs/client/buy-once).
- `quote --chain <chain>` selects that chain's offer. Quotes list other supported chains the seller offers; `pay` and suggested requotes keep the quoted chain.

### Fixed

- Refused purchase-status reads on superstables.com remain `unknown`, with `paid: null`. Resolve the account issue and check the original purchase; do not buy again. `--site https://superstables.com` now accepts the site's www approval links.
- Budget journal writes are now durable. Approval pages on your machine offer wallets public RPCs, keeping configured RPC access keys out of those offers. `SUPERSTABLES_TEMPO_RPC` now also applies to Tempo payments.
- Once a payment may have moved, `superstables receipts`, `superstables budget wait`, `superstables budget buy` and the approval page on your machine report it as unknown, never as unpaid, rejected or expired. On EVM chains, a pulled price that can no longer settle stays unknown until `superstables budget recover` returns it, including what is left after a partial return.
- When the owner's transaction differs from the plan, the approval page on your machine and the result's `reason` name what differs, such as the spender or the amount.
- On Solana, `superstables budget fund-agent` reports a transfer as done when its transaction moved the planned SOL, even if the agent's balance reads lower afterwards.

## [0.3.1] - Safer payment recovery

This release makes budget payments and single purchases on superstables.com safer to recover. Agents arriving from superstables.com's setup page are directed to approval there.

Testnet only.

Stop every 0.3.0 client process before upgrading, including agents, servers and approval processes.

On Linux, run commands sharing a client home either inside the same sandbox or outside it. Mixing the two can exceed the daily cap or misreport an approval as "abandoned"; do not pay again on that status alone. To clear a lock, the owner must first stop every process working on that operation, then run `superstables budget unlock --confirm` in their own terminal, outside any agent's sandbox.

- For scripts: the additive `chain_final` CLI and `chainFinal` SDK fields report chain finality. `final` and `verified` keep their 0.3.0 meanings. An included payment with provisional or legacy evidence can become uncertain again after a reorg; treat uncertain as "don't pay again". Established final proof stays final.

The installation docs cover `npm install -g @superstables/client`.

For cap accounting, chain evidence rules and recovery commands, see [`budget/CLI.md`](https://github.com/superstables/superstables/blob/v0.3.1/budget/CLI.md).


## [0.3.0] - Agent budgets and single purchases

Give an agent a budget to buy compatible services without approving each purchase. Approve the budget in your wallet, and revoke it by signing a transaction.

Testnet only: test tokens, no real money.

### Added

- Budgets on eight chains, with budget approvals on superstables.com or on your machine. Limits differ by chain. See [Budgets](https://superstables.com/docs/client/budget).

  | Chain | Approve on your machine | Approve on superstables.com |
  | --- | --- | --- |
  | Base Sepolia | Yes | Yes |
  | Arc Testnet | Yes | Yes |
  | Arbitrum Sepolia | Yes | Yes |
  | Polygon Amoy | Yes | Yes |
  | SKALE Base Sepolia | Yes | Yes |
  | Ethereum Sepolia | Yes | Yes |
  | Tempo Moderato | Yes | Yes |
  | Solana devnet | Yes | Yes |

- Single purchase on superstables.com, with wallet approval for each purchase and no budget or agent key required. Available on Base Sepolia, Arc Testnet, Solana devnet and Tempo Moderato. See [Single purchase](https://superstables.com/docs/client/buy-once).
- A standalone agent skill that includes the CLI. See [Installation](https://superstables.com/docs/client).

### Changed

- Single purchase on your machine (`pay`) expands from Base Sepolia to all eight supported chains. See [Single purchase](https://superstables.com/docs/client/buy-once).
- Unresolved payments remain uncertain until evidence resolves them, and count against the daily cap while they can still move money. See [Payment records](https://superstables.com/docs/client/records).
- Scripts need updates for changed exit codes, `status` and `find` JSON, and the `abandoned` outcome. Replace `wallet init --import-key` with `--import-key-file`. Approval links may use a different port; over SSH, forward the port shown. See [CLI reference](https://superstables.com/docs/client/cli).

### Security

- Added checks for approval requests, payment amounts, chain confirmation and key-file permissions. Budget authority differs by chain: on EVM and Solana, anyone holding the agent key can spend the remaining budget to any address. Read the [security model](https://superstables.com/docs/client/security).

## [0.2.0] - 2026-09-22

Discovery reads the hosted catalogue of prepared demo services and ranks matches by
relevance; the docs say where the Claude Desktop bundle comes from.

### Added

- **The hosted catalogue, behind a demo switch.** With `SUPERSTABLES_DEMO_SERVICES=on` (set by
  the Claude Desktop bundle, the demo setup snippets and `find --demo`), discovery also reads
  `https://www.superstables.com/api/demo/catalogue`, where the website publishes its prepared
  demo services with their request parameters, so a new demo service there reaches demo users
  without a client release. Off, the default, the catalogue is never read and no simulated
  listing appears. Simulated listings (`mock: true`) always come after the real sellers. The
  built-in listings stay authoritative for the ids they know and still work with no network. A hosted entry this release cannot pay (another network, no payout
  address configured) is listed with the reason. When the catalogue cannot be read, discovery
  carries on from the built-in listings and says so in `warnings`. `SUPERSTABLES_CATALOGUE_URL`
  points at another deployment; the empty string or `off` disables it. Listings gained two
  optional fields, `mock` (the seller says its output is prepared, simulated data) and
  `examplePrompts`. A hosted entry whose endpoint is not https (other than on this machine) is
  listed but not payable, with the reason.

### Changed

- **Ranking.** `find` and `find_services` now order catalogue matches by how well the words of
  the query match each listing's own id, name, description and parameters (stopwords ignored,
  word stems matched), put index listings after them, and reserve the demo vocabulary
  ("bitcoin", "price", "testnet"...) for the market data service alone, so a dozen prepared
  services no longer crowd out the index. The hosted catalogue and the index are read side by
  side, only the listings being returned are probed, in parallel, and a failed catalogue read
  is remembered for a minute rather than retried on every call. The CLI's `find` table gained a
  `simulated` column.
- The README and `docs/install.md` now say where the Claude Desktop bundle comes from: the
  `.mcpb` is never committed to the repository, users download it from the GitHub Release,
  where it is built from the exact tagged commit, and `npm run bundle` exists only to install
  an unreleased build from a checkout.

## [0.1.0] - 2026-09-18

The first release of the Superstables client: a TypeScript SDK, a local MCP server and a CLI
that let an agent find a service that charges per request, ask it what a call costs, and pay for
it — only after the owner has looked at the amount, the asset, the network and the recipient and
said yes.

The key stays where it already was. In the default mode that is MetaMask: the client serves an
approval page on `127.0.0.1`, the owner connects their wallet there, and MetaMask signs. The
agent can ask for a payment and can never approve one. This release is a testnet
demonstration — it pays in test USDC on Base Sepolia over [x402](https://x402.org) — so no real
money moves.

### The flow

- **Find.** List services that can be paid for, and say which ones the client can actually call
  and why the others cannot be.
- **Quote.** Read a service's HTTP 402 challenge and write down its exact terms. Free, and
  nothing is signed.
- **Approve.** `pay` stops and hands back an approval link. The page shows the amount, the
  asset, the network and the recipient, all derived from the seller's own payment requirement
  rather than from anything the agent said; what the agent claims the payment is *for* is shown
  separately and marked unverified. The owner approves in MetaMask, or in a local wallet
  process on a machine with no browser.
- **Pay.** A public facilitator submits the transfer and pays the gas, the service answers, and
  a receipt with the transaction hash is written.
- **Refuse.** A rejected payment — on the page or in MetaMask's own popup — signs nothing,
  submits nothing, and never calls the service. The agent is told so plainly.

### In pictures

Installing the Claude Desktop bundle and running `superstables setup`:

![Install](https://raw.githubusercontent.com/superstables/superstables/main/docs/images/0-install.png)

Claude Desktop asking permission before the agent uses a tool:

![Tool permissions](https://raw.githubusercontent.com/superstables/superstables/main/docs/images/1-permissions.png)

The approval page next to MetaMask's signature request, both showing the same payment:

![Approve in MetaMask](https://raw.githubusercontent.com/superstables/superstables/main/docs/images/2-approve.png)

The agent returning the service's answer and the transaction link:

![The result](https://raw.githubusercontent.com/superstables/superstables/main/docs/images/3-result.png)

### What is supported

x402 with the `exact` scheme, on Base Sepolia (`eip155:84532`), paying in USDC. Any other
scheme, network or asset is refused before the owner is asked to sign anything. There is no
mainnet switch and no unattended mode.

### Interfaces

Six MCP tools over stdio, for Claude Code, Claude Desktop or any other MCP client:

- `find_services` — search for payable services and say which are actionable
- `quote` — read a service's terms and record them; nothing is signed
- `pay` — ask the owner to approve a quote, return the `approval_url`, then pay and return the
  service's answer
- `payment_status` — wait for an attempt to finish and report where it got to
- `wallet_status` — which signer is in use, and its address, network, balance and policy, plus
  the `client_version` and `home` of the server that answered, so a host running an older build
  than the one just installed can be told apart from one running the new one
- `list_receipts` — the payments that settled on this machine

The `superstables` CLI does the same work from a terminal: `setup`, `doctor`, `find`, `quote`,
`pay`, `status`, `receipts`, `attempts`, `policy show` / `policy init`, `mcp`, `demo-service`,
and `wallet init` / `wallet serve` / `wallet status` for the local wallet. `superstables
--version` prints the version of the build that is running, `doctor` prints it and the home
directory above its checks, and the MCP server logs the same three facts to stderr on start.
The same code is published as a TypeScript SDK.

### Records and state

Every quote, attempt, approval and receipt is appended to JSONL files in `~/.superstables`, mode
0600, and nothing outside that directory is written. An attempt is an explicit state machine:
`awaiting_approval` → `denied`, `expired`, `failed`, or `approved` → `submitting` → `settled`,
`paid_service_failed`, `failed` or `uncertain`. `failed` means the money did not move and that
is known; `uncertain` means the credential left the machine and what became of it is not, and
the client never retries it automatically. A receipt exists exactly when money moved.

`policy.yaml` holds a per-payment cap, a daily cap, an allowed-host list and a kill switch.
These are checks in this software, on the owner's machine — not on-chain limits.

### Something to buy

Superstables hosts the demo seller, a real x402 market-data service on the testnet, so there is
something to pay for without anyone running a seller. The catalogue also lists a third-party
x402 service on Base Sepolia, run by an independent developer, so a payment to a seller nobody
at Superstables controls can be shown too. `superstables demo-service` runs the seller locally
for anyone who wants to watch that side of a payment.

### Claude Desktop bundle

`npm run bundle` builds `build/superstables-<version>.mcpb`, an MCP bundle that installs into
Claude Desktop through Settings → Extensions → Advanced → Install Extension…. Both Claude Code
and Claude Desktop have been tested end to end with the MetaMask flow.

`npm run bundle -- --dev` stamps the staged bundle — never the repository's own files — with a
version derived from the commit, for example `0.1.0-dev.14+gabc1234`, so that two development
builds of the same release are never called the same thing and a host cannot silently keep the
copy it already has. [docs/install.md](docs/install.md) says how to update an installed
extension and how to confirm which build is running.

### Known limitations

- Testnet only: one network (Base Sepolia), one asset (USDC), one scheme (x402 `exact`).
- MetaMask's signature popup shows the value in USDC's smallest unit, so `10000` is 0.01 USDC.
  The approval page prints the conversion, but the popup is what it is.
- Listings from the public Superstables index are shown but cannot be paid yet: the index does
  not record the request parameters a service needs, and each listing says so.
- An attempt that ends `uncertain` is never retried automatically; it has to be looked at.
- With `--wallet local` the key is a file on the machine, readable by any process running as the
  owner. That mode exists for a machine with no browser.

[Unreleased]: https://github.com/superstables/superstables/compare/v1.4.9...HEAD
[1.4.9]: https://github.com/superstables/superstables/compare/v1.4.8...v1.4.9
[1.4.8]: https://github.com/superstables/superstables/compare/v1.4.7...v1.4.8
[1.4.7]: https://github.com/superstables/superstables/compare/v1.4.6...v1.4.7
[1.4.6]: https://github.com/superstables/superstables/compare/v1.4.5...v1.4.6
[1.4.5]: https://github.com/superstables/superstables/compare/v1.4.4...v1.4.5
[1.4.4]: https://github.com/superstables/superstables/compare/v1.4.3...v1.4.4
[1.4.3]: https://github.com/superstables/superstables/compare/v1.4.2...v1.4.3
[1.4.2]: https://github.com/superstables/superstables/compare/v1.4.1...v1.4.2
[1.4.1]: https://github.com/superstables/superstables/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/superstables/superstables/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/superstables/superstables/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/superstables/superstables/compare/v1.1.3...v1.2.0
[1.1.3]: https://github.com/superstables/superstables/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/superstables/superstables/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/superstables/superstables/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/superstables/superstables/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/superstables/superstables/compare/v0.4.1...v1.0.0
[0.4.0]: https://github.com/superstables/superstables/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/superstables/superstables/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/superstables/superstables/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/superstables/superstables/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/superstables/superstables/releases/tag/v0.1.0
