# Final demonstration performance

**All eight route medians meet every target on both profiles.** Compare Delivery (28ad417) to Closure (c780435). The [CSV](FINAL-FRONTEND-COLD-RUNS.csv) contains 48 samples for each plus 96 earlier historical rows. All 48 Delivery rows matched fresh extraction of the existing reports, whose build hashes matched the retained output. The pre-edit production output matched that build. We reused these samples under the same conditions. All 48 Closure samples were fresh. Each page passed the requested language, route, visible content and build identity checks. The photo query opened /guide/tea/?photos=1.

Use scripts/performance/cold.mjs and aggregate.py as described under Reproduction below. Same machine, Node 24.22.0, npm 11.19.1, Lighthouse 13.9.1, Chromium 141.0.7390.37, en-US, Asia/Colombo daytime, localhost:4310, simulated mobile and desktop preset. One fresh Chromium process per sample, three samples per group in series after all browser checks. Rename the two default output labels to Delivery and Closure. Tables show independent medians [minimum, maximum] and Closure minus Delivery. Calculate pass counts before display rounding.

|Target|Delivery mobile|Closure mobile|Delivery desktop|Closure desktop|
|---|---:|---:|---:|---:|
|Performance ≥90 mobile and ≥95 desktop|8|8|8|8|
|FCP ≤1,800 ms|8|8|8|8|
|LCP ≤2,500 ms|8|8|8|8|
|TBT ≤200 ms|8|8|8|8|
|CLS ≤0.100|8|8|8|8|
|SEO, accessibility and Best Practices each 100|8|8|8|8|
|All together out of eight|8|8|8|8|

## Investigation

- Mobile Tea LCP rose from 1,758 to 2,409 ms and Performance fell from 99 to 97. One image candidate of size 71,676 remained in all six samples. Each made 42 requests, with the same images and three fewer bytes overall on Closure. Observed, unsimulated LCP ranged from 55–69 ms before and 55–70 ms after. Slower simulated results were already present in Delivery (2,557 ms). The data do not establish a new blocking resource or a single cause. Keep watching this route, especially on real mobile networks.
- Retained individual LCP misses on Tea (2,511 ms) and Tea Guide (2,556 ms). Guide median improved by 45 ms. Tamil mobile TBT peaked at 195 ms. The mobile Tea category has only 91 ms of median LCP margin.
- Desktop Cinnamon transferred 273,330 additional median bytes. Two candidate runs requested four existing bimketha-pop0–3-small.webp images totaling 273,332 bytes. One did not. Desktop Cinnamon median LCP fell by about 5 ms. The resource difference is measured, its timing cause is uncertain. No artwork or animations were suppressed.
- Lab medians do not establish field performance or physical accessibility.

## Mobile medians and ranges

| Route | Metric | Delivery median [min, max] | Closure median [min, max] | Delta |
|---|---|---:|---:|---:|
| / | Perf | 99 [99, 99] | 99 [99, 99] | 0 |
| / | FCP_ms | 1654.77 [1563.27, 1654.83] | 1654.88 [1555.41, 1656.08] | 0.11 |
| / | LCP_ms | 1654.77 [1563.27, 1654.83] | 1654.88 [1555.41, 1656.08] | 0.11 |
| / | TBT_ms | 28.0 [22, 55.5] | 42.5 [29.5, 75.5] | 14.5 |
| / | CLS | 0 [0, 0] | 0 [0, 0] | 0 |
| / | SI_ms | 1969.84 [1935.7, 2050.2] | 1913.56 [1824.22, 2249.93] | -56.28 |
| / | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| / | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| / | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| / | Requests | 43 [43, 43] | 43 [43, 43] | 0 |
| / | Total_B | 954691 [954691, 954691] | 954684 [954684, 954684] | -7 |
| / | Image_B | 497288 [497288, 497288] | 497288 [497288, 497288] | 0 |
| / | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| / | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| / | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /category/tea/ | Perf | 99 [96, 99] | 97 [96, 99] | -2 |
| /category/tea/ | FCP_ms | 1558.33 [1503.97, 1562.67] | 1548.97 [1504.11, 1559.61] | -9.37 |
| /category/tea/ | LCP_ms | 1758.17 [1756.33, 2556.95] | 2409.26 [1751.47, 2510.57] | 651.08 |
| /category/tea/ | TBT_ms | 80.5 [79.5, 90.5] | 72 [65.5, 83.5] | -8.5 |
| /category/tea/ | CLS | 0.01499 [0.01499, 0.02317] | 0.01541 [0.01447, 0.018] | 0.00042 |
| /category/tea/ | SI_ms | 2337.49 [2283.13, 2427.14] | 2311.63 [2302.66, 2586.32] | -25.87 |
| /category/tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | Requests | 42 [42, 42] | 42 [42, 42] | 0 |
| /category/tea/ | Total_B | 1097797 [1097797, 1097797] | 1097794 [1097794, 1097794] | -3 |
| /category/tea/ | Image_B | 640952 [640952, 640952] | 640952 [640952, 640952] | 0 |
| /category/tea/ | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /category/tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /category/tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /guide/tea/ | Perf | 97 [97, 98] | 98 [96, 98] | 1 |
| /guide/tea/ | FCP_ms | 1504.83 [1503.94, 1558.69] | 1553.58 [1503.33, 1566.16] | 48.75 |
| /guide/tea/ | LCP_ms | 1804.92 [1756.19, 1806.04] | 1760.16 [1753.58, 2555.83] | -44.76 |
| /guide/tea/ | TBT_ms | 139 [129.5, 146.5] | 98 [66, 98.5] | -41 |
| /guide/tea/ | CLS | 0.00208 [0.00208, 0.00208] | 0.00208 [0.00208, 0.00208] | 0.0 |
| /guide/tea/ | SI_ms | 2755.59 [2687.9, 2761.15] | 2750.55 [2489.9, 2773.22] | -5.03 |
| /guide/tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | Requests | 41 [41, 41] | 41 [41, 41] | 0 |
| /guide/tea/ | Total_B | 1098018 [1098018, 1098018] | 1098016 [1098016, 1098016] | -2 |
| /guide/tea/ | Image_B | 641072 [641072, 641072] | 641072 [641072, 641072] | 0 |
| /guide/tea/ | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /guide/tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /guide/tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /?guide=tea&photos=1 | Perf | 98 [97, 99] | 99 [99, 99] | 1 |
| /?guide=tea&photos=1 | FCP_ms | 1653.73 [1649.79, 1655.09] | 1655.04 [1654.96, 1656.57] | 1.3 |
| /?guide=tea&photos=1 | LCP_ms | 1653.73 [1649.79, 1655.09] | 1655.04 [1654.96, 1656.57] | 1.3 |
| /?guide=tea&photos=1 | TBT_ms | 98 [64.5, 143.5] | 70 [64.5, 87] | -28 |
| /?guide=tea&photos=1 | CLS | 0 [0, 0] | 0 [0, 0] | 0 |
| /?guide=tea&photos=1 | SI_ms | 2490.25 [2270.3, 2558.37] | 2315.61 [2223.46, 2340.94] | -174.64 |
| /?guide=tea&photos=1 | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | Requests | 44 [44, 44] | 44 [44, 44] | 0 |
| /?guide=tea&photos=1 | Total_B | 1281307 [1281307, 1281307] | 1281300 [1281300, 1281300] | -7 |
| /?guide=tea&photos=1 | Image_B | 823904 [823904, 823904] | 823904 [823904, 823904] | 0 |
| /?guide=tea&photos=1 | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /?guide=tea&photos=1 | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /?guide=tea&photos=1 | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /product/ceylon-black-tea/ | Perf | 98 [98, 98] | 99 [98, 99] | 1 |
| /product/ceylon-black-tea/ | FCP_ms | 1504.34 [1504.32, 1546.24] | 1504.01 [1503.82, 1555.8] | -0.33 |
| /product/ceylon-black-tea/ | LCP_ms | 1580.41 [1546.24, 1580.42] | 1579.77 [1555.8, 1580.01] | -0.63 |
| /product/ceylon-black-tea/ | TBT_ms | 115.5 [109, 134.5] | 93.5 [89.5, 128.5] | -22.0 |
| /product/ceylon-black-tea/ | CLS | 0.00208 [0.00208, 0.00208] | 0.00208 [0.00208, 0.00208] | 0.0 |
| /product/ceylon-black-tea/ | SI_ms | 2511.85 [2504.51, 2671.7] | 2413.32 [2388.8, 2471.13] | -98.52 |
| /product/ceylon-black-tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | Requests | 38 [38, 38] | 38 [38, 38] | 0 |
| /product/ceylon-black-tea/ | Total_B | 951001 [951001, 951001] | 950998 [950998, 950998] | -3 |
| /product/ceylon-black-tea/ | Image_B | 494022 [494022, 494022] | 494022 [494022, 494022] | 0 |
| /product/ceylon-black-tea/ | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /product/ceylon-black-tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /product/ceylon-black-tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /category/cinnamon/ | Perf | 98 [98, 98] | 99 [97, 99] | 1 |
| /category/cinnamon/ | FCP_ms | 1549.94 [1548.64, 1553.3] | 1504.44 [1504.0, 1545.23] | -45.5 |
| /category/cinnamon/ | LCP_ms | 1976.94 [1976.64, 1978.8] | 2030.01 [1974.73, 2331.66] | 53.07 |
| /category/cinnamon/ | TBT_ms | 115.5 [110, 118.5] | 51 [48, 69.5] | -64.5 |
| /category/cinnamon/ | CLS | 0.01874 [0.01874, 0.01879] | 0.015 [0.01499, 0.01541] | -0.00374 |
| /category/cinnamon/ | SI_ms | 2491.42 [2354.55, 2551.27] | 2321.73 [2312.61, 2353.66] | -169.69 |
| /category/cinnamon/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | Requests | 43 [43, 43] | 43 [43, 43] | 0 |
| /category/cinnamon/ | Total_B | 1130975 [1130975, 1130975] | 1130973 [1130973, 1130973] | -2 |
| /category/cinnamon/ | Image_B | 674132 [674132, 674132] | 674132 [674132, 674132] | 0 |
| /category/cinnamon/ | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /category/cinnamon/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /category/cinnamon/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /si/ | Perf | 98 [97, 98] | 99 [99, 99] | 1 |
| /si/ | FCP_ms | 1556.21 [1505.76, 1560.38] | 1505.13 [1504.57, 1505.37] | -51.09 |
| /si/ | LCP_ms | 1556.21 [1505.76, 1560.38] | 1505.13 [1504.57, 1505.37] | -51.09 |
| /si/ | TBT_ms | 133.5 [122.5, 163] | 101 [78.5, 108.0] | -32.5 |
| /si/ | CLS | 0 [0, 0] | 0 [0, 0] | 0 |
| /si/ | SI_ms | 2590.99 [2391.64, 2703.83] | 2459.1 [2449.62, 2680.84] | -131.9 |
| /si/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | Requests | 45 [45, 45] | 45 [45, 45] | 0 |
| /si/ | Total_B | 1188334 [1188334, 1188334] | 1188330 [1188330, 1188330] | -4 |
| /si/ | Image_B | 497288 [497288, 497288] | 497288 [497288, 497288] | 0 |
| /si/ | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /si/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /si/ | Font_B | 359594 [359594, 359594] | 359594 [359594, 359594] | 0 |
| /ta/ | Perf | 98 [98, 98] | 98 [96, 99] | 0 |
| /ta/ | FCP_ms | 1505.4 [1505.25, 1564.59] | 1504.91 [1504.75, 1506.27] | -0.48 |
| /ta/ | LCP_ms | 1505.4 [1505.25, 1564.59] | 1504.91 [1504.75, 1506.27] | -0.48 |
| /ta/ | TBT_ms | 129 [107.0, 157.5] | 139.5 [115, 195] | 10.5 |
| /ta/ | CLS | 0 [0, 0] | 0 [0, 0] | 0 |
| /ta/ | SI_ms | 2539.62 [2446.66, 2545.04] | 2410.31 [2229.68, 2524.5] | -129.32 |
| /ta/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | Requests | 45 [45, 45] | 45 [45, 45] | 0 |
| /ta/ | Total_B | 1023703 [1023703, 1023703] | 1023699 [1023699, 1023699] | -4 |
| /ta/ | Image_B | 497288 [497288, 497288] | 497288 [497288, 497288] | 0 |
| /ta/ | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /ta/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /ta/ | Font_B | 194866 [194866, 194866] | 194866 [194866, 194866] | 0 |

