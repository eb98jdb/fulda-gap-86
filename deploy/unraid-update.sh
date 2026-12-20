#!/bin/bash
#description=Fulda Gap '86: installs the newest build from GitHub into appdata/fulda-gap (nginx serves it)
#arrayStarted=true
#
# For the Unraid "User Scripts" plugin. Add a new script, paste this in, then set
# its schedule to Custom with:   */30 * * * *   (every half hour; adjust to taste).
# Run it once by hand first ("Run Script") and read the log.
#
# A read-only GitHub token is optional now the repository is public (it raises GitHub's download
# rate limit, and the script works without one); if you use one:
#   GitHub > Settings > Developer settings > Personal access tokens (fine-grained)
#   Repository access: only this repository.  Permissions: Contents = Read-only.
# Put the token on its own line in the file named in TOKEN_FILE below. It lives in its own
# folder next to the game, NOT inside appdata/fulda-gap, because nginx serves that folder
# to the whole network. Do not paste it into this script.
#
# It only downloads when GitHub has a newer file than the one installed, so frequent
# runs cost almost nothing.

REPO="eb98jdb/fulda-gap-86"
DEST="/mnt/user/appdata/fulda-gap"
TOKEN_FILE="/mnt/user/appdata/fulda-gap-private/github-token"
ASSET="fulda-gap-86-voices.zip"
STATE="$DEST/.installed-release"

TOKEN=""; [ -s "$TOKEN_FILE" ] && TOKEN=$(head -n1 "$TOKEN_FILE" | tr -d '[:space:]')
AUTH=(); [ -n "$TOKEN" ] && AUTH=(-H "Authorization: Bearer $TOKEN")
notify() { [ -x /usr/local/emhttp/webGui/scripts/notify ] && /usr/local/emhttp/webGui/scripts/notify -e "Fulda Gap '86" -s "$1" -d "$2" -i "$3"; echo "$1: $2"; }
command -v unzip >/dev/null || { notify "Update failed" "unzip is not installed (add it from the Nerd Tools / Un-Get plugin)" alert; exit 1; }

# 1. ask GitHub for the newest release
json=$(curl -fsSL "${AUTH[@]}" -H "Accept: application/vnd.github+json" "https://api.github.com/repos/$REPO/releases/latest") \
  || { notify "Update check failed" "Could not read releases for $REPO (network down, wrong repo name, or token missing/expired)" warning; exit 1; }
flat=$(echo "$json" | tr -d '\n')
tag=$(echo "$flat" | grep -o '"tag_name": *"[^"]*"' | head -n1 | sed 's/.*"\([^"]*\)"$/\1/')
# the asset's id changes whenever its file is replaced, so it marks a new upload even within one build number
id=$(echo "$flat" | grep -o '"id": *[0-9]*, *"node_id": *"[^"]*", *"name": *"'"$ASSET"'"' | head -n1 | grep -o '"id": *[0-9]*' | grep -o '[0-9]*$')
[ -n "$id" ] || { notify "Update check failed" "Release $tag has no $ASSET yet (the GitHub build may still be running)" warning; exit 1; }

have=$(cat "$STATE" 2>/dev/null)
if [ "$have" = "$tag $id" ]; then echo "Already on $tag. Nothing to do."; exit 0; fi

# 2. download and unpack into a scratch folder first, so a bad download never touches the live site
tmp=$(mktemp -d /tmp/fulda.XXXXXX); trap 'rm -rf "$tmp"' EXIT
curl -fsSL "${AUTH[@]}" -H "Accept: application/octet-stream" -o "$tmp/game.zip" "https://api.github.com/repos/$REPO/releases/assets/$id" \
  || { notify "Update failed" "Download of $tag failed" alert; exit 1; }
mkdir "$tmp/new"; unzip -q "$tmp/game.zip" -d "$tmp/new" || { notify "Update failed" "$tag download was damaged" alert; exit 1; }
[ -f "$tmp/new/index.html" ] || { notify "Update failed" "$tag zip has no index.html" alert; exit 1; }

# 3. install: replace the game's files (voice packs whose names went away are removed too)
mkdir -p "$DEST"
rm -rf "$DEST/voice"
cp -rf "$tmp/new/." "$DEST/"
chmod -R a+rX "$DEST"
echo "$tag $id" > "$STATE"
notify "Updated to ${tag/build-/build }" "Installed in $DEST. Devices pick it up next time the game is opened." normal
