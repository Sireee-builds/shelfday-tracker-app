# Label scanner: fixes, research and recommendations

19 December 2026 · Shelfday 1.4.1

## 1. What was wrong

- **The camera was not full screen.** The live camera sat inside the scan dialog, and a shared style capped every video at 230 px high (`style.css`). On a phone it showed as a small box, and in landscape it was a thin strip.
- **Labels were hard to read.** The camera sent the whole frame to the reader, so the expiry date was a small part of a busy picture. The reader made two attempts, with no help for glare, faint print, tilted labels or dot-matrix print (the dotted inkjet dates on cans, bottles and cartons). Common OCR slips such as `2O27` or `I2/2027` were thrown away instead of corrected.

## 2. What changed (live after this deploy)

### Full-screen camera
- **Use camera** now fills the whole screen in portrait and landscape, on phones, tablets and desktop. The video covers the screen, and a white guide frame shows where to put the date. The area outside the frame is dimmed.
- **Back**, **Capture label** and a **Flashlight** button sit at the bottom. The flashlight appears only on devices whose camera supports a torch (most Android phones in Chrome). Continuous autofocus is requested where the camera supports it.
- The capture keeps only the area inside the guide, plus a margin, and reads it at up to 2.5× scale. The reader no longer has to find the date in a cluttered frame. Choose photo, drag and drop and paste still read the whole picture.
- The camera asks for up to 2560 × 1440 (it was 1920 × 1080). The camera still stops when you go back, close the scanner or leave the app.
- New interface text ("Fit the expiry date inside the frame", "Flashlight") is translated into all six languages.

### Smarter label reading (all platforms)
The same steps run before the device's own reader: Tesseract.js on the web, Windows OCR, Google ML Kit on Android, Apple Vision on iPhone and iPad.

1. **Straightening.** It measures the angle of the text rows (up to ±10°) and rotates a tilted photo level.
2. **Up to four passes**, stopping as soon as an expiry date is found:
   1. the photo as taken
   2. a high-contrast grey copy (sparse-text mode)
   3. a black-and-white copy with a *local* threshold, which follows the brightness around each point so glare and shadows don't wipe out the text. Light text on a dark package is flipped first.
   4. the same with the dots of dot-matrix print joined into solid strokes.
3. **On the website**, each pass also tells Tesseract how to lay out the page: automatic, one block, or sparse text.
4. **OCR slip correction.** Inside numbers it fixes O→0, I/L→1, S→5, B→8, Z→2 and G→6, so `2O27-O5-14` and `BB I2/2027` now read correctly. "EXP 05 2027", with only a space between month and year, is understood too. New parser tests cover these cases.
5. **Impossible years are ignored.** A date more than 10 years past or 20 years ahead, such as a misread 2928, no longer ends the search early.

### Measured result
`npm run bench:scan` draws 33 synthetic package photos with known dates: clean, small text, tilted, blurred, dot-matrix, light-on-dark, faint, glare, low resolution and combinations. It runs them through the web reader (Chromium, desktop CPU).

| Reader | Dates found | Avg. time |
| --- | --- | --- |
| Before: whole frame, 2 passes | 17 / 33 (52%) | 0.8 s |
| After: whole photo (Choose photo) | 23 / 33 (70%) | 3.7 s |
| **After: camera with guide crop** | **29 / 33 (88%)** | **1.2 s** |

By condition (camera path, before → after): dot-matrix 0 → 3 of 3, faint 0 → 3, glare 0 → 2, blur and glare together 0 → 2, tilt 2 → 3, and tilted dot-matrix 0 → 1. Clean, small, blurred, inverted and low-resolution labels stayed at 3 of 3.
Evidence: [../QA/scan-bench.txt](../QA/scan-bench.txt).

**Limits of this test:** the photos are synthetic, and phones are slower than this desktop, roughly 2–4× per pass. Real labels add curved surfaces, reflections and unusual fonts. Please try 10–20 real products from your shelf and note which ones fail. That is the best guide for the next step.

## 3. GitHub projects that can improve scanning further

