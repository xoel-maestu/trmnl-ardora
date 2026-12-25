# Rebuild the beach list

`beaches.py` writes the options of the `beach` field in `src/settings.yml` from two answers of the
[Overpass API](https://overpass-api.de). It keeps named beaches within 300 m of the coastline.

`beaches.json`:

```
[out:json][timeout:80];
area["ISO3166-2"="ES-GA"][admin_level=4]->.g;
rel(area.g)[boundary=administrative][admin_level=8]->.m;
foreach.m->.one(
  .one out tags;
  .one map_to_area->.a;
  nwr(area.a)[natural=beach][name];
  out tags center;
);
```

`coast.json`:

```
[out:json][timeout:80];
way(41.8,-9.35,43.85,-6.95)[natural=coastline];
out geom;
```
