'use client';

import { useEffect, useRef, useState } from 'react';
import Map, { Source, Layer, MapRef } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { api } from '@/lib/api';
import { ZonePrediction } from '@/lib/types';

// CARTO dark basemap — no API key required
const MAP_STYLE = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png'],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap &copy; CARTO'
    }
  },
  layers: [
    {
      id: 'osm',
      type: 'raster',
      source: 'osm',
      minzoom: 0,
      maxzoom: 22
    }
  ]
};

const RISK_COLORS: Record<string, string> = {
  low: '#10b981',
  moderate: '#eab308',
  high: '#f97316',
  critical: '#ef4444'
};

interface CampusMapProps {
  predictions?: ZonePrediction[];
  onZoneClick?: (zone: ZonePrediction) => void;
  selectedZoneId?: string;
  compact?: boolean;
}

export default function CampusMap({ predictions, onZoneClick, selectedZoneId, compact = false }: CampusMapProps) {
  const mapRef = useRef<MapRef>(null);
  const [geoJson, setGeoJson] = useState<any>(null);
  const [buildingsGeoJson, setBuildingsGeoJson] = useState<any>(null);

  // Load campus zones and buildings geometry once
  useEffect(() => {
    api.getZones().then(setGeoJson).catch(console.error);
    api.getBuildings().then(setBuildingsGeoJson).catch(console.error);
  }, []);

  // Merge live predictions into GeoJSON properties
  const mapData = geoJson ? {
    ...geoJson,
    features: geoJson.features.map((f: any) => {
      const pred = predictions?.find(p => p.zone_id === f.properties.zone_id);
      return {
        ...f,
        properties: {
          ...f.properties,
          riskLevel: pred?.risk_level || 'low',
          probability: pred?.flood_probability || 0,
          isSelected: String(f.properties.zone_id) === String(selectedZoneId) ? true : false,
        }
      };
    })
  } : null;

  // Extract drainage points into their own GeoJSON source for rendering
  const drainageGeoJson = geoJson ? {
    type: 'FeatureCollection',
    features: predictions?.flatMap(p => 
      p.drainage_points?.map(dp => ({
        type: 'Feature',
        properties: {
          ...dp,
          zone_id: p.zone_id,
          // highlight if this is the selected zone
          is_selected: String(p.zone_id) === String(selectedZoneId)
        },
        geometry: {
          type: 'Point',
          coordinates: [dp.lon, dp.lat]
        }
      })) || []
    ) || []
  } : null;

  const onClick = (event: any) => {
    if (!onZoneClick || !predictions) return;
    const feature = event.features?.[0];
    if (feature) {
      const clickedZoneId = feature.properties.zone_id;
      const pred = predictions.find(p => String(p.zone_id) === String(clickedZoneId));
      if (pred) {
        onZoneClick(pred);
        if (mapRef.current && window.innerWidth >= 768) {
           mapRef.current.flyTo({
              center: [event.lngLat.lng, event.lngLat.lat],
              zoom: 16.5,
              pitch: 45,
              bearing: -20,
              duration: 1500
           });
        }
      }
    }
  };

  return (
    <div className="w-full h-full relative inset-0">
      <Map
        ref={mapRef}
        initialViewState={{
          longitude: 10.0645,
          latitude: 36.8140,
          zoom: compact ? 15 : 15.5,
          pitch: 0,
          bearing: 0
        }}
        mapStyle={MAP_STYLE as any}
        interactive={true}
        onClick={onClick}
        interactiveLayerIds={['campus-zones-fill']}
      >
        {mapData && (
          <Source id="campus-zones" type="geojson" data={mapData as any}>
            {/* Zone fill */}
            <Layer
              id="campus-zones-fill"
              type="fill"
              paint={{
                'fill-color': [
                  'match',
                  ['get', 'riskLevel'],
                  'critical', RISK_COLORS.critical,
                  'high', RISK_COLORS.high,
                  'moderate', RISK_COLORS.moderate,
                  RISK_COLORS.low
                ],
                'fill-opacity': [
                  'interpolate',
                  ['linear'],
                  ['get', 'probability'],
                  0, 0.15,
                  0.5, 0.35,
                  1, 0.55
                ]
              }}
            />
            {/* Zone border */}
            <Layer
              id="campus-zones-line"
              type="line"
              paint={{
                'line-color': [
                  'match',
                  ['get', 'riskLevel'],
                  'critical', RISK_COLORS.critical,
                  'high', RISK_COLORS.high,
                  'moderate', RISK_COLORS.moderate,
                  RISK_COLORS.low
                ],
                'line-width': [
                  'case',
                  ['==', ['get', 'isSelected'], true], 4,
                  2
                ],
                'line-opacity': [
                  'case',
                  ['==', ['get', 'isSelected'], true], 1,
                  0.4
                ]
              }}
            />
            {/* Zone labels */}
            <Layer
              id="campus-zones-labels"
              type="symbol"
              layout={{
                'text-field': ['get', 'zone_name'],
                'text-size': 12,
                'text-font': ['Open Sans Bold'],
                'text-anchor': 'center',
                'text-allow-overlap': true,
              }}
              paint={{
                'text-color': '#ffffff',
                'text-halo-color': 'rgba(10, 15, 28, 0.9)',
                'text-halo-width': 2,
              }}
            />
          </Source>
        )}

        {/* Building footprints overlay */}
        {buildingsGeoJson && (
          <Source id="buildings" type="geojson" data={buildingsGeoJson}>
            <Layer
              id="buildings-fill"
              type="fill"
              paint={{
                'fill-color': '#ffffff',
                'fill-opacity': 0.08,
              }}
            />
            <Layer
              id="buildings-outline"
              type="line"
              paint={{
                'line-color': 'rgba(255, 255, 255, 0.25)',
                'line-width': 1,
              }}
            />
            <Layer
              id="buildings-labels"
              type="symbol"
              layout={{
                'text-field': ['get', 'NAME'],
                'text-size': 9,
                'text-font': ['Open Sans Regular'],
                'text-anchor': 'center',
                'text-allow-overlap': false,
                'text-max-width': 8,
              }}
              paint={{
                'text-color': 'rgba(255, 255, 255, 0.6)',
                'text-halo-color': 'rgba(10, 15, 28, 0.9)',
                'text-halo-width': 1.5,
              }}
            />
          </Source>
        )}

        {/* Drainage Points overlay */}
        {drainageGeoJson && drainageGeoJson.features.length > 0 && (
          <Source id="drainage" type="geojson" data={drainageGeoJson as any}>
            <Layer
              id="drainage-points"
              type="circle"
              paint={{
                'circle-radius': [
                  'case',
                  ['==', ['get', 'is_selected'], true], 8,
                  5
                ],
                'circle-color': [
                  'case',
                  ['==', ['get', 'needs_maintenance'], true], '#ef4444',
                  '#3b82f6'
                ],
                'circle-stroke-width': 2,
                'circle-stroke-color': '#ffffff',
                'circle-opacity': 0.9
              }}
            />
          </Source>
        )}
      </Map>
    </div>
  );
}
