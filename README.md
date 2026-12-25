# Ardora

The shore of a Galician beach on a [TRMNL](https://trmnl.com) screen, drawn by its sea. No numbers and no text.

![Black and white drawing of a shore: sand above, waves with foam below](docs/preview.png)

*Praia das Catedrais, from the forecast of the moment the picture was made.*

## How to read it

| What you see | What it means |
|---|---|
| Height of the shoreline | Tide, on a fixed scale from -4.9 to 3.1 m over mean sea level |
| Band of dark sand | Sand still wet: wide when the tide is going out |
| Foam and size of the tongues | Wave height |
| Distance between waves | Wave period |
| White scratches on the water | Wind; over 15 km/h it also lifts sand |
| Slanted strokes | Rain |
| Tone of the sand | White by day, dark at night, with shadows when there are clouds |

The state of the sea is a forecast. Each wave is invented, and waves are drawn larger than they are.
**Do not use it to decide if it is safe to swim or to be near the sea.**

## Install

1. Zip the files of `src/`, with no folder inside: `(cd src && zip ../plugin.zip *)`
2. In TRMNL open **Plugins**, **Private Plugin**, **Import new**, and choose the zip.
3. Choose one of the 1,256 beaches.
4. Optional: add your own free [MeteoSIX](https://www.meteogalicia.gal/web/apis-meteosix) key to use the forecast of MeteoGalicia for waves, wind, clouds and rain. TRMNL keeps it with your plugin settings and sends it only to MeteoGalicia, in the address of the request, which is the only way that service takes it.


## How it works

There is no server. TRMNL asks [Open-Meteo](https://open-meteo.com) for the forecast, `src/transform.js`
reduces it to a dozen numbers, and `src/shared.liquid` draws them on a canvas using only black and white dots.
How far the water climbs follows Stockdon et al. (2006), [doi:10.1016/j.coastaleng.2005.12.005](https://doi.org/10.1016/j.coastaleng.2005.12.005),
with the same 5 % slope for every beach, because no open data has the real one. In sheltered beaches the waves can be too high.

## Development

You need Docker. The official preview tool is [trmnlp](https://github.com/usetrmnl/trmnlp).

```sh
docker run --rm -it -p 4567:4567 -v "$PWD:/plugin" trmnl/trmnlp serve   # http://localhost:4567
docker run --rm -v "$PWD:/plugin" trmnl/trmnlp lint
node --test test/              # the numbers behind the drawing
./tools/check-public.sh      # no address, mail or key in the files
```

The beach list comes from OpenStreetMap: [tools/README.md](tools/README.md).

## Credits

Forecast by [Open-Meteo](https://open-meteo.com) (CC BY 4.0, free for non-commercial use) and, with a key, by
[MeteoGalicia](https://www.meteogalicia.gal). Beaches © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL).
This project is not related to any of them. Code under the [MIT license](LICENSE).
