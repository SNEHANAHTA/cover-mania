import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin } from 'lucide-react';
import { useAddressGeocode } from '../hooks/useAddressGeocode';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Leaflet looks for its marker images next to its CSS, which breaks once bundled; point it at the imported files
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const INDIA_CENTER = [22.9734, 78.6569];
const PIN_ZOOM = 15;

// No text once the address is found
const STATUS_TEXT = {
  idle: 'Start typing your address to see it on the map.',
  loading: 'Locating address…',
  'not-found': "Couldn't pinpoint this address yet — keep typing or add more detail.",
  error: "Couldn't reach the map service. Check your connection.",
};

// MapContainer only reads `center` once, so later pins are flown to from inside the map
function FlyToPin({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, PIN_ZOOM, { duration: 1 });
  }, [position, map]);
  return null;
}

// Pins a free-text address (query) on a map as the shopper types it
const AddressMap = ({ query }) => {
  const { position, status } = useAddressGeocode(query);
  const statusText = STATUS_TEXT[status];

  return (
    <div className="order-card address-map-card cart-summary-sticky">
      <h5 className="fw-bold text-uppercase mb-3 d-flex align-items-center gap-2">
        <MapPin size={18} /> Address Location
      </h5>
      <div className="address-map-wrap">
        <MapContainer
          center={position || INDIA_CENTER}
          zoom={position ? PIN_ZOOM : 4.5}
          scrollWheelZoom={false}
          className="h-100 w-100"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {position && <Marker position={position} />}
          <FlyToPin position={position} />
        </MapContainer>
      </div>
      {statusText && <p className="small text-secondary fw-bold mt-2 mb-0">{statusText}</p>}
    </div>
  );
};

export default AddressMap;
