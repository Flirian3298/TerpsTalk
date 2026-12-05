#!/bin/sh
# Mac/Linux: einmal ausfuehren mit  sh setup.sh
set -e
npm install
npx expo install --fix
npm run build:web
echo ""; echo "FERTIG. Ziehe den Ordner 'dist' auf https://app.netlify.com/drop"
