const API = 'https://places.googleapis.com/v1/places:searchText';
const RADIUS_M = 10000; // shehar ke markaz se 10 km

// Sirf zaroori fields mango: phone aur website mangne par SKU mehngi (Enterprise) ho jati hai.
// Kaun si field kis SKU mein hai: developers.google.com/maps/documentation/places/web-service/preview-billing
const FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.internationalPhoneNumber',
  'places.nationalPhoneNumber',
  'places.websiteUri',
  'places.location',
  'nextPageToken',
].join(',');

function toCandidate(p, cityName) {
  const name = p.displayName?.text;
  if (!name) return null;
  return {
    name,
    placeId: p.id || null,
    address: p.formattedAddress || null,
    phone: p.internationalPhoneNumber || p.nationalPhoneNumber || null,
    website: p.websiteUri || null,
    lat: p.location?.latitude ?? null,
    lng: p.location?.longitude ?? null,
    city: cityName,
    source: 'google_places',
  };
}

export default {
  name: 'google_places',

  // city = { name, lat, lng }; keyword = jaise "real estate"; pageToken Google ka nextPageToken
  async search({ city, keyword, pageToken }) {
    const key = process.env.GOOGLE_PLACES_API_KEY;
    if (!key) throw new Error('GOOGLE_PLACES_API_KEY .env mein nahi hai');

    const body = {
      textQuery: `${keyword} in ${city.name}`,
      pageSize: 20,
      locationBias: {
        circle: { center: { latitude: city.lat, longitude: city.lng }, radius: RADIUS_M },
      },
    };
    if (pageToken) body.pageToken = pageToken;

    const res = await fetch(API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': FIELD_MASK,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });

    if (res.status === 400 || res.status === 403) {
      const msg = (await res.json().catch(() => ({})))?.error?.message || '';
      throw new Error(`GOOGLE_PLACES_${res.status}: ${msg}`);
    }
    if (res.status === 429) throw new Error('GOOGLE_PLACES_RATE_LIMIT: quota khatam');
    if (!res.ok) throw new Error(`GOOGLE_PLACES_HTTP_${res.status}`);

    const data = await res.json();
    const candidates = (data.places || []).map((p) => toCandidate(p, city.name)).filter(Boolean);
    return { candidates, nextPageToken: data.nextPageToken || null };
  },
};
