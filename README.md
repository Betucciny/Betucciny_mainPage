# betucciny.com

A personal page that is a tiny terminal in your browser. It runs on Vite + TypeScript
and is served from S3 through CloudFront and WAF.

```sh
pnpm install
pnpm dev       # http://localhost:5173
pnpm build     # -> dist/
```

To change your name, tagline or links, edit `src/config.ts` and push to `master`.
The site deploys itself.

The design is in [`docs/DESIGN.md`](docs/DESIGN.md) and the reasons behind it are in
[`docs/DECISIONS.md`](docs/DECISIONS.md).

## Infrastructure

All AWS resources are in `infra/site.yaml`, deployed once to `us-east-1`:

```sh
aws cloudformation deploy --region us-east-1 --stack-name betucciny-site \
  --template-file infra/site.yaml --capabilities CAPABILITY_IAM
```

Then put the stack outputs into these GitHub repo variables: `AWS_DEPLOY_ROLE_ARN`,
`SITE_BUCKET` and `DISTRIBUTION_ID`. The one-time go-live steps are in
`docs/DESIGN.md`.
