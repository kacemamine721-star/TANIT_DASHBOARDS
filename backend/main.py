"""
TANIT Backend — FastAPI Entry Point
=====================================
Serves flood predictions, zone data, alerts, and admin endpoints.

Usage:
    uvicorn backend.main:app --reload --port 8000
    
Docs:
    http://localhost:8000/docs  (Swagger)
    http://localhost:8000/redoc (ReDoc)
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os
import sys

# Add project root to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.routers import predict, zones, alerts, admin

app = FastAPI(
    title="TANIT API",
    description="AI-powered campus flood intelligence for the University of Manouba",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS — allow Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers
app.include_router(predict.router, prefix="/api", tags=["Prediction"])
app.include_router(zones.router, prefix="/api", tags=["Zones"])
app.include_router(alerts.router, prefix="/api", tags=["Alerts"])
app.include_router(admin.router, prefix="/api", tags=["Admin"])


@app.get("/api/health")
async def health():
    """Health check endpoint."""
    return {
        "status": "ok",
        "service": "TANIT API",
        "version": "2.0.0",
    }
