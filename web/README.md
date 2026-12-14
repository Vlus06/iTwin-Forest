# iTwin-Forest web demo

Open `index.html` in Chrome, or serve this directory locally:

```sh
python -m http.server 8765 --directory web
```

From the repository root, run the command above and open [the local demo](http://127.0.0.1:8765/). To publish it on a static host, use `web/` as the site root. Select **EN / VI** to change language.

The demo opens on Georgia (held-out test imagery). Follow **View points**, **Plan route**, **Field log**, and **Reports**, or open a specific area with `?site=fl_rw2#map`. Change spacing or sensitivity under **Point selection settings**. Route distances are straight-line estimates. Field notes and photos are saved in the current browser; return to the original sensitivity to see its notes. **Model review** requires reference labels.

| Survey area | Site ID | Area | Site-disjoint split |
| --- | --- | ---: | --- |
| Florida | fl_rw2 | 28.9 ha | Train |
| Georgia | ga_rw8 | 45.2 ha | Test |
| Arizona | az_rw2 | 45.2 ha | Test |
| Maine | me_rw7 | 65.0 ha | Test |

Predictions come from the same iTwin-Forest site-disjoint checkpoint trained with seed 2025 (job 383724). Uploaded GeoTIFFs can be previewed. A file that matches a packaged tile in the selected site can display the saved prediction. The demo uses precomputed predictions.

Imagery and labels come from [TreeFinder](https://huggingface.co/datasets/zhwang1/TreeFinder) by Wang et al., licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Images were converted to JPEG and assembled using their georeferencing. Third-party notices are included for [GeoTIFF.js](LICENSE) and [Source Sans 3](fonts/source-sans-3-LICENSE.txt).