## Desktop medians and ranges

| Route | Metric | Delivery median [min, max] | Closure median [min, max] | Delta |
|---|---|---:|---:|---:|
| / | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| / | FCP_ms | 440.01 [417.76, 447.3] | 406.38 [405.26, 425.97] | -33.63 |
| / | LCP_ms | 440.01 [417.76, 447.3] | 406.38 [405.26, 425.97] | -33.63 |
| / | TBT_ms | 0 [0, 0] | 0 [0, 0] | 0 |
| / | CLS | 0.00352 [0.00352, 0.00352] | 0.00352 [0.00352, 0.00352] | 0.0 |
| / | SI_ms | 677.9 [633.73, 696.01] | 652.27 [626.08, 674.21] | -25.63 |
| / | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| / | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| / | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| / | Requests | 48 [48, 48] | 48 [48, 48] | 0 |
| / | Total_B | 1341999 [1341999, 1341999] | 1341992 [1341992, 1341992] | -7 |
| / | Image_B | 884596 [884596, 884596] | 884596 [884596, 884596] | 0 |
| / | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| / | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| / | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /category/tea/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | FCP_ms | 396.64 [364.44, 400.17] | 375.4 [364.71, 376.76] | -21.24 |
| /category/tea/ | LCP_ms | 400.17 [385.56, 554.52] | 389.9 [385.89, 390.26] | -10.28 |
| /category/tea/ | TBT_ms | 0 [0, 1.5] | 0 [0, 0.5] | 0 |
| /category/tea/ | CLS | 0.00941 [0.00891, 0.0102] | 0.0103 [0.01027, 0.01352] | 0.00089 |
| /category/tea/ | SI_ms | 679.34 [654.89, 720.07] | 718.51 [655.9, 728.06] | 39.18 |
| /category/tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | Requests | 43 [43, 43] | 43 [43, 43] | 0 |
| /category/tea/ | Total_B | 1485105 [1485105, 1485105] | 1485102 [1485102, 1485102] | -3 |
| /category/tea/ | Image_B | 1028260 [1028260, 1028260] | 1028260 [1028260, 1028260] | 0 |
| /category/tea/ | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /category/tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /category/tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /guide/tea/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | FCP_ms | 364.46 [363.51, 377.12] | 365.47 [364.16, 385.0] | 1.01 |
| /guide/tea/ | LCP_ms | 526.15 [391.12, 527.81] | 386.84 [385.0, 508.33] | -139.31 |
| /guide/tea/ | TBT_ms | 0 [0, 0] | 0 [0, 2.5] | 0 |
| /guide/tea/ | CLS | 0.00395 [0.00395, 0.00397] | 0.00395 [0.00395, 0.00397] | 0.0 |
| /guide/tea/ | SI_ms | 880.12 [877.83, 906.08] | 889.3 [823.46, 891.49] | 9.18 |
| /guide/tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | Requests | 41 [41, 41] | 41 [41, 41] | 0 |
| /guide/tea/ | Total_B | 1463164 [1463164, 1463164] | 1463162 [1463162, 1463162] | -2 |
| /guide/tea/ | Image_B | 1006218 [1006218, 1006218] | 1006218 [1006218, 1006218] | 0 |
| /guide/tea/ | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /guide/tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /guide/tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /?guide=tea&photos=1 | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | FCP_ms | 405.64 [405.18, 417.87] | 419.17 [403.98, 436.79] | 13.53 |
| /?guide=tea&photos=1 | LCP_ms | 405.64 [405.18, 417.87] | 419.17 [403.98, 436.79] | 13.53 |
| /?guide=tea&photos=1 | TBT_ms | 0 [0, 8] | 2 [0, 15] | 2 |
| /?guide=tea&photos=1 | CLS | 0.00352 [0.00352, 0.00354] | 0.00352 [0.00352, 0.00352] | 0.0 |
| /?guide=tea&photos=1 | SI_ms | 792.37 [770.89, 836.15] | 823.88 [781.59, 891.91] | 31.51 |
| /?guide=tea&photos=1 | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | Requests | 44 [44, 44] | 44 [44, 44] | 0 |
| /?guide=tea&photos=1 | Total_B | 1646453 [1646453, 1646453] | 1646446 [1646446, 1646446] | -7 |
| /?guide=tea&photos=1 | Image_B | 1189050 [1189050, 1189050] | 1189050 [1189050, 1189050] | 0 |
| /?guide=tea&photos=1 | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /?guide=tea&photos=1 | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /?guide=tea&photos=1 | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /product/ceylon-black-tea/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | FCP_ms | 419.28 [418.97, 425.42] | 416.61 [403.6, 417.71] | -2.67 |
| /product/ceylon-black-tea/ | LCP_ms | 419.28 [418.97, 425.42] | 416.61 [403.6, 417.71] | -2.67 |
| /product/ceylon-black-tea/ | TBT_ms | 0 [0, 1] | 0 [0, 0] | 0 |
| /product/ceylon-black-tea/ | CLS | 0.00454 [0.00454, 0.00454] | 0.00454 [0.00264, 0.00454] | 0.0 |
| /product/ceylon-black-tea/ | SI_ms | 866.4 [742.29, 871.5] | 778.8 [759.35, 799.38] | -87.6 |
| /product/ceylon-black-tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | Requests | 43 [43, 43] | 43 [43, 43] | 0 |
| /product/ceylon-black-tea/ | Total_B | 1422703 [1422703, 1422703] | 1422700 [1422700, 1422700] | -3 |
| /product/ceylon-black-tea/ | Image_B | 965724 [965724, 965724] | 965724 [965724, 965724] | 0 |
| /product/ceylon-black-tea/ | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /product/ceylon-black-tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /product/ceylon-black-tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /category/cinnamon/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | FCP_ms | 365.04 [364.95, 377.83] | 364.94 [364.09, 365.29] | -0.1 |
| /category/cinnamon/ | LCP_ms | 430.83 [426.19, 508.82] | 426.18 [425.11, 551.9] | -4.65 |
| /category/cinnamon/ | TBT_ms | 0 [0, 2] | 0 [0, 0] | 0 |
| /category/cinnamon/ | CLS | 0.01051 [0.00921, 0.0147] | 0.01046 [0.00962, 0.01606] | -5e-05 |
| /category/cinnamon/ | SI_ms | 735.88 [726.52, 751.83] | 734.9 [686.35, 749.12] | -0.98 |
| /category/cinnamon/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | Requests | 44 [44, 44] | 48 [44, 48] | 4 |
| /category/cinnamon/ | Total_B | 1518283 [1518283, 1518283] | 1791613 [1518281, 1791613] | 273330 |
| /category/cinnamon/ | Image_B | 1061440 [1061440, 1061440] | 1334772 [1061440, 1334772] | 273332 |
| /category/cinnamon/ | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /category/cinnamon/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /category/cinnamon/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /si/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | FCP_ms | 379.1 [365.79, 382.49] | 379.4 [364.69, 387.55] | 0.3 |
| /si/ | LCP_ms | 379.1 [365.79, 382.49] | 379.4 [364.69, 387.55] | 0.3 |
| /si/ | TBT_ms | 11.5 [7, 32] | 14.5 [5, 21] | 3.0 |
| /si/ | CLS | 0.00066 [0.00066, 0.00066] | 0.00066 [0.00066, 0.00066] | 0.0 |
| /si/ | SI_ms | 801.16 [794.02, 886.0] | 797.65 [783.22, 811.88] | -3.51 |
| /si/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | Requests | 50 [50, 50] | 50 [50, 50] | 0 |
| /si/ | Total_B | 1575642 [1575642, 1575642] | 1575638 [1575638, 1575638] | -4 |
| /si/ | Image_B | 884596 [884596, 884596] | 884596 [884596, 884596] | 0 |
| /si/ | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /si/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /si/ | Font_B | 359594 [359594, 359594] | 359594 [359594, 359594] | 0 |
| /ta/ | Perf | 99 [99, 99] | 99 [95, 99] | 0 |
| /ta/ | FCP_ms | 365.57 [364.74, 378.9] | 365.88 [365.16, 387.25] | 0.31 |
| /ta/ | LCP_ms | 811.64 [806.58, 811.7] | 814.04 [802.26, 1577.4] | 2.41 |
| /ta/ | TBT_ms | 9.0 [5.0, 15.5] | 11 [5.5, 17] | 2.0 |
| /ta/ | CLS | 0.00054 [0.00054, 0.00054] | 0.00054 [0, 0.00054] | 0.0 |
| /ta/ | SI_ms | 778.65 [752.18, 802.73] | 750.75 [699.0, 754.22] | -27.9 |
| /ta/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | Requests | 50 [50, 50] | 50 [50, 50] | 0 |
| /ta/ | Total_B | 1411011 [1411011, 1411011] | 1411007 [1411007, 1411007] | -4 |
| /ta/ | Image_B | 884596 [884596, 884596] | 884596 [884596, 884596] | 0 |
| /ta/ | JS_B | 220772 [220772, 220772] | 220771 [220771, 220771] | -1 |
| /ta/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /ta/ | Font_B | 194866 [194866, 194866] | 194866 [194866, 194866] | 0 |

