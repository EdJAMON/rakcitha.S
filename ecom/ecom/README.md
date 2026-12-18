# shopping – E-commerce website (buy & sell)

A frontend e-commerce site like a mini Flipkart + OLX.

## Run
Just double-click `index.html` (or use VS Code "Live Server").

## Features
- Browse products, search, filter by category and condition, sort by price
- Product details popup
- Cart with quantity +/- and total in ₹
- Register / login
- Sell: any logged-in user can list a product (with photo); remove own listings
- Checkout with delivery details, orders history, stock reduces after purchase

## Notes
- Data is stored in browser localStorage (demo only, no server).
- Passwords are stored in plain text in localStorage - fine for a college demo, NOT for real use.
- For a real project, move users/products/orders to a backend (Flask + SQLite or Node + MongoDB).

## Files
index.html · css/style.css · js/app.js · js/products.js · images/IMAGE_LIST.txt

The catalogue contains 150 seed products. Prices are approximate Indian offers; the seed version refreshes catalogue data while retaining seller listings and purchased stock.

## Product image credits

The seed product photos are centered, 600×600 JPEG conversions of these openly licensed Wikimedia Commons images:

- `s0.jpg`: [Redmi Note 11 front](https://commons.wikimedia.org/wiki/File:Redmi_Note_11_front.jpg) — Maksdroider, CC BY-SA 4.0
- `s1.jpg`: [Samsung Galaxy M31](https://commons.wikimedia.org/wiki/File:Samsung_Galaxy_M31.jpg) — Blue Mango Juice, CC BY-SA 4.0
- `s2.jpg`: [HP Laptop 14S](https://commons.wikimedia.org/wiki/File:HP_Laptop_14S.jpg) — MayankMurthy0606, CC BY-SA 4.0
- `s3.jpg`: [Dell Inspiron 1525](https://commons.wikimedia.org/wiki/File:Dell_Inspiron_1525_250618.jpg) — Shielder95, CC BY-SA 4.0 (illustrative Dell laptop; not the exact Latitude E7450 model)
- `s4.jpg`: [Cotton kurta, pant and dupatta set](https://commons.wikimedia.org/wiki/File:Cotton-kurta-pant-and-dupatta-set-made-in-khari-print.jpg) — Ankit fabcul, CC BY-SA 4.0
- `s5.jpg`: [Handbag at Nordstrom Rack](https://commons.wikimedia.org/wiki/File:Handbag_at_Nordstrom_Rack_-_Santa_Rosa_-_December_2022_-_Sarah_Stierch.jpg) — Missvain, CC BY 4.0
- `s6.jpg`: [Study and accounts table](https://commons.wikimedia.org/wiki/File:STUDY_AND_ACCOUNTS_TABLE.jpg) — Gowthamgowda346, CC BY-SA 3.0
- `s7.jpg`: [Table-top mixer-grinder](https://commons.wikimedia.org/wiki/File:A_table-top_mixer-grinder_or_mixie.jpg) — Vimkay, CC BY-SA 4.0
- `s8.jpg`: [Coffee table book stack](https://commons.wikimedia.org/wiki/File:Coffee_Table_book_stack.jpg) — Gabbybratcher, CC BY-SA 4.0 (illustrative book photo; not the exact title cover)
- `s9.jpg`: [Programming language textbooks](https://commons.wikimedia.org/wiki/File:Programming_language_textbooks.jpg) — K.lee, public domain
- `s10.jpg`: [Kashmir willow cricket bat](https://commons.wikimedia.org/wiki/File:Kashmir_willow_Cricket_Bat.jpg) — Arv94, CC BY-SA 4.0
- `s11.jpg`: [Badminton racket](https://commons.wikimedia.org/wiki/File:Badminton_Racket.jpg) — hvshop, CC BY-SA 4.0 (illustrative; shows one racket only)
