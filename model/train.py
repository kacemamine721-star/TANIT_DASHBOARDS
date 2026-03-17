"""
TANIT -- LightGBM Flood Model Training
=========================================
Trains a LightGBM classifier on spatial + weather features.
Run BEFORE the hackathon with real ERA5 data.

Usage:
    python model/train.py                # Synthetic data (test pipeline)
    python model/train.py --era5-dir data/raw/era5  # Real ERA5 data
"""

import pandas as pd
import numpy as np
import lightgbm as lgb
import pickle
import os
import argparse
from datetime import datetime


FEATURES = [
    'rainfall_intensity_mmh',
    'cumulative_6h_mm',
    'antecedent_rain_index',
    'catchment_area_ha',
    'flow_accumulation_index',
    'drainage_threshold_mmh',
    'elevation_gradient',
    'surface_impermeability',
    'avg_blockage_risk',
    'month_sin',
    'month_cos',
    'hour_sin',
    'hour_cos',
]


def extract_srtm_gradients(tif_path: str, geojson_path: str) -> dict:
    """Extract elevation gradients (max - min) from SRTM DEM for each campus zone."""
    import geopandas as gpd
    import rasterio
    from rasterio.mask import mask
    import numpy as np

    try:
        zones_gdf = gpd.read_file(geojson_path)
    except Exception as e:
        print(f"  [!] Failed to load GeoJSON {geojson_path}: {e}")
        return {}
        
    gradients = {}
    try:
        with rasterio.open(tif_path) as src:
            for idx, row in zones_gdf.iterrows():
                zone_id = str(row.get('zone_id', f"Zone_{idx}"))
                geom = [row.geometry]
                try:
                    out_image, out_transform = mask(src, geom, crop=True)
                    # Filter valid elevation data (assuming typical land is > 0)
                    elev = out_image[(out_image != src.nodata) & (out_image > 0)]
                    if len(elev) > 0:
                        # Synthetic slope / gradient metric: difference in elevation scaled
                        gradient = float(np.max(elev) - np.min(elev))
                    else:
                        gradient = 2.0
                    gradients[zone_id[-1] if len(zone_id) > 1 else zone_id] = max(gradient, 0.5) 
                except ValueError:
                    # Polygon likely outside raster bounds
                    gradients[zone_id[-1] if len(zone_id) > 1 else zone_id] = 2.0
    except Exception as e:
        print(f"  [!] Failed to process SRTM data: {e}")
    
    return gradients


