#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p ../languages
cp languages/strings-*.xml ../languages/
cp languages/languages.json ../languages/
