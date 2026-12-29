# кладёт снимки из папки кадров в dist/pic: герои и ведущие jpg, доски png с прозрачностью
for f in "$1"/r_*.jpg "$1"/tsypa.jpg "$1"/kolibri.jpg; do cp "$f" dist/pic/; done; for f in "$1"/b_*.jpg; do cp "$f" "dist/pic/$(basename "$f" .jpg).png"; done; ls dist/pic | wc -l