def load_era5_data(era5_dir: str, n_samples: int = 2000) -> pd.DataFrame:
    """
    Load real ERA5 precipitation data and combine with UMA campus zone
    terrain parameters to create a training dataset.
    """
    import xarray as xr
    import glob
    import os
    
    # 1. Load the NetCDF file containing precipitation
    # Look for the precipitation file in the directory
    prcp_files = glob.glob(os.path.join(era5_dir, "*precipitation*.nc"))
    
    if not prcp_files:
        print("  [!] Error: No ERA5 precipitation .nc file found. Using fallback synthetic.")
        return generate_synthetic_data(n=n_samples)
        
    ds = xr.open_dataset(prcp_files[0])
    
    # Get total precipitation in meters, convert to mm
    tp_mm = ds['tp'].values * 1000.0  
    
    # Create an hourly pandas series
    times = pd.to_datetime(ds['valid_time'].values)
    ts = pd.Series(tp_mm, index=times)
    
    # Drop NaNs and clip negatives (sometimes models have tiny negative artifacts)
    ts = ts.dropna().clip(lower=0)
    
    # 2. Extract significant rain events to build dataset
    # We want to train mostly on events where it actually rained, 
    # and a random sample of dry periods
    rainy_periods = ts[ts > 0.5].index
    dry_periods = ts[ts <= 0.5].sample(int(len(rainy_periods) * 0.3)).index
    
    sampled_times = list(rainy_periods) + list(dry_periods)
    # Shuffle and trim to requested n_samples
    np.random.shuffle(sampled_times)
    sampled_times = sampled_times[:n_samples]
    
    # Extract actual SRTM gradients
    print("  Extracting terrain gradients from SRTM DEM...")
    srtm_gradients = extract_srtm_gradients(
        tif_path="data/raw/n36_e010_1arc_v3.tif",
        geojson_path="data/processed/campus_zones.geojson"
    )
    if not srtm_gradients:
        print("  [!] Could not extract SRTM gradients, falling back to static defaults.")
    else:
        print("  Empirical Zone Gradients:", {k: round(v,2) for k,v in srtm_gradients.items()})
    
    # 3. Build the features
    rows = []
    
    import json
    campus_geojson_path = "data/processed/campus_zones.geojson"
    try:
        with open(campus_geojson_path, 'r') as f:
            cg = json.load(f)
        zones = []
        for feat in cg['features']:
            p = feat['properties']
            zones.append({
                "id": p.get('zone_id', 'Unknown'),
                "catchment": p.get('catchment_area_ha', 1.0),
                "flow": p.get('flow_accumulation_index', 0.5),
                "drain": p.get('drainage_threshold_mmh', 25.0),
                "impermeability": p.get('surface_impermeability', 0.7),
                "gradient": p.get('elevation_gradient', 2.0),
                "blockage": p.get('avg_blockage_risk', 0.5),
            })
    except Exception as e:
        print(f"  [!] Failed to load {campus_geojson_path}: {e}")
        return pd.DataFrame() # fail safely
    
    print(f"  Extracting features from {len(sampled_times)} ERA5 hourly slices...")
    
    for t in sampled_times:
        try:
            # Current hour rainfall
            rain_1h = ts.loc[t]
            
            # Cumulative 6h
            # Using label='right' style integration
            t_minus_6h = t - pd.Timedelta(hours=6)
            cum_6h = ts.loc[t_minus_6h:t].sum()
            
            # Antecedent Moisture Index (decaying sum over past 7 days)
            t_minus_7d = t - pd.Timedelta(days=7)
            past_week = ts.loc[t_minus_7d:t]
            
            ami = 0.0
            for i, r in enumerate(past_week[::-1]):
                ami += r * (0.9 ** (i // 24))  # Decay by 10% each day
                
            # Normalize AMI arbitrarily for the model
            ami_norm = min(ami / 100.0, 1.0)
            
            # Create a row for EACH zone for this timestamp
            for z in zones:
                # Base logical flood probability determined by physics
                flood_prob = (
                    0.50 * (rain_1h / z["drain"]) +
                    0.15 * (cum_6h / (z["drain"] * 3)) +
                    0.05 * ami_norm +
                    0.10 * min(z["catchment"] / 15.0, 1.0) +
                    0.05 * min(z["flow"] / 10.0, 1.0) +
                    0.05 * min(z["impermeability"], 1.0) +
                    0.05 * (1 - min(z["gradient"] / 8.0, 1.0)) +
                    0.05 * min(z["blockage"], 1.0)
                )
                
                # Add gaussian noise to simulate unmeasured factors
                is_flood = 1 if (flood_prob + np.random.normal(0, 0.08) > 0.50) else 0
                
                rows.append({
                    'rainfall_intensity_mmh': float(rain_1h),
                    'cumulative_6h_mm': float(cum_6h),
                    'antecedent_rain_index': float(ami_norm),
                    'catchment_area_ha': z["catchment"],
                    'flow_accumulation_index': z["flow"],
                    'drainage_threshold_mmh': z["drain"],
                    'elevation_gradient': z["gradient"],
                    'surface_impermeability': z["impermeability"],
                    'avg_blockage_risk': z["blockage"],
                    'month_sin': np.sin(2 * np.pi * t.month / 12),
                    'month_cos': np.cos(2 * np.pi * t.month / 12),
                    'hour_sin': np.sin(2 * np.pi * t.hour / 24),
                    'hour_cos': np.cos(2 * np.pi * t.hour / 24),
                    'flood': is_flood
                })
        except KeyError:
            # Skip times too close to beginning of dataset
            continue

    # INJECT EXTREME STORMS FOR MODEL EXTRAPOLATION
    # Real ERA5 data for this region rarely hits 20+ mm/h. We must synthesize
    # violent storm data so the model learns that at 23mm/h, ALL zones are at risk.
    # We span 3mm/h to 60mm/h to ensure a very smooth probability transition without sharp jumps.
    print("  Injecting 1500 intermediate and extreme storm simulations (3-60mm/h) to teach extrapolation...")
    extreme_rains = np.random.uniform(3, 60, size=1500)
    for sr in extreme_rains:
        for z in zones:
            rain_1h = sr
            cum_6h = sr * np.random.uniform(1.2, 3.5)
            ami_norm = np.random.uniform(0.1, 0.9)
            
            flood_prob = (
                0.50 * (rain_1h / z["drain"]) +
                0.15 * (cum_6h / (z["drain"] * 3)) +
                0.05 * ami_norm +
                0.10 * min(z["catchment"] / 15.0, 1.0) +
                0.05 * min(z["flow"] / 10.0, 1.0) +
                0.05 * min(z["impermeability"], 1.0) +
                0.05 * (1 - min(z["gradient"] / 8.0, 1.0)) +
                0.05 * min(z["blockage"], 1.0)
            )
            # Use higher gaussian noise (0.12) so borderline storms yield 'soft' probabilities
            is_flood = 1 if (flood_prob + np.random.normal(0, 0.12) > 0.55) else 0
            
            rows.append({
                'rainfall_intensity_mmh': float(rain_1h),
                'cumulative_6h_mm': float(cum_6h),
                'antecedent_rain_index': float(ami_norm),
                'catchment_area_ha': z["catchment"],
                'flow_accumulation_index': z["flow"],
                'drainage_threshold_mmh': z["drain"],
                'elevation_gradient': z["gradient"],
                'surface_impermeability': z["impermeability"],
                'avg_blockage_risk': z["blockage"],
                'month_sin': 0.0, # Neutral for synthetic peaks
                'month_cos': 1.0,
                'hour_sin': 0.0,
                'hour_cos': 1.0,
                'flood': is_flood
            })

    df = pd.DataFrame(rows)
    return df

def generate_synthetic_data(n: int = 800, seed: int = 42) -> pd.DataFrame:
    """Generate physically-coherent synthetic training data (Fallback)."""
    np.random.seed(seed)

    months = np.random.randint(1, 13, n)
    hours = np.random.randint(0, 24, n)

    data = pd.DataFrame({
        'rainfall_intensity_mmh':   np.random.exponential(8, n),
        'cumulative_6h_mm':         np.random.exponential(25, n),
        'antecedent_rain_index':    np.random.uniform(0, 1, n),
        'catchment_area_ha':        np.random.choice([1.2, 2.6, 0.8, 1.9], n),
        'flow_accumulation_index':  np.random.uniform(0.1, 1.0, n),
        'drainage_threshold_mmh':   np.random.choice([18, 22, 30, 25], n),
        'elevation_gradient':       np.random.uniform(0.5, 8.0, n),
        'surface_impermeability':   np.random.uniform(0.4, 0.95, n),
        'avg_blockage_risk':        np.random.uniform(0.2, 0.8, n),
        'month_sin':                np.sin(2 * np.pi * months / 12),
        'month_cos':                np.cos(2 * np.pi * months / 12),
        'hour_sin':                 np.sin(2 * np.pi * hours / 24),
        'hour_cos':                 np.cos(2 * np.pi * hours / 24),
    })

    flood_prob = (
        0.35 * (data['rainfall_intensity_mmh'] / data['drainage_threshold_mmh']) +
        0.25 * data['antecedent_rain_index'] +
        0.15 * (data['catchment_area_ha'] / 3.0) +
        0.10 * data['flow_accumulation_index'] +
        0.10 * data['surface_impermeability'] +
        0.05 * data['avg_blockage_risk'] +
        0.05 * (1 - data['elevation_gradient'] / 8.0)
    )
    data['flood'] = (flood_prob + np.random.normal(0, 0.08, n) > 0.50).astype(int)

    return data


def train_model(data: pd.DataFrame):
    """Train LightGBM and evaluate."""
    # Native train test split
    np.random.seed(42)
    mask = np.random.rand(len(data)) < 0.8
    train = data[mask]
    test = data[~mask]
    
    X_train = train[FEATURES]
    y_train = train['flood']
    X_test = test[FEATURES]
    y_test = test['flood']

    model = lgb.LGBMClassifier(
        n_estimators=200,
        max_depth=6,
        learning_rate=0.05,
        num_leaves=31,
        min_child_samples=10,
        class_weight='balanced',
        random_state=42,
        verbose=-1,
    )
    
    # Check if we have classes
    if len(y_train.unique()) < 2:
        print("  [!] Warning: Only one class found in training data! Model will predict everything as this class.")
        
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    
    # Native eval
    tp = np.sum((y_pred == 1) & (y_test == 1))
    tn = np.sum((y_pred == 0) & (y_test == 0))
    fp = np.sum((y_pred == 1) & (y_test == 0))
    fn = np.sum((y_pred == 0) & (y_test == 1))
    
    accuracy = (tp + tn) / len(y_test)
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0
    f1 = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0

    print("\n" + "=" * 60)
    print("  TANIT -- LightGBM Training Results")
    print("=" * 60)
    print(f"  Accuracy:        {accuracy:.3f}")
    print(f"  F1 (flood):      {f1:.3f}")
    print(f"  Recall (flood):  {recall:.3f}")
    print(f"  Precision:       {precision:.3f}")
    print("=" * 60)

    importances = dict(zip(FEATURES, model.feature_importances_.tolist()))
    print("\n  Feature Importances:")
    max_imp = max(importances.values()) if importances else 0
    for feat, imp in sorted(importances.items(), key=lambda x: -x[1]):
        bar = "#" * int(imp / max_imp * 30) if max_imp > 0 else ""
        print(f"    {feat:30s} {imp:6.1f}  {bar}")

    print(f"\n  Confusion Matrix:")
    print(f"    TN={tn}  FP={fp}")
    print(f"    FN={fn}  TP={tp}")

    return model, FEATURES, {'f1': f1, 'accuracy': accuracy}


def save_model(model, features, output_path):
    payload = {
        'model': model,
        'features': features,
        'trained_at': datetime.now().isoformat(),
        'version': '2.0.0-lightgbm',
    }
    os.makedirs(os.path.dirname(output_path) or '.', exist_ok=True)
    with open(output_path, 'wb') as f:
        pickle.dump(payload, f)
    size_mb = os.path.getsize(output_path) / (1024 * 1024)
    print(f"\n  Model saved: {output_path} ({size_mb:.2f} MB)")


def main():
    parser = argparse.ArgumentParser(description='TANIT LightGBM Training')
    parser.add_argument('--era5-dir', type=str, help='Path to ERA5 NetCDF directory')
    parser.add_argument('--samples', type=int, default=800)
    parser.add_argument('--output', default='model/tanit_model.pkl')
    args = parser.parse_args()

    print("\n[TANIT] LightGBM Flood Prediction Model Training")
    print("=" * 60)

    if hasattr(args, 'era5_dir') and args.era5_dir:
        print(f"  ERA5 data dir: {args.era5_dir}")
        data = load_era5_data(args.era5_dir, n_samples=args.samples)
    else:
        print(f"  Generating {args.samples} synthetic training samples...")
        data = generate_synthetic_data(n=args.samples)

    print(f"  Flood events: {data['flood'].sum()} / {len(data)} ({data['flood'].mean()*100:.1f}%)")

    model, features, report = train_model(data)
    save_model(model, features, args.output)
    print("\n[OK] Training complete.\n")


if __name__ == '__main__':
    main()
