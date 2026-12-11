#!/usr/bin/env bash
# Assemble the GitHub Pages site on the `gh-pages` branch.
#
#   /            legacy deck, byte-identical to tag v2026.1 (what cohorts link to)
#   /v2026.1/    the same legacy deck, frozen copy
#   /<NEW_DIR>/  the new deck, from NEW_REF
#
# Version folders carry <meta name="robots" content="noindex">; they are reached
# only by typing the URL. Nothing links to them from the root.
#
# Usage (from the repo root):  bash tools/publish-pages.sh
#   then:                      git push origin gh-pages
# Overrides: LEGACY=v2026.1 NEW_REF=deck-v2027 NEW_DIR=v2027.1
set -euo pipefail

LEGACY=${LEGACY:-v2026.1}
NEW_REF=${NEW_REF:-deck-v2027}
NEW_DIR=${NEW_DIR:-v2027.1}
BRANCH=gh-pages

root=$(git rev-parse --show-toplevel)
cd "$root"
legacy_sha=$(git rev-parse "$LEGACY^{commit}")
new_sha=$(git rev-parse "$NEW_REF^{commit}")

work=$(mktemp -d)
trap 'git worktree remove --force "$work" >/dev/null 2>&1 || true; rm -rf "$work"' EXIT

if git show-ref --verify --quiet "refs/heads/$BRANCH"; then
  git worktree add --quiet "$work" "$BRANCH"
else
  git worktree add --quiet --detach "$work"
  git -C "$work" checkout --quiet --orphan "$BRANCH"
fi
git -C "$work" rm -rq --ignore-unmatch . >/dev/null
find "$work" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +

git archive "$legacy_sha" | tar -x -C "$work"
mkdir -p "$work/v2026.1" "$work/$NEW_DIR"
git archive "$legacy_sha" | tar -x -C "$work/v2026.1"
git archive "$new_sha"    | tar -x -C "$work/$NEW_DIR"

for d in v2026.1 "$NEW_DIR"; do
  for f in index.html index.it.html academic.html; do
    p="$work/$d/$f"
    [ -f "$p" ] && sed -i '0,/<head>/s//<head>\n<meta name="robots" content="noindex, nofollow">/' "$p"
  done
done
touch "$work/.nojekyll"

git -C "$work" add -A
if git -C "$work" diff --cached --quiet; then
  echo "gh-pages already up to date"
else
  git -C "$work" commit -q -m "Publish: / and /v2026.1 = ${LEGACY} (${legacy_sha:0:7}), /${NEW_DIR} = ${NEW_REF} (${new_sha:0:7})"
  echo "gh-pages committed: $(git rev-parse --short "$BRANCH")  ->  git push origin $BRANCH"
fi
