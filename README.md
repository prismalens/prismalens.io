# prismalens.io

The website and docs for [PrismaLens](https://github.com/prismalens/prismalens):

- `site/`: [prismalens.io](https://prismalens.io), built with Astro.
- `docs/`: [docs.prismalens.io](https://docs.prismalens.io), built with Astro Starlight.

What the docs cover is decided in [docs/POLICY.md](docs/POLICY.md); how the site
and docs read and look is in [design/GUIDELINES.md](design/GUIDELINES.md).

## Run it

```bash
pnpm install
pnpm dev          # site on http://localhost:4321, docs on http://localhost:4322
```

## Build and check

```bash
pnpm build:site
pnpm build:docs
pnpm test
pnpm check        # needs vale and lychee on your PATH
pnpm check:a11y   # needs Chrome
```

## Deploy

Cloudflare Pages builds both sites from this repo: the site on every merge to
`main`, the docs when a PrismaLens release ships. See [DEPLOY.md](DEPLOY.md).

## License

Site code is [Apache-2.0](LICENSE); the docs text is [CC-BY-4.0](LICENSE-docs).
The PrismaLens name and the files in `brand/` are trademarks and are not covered
by either license.