## Historical delivery comparison

The [sample file](FINAL-FRONTEND-COLD-RUNS.csv) retains the 96 earlier rows and adds 48 fresh Delivery rows. Compare Final (accepted correction baseline) to Delivery, three independent cold profiles per route and device. Prior Final rows exactly matched re-aggregation of all 48 saved Lighthouse reports. The clean build at c99ba51 and its test-only successor f6d1ee1 is byte-identical to the prior saved production output. No second baseline rebuild was needed. Same host, Chrome, tools, daylight theme, production origin and serial procedure as below. No slow samples excluded.

|Metric|Mobile|Desktop|
|---|---:|---:|
|Performance ≥90 / ≥95|8/8|8/8|
|FCP ≤1800 ms|8/8|8/8|
|LCP ≤2500 ms|8/8|8/8|
|TBT ≤200 ms|8/8|8/8|
|CLS ≤0.100|8/8|8/8|
|SEO, accessibility and Best Practices each 100|8/8|8/8|
|All median targets|8/8|8/8|

Desktop guide median LCP increased from 391 to 526 ms. Each sample still transferred 1,463,164 bytes across 41 requests with one LCP candidate. Mobile photo comparison scored 98 versus 99 with median TBT 98 versus 71.5 ms. Its request count remained 44 and size 1,281,307 bytes. Mobile Tea sample 3 reached 2557 ms LCP despite unchanged 42 requests and 1,097,797 bytes. Its median was 1758 ms. Mobile guide and product LCP fell by 549 and 619 ms. Total median bytes did not change on any route. No application change explains these timing differences. Selectors were unavailable for 45 of the 48 new samples. Treat them as measured variation with the exact cause unresolved. These are lab results only.

The same scripts/performance/aggregate.py command below was used with the prior corrected reports and fresh delivery reports as inputs. Relabel the default columns Final and Delivery. Delta is Delivery minus Final. Values show median [minimum, maximum]. All pass counts use unrounded values.

## Mobile medians and ranges

