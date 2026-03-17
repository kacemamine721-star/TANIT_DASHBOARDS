# <img src="tanit-logo.png" width="48" height="48" align="center" /> TANIT: Campus Flood Intelligence Platform

![Project Demo](demo.gif)

![TANIT Architecture](https://img.shields.io/badge/AI-LightGBM-blue?style=for-the-badge)
![Geospatial](https://img.shields.io/badge/Geo-SRTM%20|%20ERA5-emerald?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-TRC3.0%20Final-gold?style=for-the-badge)

**TANIT** is a state-of-the-art flood prediction and campus resilience platform developed for the University of Manouba (UMA). By marrying **hydrostatic physical bounds** with **Gradient Boosted decision trees**, TANIT provides a sub-100ms early warning system for campus facilities.

---

## 🏗️ Project Architecture

TANIT operates as a dual-surface intelligence engine:

1.  **Facilities Surface (`/dashboard`)**: Tactical hub for real-time response. Features a live probability heatmap, SHAP-driven reasoning, and automated infrastructure checklists.
2.  **Strategic Surface (`/admin`)**: Institutional hub for long-term resilience. Features ROI analysis, investment planning based on aggregate feature importance (Gain), and seasonal vulnerability simulations.

### The AI Methodology (Physics-Bound ML)
Traditional ML models fail at "edge-case" floods because historical data lacks catastrophic events. TANIT solves this through **Synthetic Bounding**:
*   **Data Fusion**: Merges **SRTM Topography** (slopes), **ERA5 Climate** (precipitation), and **OpenStreetMap** (impermeability).
*   **Synthetic Augmentation**: Injects 1,500 physically-constrained extreme storms (up to 60mm/h) into the training set based on hydraulic equations.
*   **Result**: A LightGBM model that "respects" physics while maintaining ML's speed and non-linear complexity.

---

## 📂 Project Structure

```text
├── backend/            # FastAPI asynchronous server
│   ├── routers/        # Prediction and Admin logic
│   ├── models/         # Pydantic schemas and LightGBM wrappers
│   └── main.py         # Application entry point
├── frontend/           # Next.js 14 Application
│   ├── src/app/        # Dashboard and Admin pages
│   ├── src/components/ # MapLibre GL components
│   └── src/lib/        # API clients and TypeScript types
├── model/              # ML Pipeline
│   ├── train.py        # LightGBM training script (ERA5 + SRTM)
│   └── tanit_model.pkl # Compressed binary model
├── data/               # Project Data
│   ├── raw/            # SRTM TIFs and ERA5 NetCDFs
│   └── processed/      # UMA Campus GeoJSON and Demo Scenarios
└── scripts/            # GIS utility scripts
```

---

## 🛠️ Installation & Setup

### 1. Environment Requirements
*   **Python 3.10+** (Recommend Anaconda/Conda)
*   **Node.js 18+** (LTS)

### 2. Backend Initialization
```bash
# Navigate to project root
pip install -r backend/requirements.txt

# (Optional) Retrain model with real topography/climate data
python model/train.py --samples 2500

# Start the inference engine
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Frontend Initialization
```bash
cd frontend
npm install
npm run dev
```

---

## 📈 Key Terminal Commands

| Task | Command |
| :--- | :--- |
| **Train AI** | `python model/train.py` |
| **Run API** | `uvicorn backend.main:app --port 8000` |
| **Run UI** | `npm run dev` (Port 3000) |
| **GIS Preview** | `python scripts/generate_campus_zones.py` |

---

Developed with ❤️ by the **GeoAI Team** for **TRC 3.0 Hackathon**.
