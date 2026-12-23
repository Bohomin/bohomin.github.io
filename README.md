# Bohomin static clone

Static copy of www.bohomin.com, generated from the Shopify storefront on 2026-11-19.
Self-contained: all images, fonts, CSS and JS are served from this directory.
No Shopify runtime: checkout, cart POST, predictive search and analytics are removed.

## Deploy (GitHub Pages)

1. Create a GitHub repo (e.g. `bohomin`).
2. Copy the contents of this directory into the repo root (`index.html` at repo root).
3. Repo Settings -> Pages -> Source: `main` branch, `/ (root)`.
4. Site goes live at `https://<user>.github.io/bohomin/`.

All internal links are relative, so it also works under a subpath or any other
static host (Netlify, Cloudflare Pages, nginx). Custom domain: add a `CNAME`
file with `www.bohomin.com` once you point DNS at GitHub Pages.

## Local preview

    python3 -m http.server 8000

## Regenerating

The generator lives in `tools/` one directory up from a full checkout:
`tools/build.sh` rebuilds `site/` from `agent_out/raw/` (the fetched pages).
This only works while the Shopify store still exists.

## Notes

- `search/index.html` does client-side search over `search-index.json` (43 products).
- Product "Add to cart" and the contact form are intercepted: ordering is email-based
  (bohomin.designs@gmail.com).
- `collections/2..14` were 404 pages on the live store and are not mirrored.
- Product pages keep their exact original URLs (`/products/<handle>/`), so old
  shared links keep working if the same path structure is deployed at the root.