| Route | Metric | Final median [min, max] | Delivery median [min, max] | Delta |
|---|---|---:|---:|---:|
| / | Perf | 99 [99, 99] | 99 [99, 99] | 0 |
| / | FCP_ms | 1654.91 [1585.25, 1655.29] | 1654.77 [1563.27, 1654.83] | -0.14 |
| / | LCP_ms | 1654.91 [1585.25, 1655.29] | 1654.77 [1563.27, 1654.83] | -0.14 |
| / | TBT_ms | 46 [45.0, 50] | 28.0 [22, 55.5] | -18.0 |
| / | CLS | 0 [0, 0] | 0 [0, 0] | 0 |
| / | SI_ms | 2078.91 [2042.75, 2194.35] | 1969.84 [1935.7, 2050.2] | -109.08 |
| / | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| / | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| / | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| / | Requests | 43 [43, 43] | 43 [43, 43] | 0 |
| / | Total_B | 954691 [954691, 954691] | 954691 [954691, 954691] | 0 |
| / | Image_B | 497288 [497288, 497288] | 497288 [497288, 497288] | 0 |
| / | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| / | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| / | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /category/tea/ | Perf | 98 [98, 98] | 99 [96, 99] | 1 |
| /category/tea/ | FCP_ms | 1561.05 [1547.7, 1636.32] | 1558.33 [1503.97, 1562.67] | -2.72 |
| /category/tea/ | LCP_ms | 1757.55 [1751.2, 1758.05] | 1758.17 [1756.33, 2556.95] | 0.62 |
| /category/tea/ | TBT_ms | 116 [67.5, 125.5] | 80.5 [79.5, 90.5] | -35.5 |
| /category/tea/ | CLS | 0.01447 [0.01431, 0.02317] | 0.01499 [0.01499, 0.02317] | 0.00052 |
| /category/tea/ | SI_ms | 2590.54 [2534.01, 2615.69] | 2337.49 [2283.13, 2427.14] | -253.04 |
| /category/tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | Requests | 42 [42, 42] | 42 [42, 42] | 0 |
| /category/tea/ | Total_B | 1097797 [1097797, 1097797] | 1097797 [1097797, 1097797] | 0 |
| /category/tea/ | Image_B | 640952 [640952, 640952] | 640952 [640952, 640952] | 0 |
| /category/tea/ | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /category/tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /category/tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /guide/tea/ | Perf | 96 [95, 98] | 97 [97, 98] | 1 |
| /guide/tea/ | FCP_ms | 1504.56 [1504.32, 1550.8] | 1504.83 [1503.94, 1558.69] | 0.27 |
| /guide/tea/ | LCP_ms | 2354.0 [1805.4, 2557.97] | 1804.92 [1756.19, 1806.04] | -549.08 |
| /guide/tea/ | TBT_ms | 114 [109, 129] | 139 [129.5, 146.5] | 25 |
| /guide/tea/ | CLS | 0.00208 [0.00208, 0.00208] | 0.00208 [0.00208, 0.00208] | 0.0 |
| /guide/tea/ | SI_ms | 2776.3 [2759.35, 2843.94] | 2755.59 [2687.9, 2761.15] | -20.71 |
| /guide/tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | Requests | 41 [41, 41] | 41 [41, 41] | 0 |
| /guide/tea/ | Total_B | 1098018 [1098018, 1098018] | 1098018 [1098018, 1098018] | 0 |
| /guide/tea/ | Image_B | 641072 [641072, 641072] | 641072 [641072, 641072] | 0 |
| /guide/tea/ | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /guide/tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /guide/tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /?guide=tea&photos=1 | Perf | 99 [99, 99] | 98 [97, 99] | -1 |
| /?guide=tea&photos=1 | FCP_ms | 1654.47 [1555.86, 1655.57] | 1653.73 [1649.79, 1655.09] | -0.74 |
| /?guide=tea&photos=1 | LCP_ms | 1654.47 [1555.86, 1655.57] | 1653.73 [1649.79, 1655.09] | -0.74 |
| /?guide=tea&photos=1 | TBT_ms | 71.5 [64, 79.5] | 98 [64.5, 143.5] | 26.5 |
| /?guide=tea&photos=1 | CLS | 0 [0, 0] | 0 [0, 0] | 0 |
| /?guide=tea&photos=1 | SI_ms | 2384.07 [2321.7, 2397.81] | 2490.25 [2270.3, 2558.37] | 106.18 |
| /?guide=tea&photos=1 | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | Requests | 44 [44, 44] | 44 [44, 44] | 0 |
| /?guide=tea&photos=1 | Total_B | 1281307 [1281307, 1281307] | 1281307 [1281307, 1281307] | 0 |
| /?guide=tea&photos=1 | Image_B | 823904 [823904, 823904] | 823904 [823904, 823904] | 0 |
| /?guide=tea&photos=1 | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /?guide=tea&photos=1 | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /?guide=tea&photos=1 | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /product/ceylon-black-tea/ | Perf | 98 [96, 98] | 98 [98, 98] | 0 |
| /product/ceylon-black-tea/ | FCP_ms | 1543.59 [1504.39, 1571.27] | 1504.34 [1504.32, 1546.24] | -39.25 |
| /product/ceylon-black-tea/ | LCP_ms | 2199.48 [1571.27, 2331.59] | 1580.41 [1546.24, 1580.42] | -619.08 |
| /product/ceylon-black-tea/ | TBT_ms | 124.5 [90, 129] | 115.5 [109, 134.5] | -9.0 |
| /product/ceylon-black-tea/ | CLS | 0.00208 [0.00208, 0.00208] | 0.00208 [0.00208, 0.00208] | 0.0 |
| /product/ceylon-black-tea/ | SI_ms | 2540.34 [2539.97, 2660.06] | 2511.85 [2504.51, 2671.7] | -28.49 |
| /product/ceylon-black-tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | Requests | 38 [38, 38] | 38 [38, 38] | 0 |
| /product/ceylon-black-tea/ | Total_B | 951001 [951001, 951001] | 951001 [951001, 951001] | 0 |
| /product/ceylon-black-tea/ | Image_B | 494022 [494022, 494022] | 494022 [494022, 494022] | 0 |
| /product/ceylon-black-tea/ | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /product/ceylon-black-tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /product/ceylon-black-tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /category/cinnamon/ | Perf | 98 [97, 99] | 98 [98, 98] | 0 |
| /category/cinnamon/ | FCP_ms | 1580.42 [1504.45, 1580.62] | 1549.94 [1548.64, 1553.3] | -30.48 |
| /category/cinnamon/ | LCP_ms | 2030.62 [2030.56, 2067.92] | 1976.94 [1976.64, 1978.8] | -53.68 |
| /category/cinnamon/ | TBT_ms | 107.5 [57.5, 128.5] | 115.5 [110, 118.5] | 8.0 |
| /category/cinnamon/ | CLS | 0.01799 [0.01542, 0.01878] | 0.01874 [0.01874, 0.01879] | 0.00075 |
| /category/cinnamon/ | SI_ms | 2505.71 [2309.39, 2806.82] | 2491.42 [2354.55, 2551.27] | -14.29 |
| /category/cinnamon/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | Requests | 43 [43, 43] | 43 [43, 43] | 0 |
| /category/cinnamon/ | Total_B | 1130975 [1130975, 1130975] | 1130975 [1130975, 1130975] | 0 |
| /category/cinnamon/ | Image_B | 674132 [674132, 674132] | 674132 [674132, 674132] | 0 |
| /category/cinnamon/ | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /category/cinnamon/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /category/cinnamon/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /si/ | Perf | 98 [98, 98] | 98 [97, 98] | 0 |
| /si/ | FCP_ms | 1505.4 [1504.89, 1570.85] | 1556.21 [1505.76, 1560.38] | 50.81 |
| /si/ | LCP_ms | 1505.4 [1504.89, 1570.85] | 1556.21 [1505.76, 1560.38] | 50.81 |
| /si/ | TBT_ms | 136.0 [102.5, 153] | 133.5 [122.5, 163] | -2.5 |
| /si/ | CLS | 0 [0, 0] | 0 [0, 0] | 0 |
| /si/ | SI_ms | 2554.38 [2403.13, 2760.4] | 2590.99 [2391.64, 2703.83] | 36.61 |
| /si/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | Requests | 45 [45, 45] | 45 [45, 45] | 0 |
| /si/ | Total_B | 1188334 [1188334, 1188334] | 1188334 [1188334, 1188334] | 0 |
| /si/ | Image_B | 497288 [497288, 497288] | 497288 [497288, 497288] | 0 |
| /si/ | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /si/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /si/ | Font_B | 359594 [359594, 359594] | 359594 [359594, 359594] | 0 |
| /ta/ | Perf | 97 [96, 98] | 98 [98, 98] | 1 |
| /ta/ | FCP_ms | 1549.76 [1505.18, 1561.74] | 1505.4 [1505.25, 1564.59] | -44.36 |
| /ta/ | LCP_ms | 1549.76 [1505.18, 1561.74] | 1505.4 [1505.25, 1564.59] | -44.36 |
| /ta/ | TBT_ms | 163 [123, 194.5] | 129 [107.0, 157.5] | -34 |
| /ta/ | CLS | 0 [0, 0] | 0 [0, 0] | 0 |
| /ta/ | SI_ms | 2520.75 [2482.35, 2604.78] | 2539.62 [2446.66, 2545.04] | 18.87 |
| /ta/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | Requests | 45 [45, 45] | 45 [45, 45] | 0 |
| /ta/ | Total_B | 1023703 [1023703, 1023703] | 1023703 [1023703, 1023703] | 0 |
| /ta/ | Image_B | 497288 [497288, 497288] | 497288 [497288, 497288] | 0 |
| /ta/ | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /ta/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /ta/ | Font_B | 194866 [194866, 194866] | 194866 [194866, 194866] | 0 |

