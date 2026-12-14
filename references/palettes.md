# Palettes

_Generated from data/palettes.json._

35 palettes × 6 transforms (plus "none") = 245 looks. Use `palette: "card07"`, `"mood03"` or stack transforms `"card07+golden"`, `"mood11+monsoon+overcast"`.

Fields: `sky [horizon, zenith]`, `fog [colour, near, far]`, `ground[3]`, `rock[light, dark]`, `plant[3]`, `water`, `hero`, `accent` (one strong accent, used sparingly), `accent2`, `glow`, `key [colour, intensity, dir-to-sun]`, `fill [sky, ground, intensity]`, `ink` (dark text), `paper` (light text), `grade {expo, sat, contrast, lift, hi, hiAmt, vig, bloom, grain, dof?, tiltShift?}`.

Rules: keep rocks a step darker than the ground; one accent colour per frame; ink/paper contrast ≥ 7:1 (checked by `tools/palette_check.mjs`).

| id | Name | Light | Sky | Ground | Plant | Hero | Accent | Ink / Paper | Bloom |
|---|---|---|---|---|---|---|---|---|---|
| card00 | Bleached Daylight | day | `#F7F1E4` `#E4E2D8` | `#E4D4B2` `#D9C49A` `#D6BF86` | `#9A9A6C` `#6F7D52` `#7F9152` | `#C98B3D` | `#C2412D` | `#2E2216` / `#FBF6EC` | 0.06 |
| card01 | Dawn Express | dawn | `#F8CBB0` `#A9B9D3` | `#C9A27E` `#B48C6C` `#D8B48E` | `#7E8A5E` `#64744E` `#97A06C` | `#D2402F` | `#D2402F` | `#2B1E1A` / `#FFF4EA` | 0.12 |
| card02 | Lantern Clay | dusk | `#E99363` `#2F3B61` | `#B9876A` `#A0705A` `#C99A78` | `#6E7E58` `#55684A` `#8A9466` | `#D9B79A` | `#FFB347` | `#241A22` / `#FFF1E2` | 0.35 |
| card03 | Deep Below | under | `#1C6E7D` `#0A2233` | `#1E4F5C` `#173F4B` `#2A6470` | `#2E7D6B` `#3E9A7E` `#1F5E52` | `#F2E8CF` | `#E4572E` | `#081520` / `#F2E8CF` | 0.2 |
| card04 | Neon Rain | night | `#2A1E3F` `#07091A` | `#1A1F2E` `#141826` `#222838` | `#20323A` `#1A2A30` `#2A3E44` | `#E3262E` | `#FF3D7F` | `#0A0B14` / `#F4F1FF` | 0.4 |
| card05 | Last Light | sunset | `#F4A259` `#5E3557` | `#7A4E6A` `#6A4260` `#8C5C72` | `#5C5A4A` `#4A4A3E` `#6E6A52` | `#1E1420` | `#FFB347` | `#1E1420` / `#FFF0DC` | 0.3 |
| card06 | Brass Heart | studio | `#1F5C5C` `#0C2425` | `#173C3D` `#123132` `#1E4849` | `#2F6B5E` `#245548` `#3C7D6C` | `#C9A04A` | `#FFD27A` | `#0C1E1F` / `#FFF3DA` | 0.3 |
| card07 | Tea Terrace | morning | `#EEF1EC` `#C9D6DA` | `#8A6B4E` `#7A5E44` `#9C7C5A` | `#5E7F3A` `#7F9152` `#A3B46A` | `#B8C2BD` | `#C2412D` | `#1F2A1A` / `#F8FAF4` | 0.1 |
| card08 | Toy Town | day | `#F6EFE4` `#CFE3F2` | `#EDE6DA` `#E2D9CB` `#D8E8D0` | `#3BB273` `#2E9A60` `#6CCB8E` | `#F2C14E` | `#E4572E` | `#22223B` / `#FFFFFF` | 0.08 |
| card09 | Paper Valley | lowsun | `#F7EFE2` `#EAD9C0` | `#E8C9A0` `#D9A87A` `#B7785A` | `#6E8B74` `#58745E` `#8AA58C` | `#B7785A` | `#C2412D` | `#3A2A20` / `#FFF9EF` | 0.05 |
| card10 | Red Mesa | afternoon | `#E8C7A0` `#A9B7C4` | `#C77A4A` `#B5532F` `#D7834F` | `#8A8A5A` `#6E7048` `#A0A06A` | `#2E2018` | `#F2E2C4` | `#2A1610` / `#FFF3E4` | 0.06 |
| card11 | Bonsai Studio | studio | `#EFEBE4` `#D9D3CA` | `#E9E4DC` `#E1DBD2` `#D6CFC4` | `#7C9A6A` `#64845A` `#9AB486` | `#6B4F3A` | `#C2412D` | `#2A2622` / `#FFFFFF` | 0.04 |
| card12 | Frost Glass | studio | `#F3F4F8` `#DCE2EE` | `#E6E9F2` `#DCE0EC` `#F0F2F8` | `#8FD3E8` `#C9B6F2` `#F2B6C9` | `#8FD3E8` | `#7B61FF` | `#1C1F33` / `#FFFFFF` | 0.25 |
| card13 | Pastel Isle | day | `#FDEFF4` `#CDE6F7` | `#CDEAC0` `#B8DDA8` `#FFE5B4` | `#9BD3A0` `#7CC48C` `#B5E2B0` | `#F7A1B8` | `#F28482` | `#3A2E4A` / `#FFFFFF` | 0.08 |
| card14 | Blue Hour Pines | bluehour | `#7C93B8` `#22345A` | `#DCE6F0` `#C4D2E2` `#B8C9DC` | `#1F5F63` `#2F7A73` `#184A4E` | `#FFB25B` | `#FFB25B` | `#121C30` / `#F2F6FF` | 0.35 |
| card15 | Ink & Cel | day | `#FAF0CA` `#BFE3F0` | `#95D5B2` `#74C69D` `#B7E4C7` | `#52B788` `#40916C` `#74C69D` | `#F4D35E` | `#F95738` | `#1B1B1E` / `#FFFFFF` | 0 |
| card16 | Blueprint | flat | `#13315C` `#0B2545` | `#0F2A50` `#123260` `#0B2545` | `#8DA9C4` `#6F8FB0` `#A9C2DA` | `#EEF4ED` | `#F4A261` | `#081830` / `#EEF4ED` | 0.45 |
| card17 | Sunset Swell | sunset | `#FFB677` `#5B5F97` | `#C9A27E` `#B08A6A` `#D9B48E` | `#6E7A5A` `#5A664A` `#86906A` | `#C0392B` | `#C0392B` | `#1E1A33` / `#FFF4E6` | 0.3 |
| card18 | Vesak Night | night | `#2A2140` `#0B0912` | `#1C1726` `#241E30` `#15111E` | `#22302A` `#1A2620` `#2C3C34` | `#FFF1D0` | `#FFC857` | `#0D0B14` / `#FFF6E2` | 0.45 |
| mood01 | Monsoon Green | overcast | `#C9D3CC` `#8E9C98` | `#5E7A4A` `#4E6A3E` `#6E8A56` | `#2F5D3A` `#3E7048` `#22482C` | `#E9D8A6` | `#E07A5F` | `#14201A` / `#F4F7F2` | 0.05 |
| mood02 | Tropic Noon | day | `#E8F6F8` `#7FC8E0` | `#F2E2B6` `#E8D29C` `#7FB069` | `#2E8B57` `#3CA66B` `#1F6E44` | `#FF9F1C` | `#E71D36` | `#0B2A2E` / `#FFFFFF` | 0.06 |
| mood03 | Coral Dusk | dusk | `#FF9A8B` `#4B3F72` | `#D98E73` `#C47A66` `#E8A88C` | `#6E6A7E` `#5A566E` `#847E92` | `#FFE066` | `#FF6F59` | `#221A33` / `#FFF3EC` | 0.25 |
| mood04 | Arctic Mint | day | `#F2FBF8` `#BFE6E0` | `#F4FAF8` `#E2F2EE` `#D0E8E4` | `#3E8E86` `#2E7068` `#5AAAA0` | `#1D3557` | `#E63946` | `#10243A` / `#FFFFFF` | 0.1 |
| mood05 | Saffron Temple | afternoon | `#FFE8B8` `#E9B872` | `#F2D7A0` `#E8C27E` `#D9AE6A` | `#7E8C4A` `#6A783E` `#94A25A` | `#F28C28` | `#B23A48` | `#3A1E10` / `#FFF8EA` | 0.12 |
| mood06 | Desert Rose | afternoon | `#F7E1D7` `#DEDBD2` | `#E8C4B8` `#D9AFA0` `#F0D4C8` | `#9AA58C` `#808C74` `#B0BAA0` | `#4A5759` | `#C9184A` | `#2E2224` / `#FFFAF7` | 0.06 |
| mood07 | Midnight Indigo | night | `#2B2D6E` `#0B0C24` | `#1E2050` `#181A42` `#24265C` | `#1E3A4A` `#18303E` `#284A5C` | `#F8F4E3` | `#FFD166` | `#0A0B20` / `#F8F4FF` | 0.5 |
| mood08 | Citrus Pop | day | `#FFF7D6` `#B8E1FF` | `#FFE45E` `#FFD23F` `#B5E48C` | `#52B69A` `#34A0A4` `#76C893` | `#FF6B35` | `#EF476F` | `#1A1A2E` / `#FFFFFF` | 0.05 |
| mood09 | Slate & Ember | overcast | `#8A949E` `#4A535C` | `#5A6066` `#4A5056` `#6A7076` | `#4A5A50` `#3A4A40` `#5A6A60` | `#E85D04` | `#F48C06` | `#121619` / `#F2F4F6` | 0.3 |
| mood10 | Old Film Sepia | afternoon | `#EFE2C8` `#CDB894` | `#C8AE84` `#B49A70` `#D4BC94` | `#7E7A54` `#6A6644` `#928E66` | `#5A3E24` | `#9E2A2B` | `#2A1E12` / `#FBF3E2` | 0.08 |
| mood11 | Kandy Hills | morning | `#F2F0E6` `#B9D2D8` | `#7A8C4E` `#6A7C42` `#8E9E5E` | `#3F6E3A` `#558B4A` `#2E5A2C` | `#F2F0E6` | `#B8860B` | `#1A2416` / `#FAFBF5` | 0.08 |
| mood12 | Galle Fort Lime | afternoon | `#FBF4E4` `#9FD0E0` | `#EADFC8` `#DCCFB2` `#F2E8D4` | `#5A8A4A` `#4A7A3E` `#6E9E5C` | `#F4F1E8` | `#D1495B` | `#1E2A30` / `#FFFFFF` | 0.06 |
| mood13 | Sigiriya Gold | sunset | `#FFC76E` `#7A5C8E` | `#7E6A3A` `#6A5A30` `#927C46` | `#3E5A2E` `#2E4A24` `#4E6A3A` | `#FFD166` | `#EF8354` | `#2A1A14` / `#FFF4E2` | 0.25 |
| mood14 | Ocean Glass | day | `#EAF6FA` `#8EC5E0` | `#E0F0F0` `#C8E4E6` `#F0F8F6` | `#2A9D8F` `#21867A` `#3EB2A2` | `#023E8A` | `#FF7B00` | `#03142E` / `#FFFFFF` | 0.1 |
| mood15 | Forest Floor | overcast | `#B8C4A8` `#6E7E62` | `#5A4A32` `#4A3C28` `#6A5A3E` | `#3A5A2A` `#2A4A20` `#4E6E3A` | `#D9A441` | `#C1121F` | `#16140C` / `#F4F2E8` | 0.1 |
| mood16 | Candy Synth | night | `#FF6EC7` `#2D0B59` | `#3A0E6E` `#2A0A52` `#4A1488` | `#00F5D4` `#00BBF9` `#9B5DE5` | `#FEE440` | `#F15BB5` | `#12042A` / `#FFF4FF` | 0.7 |

