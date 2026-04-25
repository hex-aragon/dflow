#!/usr/bin/env bash
# Regenerate docs/PITCH_DECK.pdf from PITCH_DECK.html.
# Run this whenever you change the deck HTML and want a fresh PDF.
set -e
cd "$(dirname "$0")"
google-chrome \
  --headless \
  --disable-gpu \
  --no-sandbox \
  --hide-scrollbars \
  --print-to-pdf=PITCH_DECK.pdf \
  --print-to-pdf-no-header \
  --no-pdf-header-footer \
  --virtual-time-budget=3000 \
  --run-all-compositor-stages-before-draw \
  "file://$PWD/PITCH_DECK.html"
echo "✓ PITCH_DECK.pdf regenerated"
ls -la PITCH_DECK.pdf