## Desktop medians and ranges

| Route | Metric | Final median [min, max] | Delivery median [min, max] | Delta |
|---|---|---:|---:|---:|
| / | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| / | FCP_ms | 418.45 [406.58, 447.61] | 440.01 [417.76, 447.3] | 21.56 |
| / | LCP_ms | 418.45 [406.58, 447.61] | 440.01 [417.76, 447.3] | 21.56 |
| / | TBT_ms | 0 [0, 0] | 0 [0, 0] | 0 |
| / | CLS | 0.00352 [0.00352, 0.00352] | 0.00352 [0.00352, 0.00352] | 0.0 |
| / | SI_ms | 637.12 [633.08, 681.92] | 677.9 [633.73, 696.01] | 40.78 |
| / | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| / | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| / | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| / | Requests | 48 [48, 48] | 48 [48, 48] | 0 |
| / | Total_B | 1341999 [1341999, 1341999] | 1341999 [1341999, 1341999] | 0 |
| / | Image_B | 884596 [884596, 884596] | 884596 [884596, 884596] | 0 |
| / | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| / | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| / | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /category/tea/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | FCP_ms | 375.66 [375.59, 379.13] | 396.64 [364.44, 400.17] | 20.98 |
| /category/tea/ | LCP_ms | 390.16 [390.09, 392.13] | 400.17 [385.56, 554.52] | 10.02 |
| /category/tea/ | TBT_ms | 1.5 [0, 2.5] | 0 [0, 1.5] | -1.5 |
| /category/tea/ | CLS | 0.01032 [0.01024, 0.01351] | 0.00941 [0.00891, 0.0102] | -0.0009 |
| /category/tea/ | SI_ms | 726.46 [662.15, 787.59] | 679.34 [654.89, 720.07] | -47.12 |
| /category/tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | Requests | 43 [43, 43] | 43 [43, 43] | 0 |
| /category/tea/ | Total_B | 1485105 [1485105, 1485105] | 1485105 [1485105, 1485105] | 0 |
| /category/tea/ | Image_B | 1028260 [1028260, 1028260] | 1028260 [1028260, 1028260] | 0 |
| /category/tea/ | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /category/tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /category/tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /guide/tea/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | FCP_ms | 376.33 [374.38, 377.55] | 364.46 [363.51, 377.12] | -11.87 |
| /guide/tea/ | LCP_ms | 391.05 [390.33, 470.48] | 526.15 [391.12, 527.81] | 135.1 |
| /guide/tea/ | TBT_ms | 0 [0, 4.5] | 0 [0, 0] | 0 |
| /guide/tea/ | CLS | 0.00395 [0.00395, 0.00397] | 0.00395 [0.00395, 0.00397] | 0.0 |
| /guide/tea/ | SI_ms | 876.03 [833.33, 899.83] | 880.12 [877.83, 906.08] | 4.09 |
| /guide/tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | Requests | 41 [41, 41] | 41 [41, 41] | 0 |
| /guide/tea/ | Total_B | 1463164 [1463164, 1463164] | 1463164 [1463164, 1463164] | 0 |
| /guide/tea/ | Image_B | 1006218 [1006218, 1006218] | 1006218 [1006218, 1006218] | 0 |
| /guide/tea/ | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /guide/tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /guide/tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /?guide=tea&photos=1 | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | FCP_ms | 405.24 [404.61, 442.59] | 405.64 [405.18, 417.87] | 0.4 |
| /?guide=tea&photos=1 | LCP_ms | 405.24 [404.61, 442.59] | 405.64 [405.18, 417.87] | 0.4 |
| /?guide=tea&photos=1 | TBT_ms | 0 [0, 13] | 0 [0, 8] | 0 |
| /?guide=tea&photos=1 | CLS | 0.00352 [0.00352, 0.00352] | 0.00352 [0.00352, 0.00354] | 0.0 |
| /?guide=tea&photos=1 | SI_ms | 811.62 [788.21, 901.38] | 792.37 [770.89, 836.15] | -19.25 |
| /?guide=tea&photos=1 | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | Requests | 44 [44, 44] | 44 [44, 44] | 0 |
| /?guide=tea&photos=1 | Total_B | 1646453 [1646453, 1646453] | 1646453 [1646453, 1646453] | 0 |
| /?guide=tea&photos=1 | Image_B | 1189050 [1189050, 1189050] | 1189050 [1189050, 1189050] | 0 |
| /?guide=tea&photos=1 | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /?guide=tea&photos=1 | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /?guide=tea&photos=1 | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /product/ceylon-black-tea/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | FCP_ms | 404.99 [404.77, 425.86] | 419.28 [418.97, 425.42] | 14.29 |
| /product/ceylon-black-tea/ | LCP_ms | 404.99 [404.77, 425.86] | 419.28 [418.97, 425.42] | 14.29 |
| /product/ceylon-black-tea/ | TBT_ms | 0 [0, 0] | 0 [0, 1] | 0 |
| /product/ceylon-black-tea/ | CLS | 0.00454 [0.00454, 0.00457] | 0.00454 [0.00454, 0.00454] | 0.0 |
| /product/ceylon-black-tea/ | SI_ms | 849.33 [823.44, 850.51] | 866.4 [742.29, 871.5] | 17.08 |
| /product/ceylon-black-tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | Requests | 43 [43, 43] | 43 [43, 43] | 0 |
| /product/ceylon-black-tea/ | Total_B | 1422703 [1422703, 1422703] | 1422703 [1422703, 1422703] | 0 |
| /product/ceylon-black-tea/ | Image_B | 965724 [965724, 965724] | 965724 [965724, 965724] | 0 |
| /product/ceylon-black-tea/ | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /product/ceylon-black-tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /product/ceylon-black-tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /category/cinnamon/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | FCP_ms | 364.39 [364.25, 364.66] | 365.04 [364.95, 377.83] | 0.65 |
| /category/cinnamon/ | LCP_ms | 545.48 [525.32, 568.16] | 430.83 [426.19, 508.82] | -114.66 |
| /category/cinnamon/ | TBT_ms | 1.5 [0, 2.5] | 0 [0, 2] | -1.5 |
| /category/cinnamon/ | CLS | 0.01305 [0.01049, 0.01438] | 0.01051 [0.00921, 0.0147] | -0.00254 |
| /category/cinnamon/ | SI_ms | 704.31 [662.54, 718.46] | 735.88 [726.52, 751.83] | 31.58 |
| /category/cinnamon/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | Requests | 44 [44, 44] | 44 [44, 44] | 0 |
| /category/cinnamon/ | Total_B | 1518283 [1518283, 1518283] | 1518283 [1518283, 1518283] | 0 |
| /category/cinnamon/ | Image_B | 1061440 [1061440, 1061440] | 1061440 [1061440, 1061440] | 0 |
| /category/cinnamon/ | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /category/cinnamon/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /category/cinnamon/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /si/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | FCP_ms | 380.67 [366.16, 383.06] | 379.1 [365.79, 382.49] | -1.57 |
| /si/ | LCP_ms | 380.67 [366.16, 383.06] | 379.1 [365.79, 382.49] | -1.57 |
| /si/ | TBT_ms | 15.5 [12, 18.5] | 11.5 [7, 32] | -4.0 |
| /si/ | CLS | 0.00066 [0.00066, 0.00066] | 0.00066 [0.00066, 0.00066] | 0.0 |
| /si/ | SI_ms | 844.01 [823.57, 847.74] | 801.16 [794.02, 886.0] | -42.86 |
| /si/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | Requests | 50 [50, 50] | 50 [50, 50] | 0 |
| /si/ | Total_B | 1575642 [1575642, 1575642] | 1575642 [1575642, 1575642] | 0 |
| /si/ | Image_B | 884596 [884596, 884596] | 884596 [884596, 884596] | 0 |
| /si/ | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /si/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /si/ | Font_B | 359594 [359594, 359594] | 359594 [359594, 359594] | 0 |
| /ta/ | Perf | 99 [99, 99] | 99 [99, 99] | 0 |
| /ta/ | FCP_ms | 379.07 [366.45, 380.46] | 365.57 [364.74, 378.9] | -13.5 |
| /ta/ | LCP_ms | 815.71 [776.37, 819.57] | 811.64 [806.58, 811.7] | -4.07 |
| /ta/ | TBT_ms | 12.5 [12, 13.5] | 9.0 [5.0, 15.5] | -3.5 |
| /ta/ | CLS | 0.00054 [0.00054, 0.00054] | 0.00054 [0.00054, 0.00054] | 0.0 |
| /ta/ | SI_ms | 775.71 [758.66, 785.38] | 778.65 [752.18, 802.73] | 2.94 |
| /ta/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | Requests | 50 [50, 50] | 50 [50, 50] | 0 |
| /ta/ | Total_B | 1411011 [1411011, 1411011] | 1411011 [1411011, 1411011] | 0 |
| /ta/ | Image_B | 884596 [884596, 884596] | 884596 [884596, 884596] | 0 |
| /ta/ | JS_B | 220772 [220772, 220772] | 220772 [220772, 220772] | 0 |
| /ta/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /ta/ | Font_B | 194866 [194866, 194866] | 194866 [194866, 194866] | 0 |

