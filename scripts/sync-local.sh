#!/usr/bin/env bash
# Use bash scripts/sync-local.sh [destination]. This script never pushes.
set -euo pipefail
repo=https://github.com/Hasitha3513/bimketha-frontend.git
branch=feature/v8.1-performance-security-seo
destination=${1:-/home/hasitha-wijerathna/Documents/BEMKETHA/BIMKETHA-FRONTEND}
stop_sync() { printf '%s\n' "$*" >&2; exit 1; }
for dep in git node npm; do
  command -v "$dep" >/dev/null || stop_sync "Missing $dep. Install Git and Node.js 24 with npm to continue."
done
node -e 'const [major,minor,patch]=process.versions.node.split(".").map(Number);process.exit(major>=26 || (major===24 && minor>=15) || (major===22 && (minor>22 || (minor===22 && patch>=2))) ? 0 : 1)' ||
  stop_sync "Use Node 24.15+ on 24.x, 22.22.2+ on 22.x or 26+."
[[ ! -L "$destination" ]] || stop_sync "Destination is a symbolic link. Specify its real directory."
if [[ ! -e "$destination" ]]; then
  mkdir -p -- "$destination"
fi
cd -- "$destination"
if [[ ! -e .git ]]; then
  [[ -z "$(ls -A)" ]] || stop_sync "This directory contains files and has no .git. Nothing was overwritten."
  git clone --branch "$branch" -- "$repo" .
else
  [[ "$(git rev-parse --show-toplevel)" == "$(pwd -P)" ]] || stop_sync "Select the root of the BIMKETHA project."
  remote=$(git config --get remote.origin.url || true)
  case "${remote%.git}" in
    https://github.com/Hasitha3513/bimketha-frontend|git@github.com:Hasitha3513/bimketha-frontend|ssh://git@github.com/Hasitha3513/bimketha-frontend) ;;
    *) stop_sync "The origin URL does not match Hasitha3513/bimketha-frontend. No changes made." ;;
  esac
  state=$(git status --porcelain --untracked-files=all)
  [[ -z "$state" ]] || stop_sync "Uncommitted files found. Preserve your work before syncing. No changes made."
  for statefile in MERGE_HEAD REBASE_HEAD CHERRY_PICK_HEAD REVERT_HEAD rebase-apply rebase-merge sequencer BISECT_START; do
    [[ ! -e "$(git rev-parse --git-path "$statefile")" ]] || stop_sync "Finish the Git operation already in progress before syncing."
  done
  git fetch origin "refs/heads/$branch:refs/remotes/origin/$branch"
  target="refs/remotes/origin/$branch"
  if git show-ref --verify --quiet "refs/heads/$branch"; then
    git merge-base --is-ancestor "refs/heads/$branch" "$target" ||
      stop_sync "Local integration commits differ from GitHub. Your branch has been preserved."
    git switch --no-overwrite-ignore "$branch"
    git merge --ff-only --no-overwrite-ignore "$target"
  else
    git switch --no-overwrite-ignore --no-track -c "$branch" "$target"
  fi
  # Single-branch clones may lack the fetch mapping for this branch.
  if ! git config --get-all remote.origin.fetch | grep -Fqx -e '+refs/heads/*:refs/remotes/origin/*' -e "+refs/heads/$branch:refs/remotes/origin/$branch"; then
    git remote set-branches --add origin "$branch"
  fi
  git branch --set-upstream-to="origin/$branch" "$branch"
fi
[[ "$(git rev-parse HEAD)" == "$(git rev-parse "origin/$branch")" ]] || stop_sync "Unexpected integration revision."
git status --short --branch
git log -1 --format='%h %s'
npm ci --include=dev --no-audit --no-fund
npm run lint
npm test
npm run build
printf 'Updated and verified %s\nStart the frontend with\ncd %q && npm run dev\n' "$PWD" "$PWD"
