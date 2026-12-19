# Living Water Presentation

Live song and Bible presentation app for Living Water Church.

The operator screen builds the service order and advances slides. The projector screen shows lyrics or Tongan Bible verses in a second window.

## Open locally

```bash
python3 -m http.server 8080
```

Then visit:

- Operator: http://localhost:8080/
- Projector: http://localhost:8080/present.html

Click **Open projector**, move that window to the display, and press `F` for fullscreen.

## Use in a service

1. Add songs or a Bible reference to the service order.
2. Click an item, then use **Next** / **Previous** or the arrow keys.
3. Use **Logo**, **Blank**, or **Black** between items.

Bible search accepts English or Tongan references, for example `John 3:16`, `Sione 3.16`, and `Mātiu 6:16-18`.

Built-in hymns are public domain. Custom songs saved in the editor stay in that browser.

## Bible text

The Tongan Bible is **Ko e Tohi Tapu Kātoa**, Revised West Version, translated by James Baxley and published by [eBible.org](https://ebible.org/ton/). It is public domain.

The source text lives in `data/bible.json`, copied from the Living Water ministry Bible reader.
