export interface CampusLocationPreset {
  id: string;
  label: string;
  college_name: string;
  venue: string;
  address: string;
  city: string;
  state: string;
  pin_code: string;
  lat: number;
  lng: number;
  map_location: string;
}

export const CAMPUS_LOCATIONS: CampusLocationPreset[] = [
  {
    id: "nmims-mpstme",
    label: "NMIMS MPSTME (Vile Parle West, Mumbai)",
    college_name: "NMIMS's Mukesh Patel School of Technology Management and Engineering",
    venue: "Main Auditorium & JVPD Quadrangle",
    address: "Bhakti Vedanta Swami Marg, JVPD Scheme, Vile Parle West",
    city: "Mumbai",
    state: "Maharashtra",
    pin_code: "400056",
    lat: 19.1075,
    lng: 72.8373,
    map_location: "19.1075° N, 72.8373° E · NMIMS MPSTME, Vile Parle West",
  },
  {
    id: "spit-andheri",
    label: "SPIT / Bhavan's (Andheri West, Mumbai)",
    college_name: "Sardar Patel Institute of Technology",
    venue: "Bhavan's Campus Auditorium",
    address: "Munshi Nagar, Andheri West",
    city: "Mumbai",
    state: "Maharashtra",
    pin_code: "400058",
    lat: 19.1232,
    lng: 72.8361,
    map_location: "19.1232° N, 72.8361° E · SPIT Andheri West",
  },
  {
    id: "vjti-matunga",
    label: "VJTI Mumbai (Matunga East)",
    college_name: "VJTI Mumbai",
    venue: "Main Quadrangle & Auditorium Lawn",
    address: "H.R. Mahajani Marg, Matunga East",
    city: "Mumbai",
    state: "Maharashtra",
    pin_code: "400019",
    lat: 19.0222,
    lng: 72.8561,
    map_location: "19.0222° N, 72.8561° E · VJTI Matunga Campus",
  },
  {
    id: "iitb-powai",
    label: "IIT Bombay (Powai, Mumbai)",
    college_name: "IIT Bombay",
    venue: "Convocation Hall & SAC Lawns",
    address: "Main Gate Rd, Powai",
    city: "Mumbai",
    state: "Maharashtra",
    pin_code: "400076",
    lat: 19.1334,
    lng: 72.9133,
    map_location: "19.1334° N, 72.9133° E · IIT Bombay Powai",
  },
  {
    id: "coep-pune",
    label: "COEP Tech (Shivajinagar, Pune)",
    college_name: "COEP Technological University",
    venue: "Main Auditorium Ground",
    address: "Wellesley Rd, Shivajinagar",
    city: "Pune",
    state: "Maharashtra",
    pin_code: "411005",
    lat: 18.5293,
    lng: 73.8565,
    map_location: "18.5293° N, 73.8565° E · COEP Shivajinagar",
  },
];

export const MUMBAI_LOCALITY_SUGGESTIONS = [
  "JVPD Scheme, Vile Parle West, Mumbai",
  "Irla / S.V. Road, Vile Parle West, Mumbai",
  "Juhu Tara Road, Juhu, Mumbai",
  "Andheri West (Azad Nagar / Lokhandwala), Mumbai",
  "Santacruz West, Mumbai",
  "Bandra West / Bandra Kurla Complex, Mumbai",
  "Matunga East / Kings Circle, Mumbai",
  "Dadar East / West, Mumbai",
  "Powai, Mumbai",
];

const LOCATION_COORDS: { match: string; lat: number; lng: number }[] = [
  { match: "vile parle", lat: 19.1035, lng: 72.8421 },
  { match: "juhu", lat: 19.0988, lng: 72.8264 },
  { match: "jvpd", lat: 19.1075, lng: 72.8373 },
  { match: "andheri", lat: 19.1197, lng: 72.8464 },
  { match: "santacruz", lat: 19.0843, lng: 72.836 },
  { match: "bandra", lat: 19.0596, lng: 72.8495 },
  { match: "dadar", lat: 19.0178, lng: 72.8478 },
  { match: "matunga", lat: 19.0269, lng: 72.8553 },
  { match: "kings circle", lat: 19.0279, lng: 72.8573 },
  { match: "sion", lat: 19.0434, lng: 72.8634 },
  { match: "parel", lat: 19.0048, lng: 72.8407 },
  { match: "lower parel", lat: 18.9953, lng: 72.8303 },
  { match: "wadala", lat: 19.017, lng: 72.8582 },
  { match: "powai", lat: 19.1176, lng: 72.906 },
];

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

export function getVendorCoords(location: string): { lat: number; lng: number } {
  const lower = location.toLowerCase();
  const found = LOCATION_COORDS.find((item) => lower.includes(item.match));
  return found ? { lat: found.lat, lng: found.lng } : { lat: 19.09, lng: 72.845 };
}

export function findNearestCampusPreset(lat: number, lng: number): CampusLocationPreset {
  let best = CAMPUS_LOCATIONS[0];
  let bestDist = Infinity;
  for (const preset of CAMPUS_LOCATIONS) {
    const d = haversineKm(lat, lng, preset.lat, preset.lng);
    if (d < bestDist) {
      bestDist = d;
      best = preset;
    }
  }
  return best;
}