## Earlier comparison against V8.8

Fresh V8.8 `5bcdf41dc8fd05d3c3696a47ec00db52cf60a200` comparison with final application `df036fd87a0b65d5a8f505879ddb639dc699d4f0`. [First 96 samples](FINAL-FRONTEND-COLD-RUNS.csv) include 48 cold profiles per build. The intermediate receipt-formatting build was measured separately and excluded in its entirety because the application changed. No final samples were dropped or replaced.

Both builds passed all eight route medians on both devices for every metric and jointly. Mobile Performance ≥90, desktop ≥95, FCP ≤1800 ms, LCP ≤2500 ms, TBT ≤200 ms, CLS ≤0.100, SEO, accessibility and Best Practices each 100. Calculations use independent unrounded medians. Delta is final minus baseline. SI_ms is Speed Index. Transfers are bytes.

Mobile Tea guide LCP increased by 549 ms and Black Tea by 628 ms. Guide sample 2 reached 2558 ms and was retained. Product TBT fell from 186.5 to 124.5 ms. Desktop Cinnamon LCP rose by 111 ms. Median JS transfer grew by about 1.1 kB. Guide and product traces had one LCP candidate per run. The runner did not resolve a selector for 89 of 96 measurements, including those mobile dialogs. The evidence does not isolate the timing change to a particular element or to the transfer increase. Monitor those routes. The interaction probes separately checked real controls. Local simulated lab measurements do not establish field performance.

## Reproduction

Ubuntu 26.04.1, Node 24.22.0, npm 11.19.1, Lighthouse 13.9.1 installed separately, Playwright Chromium 141.0.7390.37, en-US, Asia/Colombo automatic day. A matched daytime pair was run because the earlier report's time zone would have produced night. The initial production preview matched the isolated V8.8 build. Use the same lockfile and npm run build on each revision. Serve only one build at a time with npm run preview -- --host localhost --strictPort --port 4310. Use a fresh output directory per build. On this host the Lighthouse directory held an identical copy of scripts/performance/cold.mjs for module resolution. Run serially apart from tests and builds.

```bash
cmp scripts/performance/cold.mjs /tmp/bk-lab/cold84.mjs
export TZ=Asia/Colombo
export CHROME_PATH="$HOME/.cache/ms-playwright/chromium-1194/chrome-linux/chrome"
node /tmp/bk-lab/cold84.mjs "$output" "$dist" http://localhost:4310
python3 scripts/performance/aggregate.py "$baseline" "$candidate" "$comparison"
```

The runner checks the HTML hash, language, visible route, theme and dialog, using default simulated mobile and desktop preset with a fresh process per run. The photo query redirects to /guide/tea/?photos=1. Relabel the aggregator's historical V8.2 and V8.3 columns as V8.8 and Final respectively. Full reports remained outside Git.

### Historical mobile medians and ranges

