# Final frontend performance

Fresh V8.8 `5bcdf41dc8fd05d3c3696a47ec00db52cf60a200` comparison with final application `df036fd87a0b65d5a8f505879ddb639dc699d4f0`. [96 samples](FINAL-FRONTEND-COLD-RUNS.csv) include 48 cold profiles per build. The intermediate receipt-formatting build was measured separately and excluded in its entirety because the application changed. No final samples were dropped or replaced.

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

## Mobile medians and ranges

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

## Desktop medians and ranges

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
