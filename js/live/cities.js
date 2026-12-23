// The cities of the 3D games. side: L = traffic keeps left. The first 20 are in Ambulance Run.
export const CITIES = [
  {"n": "Bengaluru", "cc": "IN", "land": "India", "side": "L", "tz": "Asia/Kolkata", "lat": 12.9716, "lng": 77.5946, "taxi": "auto"},
  {"n": "Delhi", "cc": "IN", "land": "India", "side": "L", "tz": "Asia/Kolkata", "lat": 28.6139, "lng": 77.209, "taxi": "auto"},
  {"n": "Mumbai", "cc": "IN", "land": "India", "side": "L", "tz": "Asia/Kolkata", "lat": 19.076, "lng": 72.8777, "taxi": "kaali"},
  {"n": "London", "cc": "GB", "land": "United Kingdom", "side": "L", "tz": "Europe/London", "lat": 51.5074, "lng": -0.1278, "taxi": "london"},
  {"n": "Kolkata", "cc": "IN", "land": "India", "side": "L", "tz": "Asia/Kolkata", "lat": 22.5726, "lng": 88.3639, "taxi": "yellow"},
  {"n": "Chennai", "cc": "IN", "land": "India", "side": "L", "tz": "Asia/Kolkata", "lat": 13.0827, "lng": 80.2707, "taxi": "auto"},
  {"n": "Hyderabad", "cc": "IN", "land": "India", "side": "L", "tz": "Asia/Kolkata", "lat": 17.385, "lng": 78.4867, "taxi": "auto"},
  {"n": "New York", "cc": "US", "land": "United States", "side": "R", "tz": "America/New_York", "lat": 40.7128, "lng": -74.006, "taxi": "yellow"},
  {"n": "Dubai", "cc": "AE", "land": "United Arab Emirates", "side": "R", "tz": "Asia/Dubai", "lat": 25.2048, "lng": 55.2708, "taxi": "cream"},
  {"n": "Tokyo", "cc": "JP", "land": "Japan", "side": "L", "tz": "Asia/Tokyo", "lat": 35.6762, "lng": 139.6503, "taxi": "japan"},
  {"n": "Paris", "cc": "FR", "land": "France", "side": "R", "tz": "Europe/Paris", "lat": 48.8566, "lng": 2.3522, "taxi": "plain"},
  {"n": "Singapore", "cc": "SG", "land": "Singapore", "side": "L", "tz": "Asia/Singapore", "lat": 1.3521, "lng": 103.8198, "taxi": "blue"},
  {"n": "Bangkok", "cc": "TH", "land": "Thailand", "side": "L", "tz": "Asia/Bangkok", "lat": 13.7563, "lng": 100.5018, "taxi": "pink"},
  {"n": "Istanbul", "cc": "TR", "land": "Turkey", "side": "R", "tz": "Europe/Istanbul", "lat": 41.0082, "lng": 28.9784, "taxi": "yellow"},
  {"n": "Rome", "cc": "IT", "land": "Italy", "side": "R", "tz": "Europe/Rome", "lat": 41.9028, "lng": 12.4964, "taxi": "plain"},
  {"n": "Berlin", "cc": "DE", "land": "Germany", "side": "R", "tz": "Europe/Berlin", "lat": 52.52, "lng": 13.405, "taxi": "cream"},
  {"n": "Los Angeles", "cc": "US", "land": "United States", "side": "R", "tz": "America/Los_Angeles", "lat": 34.0522, "lng": -118.2437, "taxi": "plain"},
  {"n": "Toronto", "cc": "CA", "land": "Canada", "side": "R", "tz": "America/Toronto", "lat": 43.6532, "lng": -79.3832, "taxi": "plain"},
  {"n": "Sydney", "cc": "AU", "land": "Australia", "side": "L", "tz": "Australia/Sydney", "lat": -33.8688, "lng": 151.2093, "taxi": "plain"},
  {"n": "Seoul", "cc": "KR", "land": "South Korea", "side": "R", "tz": "Asia/Seoul", "lat": 37.5665, "lng": 126.978, "taxi": "cream"},
  {"n": "Pune", "cc": "IN", "land": "India", "side": "L", "tz": "Asia/Kolkata", "lat": 18.5204, "lng": 73.8567, "taxi": "auto"},
  {"n": "Sao Paulo", "cc": "BR", "land": "Brazil", "side": "R", "tz": "America/Sao_Paulo", "lat": -23.5505, "lng": -46.6333, "taxi": "plain"},
  {"n": "Cairo", "cc": "EG", "land": "Egypt", "side": "R", "tz": "Africa/Cairo", "lat": 30.0444, "lng": 31.2357, "taxi": "white"}
];
export const flag = cc => String.fromCodePoint(...[...cc].map(c => 127397 + c.charCodeAt(0)));
