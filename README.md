# iTwin-Forest

Source-only spectral restyling and prediction consistency for dead-tree segmentation on aerial imagery ([TreeFinder](https://github.com/zhwang0/treefinder) / NAIP, 224×224 tiles).
Train on a source pool (one or several regions), test on regions or source images never seen during training; no target data is used.

iTwin-Forest = **DINOv2 + decoder** + **spectral statistics bank** + **consistency loss**.

![overview](figures/arch_overview.png)

1. **DINOv2 + decoder.** DINOv2 ViT-B/14 on the 5-channel tile (R, G, B, NIR, NDVI), upsampled ×2. Hidden states of layers 3/6/9/12 feed a light
   multi-level convolutional decoder (≈1.5 M parameters). The encoder learning rate is `encoder_mult × lr` (0.1 or 0.01).
   ![detail](figures/arch_detail.png)
2. **Statistics bank.** For every training tile of the source region we store the mean and standard deviation of R, G, B, NIR (8 numbers).
   During training each tile is restyled towards a tile drawn from the bank, `a ~ U(0,1)` per tile, NDVI recomputed, labels unchanged.
   Only source-domain statistics are used; nothing from the target region.
   ![restyle](figures/arch_restyle.png)
3. **Consistency loss.** `mean((p' − sg(p))²)` over valid pixels between the prediction on the restyled tile `p'` and on the clean tile `p`
   (`sg` = stop-gradient), weight λ = 1. Inference is the plain network on the clean tile.

Mask loss: BCE + Dice (Dice pooled over the batch, valid pixels only, no factor 2 in the numerator).

## Install

```bash
pip install -r requirements.txt
```

## Data

Download TreeFinder (CC BY 4.0, see the [dataset repository](https://github.com/zhwang0/treefinder)) so that

```
datasets/
  tile_info224_v3.csv
  tiles224_v3/*.tif        # bands R, G, B, NIR, label (0 / 1 / 255 = no data)
```

## Scenarios

| `--scenario` | train | test |
|---|---|---|
| `random` | tile-level random split (split seed 2025) | held-out tiles |
| `co` | Colorado | all other states |
| `ew` | eastern states | western states |
| `we` | western states | eastern states |
| `site` | site-disjoint split: all tiles of one source image stay in one partition (partition seed 2025; 690 / 111 / 197 sites) | held-out sites |

For `co`/`ew`/`we` the validation set is a random 10 % of the training tiles. The metric is the pooled pixel F1 (also P, R, IoU) of the
dead-tree class at threshold 0.5.

## Run

```bash
python scripts/tile_band_stats.py --data_root datasets            # optional: otherwise built on the first run
python -m itwin_forest.train --data_root datasets --scenario co --seed 2025                          # iTwin-Forest
python -m itwin_forest.train --data_root datasets --scenario co --seed 2025 --encoder_mult 0.1       # iTwin-Forest (m = 0.1)
python -m itwin_forest.train --data_root datasets --scenario co --seed 2025 --no_bank --cons 0 --tag plain   # DINOv2 + decoder only
python -m itwin_forest.train --data_root datasets --scenario co --seed 2025 --cons 0 --tag bank      # + statistics bank, no consistency loss
bash scripts/run_all.sh datasets                                  # 5 scenarios × 3 seeds
python scripts/aggregate.py runs                                  # mean ± std over seeds
```

Colour-shift robustness of a trained checkpoint (no retraining):

```bash
python -m itwin_forest.style_shift_eval --data_root datasets --scenario co --ckpt runs/co_itwin_forest_s2025/best.pth --out shift.json
```

Recipe: AdamW (weight decay 0.01), decoder lr 1e-4, ExponentialLR 0.95, batch 32, ≤100 epochs, early stopping (patience 10) on the
validation mask loss, bf16 autocast for training, fp32 for the final test evaluation.

## Results

Dead-tree F1 (%), mean ± sample std over three training seeds (2025, 2024, 2023), pooled pixels, threshold 0.5.

**Comparison.** ConvNeXt–UPerNet and TreeMortSeg are re-run with the same recipe (lr 1e-4, patience 10, bf16).

| Scenario | ConvNeXt–UPerNet | TreeMortSeg | iTwin-Forest (m = 0.1) | **iTwin-Forest (m = 0.01)** |
|---|---|---|---|---|
| Random | 63.83 ± 1.14 | 63.31 ± 2.67 | 63.11 ± 1.92 | **65.65 ± 0.26** |
| CO → non-CO | 14.18 ± 1.54 | 17.83 ± 0.84 | 23.05 ± 1.32 | **27.27 ± 0.91** |
| East → West | 24.39 ± 1.99 | 29.26 ± 1.23 | 35.44 ± 0.69 | **39.18 ± 0.43** |
| West → East | 20.43 ± 0.59 | 21.96 ± 0.36 | 26.27 ± 1.26 | **30.71 ± 2.55** |
| Site-disjoint | 33.97 ± 1.05 | 32.99 ± 1.87 | 37.79 ± 1.64 | **43.20 ± 5.10** |

In the four spatial-transfer scenarios iTwin-Forest improves dead-tree F1 by about 8–10 points over the strongest comparator.
The largest single factor is the reduced encoder learning rate: in CO, m = 0.1 → 0.01 raises the DINOv2 model from 21.20 to 26.34.

**Ablation** (m = 0.01, geographic scenarios, rounded):

| Configuration | CO | E → W | W → E |
|---|---|---|---|
| DINOv2 + decoder | 26.3 ± 0.9 | 38.7 ± 0.7 | 29.8 ± 1.5 |
| + statistics bank | 27.0 ± 0.7 | 37.9 ± 0.7 | 27.4 ± 0.4 |
| + bank + consistency (iTwin-Forest) | **27.3 ± 0.9** | **39.2 ± 0.4** | **30.7 ± 2.6** |

**Spectral stability** (`itwin_forest/style_shift_eval.py`, 12 controlled shifts of the test tiles: brightness, gamma, red/blue cast,
contrast, NIR gain; no retraining). D = mean absolute F1 change from the unmodified test set; lower is more stable.

| | CO | E → W | W → E |
|---|---|---|---|
| D, DINOv2 + decoder | 1.95 | 4.01 | 3.60 |
| D, + statistics bank | 0.67 | 0.74 | 0.77 |
| D, iTwin-Forest | **0.55** | 0.75 | **0.51** |
| Lowest F1 over 13 conditions, DINOv2 + decoder → iTwin-Forest | 13.5 → 24.1 | 25.0 → 37.2 | 13.8 → 29.4 |

The bank supplies most of the spectral stability; the consistency loss keeps clean F1 at or above the plain model and further raises
the worst-case F1. Together they reduce D by 3.5–7.1× relative to DINOv2 + decoder.

## Layout

```
itwin_forest/data.py            tiles, scenarios and splits
itwin_forest/stats_bank.py      statistics bank and restyling
itwin_forest/model.py           DINOv2 + decoder
itwin_forest/losses.py          mask loss and consistency loss
itwin_forest/metrics.py         pooled pixel metrics
itwin_forest/train.py           training / evaluation
itwin_forest/style_shift_eval.py   controlled colour-shift evaluation
scripts/                   band-statistics table, run-all, aggregation
tests/test_core.py         unit tests (splits, restyling, losses)
```

## Acknowledgements

Data: TreeFinder (Wang et al.), CC BY 4.0. Encoder weights: DINOv2 (Oquab et al.), loaded from `facebook/dinov2-base` via Hugging Face Transformers.
This repository contains only the code of iTwin-Forest.

## License

MIT (code). The dataset and the pretrained weights keep their own licenses.
