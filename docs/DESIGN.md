# betucciny.com — Design

## Goal

A personal page that is fun to poke at, built once and left alone. It is not a blog
and not a portfolio. Nothing on it should go stale or need upkeep.

## What it is

One static page that looks like a terminal window (Catppuccin Mocha by default).

- **Boot:** a short systemd-style boot sequence. `whoami` then types and runs itself,
  so visitors see the name, tagline and links without typing anything. Any key or tap
  skips the animation.
- **Prompt:** history (↑/↓), tab completion, `ctrl+l` clears, `ctrl+c` cancels.
- **Commands listed in `help`:** `whoami`, `neofetch`, `socials`, `email`, `ls`, `cat`,
  `theme`, `matrix`, `history`, `clear`, `exit`.
- **Hidden extras:** `sudo`, `rm -rf /` (fake kernel panic, then reboot), `pacman -Syu`,
  `vim`, `nano`, `cd`, `pwd`, `echo`, `date`, `coffee`, `reboot`, plus a few aliases.
- **Window buttons work:** red closes the window and shows a "reopen" button, yellow
  minimizes, green maximizes.
- **Phones:** tappable command chips under the window. The keyboard only opens if the
  visitor taps the terminal.
- **No JS / screen readers:** a plain card with name, tagline and links. When JS runs,
  the card is visually hidden but kept for screen readers.
- **Reduced motion:** typing, blink, drift and glitch animations are disabled.
- **Themes:** the four Catppuccin flavors (`theme latte|frappe|macchiato|mocha`). The
  choice is saved in localStorage.
- **404:** `404.html`, styled like the shell ("no such file or directory").

## Content

All personal data lives in `src/config.ts` (name, handle, tagline, hobbies, email, links).
The email is split in the source so it never appears whole in the HTML. Nothing on the
page depends on dates or outside APIs. The neofetch "uptime" counts from page load.

Not mentioned on purpose: employer (see D-005).

## Code layout

| Path | Purpose |
|---|---|
| `index.html` | Page shell, no-JS fallback card, window, chips |
| `404.html` | Standalone not-found page with inline styles |
| `src/config.ts` | All personal content |
| `src/terminal.ts` | Terminal engine: output, prompt and cursor, history, completion, typing animation |
| `src/commands.ts` | Every command |
| `src/theme.ts` | Catppuccin flavor switching |
| `src/matrix.ts` | Canvas rain effect |
| `src/style.css` | Palettes and all styling |
| `infra/site.yaml` | CloudFormation for all AWS resources |
| `.github/workflows/deploy.yml` | Build and deploy on push to `master` |

Stack: Vite + TypeScript with no framework or runtime dependencies. Output is
about 25 KB plus the font.

## Hosting

Everything is in one CloudFormation stack in `us-east-1` (`infra/site.yaml`):

- **S3:** a private bucket (SSE-S3, all public access blocked, TLS-only). Only
  CloudFront can read it, via Origin Access Control.
- **CloudFront:**
  - Serves `betucciny.com` and `www.betucciny.com` over HTTP/2 and HTTP/3 with TLS 1.2+.
  - Uses the managed `CachingOptimized` cache policy and the managed `SecurityHeadersPolicy`.
  - S3's 403/404 errors are served as `/404.html`.
- **CloudFront Function (viewer-request):** redirects `www` to the apex with a 301 and
  rewrites `/path/` to `/path/index.html`.
- **WAF web ACL, 4 rules:** Amazon IP reputation, the Common rule set, Known bad inputs,
  and a rate limit of 300 requests per 5 minutes per IP.
- **ACM certificate:** covers the apex and `www`, validated automatically through the
  Route 53 zone.
- **Route 53:** alias records (A and AAAA). `www` is always managed. The apex is managed
  only when `ManageApexRecord=true` (see "Going live").
- **GitHub deploys:** a GitHub OIDC provider plus a deploy role that only the `master`
  branch of `Betucciny/Betucciny_mainPage` can assume. The role can sync the bucket and
  invalidate the distribution, nothing else. No IAM users or access keys.

**Pricing plan.** The stack is designed to fit the CloudFront flat-rate **Free** plan
($0/month: 1M requests and 100 GB per month, WAF included, no overage charges). To stay
eligible: only managed cache and response-header policies, at most 5 WAF rules, no
access logs. Joining the plan is done once in the CloudFront console after the stack
exists (CloudFormation support for plans is unconfirmed). Until the distribution is on
the plan, WAF bills pay-as-you-go: about $5 per ACL plus $1 per rule per month.

**Deploys.** On every push to `master`, GitHub Actions:

1. runs `pnpm build`,
2. syncs `dist/assets` with a 1-year immutable cache (no delete, so pages still cached
   with old hashes keep working),
3. syncs everything else with a 5-minute cache and `--delete`,
4. invalidates `/*`.

The workflow reads three repo variables: `AWS_DEPLOY_ROLE_ARN`, `SITE_BUCKET` and
`DISTRIBUTION_ID`.

**Other DNS.** `console.`, `flip7wasm.` and `minecraft.` still point at the VPS
(72.60.26.26) and are not part of this stack.

## Live state (2026-11-28)

- Stack `betucciny-site` in `us-east-1`, with `ManageApexRecord=true` (now the template default).
- Distribution `E110BV4BNNMTYQ` (`d26k9ubnwfaxzk.cloudfront.net`) is on the CloudFront
  flat-rate **Free** plan. Drift check after joining the plan: in sync. Stack updates
  are safe as long as the Free plan limits above are respected.
- GitHub repo variables `AWS_DEPLOY_ROLE_ARN`, `SITE_BUCKET` and `DISTRIBUTION_ID` are set.
- The old Astro site is kept on the `legacy-astro` branch.

How it went live, for reference: create the stack with `ManageApexRecord=false`, deploy
and check on the CloudFront domain, join the Free plan, delete the manual apex `A`
record (72.60.26.26), update the stack with `ManageApexRecord=true`.
