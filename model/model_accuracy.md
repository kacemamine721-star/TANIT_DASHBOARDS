# TANIT: AI Flood Prediction Model Accuracy & Physics

## 1. The Core Problem: The Data Vacuum
Most historical ERA5 weather data for the University of Manouba region is localized to 0-5mm/h rainfall events. Building a machine learning inference model strictly around historical data presents a massive risk: if an unprecedented 25mm/h storm hits, the tree-based LightGBM model lacks the extrapolate-able nodes to predict flooding, because it has *never seen a flood occur*.

## 2. Artificial Intelligence meets Physical Reality
To ensure TANIT evaluates flash flood risks coherently even during anomalous extreme storms, we synthesize continuous, physically-bound training data representing up to 60mm/h.

### The Ground-Truth Physics Equation
Our pipeline generates synthetic records for **all 8 campus zones**. The label `is_flood` is computed based on a weighted equation of true map data.

```python
flood_prob = (
    0.50 * (rain_1h / zone["drain_capacity"]) +
    0.15 * (cum_6h / (zone["drain_capacity"] * 3)) +
    0.05 * antecedent_moisture_index +
    0.10 * min(zone["catchment_area"] / 15.0, 1.0) +
    0.05 * min(zone["flow_accumulation"] / 10.0, 1.0) +
    0.05 * min(zone["impermeability"], 1.0) +
    0.05 * (1 - min(zone["terrain_gradient"] / 8.0, 1.0)) +
    0.05 * min(zone["average_blockage"], 1.0)
)

is_flood = 1 if (flood_prob + np.random.normal(0, 0.12) > 0.55) else 0
```

### Why this formulation?
* **Direct Precipitation (65%)**: Rain intensity and 6-hour accumulation are the ultimate drivers.
* **Topography (15%)**: Larger catchments (`catchment_area`) and highly channeled sub-basins (`flow_accumulation`) naturally collect more physical water volume.
* **Terrain Traits (15%)**: Highly impermeable surfaces (concrete), flatter gradients (pooling), and high drain blockage (debris) prevent exit flows.
* **Soil Saturation (5%)**: Determines the ground's absorption limit.
* **Realistic Noise**: We inject 12% Gaussian Variance to perfectly smooth the LightGBM probability outputs across the 5mm/h to 15mm/h gradient, preventing arbitrary "sharp" binary jumps.

## 3. Training & Validation Performance
By fusing decades of ERA5 historical data (labels roughly static around 0) with 1,500 injected synthetic extreme-storms acting as bounding boxes, LightGBM learns a beautifully smooth curve without overfitting to historical safety bias.

```text
============================================================
  Accuracy:        0.961
  F1 (flood):      0.964
  Recall (flood):  0.965
  Precision:       0.964
============================================================

Confusion Matrix (Extracted from training pipeline):
  TN=1586  FP=73
  FN=71    TP=1929
```

### Risk Curve Validation
Running mathematical inference on the highly vulnerable **Campus Zone Z4** across ascending rainfall levels proves the model learned a logical gradient:
* `5 mm/h`: 3.8% (Safe)
* `7 mm/h`: 8.0% (Monitoring)
* `9 mm/h`: 28.7% (Approaching Moderate Risk)
* `12 mm/h`: 49.5% (High Risk)
* `16 mm/h`: 92.4% (Critical)
* `23 mm/h`: 99.9% (Imminent Flooding)

This proves the LightGBM classifier successfully maps the exact physics bounds laid out by the ground-truth equation across real-world API requests.