## Transforms
| id | Name | What it does |
|---|---|---|
| golden | Golden hour | key tint `#FFB866` ×0.95, sky toward `#FFC98A`/`#8E8FB8` at 0.45, saturation ×1.08 |
| bluehour | Blue hour | key tint `#9FB4E8` ×0.5, sky toward `#6F86B8`/`#1E2A4E` at 0.6, saturation ×0.9 |
| overcast | Overcast | key tint `#E6EAEE` ×0.55, sky toward `#D4D8DC`/`#A8B0B8` at 0.6, saturation ×0.82 |
| night | Night | key tint `#8A9CFF` ×0.28, sky toward `#1A2040`/`#05060F` at 0.85, saturation ×0.85 |
| monsoon | Monsoon | key tint `#C8D4D0` ×0.5, sky toward `#8E9C9A`/`#58666A` at 0.65, saturation ×0.85, adds rain |
| highkey | High key | key tint `#FFFFFF` ×1.1, sky toward `#FFFFFF`/`#F2F2F2` at 0.5, saturation ×0.85 |

## Adding a palette
1. Copy an entry in data/palettes.json, give it a new id (`mood17`).
2. `node tools/palette_check.mjs` → 0 fails.
3. `node tools/cards_sheet.mjs --cards 7-7 --plan A02+M08` with `--palette mood17` passed via a config, or `?palette=mood17` on the template page, and look at it.
4. `node tools/build_docs.mjs` to refresh this page.
