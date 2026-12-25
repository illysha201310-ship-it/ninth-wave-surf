# Игра проходит сама себя в невидимом браузере. Из папки surf, сервер запущен (preview "surf"):
#   PORT=8810 bash tools/play/run.sh start            первый запуск: урок, стихия, гонка, лестница
#   ... ladder | combos | save | phone (TOUCH=1, 844 390) | frame (GPU=low: встроенная графика)
#   PRE="var HALF=0;" ... old      PRE="var BAL=[['b9',0.5]];" ... balance   (второе число: умение 0..1)
# PAGE=_dev2.html по умолчанию, для выпуска PAGE=index.html. Одновременно не больше двух.
D="$(cd "$(dirname "$0")" && pwd)"; cd "$D/../.."; T="$(cygpath -m "$(mktemp -d)")"; [ -f dist/_t.js ] || cp tools/ready.js dist/_t.js; [ -f dist/_sheet.js ] || cp tools/check.js dist/_sheet.js; mkdir -p "$T/shots"; { cat "$D/lib.js"; echo "$PRE"; cat "$D/$1.js"; } > "$T/s.js"
LIMIT=${LIMIT:-58} node tools/cdp.mjs "${URL:-http://localhost:${PORT:-8810}/${PAGE:-_dev2.html}}" "$T/s.js" "$T/shots" "${2:-1280}" "${3:-720}"; echo "кадры: $T/shots"
