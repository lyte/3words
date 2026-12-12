#!/bin/sh
# Copy the built-in puzzles into the mounted data folder the first time it is empty.
set -eu
dest="/usr/share/nginx/html/data"
mkdir -p "$dest"
if [ ! -s "$dest/puzzles.json" ]; then
  cp /seed/puzzles.json "$dest/puzzles.json"
  # World-writable so the puzzle file can be edited from CasaOS Files or the host, then refreshed.
  chmod 666 "$dest/puzzles.json" || true
fi
