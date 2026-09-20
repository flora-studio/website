#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm build
pnpm test
cd dist
git init
git config user.name "maliut"
git config user.email "lqn619@163.com"
git add -A
git commit -m 'deploy'
git push -f git@github.com:maliut/deploy-florastudio.git HEAD:master
