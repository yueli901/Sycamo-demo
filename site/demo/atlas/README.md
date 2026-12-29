# Atlas

The land, lakes and rivers the web app draws its maps on, from [Natural Earth](https://www.naturalearthdata.com/) at the 1:50m scale.

| File | Natural Earth layer | Version |
| --- | --- | --- |
| `land.json` | `ne_50m_land` | 4.1.0 |
| `lakes.json` | `ne_50m_lakes` | 5.0.0 |
| `rivers.json` | `ne_50m_rivers_lake_centerlines` | 5.0.0 |

Made with Natural Earth. Free vector and raster map data @ naturalearthdata.com. Natural Earth is in the public domain, as its [terms of use](https://www.naturalearthdata.com/about/terms-of-use/) say: "All versions of Natural Earth raster + vector map data found on this website are in the public domain."

The files are written from the shapefiles downloaded from naturalearthdata.com. Each ring and line is projected to Web Mercator on a square of 262,144 units, simplified within half a unit and written as its first point followed by the step to each next point. A river's line starts with its Natural Earth scale rank. The coastline is the land's outline, which Natural Earth matches to its coastline layer, so it is not written twice.

The pages draw these files and the trip's own places, and ask no map service for anything.
