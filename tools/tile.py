# tile labelled images: python3 tile.py list.json out.jpg cols
import json, sys, cv2, numpy as np
items = json.load(open(sys.argv[1])); out = sys.argv[2]; cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4
ims = []
for f, label in items:
    im = cv2.imread(f); h, w = im.shape[:2]
    bar = np.full((34, w, 3), 24, np.uint8)
    cv2.putText(bar, label, (10, 23), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (235, 235, 235), 1, cv2.LINE_AA)
    ims.append(np.vstack([im, bar]))
h, w = ims[0].shape[:2]
while len(ims) % cols: ims.append(np.full((h, w, 3), 12, np.uint8))
rows = [np.hstack([cv2.copyMakeBorder(i, 4, 4, 4, 4, cv2.BORDER_CONSTANT, value=(12, 12, 12)) for i in ims[r:r + cols]]) for r in range(0, len(ims), cols)]
cv2.imwrite(out, np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 88])