### Better OCR engine for the website (biggest next step)
Tesseract is a classic OCR engine. It is good on flat, printed documents and weaker on phone photos of packaging. Several projects run **PaddleOCR**, a modern deep-learning OCR from Baidu, in the browser with ONNX Runtime Web. It is fully on-device, so it keeps Shelfday's no-upload promise.

| Project | What it is | License | Notes |
| --- | --- | --- | --- |
| [gutenye/ocr](https://github.com/gutenye/ocr) (`@gutenye/ocr-browser`) | PaddleOCR v4/v5 + ONNX Runtime for browser, Node and React Native | MIT | The most complete wrapper. Last release Sept 2026 |
| [x3zvawq/paddleocr.js](https://github.com/x3zvawq/paddleocr.js) (`paddleocr`) | Small TypeScript runtime for PaddleOCR v5 ONNX models | MIT | You supply `onnxruntime-web` (MIT). Released Nov 2026 |
| [maclejean/browser-ocr](https://github.com/maclejean/browser-ocr) | Demo of PP-OCRv5 in the browser | — | Reports about 98% vs about 93% character accuracy against Tesseract.js on its own small test set |
| [siva-sub/client-ocr](https://github.com/siva-sub/client-ocr) | RapidOCR/PaddleOCR + OpenCV.js preprocessing | MIT | Heavier, about 35 MB package |
| [qduc/ocr](https://github.com/qduc/ocr) | Compares Tesseract, PaddleOCR, EasyOCR and TrOCR in one app | — | Useful for side-by-side tests on your own labels |

**Recommendation:** prototype `paddleocr` or `@gutenye/ocr-browser` as a second web engine behind the existing `webOcr()` function. Use it first and keep Tesseract as the fallback. Then run `npm run bench:scan` and your real-label photos through both before switching.
- **Cost:** about 10–20 MB downloaded on the first scan (model plus ONNX runtime), against about 7 MB today. The download is cached for offline use.
- **Checks:** the CSP needs `wasm-unsafe-eval` for the OCR folder (already allowed for `/ocr/`) and the model files under `/ocr/`. Add license notices.
- The native apps already use strong engines (ML Kit, Apple Vision), so this matters mainly for the website.

Not recommended: [scribe.js](https://github.com/scribeocr/scribe.js). It is accurate, but **AGPL-3.0** would force Shelfday's source to be published under the AGPL.

### Finding the date on the package first
Research projects detect *where* the date is before reading it. This is the same idea as the new guide crop, done automatically.
- [rachitrevalia/ExpDate_Recognition](https://github.com/rachitrevalia/ExpDate_Recognition), [ankush2992/exp-date-recognition](https://github.com/ankush2992/exp-date-recognition) (MIT) and [aayushroopchandani/bestbefore](https://github.com/aayushroopchandani/bestbefore) train detectors on the public **ExpDate** dataset. bestbefore also predicts from the live preview whether a date will be readable, a good idea for a "hold still / move closer" hint.
- These are Python research code. Using them in Shelfday would mean converting a small detector to ONNX for the browser and phones. Treat this as a later project.

### Barcode scanning (fills in the product name)
- [Sec-ant/zxing-wasm](https://github.com/Sec-ant/zxing-wasm) (MIT) and the `barcode-detector` polyfill built on it. Use the browser's own `BarcodeDetector` where it exists (Chrome on Android) and the WebAssembly copy elsewhere. Safari still lacks it.
- A barcode alone gives a number. Turning it into a product name needs a product database such as **Open Food Facts**. That sends the barcode to an outside server, so it needs **your explicit approval** under Shelfday's privacy rules. It would also need a Privacy Policy update and an opt-in switch.

## 4. Similar open-source apps and what Shelfday could borrow

| App | What it does | Idea for Shelfday |
| --- | --- | --- |
| [Grocy](https://github.com/grocy/grocy) (MIT, PHP, self-hosted) | Full household stock system: best-before dates, opened products, locations, shopping list, barcode lookup | Shelfday already covers the core. Grocy's "consume one" from a quantity is worth copying: mark one unit used without archiving the whole entry |
| [Food Expiration Dates](https://github.com/lorenzovngl/FoodExpirationDates) (Android, Jetpack Compose) | Expiry list, opening dates, barcode lookup via Open Food Facts, notifications | Closest to Shelfday. Its barcode-to-name flow is the model for the optional barcode feature above |
| [ExpiryLens](https://github.com/Leproide/ExpiryLens) | Android app that reads the barcode **and** the expiry date in one scan, plus a self-hosted server | One camera session that grabs both barcode and date |
| [EverShelf](https://github.com/dadaloop82/EverShelf) | Self-hosted pantry manager with barcode scanning, shopping list and daily expiry digest | A daily digest is already in Shelfday (Daily reminders). Its kiosk mode is a tablet-on-the-fridge idea |
| [Best-Before](https://github.com/niyonx/Best-Before) (MIT) | Barcode + expiry from photos | Uses Google Cloud Vision, which conflicts with Shelfday's on-device promise. Not recommended |

## 5. Recommended next steps, in order

1. **Real-label check (you, 15 minutes).** Scan 10–20 products with the new camera on your phone, and note the failures and the type of print.
2. **PaddleOCR prototype for the website.** Keep Tesseract as fallback and compare on the benchmark and your photos. Medium effort, biggest accuracy gain on the web.
3. **Live "readable?" hint.** Sample the preview a few times per second, check sharpness and brightness, and show "Hold steady", "Too dark, turn on the flashlight" or "Move closer". Low effort, no new libraries.
4. **Auto-capture.** When the preview is sharp and steady for half a second, capture automatically. It builds on step 3.
5. **Barcode for product names (optional, needs your approval)** with zxing-wasm and Open Food Facts. This adds an outside network request and must be opt-in.
6. **"Use one" for quantities**, borrowed from Grocy.

## Sources
- [gutenye/ocr](https://github.com/gutenye/ocr), [x3zvawq/paddleocr.js](https://github.com/x3zvawq/paddleocr.js), [maclejean/browser-ocr](https://github.com/maclejean/browser-ocr), [siva-sub/client-ocr](https://github.com/siva-sub/client-ocr), [qduc/ocr](https://github.com/qduc/ocr), [voquill/web-ocr](https://github.com/voquill/web-ocr)
- [Running OCR entirely in the browser (DEV Community)](https://dev.to/omarmdhi/running-ocr-entirely-in-the-browser-and-making-scanned-pdfs-editable-5bp2)
- [ankush2992/exp-date-recognition](https://github.com/ankush2992/exp-date-recognition), [rachitrevalia/ExpDate_Recognition](https://github.com/rachitrevalia/ExpDate_Recognition), [aayushroopchandani/bestbefore](https://github.com/aayushroopchandani/bestbefore), [FahimKhanDev/pack-reader](https://github.com/FahimKhanDev/pack-reader), [stofll/packdate](https://github.com/stofll/packdate), [turnerdaniel/Label-Recognition](https://github.com/turnerdaniel/Label-Recognition)
- [Grocy overview](https://dev.co/erp/open-source/grocy), [EverShelf](https://github.com/dadaloop82/EverShelf), [ExpiryLens](https://github.com/Leproide/ExpiryLens), [Best-Before](https://github.com/niyonx/Best-Before), [Food Expiration Dates (ecosyste.ms)](https://ost.ecosyste.ms/projects/296649), [expiry-dates topic](https://github.com/topics/expiry-dates)
- [BarcodeDetector on caniuse](https://caniuse.com/mdn-api_barcodedetector), [MDN Barcode Detection API](https://developer.mozilla.org/docs/Web/API/Barcode_Detection_API)
- Package versions and licenses: npm registry (tesseract.js 7.0.0 Apache-2.0, paddleocr 1.2.1 MIT, @gutenye/ocr-browser 1.4.9 MIT, onnxruntime-web 1.31.1 MIT, zxing-wasm 3.1.9 MIT, scribe.js-ocr 0.19.5 AGPL-3.0)