| Route | Metric | V8.8 median [min, max] | Final median [min, max] | Delta |
|---|---|---:|---:|---:|
| / | Perf | 99 [99, 99] | 99 [99, 99] | 0 |
| / | FCP_ms | 1655.22 [1553.68, 1656.56] | 1654.91 [1585.25, 1655.29] | -0.31 |
| / | LCP_ms | 1655.22 [1553.68, 1656.56] | 1654.91 [1585.25, 1655.29] | -0.31 |
| / | TBT_ms | 40.5 [37.5, 60] | 46 [45.0, 50] | 5.5 |
| / | CLS | 0 [0, 0] | 0 [0, 0] | 0 |
| / | SI_ms | 2074.13 [1982.92, 2122.72] | 2078.91 [2042.75, 2194.35] | 4.78 |
| / | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| / | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| / | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| / | Requests | 42 [42, 42] | 43 [43, 43] | 1 |
| / | Total_B | 953587 [953587, 953587] | 954691 [954691, 954691] | 1104 |
| / | Image_B | 497288 [497288, 497288] | 497288 [497288, 497288] | 0 |
| / | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| / | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| / | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /category/tea/ | Perf | 98 [97, 99] | 98 [98, 98] | 0 |
| /category/tea/ | FCP_ms | 1504.82 [1504.06, 1553.12] | 1561.05 [1547.7, 1636.32] | 56.23 |
| /category/tea/ | LCP_ms | 1805.08 [1753.62, 2407.23] | 1757.55 [1751.2, 1758.05] | -47.53 |
| /category/tea/ | TBT_ms | 84 [80.5, 98] | 116 [67.5, 125.5] | 32 |
| /category/tea/ | CLS | 0.01537 [0.01435, 0.01802] | 0.01447 [0.01431, 0.02317] | -0.0009 |
| /category/tea/ | SI_ms | 2369.95 [2092.71, 2458.91] | 2590.54 [2534.01, 2615.69] | 220.58 |
| /category/tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | Requests | 41 [41, 41] | 42 [42, 42] | 1 |
| /category/tea/ | Total_B | 1096698 [1096698, 1096698] | 1097797 [1097797, 1097797] | 1099 |
| /category/tea/ | Image_B | 640952 [640952, 640952] | 640952 [640952, 640952] | 0 |
| /category/tea/ | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /category/tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /category/tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /guide/tea/ | Perf | 98 [97, 98] | 96 [95, 98] | -2 |
| /guide/tea/ | FCP_ms | 1547.31 [1504.42, 1580.47] | 1504.56 [1504.32, 1550.8] | -42.75 |
| /guide/tea/ | LCP_ms | 1805.47 [1750.81, 1805.52] | 2354.0 [1805.4, 2557.97] | 548.53 |
| /guide/tea/ | TBT_ms | 130.5 [121.5, 134.5] | 114 [109, 129] | -16.5 |
| /guide/tea/ | CLS | 0.00208 [0.00208, 0.00208] | 0.00208 [0.00208, 0.00208] | 0.0 |
| /guide/tea/ | SI_ms | 2861.16 [2818.76, 2938.32] | 2776.3 [2759.35, 2843.94] | -84.86 |
| /guide/tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | Requests | 40 [40, 40] | 41 [41, 41] | 1 |
| /guide/tea/ | Total_B | 1096918 [1096918, 1096918] | 1098018 [1098018, 1098018] | 1100 |
| /guide/tea/ | Image_B | 641072 [641072, 641072] | 641072 [641072, 641072] | 0 |
| /guide/tea/ | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /guide/tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /guide/tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /?guide=tea&photos=1 | Perf | 99 [98, 99] | 99 [99, 99] | 0 |
| /?guide=tea&photos=1 | FCP_ms | 1654.98 [1559.9, 1655.08] | 1654.47 [1555.86, 1655.57] | -0.51 |
| /?guide=tea&photos=1 | LCP_ms | 1654.98 [1559.9, 1655.08] | 1654.47 [1555.86, 1655.57] | -0.51 |
| /?guide=tea&photos=1 | TBT_ms | 76.5 [64.5, 86.5] | 71.5 [64, 79.5] | -5.0 |
| /?guide=tea&photos=1 | CLS | 0 [0, 0] | 0 [0, 0] | 0 |
| /?guide=tea&photos=1 | SI_ms | 2367.03 [2361.83, 2631.17] | 2384.07 [2321.7, 2397.81] | 17.04 |
| /?guide=tea&photos=1 | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | Requests | 43 [43, 43] | 44 [44, 44] | 1 |
| /?guide=tea&photos=1 | Total_B | 1280203 [1280203, 1280203] | 1281307 [1281307, 1281307] | 1104 |
| /?guide=tea&photos=1 | Image_B | 823904 [823904, 823904] | 823904 [823904, 823904] | 0 |
| /?guide=tea&photos=1 | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /?guide=tea&photos=1 | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /?guide=tea&photos=1 | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /product/ceylon-black-tea/ | Perf | 96 [95, 97] | 98 [96, 98] | 2 |
| /product/ceylon-black-tea/ | FCP_ms | 1558.78 [1502.84, 1571.96] | 1543.59 [1504.39, 1571.27] | -15.19 |
| /product/ceylon-black-tea/ | LCP_ms | 1571.96 [1558.78, 2254.97] | 2199.48 [1571.27, 2331.59] | 627.52 |
| /product/ceylon-black-tea/ | TBT_ms | 186.5 [106.5, 215] | 124.5 [90, 129] | -62.0 |
| /product/ceylon-black-tea/ | CLS | 0.00208 [0.00208, 0.00208] | 0.00208 [0.00208, 0.00208] | 0.0 |
| /product/ceylon-black-tea/ | SI_ms | 2756.4 [2502.6, 2903.89] | 2540.34 [2539.97, 2660.06] | -216.07 |
| /product/ceylon-black-tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | Requests | 37 [37, 37] | 38 [38, 38] | 1 |
| /product/ceylon-black-tea/ | Total_B | 949902 [949902, 949902] | 951001 [951001, 951001] | 1099 |
| /product/ceylon-black-tea/ | Image_B | 494022 [494022, 494022] | 494022 [494022, 494022] | 0 |
| /product/ceylon-black-tea/ | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /product/ceylon-black-tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /product/ceylon-black-tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /category/cinnamon/ | Perf | 98 [97, 98] | 98 [97, 99] | 0 |
| /category/cinnamon/ | FCP_ms | 1557.35 [1554.23, 1623.0] | 1580.42 [1504.45, 1580.62] | 23.07 |
| /category/cinnamon/ | LCP_ms | 1979.23 [1975.5, 2284.11] | 2030.62 [2030.56, 2067.92] | 51.38 |
| /category/cinnamon/ | TBT_ms | 80 [69, 85] | 107.5 [57.5, 128.5] | 27.5 |
| /category/cinnamon/ | CLS | 0.015 [0.01425, 0.01544] | 0.01799 [0.01542, 0.01878] | 0.00299 |
| /category/cinnamon/ | SI_ms | 2462.39 [2417.28, 2467.02] | 2505.71 [2309.39, 2806.82] | 43.32 |
| /category/cinnamon/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | Requests | 42 [42, 42] | 43 [43, 43] | 1 |
| /category/cinnamon/ | Total_B | 1129875 [1129875, 1129875] | 1130975 [1130975, 1130975] | 1100 |
| /category/cinnamon/ | Image_B | 674132 [674132, 674132] | 674132 [674132, 674132] | 0 |
| /category/cinnamon/ | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /category/cinnamon/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /category/cinnamon/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /si/ | Perf | 98 [97, 98] | 98 [98, 98] | 0 |
| /si/ | FCP_ms | 1505.67 [1504.91, 1546.17] | 1505.4 [1504.89, 1570.85] | -0.27 |
| /si/ | LCP_ms | 1505.67 [1504.91, 1546.17] | 1505.4 [1504.89, 1570.85] | -0.27 |
| /si/ | TBT_ms | 137.5 [121.0, 153.5] | 136.0 [102.5, 153] | -1.5 |
| /si/ | CLS | 0 [0, 0] | 0 [0, 0] | 0 |
| /si/ | SI_ms | 2797.86 [2700.74, 2821.34] | 2554.38 [2403.13, 2760.4] | -243.48 |
| /si/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | Requests | 44 [44, 44] | 45 [45, 45] | 1 |
| /si/ | Total_B | 1187234 [1187234, 1187234] | 1188334 [1188334, 1188334] | 1100 |
| /si/ | Image_B | 497288 [497288, 497288] | 497288 [497288, 497288] | 0 |
| /si/ | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /si/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /si/ | Font_B | 359594 [359594, 359594] | 359594 [359594, 359594] | 0 |
| /ta/ | Perf | 97 [97, 98] | 97 [96, 98] | 0 |
| /ta/ | FCP_ms | 1505.98 [1505.33, 1545.89] | 1549.76 [1505.18, 1561.74] | 43.78 |
| /ta/ | LCP_ms | 1505.98 [1505.33, 1545.89] | 1549.76 [1505.18, 1561.74] | 43.78 |
| /ta/ | TBT_ms | 157.0 [132.0, 176.5] | 163 [123, 194.5] | 6.0 |
| /ta/ | CLS | 0 [0, 0] | 0 [0, 0] | 0 |
| /ta/ | SI_ms | 2537.47 [2454.54, 2544.62] | 2520.75 [2482.35, 2604.78] | -16.72 |
| /ta/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | Requests | 44 [44, 44] | 45 [45, 45] | 1 |
| /ta/ | Total_B | 1022602 [1022602, 1022602] | 1023703 [1023703, 1023703] | 1101 |
| /ta/ | Image_B | 497288 [497288, 497288] | 497288 [497288, 497288] | 0 |
| /ta/ | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /ta/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /ta/ | Font_B | 194866 [194866, 194866] | 194866 [194866, 194866] | 0 |

### Historical desktop medians and ranges

