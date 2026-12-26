#!/bin/bash
# Rebuilds index.html from the files in src/. Run from anywhere: bash build.sh
set -e
cd "$(dirname "$0")"
{
  cat src/page.html
  echo '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'
  echo '<script>'
  cat src/a_core.js src/b_engine.js src/c_tower.js src/d_interior.js src/e_app.js
  echo '</script>'
  echo '</body>'
  echo '</html>'
} > index.html
echo "Built index.html ($(wc -c < index.html) bytes)"
