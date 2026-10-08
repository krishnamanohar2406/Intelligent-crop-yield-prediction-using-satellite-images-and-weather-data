import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, FeatureGroup, useMap, LayersControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';
import 'leaflet-draw';

// Fix for leaflet marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to handle search functionality
function MapSearch() {
  const map = useMap();
  const [query, setQuery] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;

    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`);
      const data = await response.json();
      if (data && data.length > 0) {
        const { lat, lon } = data[0];
        map.flyTo([parseFloat(lat), parseFloat(lon)], 13);
      }
    } catch (error) {
      console.error("Search error:", error);
    }
  };

  return (
    <div className="absolute top-2 left-14 z-[1000] bg-white p-1 rounded shadow flex">
      <form onSubmit={handleSearch} className="flex">
        <input 
          type="text" 
          placeholder="Search location..." 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="px-2 py-1 border-none focus:outline-none text-sm w-48"
        />
        <button type="submit" className="bg-gray-100 px-2 py-1 text-sm hover:bg-gray-200 cursor-pointer">
          Search
        </button>
      </form>
    </div>
  );
}

// Wrapper to initialize Leaflet Draw
function DrawControl({ onPolygonComplete, featureGroupRef }: any) {
  const map = useMap();

  useEffect(() => {
    if (!map || !featureGroupRef.current) return;

    const featureGroup = featureGroupRef.current;
    
    // @ts-ignore
    const drawControl = new L.Control.Draw({
      position: 'topright',
      draw: {
        polyline: false,
        circle: false,
        circlemarker: false,
        marker: false,
        polygon: {
          allowIntersection: false,
          drawError: {
            color: '#e1e100',
            message: '<strong>Oh snap!<strong> you can\'t draw that!'
          },
          shapeOptions: {
            color: '#16a34a'
          }
        },
        rectangle: {
          shapeOptions: {
            color: '#16a34a'
          }
        }
      },
      edit: {
        featureGroup: featureGroup,
        remove: true
      }
    });

    map.addControl(drawControl);

    const onCreated = (e: any) => {
      const { layerType, layer } = e;
      if (layerType === 'polygon' || layerType === 'rectangle') {
        // Clear previous layers so only one polygon exists
        const layers = featureGroup.getLayers();
        layers.forEach((l: any) => {
          featureGroup.removeLayer(l);
        });
        
        featureGroup.addLayer(layer);
        
        const geoJson = layer.toGeoJSON();
        onPolygonComplete(geoJson);
      }
    };

    const onEdited = (e: any) => {
      const layers = e.layers;
      layers.eachLayer((layer: any) => {
        onPolygonComplete(layer.toGeoJSON());
      });
    };

    const onDeleted = () => {
      onPolygonComplete(null);
    };

    map.on(L.Draw.Event.CREATED, onCreated);
    map.on(L.Draw.Event.EDITED, onEdited);
    map.on(L.Draw.Event.DELETED, onDeleted);

    return () => {
      map.removeControl(drawControl);
      map.off(L.Draw.Event.CREATED, onCreated);
      map.off(L.Draw.Event.EDITED, onEdited);
      map.off(L.Draw.Event.DELETED, onDeleted);
    };
  }, [map, onPolygonComplete, featureGroupRef]);

  return null;
}

interface MapComponentProps {
  onPolygonComplete: (geoJson: any) => void;
  activeTileLayer?: { url: string; opacity: number } | null;
}

export default function MapComponent({ onPolygonComplete, activeTileLayer }: MapComponentProps) {
  const featureGroupRef = useRef<L.FeatureGroup>(null);

  return (
    <div className="relative w-full h-full">
      <MapContainer 
        center={[20.5937, 78.9629]} // India center
        zoom={5} 
        style={{ height: '100%', width: '100%', zIndex: 1 }}
      >
        <LayersControl position="bottomright">
          <LayersControl.BaseLayer checked name="OpenStreetMap">
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            />
          </LayersControl.BaseLayer>
          <LayersControl.BaseLayer name="Satellite">
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
              attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
            />
          </LayersControl.BaseLayer>
        </LayersControl>
        
        {activeTileLayer && (
          <TileLayer
            url={activeTileLayer.url}
            opacity={activeTileLayer.opacity}
            zIndex={10}
          />
        )}
        
        <MapSearch />

        <FeatureGroup ref={featureGroupRef} />
        
        <DrawControl 
          onPolygonComplete={onPolygonComplete} 
          featureGroupRef={featureGroupRef} 
        />
      </MapContainer>
    </div>
  );
}