| Route | Metric | V8.8 median [min, max] | Final median [min, max] | Delta |
|---|---|---:|---:|---:|
| / | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| / | FCP_ms | 425.26 [422.14, 440.58] | 418.45 [406.58, 447.61] | -6.81 |
| / | LCP_ms | 425.26 [422.14, 440.58] | 418.45 [406.58, 447.61] | -6.81 |
| / | TBT_ms | 0 [0, 0] | 0 [0, 0] | 0 |
| / | CLS | 0.00352 [0.00352, 0.00352] | 0.00352 [0.00352, 0.00352] | 0.0 |
| / | SI_ms | 656.3 [650.38, 689.32] | 637.12 [633.08, 681.92] | -19.19 |
| / | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| / | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| / | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| / | Requests | 47 [47, 47] | 48 [48, 48] | 1 |
| / | Total_B | 1340895 [1340895, 1340895] | 1341999 [1341999, 1341999] | 1104 |
| / | Image_B | 884596 [884596, 884596] | 884596 [884596, 884596] | 0 |
| / | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| / | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| / | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /category/tea/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | FCP_ms | 364.69 [364.56, 365.01] | 375.66 [375.59, 379.13] | 10.97 |
| /category/tea/ | LCP_ms | 528.2 [386.26, 530.27] | 390.16 [390.09, 392.13] | -138.04 |
| /category/tea/ | TBT_ms | 0 [0, 2.0] | 1.5 [0, 2.5] | 1.5 |
| /category/tea/ | CLS | 0.01299 [0.01221, 0.01305] | 0.01032 [0.01024, 0.01351] | -0.00268 |
| /category/tea/ | SI_ms | 699.89 [698.67, 742.25] | 726.46 [662.15, 787.59] | 26.57 |
| /category/tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/tea/ | Requests | 42 [42, 42] | 43 [43, 43] | 1 |
| /category/tea/ | Total_B | 1484006 [1484006, 1484006] | 1485105 [1485105, 1485105] | 1099 |
| /category/tea/ | Image_B | 1028260 [1028260, 1028260] | 1028260 [1028260, 1028260] | 0 |
| /category/tea/ | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /category/tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /category/tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /guide/tea/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | FCP_ms | 364.49 [363.59, 378.19] | 376.33 [374.38, 377.55] | 11.84 |
| /guide/tea/ | LCP_ms | 486.74 [384.49, 555.39] | 391.05 [390.33, 470.48] | -95.69 |
| /guide/tea/ | TBT_ms | 2.0 [0, 7] | 0 [0, 4.5] | -2.0 |
| /guide/tea/ | CLS | 0.00395 [0.00395, 0.00395] | 0.00395 [0.00395, 0.00397] | 0.0 |
| /guide/tea/ | SI_ms | 910.84 [871.75, 924.45] | 876.03 [833.33, 899.83] | -34.81 |
| /guide/tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /guide/tea/ | Requests | 40 [40, 40] | 41 [41, 41] | 1 |
| /guide/tea/ | Total_B | 1462064 [1462064, 1462064] | 1463164 [1463164, 1463164] | 1100 |
| /guide/tea/ | Image_B | 1006218 [1006218, 1006218] | 1006218 [1006218, 1006218] | 0 |
| /guide/tea/ | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /guide/tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /guide/tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /?guide=tea&photos=1 | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | FCP_ms | 404.99 [404.85, 416.43] | 405.24 [404.61, 442.59] | 0.25 |
| /?guide=tea&photos=1 | LCP_ms | 404.99 [404.85, 416.43] | 405.24 [404.61, 442.59] | 0.25 |
| /?guide=tea&photos=1 | TBT_ms | 3 [0, 5.5] | 0 [0, 13] | -3 |
| /?guide=tea&photos=1 | CLS | 0.00352 [0.00352, 0.00352] | 0.00352 [0.00352, 0.00352] | 0.0 |
| /?guide=tea&photos=1 | SI_ms | 848.59 [836.42, 863.83] | 811.62 [788.21, 901.38] | -36.97 |
| /?guide=tea&photos=1 | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /?guide=tea&photos=1 | Requests | 43 [43, 43] | 44 [44, 44] | 1 |
| /?guide=tea&photos=1 | Total_B | 1645349 [1645349, 1645349] | 1646453 [1646453, 1646453] | 1104 |
| /?guide=tea&photos=1 | Image_B | 1189050 [1189050, 1189050] | 1189050 [1189050, 1189050] | 0 |
| /?guide=tea&photos=1 | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /?guide=tea&photos=1 | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /?guide=tea&photos=1 | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /product/ceylon-black-tea/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | FCP_ms | 404.99 [404.53, 416.35] | 404.99 [404.77, 425.86] | 0.0 |
| /product/ceylon-black-tea/ | LCP_ms | 404.99 [404.53, 416.35] | 404.99 [404.77, 425.86] | 0.0 |
| /product/ceylon-black-tea/ | TBT_ms | 0 [0, 0] | 0 [0, 0] | 0 |
| /product/ceylon-black-tea/ | CLS | 0.00454 [0.00454, 0.00454] | 0.00454 [0.00454, 0.00457] | 0.0 |
| /product/ceylon-black-tea/ | SI_ms | 800.71 [787.41, 802.77] | 849.33 [823.44, 850.51] | 48.61 |
| /product/ceylon-black-tea/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /product/ceylon-black-tea/ | Requests | 42 [42, 42] | 43 [43, 43] | 1 |
| /product/ceylon-black-tea/ | Total_B | 1421604 [1421604, 1421604] | 1422703 [1422703, 1422703] | 1099 |
| /product/ceylon-black-tea/ | Image_B | 965724 [965724, 965724] | 965724 [965724, 965724] | 0 |
| /product/ceylon-black-tea/ | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /product/ceylon-black-tea/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /product/ceylon-black-tea/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /category/cinnamon/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | FCP_ms | 382.18 [364.24, 398.31] | 364.39 [364.25, 364.66] | -17.8 |
| /category/cinnamon/ | LCP_ms | 434.68 [430.75, 545.3] | 545.48 [525.32, 568.16] | 110.8 |
| /category/cinnamon/ | TBT_ms | 3 [1, 7.5] | 1.5 [0, 2.5] | -1.5 |
| /category/cinnamon/ | CLS | 0.013 [0.01016, 0.01303] | 0.01305 [0.01049, 0.01438] | 4e-05 |
| /category/cinnamon/ | SI_ms | 708.8 [692.34, 745.93] | 704.31 [662.54, 718.46] | -4.49 |
| /category/cinnamon/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /category/cinnamon/ | Requests | 43 [43, 43] | 44 [44, 44] | 1 |
| /category/cinnamon/ | Total_B | 1517183 [1517183, 1517183] | 1518283 [1518283, 1518283] | 1100 |
| /category/cinnamon/ | Image_B | 1061440 [1061440, 1061440] | 1061440 [1061440, 1061440] | 0 |
| /category/cinnamon/ | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /category/cinnamon/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /category/cinnamon/ | Font_B | 126188 [126188, 126188] | 126188 [126188, 126188] | 0 |
| /si/ | Perf | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | FCP_ms | 378.85 [365.76, 380.69] | 380.67 [366.16, 383.06] | 1.82 |
| /si/ | LCP_ms | 378.85 [365.76, 380.69] | 380.67 [366.16, 383.06] | 1.82 |
| /si/ | TBT_ms | 13.5 [12.0, 16.5] | 15.5 [12, 18.5] | 2.0 |
| /si/ | CLS | 0.00066 [0.00066, 0.00066] | 0.00066 [0.00066, 0.00066] | 0.0 |
| /si/ | SI_ms | 816.69 [794.39, 821.22] | 844.01 [823.57, 847.74] | 27.32 |
| /si/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /si/ | Requests | 49 [49, 49] | 50 [50, 50] | 1 |
| /si/ | Total_B | 1574542 [1574542, 1574542] | 1575642 [1575642, 1575642] | 1100 |
| /si/ | Image_B | 884596 [884596, 884596] | 884596 [884596, 884596] | 0 |
| /si/ | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /si/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /si/ | Font_B | 359594 [359594, 359594] | 359594 [359594, 359594] | 0 |
| /ta/ | Perf | 99 [95, 99] | 99 [99, 99] | 0 |
| /ta/ | FCP_ms | 380.1 [365.43, 382.45] | 379.07 [366.45, 380.46] | -1.02 |
| /ta/ | LCP_ms | 821.29 [779.01, 1562.58] | 815.71 [776.37, 819.57] | -5.57 |
| /ta/ | TBT_ms | 15.0 [15.0, 16.0] | 12.5 [12, 13.5] | -2.5 |
| /ta/ | CLS | 0.00054 [0, 0.00054] | 0.00054 [0.00054, 0.00054] | 0.0 |
| /ta/ | SI_ms | 823.84 [719.46, 837.08] | 775.71 [758.66, 785.38] | -48.13 |
| /ta/ | SEO | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | A11y | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | BP | 100 [100, 100] | 100 [100, 100] | 0 |
| /ta/ | Requests | 49 [49, 49] | 50 [50, 50] | 1 |
| /ta/ | Total_B | 1409910 [1409910, 1409910] | 1411011 [1411011, 1411011] | 1101 |
| /ta/ | Image_B | 884596 [884596, 884596] | 884596 [884596, 884596] | 0 |
| /ta/ | JS_B | 219672 [219672, 219672] | 220772 [220772, 220772] | 1100 |
| /ta/ | CSS_B | 26596 [26596, 26596] | 26596 [26596, 26596] | 0 |
| /ta/ | Font_B | 194866 [194866, 194866] | 194866 [194866, 194866] | 0 |
