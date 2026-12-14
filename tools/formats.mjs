export const FORMATS = { '16:9': [1920, 1080], '9:16': [1080, 1920], '1:1': [1080, 1080], '4:5': [1080, 1350] };
export const FORMAT_SIZE = (f, s = 1) => { const [w, h] = FORMATS[f] || FORMATS['16:9']; return [Math.round(w * s), Math.round(h * s)]; };
