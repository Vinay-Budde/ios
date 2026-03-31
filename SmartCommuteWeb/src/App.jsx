import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Search, Map as MapIcon, Star, X, MapPin, Navigation, Clock, Bookmark } from 'lucide-react';

// Fix typical Leaflet marker icon issue in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to recenter map cleanly
function ChangeView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { animate: true, duration: 1.5 });
  }, [center, zoom, map]);
  return null;
}

export default function App() {
  const [userLocation, setUserLocation] = useState([37.7749, -122.4194]);
  const [searchQuery, setSearchQuery] = useState('');
  const [destination, setDestination] = useState(null);
  const [routeCoords, setRouteCoords] = useState([]);
  const [routeInfo, setRouteInfo] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // iOS-style Save States stored in browser LocalStorage
  const [savedRoutes, setSavedRoutes] = useState(() => {
    const saved = localStorage.getItem('smartCommuteSaved');
    return saved ? JSON.parse(saved) : [];
  });
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [routeName, setRouteName] = useState('');
  const [showSavedView, setShowSavedView] = useState(false);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation([pos.coords.latitude, pos.coords.longitude]),
        (err) => setErrorMsg("Location check failed. Simulating GPS coordinates.")
      );
    }
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery) return;
    setIsCalculating(true);
    
    try {
      // Nominatim for free Reverse Geocoding Map Search
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      
      if (data && data.length > 0) {
        const dest = [parseFloat(data[0].lat), parseFloat(data[0].lon)];
        calculateRoute(dest);
      } else {
        setErrorMsg("Destination not found.");
        setIsCalculating(false);
      }
    } catch {
      setErrorMsg("Failed to search location computationally.");
      setIsCalculating(false);
    }
  };

  const calculateRoute = async (destCoords) => {
    setDestination({ coords: destCoords, name: searchQuery });
    try {
      // Open Source Routing Machine for path/ETA projection
      const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${userLocation[1]},${userLocation[0]};${destCoords[1]},${destCoords[0]}?overview=full&geometries=geojson`);
      const data = await res.json();
      
      if (data.routes && data.routes.length > 0) {
        const r = data.routes[0];
        setRouteCoords(r.geometry.coordinates.map(c => [c[1], c[0]]));
        setRouteInfo({
          distance: r.distance, 
          duration: r.duration  
        });
      }
    } catch {
      setErrorMsg("Failed to establish navigation route.");
    }
    setIsCalculating(false);
  };

  const clearRoute = () => {
    setSearchQuery('');
    setDestination(null);
    setRouteCoords([]);
    setRouteInfo(null);
    setErrorMsg('');
  };

  const saveRoute = () => {
    if (!routeName || !destination || !routeInfo) return;
    const newRoute = {
      id: Date.now(),
      name: routeName,
      coords: destination.coords,
      distance: routeInfo.distance,
      duration: routeInfo.duration
    };
    const updated = [...savedRoutes, newRoute];
    setSavedRoutes(updated);
    localStorage.setItem('smartCommuteSaved', JSON.stringify(updated));
    setShowSaveModal(false);
    setRouteName('');
  };

  const loadSavedRoute = (route) => {
    setSearchQuery(route.name);
    setShowSavedView(false);
    calculateRoute(route.coords);
  };

  const deleteSavedRoute = (id) => {
    const updated = savedRoutes.filter(r => r.id !== id);
    setSavedRoutes(updated);
    localStorage.setItem('smartCommuteSaved', JSON.stringify(updated));
  };

  return (
    <div className="relative h-screen w-full bg-gray-900 font-sans text-white overflow-hidden">
      {/* Dynamic Map Frame replicating MapKit natively */}
      <div className="absolute inset-0 z-0">
        <MapContainer center={userLocation} zoom={13} zoomControl={false} className="h-full w-full">
          {/* iOS Dark Mode basemap aesthetic via CartoDB */}
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution="&copy; OpenStreetMap & CARTO"
          />
          <ChangeView center={destination ? destination.coords : userLocation} zoom={destination ? 13 : 15} />
          
          <Marker position={userLocation} />
          {destination && <Marker position={destination.coords} />}
          
          {routeCoords.length > 0 && (
            <Polyline positions={routeCoords} color="#3b82f6" weight={6} opacity={0.8} />
          )}
        </MapContainer>
      </div>

      {/* Floating Apple HIG HUD overlay - Top */}
      <div className="absolute top-0 left-0 right-0 z-10 p-4 md:p-6 pb-2">
        <form onSubmit={handleSearch} className="glassmorphism rounded-2xl p-2 flex items-center shadow-lg transition-all border border-white/20">
          <Search className="w-5 h-5 text-gray-400 ml-2" />
          <input 
            type="text" 
            placeholder="Search destination..." 
            className="flex-1 bg-transparent border-none text-white px-3 py-2 outline-none placeholder-gray-400 text-lg"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button type="button" onClick={clearRoute} className="p-2 text-gray-400 hover:text-white transition">
              <X className="w-5 h-5" />
            </button>
          )}
          <div className="w-px h-8 bg-white/20 mx-2"></div>
          <button type="button" onClick={() => setShowSavedView(true)} className="p-2 text-blue-400 hover:text-blue-300 transition pr-3">
            <Bookmark className="w-6 h-6" />
          </button>
        </form>

        {errorMsg && (
          <div className="mt-4 bg-orange-500/20 backdrop-blur-md border border-orange-500/30 text-orange-200 p-3 rounded-xl text-sm flex items-center shadow-lg animate-fade-in">
            <X className="w-4 h-4 mr-2" /> {errorMsg}
          </div>
        )}
      </div>

      {/* Active Navigation Panel replicating iOS logic */}
      {routeInfo && (
        <div className="absolute bottom-6 left-4 right-4 z-10 animate-slide-up">
          <div className="glassmorphism rounded-[24px] p-6 max-w-md mx-auto border border-white/20 shadow-2xl overflow-hidden">
            <div className="flex justify-between items-center mb-6">
              <div>
                <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Estimated ETA</p>
                <p className="text-3xl font-bold tracking-tight text-white drop-shadow-sm">
                  {Math.round(routeInfo.duration / 60)} min
                </p>
              </div>
              <div className="text-right">
                <p className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Route Distance</p>
                <p className="text-2xl font-semibold text-white">
                  {(routeInfo.distance / 1000).toFixed(1)} km
                </p>
              </div>
            </div>

            <div className="h-px w-full bg-white/10 mb-6 rounded-full"></div>

            <div className="flex gap-4">
              <button 
                onClick={clearRoute}
                className="flex-1 py-3 px-4 rounded-xl bg-red-500/10 text-red-400 font-semibold hover:bg-red-500/20 transition flex items-center justify-center gap-2 border border-transparent hover:border-red-500/30"
              >
                <X className="w-5 h-5" /> Clear Route
              </button>
              <button 
                onClick={() => setShowSaveModal(true)}
                className="flex-1 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 border border-blue-400/50"
              >
                <Star className="w-5 h-5 fill-current" /> Save Location
              </button>
            </div>
          </div>
        </div>
      )}

      {/* iOS styled Save Modal Prompt */}
      {showSaveModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="glassmorphism w-full max-w-sm rounded-[24px] p-6 animate-zoom-in border border-white/10 shadow-3xl">
            <h3 className="text-xl font-bold text-white mb-2">Save Destination</h3>
            <p className="text-gray-400 text-sm mb-6">Assign a custom name (e.g., Office, Home) to quickly access this specific location.</p>
            
            <input 
              type="text" 
              placeholder="e.g. My Workspace" 
              className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-blue-500 focus:bg-black/60 transition mb-6 shadow-inner"
              value={routeName}
              onChange={(e) => setRouteName(e.target.value)}
              autoFocus
            />
            
            <div className="flex gap-3">
              <button onClick={() => setShowSaveModal(false)} className="flex-1 py-3 rounded-xl bg-white/10 hover:bg-white/20 font-semibold transition text-gray-200">
                Cancel
              </button>
              <button onClick={saveRoute} className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 font-semibold transition shadow-lg text-white disabled:opacity-50 border border-blue-400/50" disabled={!routeName}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subview - iOS Saved Routes Dashboard List */}
      {showSavedView && (
        <div className="absolute inset-0 z-40 bg-gray-900 flex flex-col animate-slide-up">
          <div className="p-4 pt-6 flex justify-between items-center bg-gray-900/90 backdrop-blur-xl border-b border-white/10 z-10 sticky top-0">
            <h2 className="text-2xl font-bold text-white pl-2 tracking-tight">Favorite Routes</h2>
            <button onClick={() => setShowSavedView(false)} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition backdrop-blur-md">
              <X className="w-6 h-6 text-gray-300" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-20">
            {savedRoutes.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center opacity-40 space-y-4 mt-20">
                <Bookmark className="w-20 h-20 text-gray-300" />
                <p className="text-xl font-medium tracking-tight">No destinations archived.</p>
              </div>
            ) : (
              savedRoutes.map(route => (
                <div key={route.id} className="bg-gray-800/60 border border-white/5 p-4 rounded-2xl flex items-center justify-between group hover:bg-gray-800/80 transition-colors shadow-lg">
                  <button onClick={() => loadSavedRoute(route)} className="flex-1 flex items-center text-left">
                    <div className="w-14 h-14 rounded-full bg-blue-500/10 flex items-center justify-center mr-4 border border-blue-500/20 shadow-inner">
                      <MapPin className="text-blue-400 w-7 h-7" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-xl text-white mb-1 tracking-tight">{route.name}</h4>
                      <div className="flex items-center text-sm text-gray-400 gap-5 font-medium">
                        <span className="flex items-center gap-1.5"><Navigation className="w-4 h-4 text-gray-500" /> {(route.distance / 1000).toFixed(1)} km</span>
                        <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-gray-500" /> {Math.round(route.duration / 60)} min</span>
                      </div>
                    </div>
                  </button>
                  <button onClick={() => deleteSavedRoute(route.id)} className="p-3 text-red-400 bg-red-500/10 rounded-xl hover:bg-red-500/20 transition-all active:scale-95">
                    <X className="w-6 h-6" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Global Embedded Animations */}
      <style jsx="true">{`
        .glassmorphism {
          background-color: rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
        }
        .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-zoom-in { animation: zoomIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
        @keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes zoomIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}
