# Store listings

Draft copy for Google Play, the Apple App Store and the Microsoft Store. Character limits are the long-standing console limits. The consoles show live counters, so trust those over this file. Claims here are limited to what the app actually does. Do not add "AI", "smart" or safety claims: Shelfday tracks dates and does not judge whether a product is safe.

## Name and short texts

| Field | Text | Limit |
| --- | --- | --- |
| App name (all stores) | **Shelfday: Expiry Tracker** | Play 30, Apple 30 |
| Apple subtitle | Private expiry date reminders | 30 |
| Play short description | Track expiry dates for food, cosmetics and medicine. Private and offline. | 80 |
| Apple promotional text | Scan a label, check the date and see what expires next. Your shelf stays on your device. No account, no ads. | 170 |
| Apple keywords | expiry,expiration,best before,use by,pantry,fridge,food waste,cosmetics,skincare,medicine,reminder | 100 (no spaces after commas) |

## Full description (Play, Apple, Microsoft)

> Shelfday keeps track of what's on your shelves and tells you what to use first.
>
> Add food, drinks, perfume, cosmetics, medicine, cleaning supplies, or anything else with a date. Scan the printed date on a label with your camera or a photo, check the suggestion, and save. Shelfday shows what's expired, what's due soon, and what can wait.
>
> **Made for real labels**
> • Read printed dates from a photo. Recognition happens on your device.
> • "Best before", "use by", month-only dates, and "12M after opening" periods
> • Track both the printed date and the opening date. Shelfday follows whichever comes first.
>
> **Organised your way**
> • Categories with original illustrations. Drag to reorder, swipe to remove.
> • Storage locations such as "Fridge door" or "Bathroom cabinet", with search
> • Quantities and separate batches with their own dates
> • Calendar view and a month jump to see what expires when
>
> **Waste less, buy smarter**
> • Archive items as finished or discarded, and see monthly insights
> • A restock shopping list: tick items into your cart, then add them back to your shelf
> • A daily reminder summary, with a privacy mode that hides product names *(native apps)*
>
> **Private by design**
> • No account, no ads, no tracking
> • Your shelf stays on your device
> • Export a PDF report to print or share, or a full backup you can restore
>
> **Make it yours**
> Six colour themes in light and dark mode, four icon styles, list or card layouts, and six languages: English, Filipino, Bahasa Indonesia, Español, Français and Português (Brasil).
>
> Shelfday helps you keep track of dates. Always check the original label and follow the manufacturer's instructions.

**Web/PWA variant:** replace the reminders bullet with "In-app reminders while Shelfday is open".

## Feature highlights (for screenshots and captions)

1. "Know what expires next": the shelf with Due soon and Expired tabs
2. "Scan the date, not the barcode": the scanner choosing a date from a label
3. "Opened it? Count the months": the editor with Both selected
4. "See the month ahead": the calendar
5. "Waste less every month": monthly insights
6. "Your shelf, your device": privacy and backup

## Categories and age rating

| Store | Primary category | Secondary |
| --- | --- | --- |
| Google Play | Productivity | Tags: Food & drink, Lifestyle |
| App Store | Productivity | Lifestyle |
| Microsoft Store | Productivity | Lifestyle |

**Age rating guidance:** No violence, user-generated sharing, gambling, purchases, chat or web browsing. Expected outcome: Everyone / 4+ / PEGI 3 / IARC 3+. Answer the questionnaires honestly. Mentioning "medicine" as a product category is not drug-use content.

## Graphics

| Asset | Requirement (verify in console) | In this package |
| --- | --- | --- |
| Play app icon | 512×512 PNG | `Store-Assets/icons/google-play-icon-512.png` |
| Play feature graphic | 1024×500 JPG/PNG, no alpha | **To design.** Use the Shelfday mark and category illustrations on the brand green `#106353`. Avoid gradients and device mockups |
| Play phone screenshots | At least 2, 16:9 or 9:16 | `screenshots-draft/play-phone-1080x1920-*.png` |
| Play tablet screenshots | Recommended for tablet visibility | Take from a real tablet |
| App Store icon | 1024×1024, no transparency | `icons/app-store-icon-1024.png` (RGB) |
| iPhone 6.9" | 1320×2868 portrait ([Apple](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications/)) | `screenshots-draft/iphone-6.9-1320x2868-*.png` |
| iPad 13" | 2064×2752 portrait | `screenshots-draft/ipad-13-2064x2752-*.png` |
| Microsoft Store logo / screenshots | See Partner Center | `icons/microsoft-store-logo-300.png`, `screenshots-draft/windows-desktop-1920x1080-*.png` |

The draft screenshots are rendered from the website build with the built-in sample shelf, so they show the **"Sample shelf · Unsaved"** banner and contain no personal data. For final submission, retake them **on real devices from the store build**, using a synthetic shelf without the preview banner. Apple expects screenshots that show the actual app.

## Required URLs

| URL | Status |
| --- | --- |
| Privacy policy | **Needed.** Publish at `https://shelfday.sirebuilds.com/privacy` (same text as in-app) |
| Support | **Needed.** `https://shelfday.sirebuilds.com/support`, or a page with the contact email and an FAQ (backups, moving devices, scanning tips) |
| Marketing (optional) | `https://shelfday.sirebuilds.com` |

## Release notes: 1.4.1

> • Shelfday is now available on the web. Install it from your browser.
> • Scan label dates in the browser, fully on your device.
> • Landscape phones get a compact navigation rail. Tablets show the Add category button.
> • More reliable category swipe, drag and restore counts.
> • Future opening and archive dates are now rejected.

## Review submission notes (all stores)

- No login, no account.
- To see content: tap **Preview a sample shelf** on the empty shelf.
- To test scanning: Scan label → Choose photo, using any label with a printed date.
- The app works fully offline. It has no in-app purchases and no ads.
- Contact: sire.builds@zohomail.com
