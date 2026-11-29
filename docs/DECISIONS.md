# Decisions log

Append-only. New entries go at the bottom.

## D-001: Rebuild from scratch instead of fixing the Astro/Frosti site
**Date:** 2026-11-28

**Context:** The old site was a fork of the Frosti Astro template (Astro 4.12, last
changed July 2024). Most of its content was the template author's: the About page, the
projects, the social links and the demo posts. It ran as a server-rendered Node app in
Docker on a VPS, redeployed by a polling script that had a bug. `www.betucciny.com` did
not resolve, even though the canonical URLs pointed there.

**Decision:** Delete the old code and rebuild.

**Alternatives:**
- Upgrade Astro and replace the content. Rejected: it would keep a template nobody owned.

**Consequences:** Nothing from the old site carries over except the Cascadia Code font
and the license.

## D-002: A single-page interactive terminal, not a blog or a portfolio
**Date:** 2026-11-28

**Context:** The owner doesn't want to write posts or maintain a project list. They
want a personal page that impresses visitors and needs no upkeep.

**Decision:** One page styled as a terminal with a boot sequence. `whoami` runs on its
own, there are discoverable commands and easter eggs, and the Catppuccin theme is used.
There is no content that ages (no dates, no "currently working on", no project list).

**Alternatives:**
- A blog. Rejected: the old one promised posts that were never written.
- A portfolio. Rejected: it needs ongoing updates.
- A normal static card. Rejected: less memorable.

**Consequences:**
- Search engines see only the fallback card. That's acceptable for a calling card.
- The no-JS/screen-reader card and the mobile command chips are required so the toy
  never shuts anyone out.

## D-003: Vite + TypeScript, no framework
**Date:** 2026-11-28

**Context:** A single interactive page has no use for content collections or routing.

**Decision:** Vanilla TypeScript built with Vite. No runtime dependencies.

**Alternatives:**
- Astro. Rejected: too much for one page.
- SvelteKit or Next.js. Rejected: overkill.
- Hugo or Zola. Rejected: a poor fit for an interactive page.

**Consequences:**
- The output is tiny and builds in about 100 ms.
- Very few dependencies to update, so the site can sit untouched for years.

## D-004: S3 + CloudFront + WAF on the flat-rate Free plan, deployed with CloudFormation and GitHub OIDC
**Date:** 2026-11-28

**Context:**
- The owner wants a fully static site on AWS with WAF, defined in CloudFormation.
- The Route 53 zone is already in the account.
- The account has no IAM users or access keys, and must stay that way.

**Decision:**
- **Stack:** one `us-east-1` stack containing a private S3 bucket with OAC, CloudFront,
  a WAF web ACL with 4 rules, an ACM certificate, Route 53 aliases, a CloudFront
  Function for the www redirect and index rewrite, and a GitHub OIDC deploy role
  restricted to `master`.
- **Free plan fit:** managed cache and header policies only, at most 5 WAF rules,
  no access logs.
- **Apex record:** controlled by a parameter (`ManageApexRecord`), so the apex can be
  moved from the VPS only after the site has been checked on CloudFront.

**Alternatives:**
- Cloudflare Pages or GitHub Pages. Rejected: the owner prefers AWS.
- Keep the VPS with Caddy. Rejected: a server to look after.
- CDK or Terraform. Rejected: the owner chose CloudFormation, and plain YAML has no
  toolchain to maintain.
- Lambda@Edge. Rejected: billed separately on the plans, and a CloudFront Function is enough.

**Consequences:**
- Joining the Free plan is a manual console step (CloudFormation support is unconfirmed).
- WAF costs about $9/month until the distribution is on the plan.
- The VPS stays up because it serves other subdomains.

## D-005: Do not mention the employer
**Date:** 2026-11-28

**Context:** The owner works at a large tech company.

**Decision:** No employer name, logos or work details anywhere on the site, for now.

**Alternatives:**
- Name the employer. Deferred, at the owner's request.

**Consequences:** `whoami` and `neofetch` say only "Software Engineer".
