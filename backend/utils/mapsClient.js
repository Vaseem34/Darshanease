const AppError = require('./AppError');

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour cache per temple query
const locationCache = new Map();

/**
 * Fetches verified temple place metadata (GPS coordinates, formatted address, Google rating,
 * opening hours, and Google Maps URI) plus nearby transit/stays/dining using Google Places API (New).
 * Keeps GOOGLE_MAPS_API_KEY strictly server-side.
 */
const fetchTempleLocationInsights = async (templeName, templeLocation) => {
  const apiKey = (process.env.GOOGLE_MAPS_API_KEY || '').trim();
  if (!apiKey || apiKey.startsWith('replace_')) {
    throw new AppError('Google Maps API key is not configured on the server.', 503);
  }

  const query = `${templeName}, ${templeLocation}`.trim();
  const cacheKey = query.toLowerCase();
  const cached = locationCache.get(cacheKey);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return cached.data;
  }

  const searchRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask':
        'places.id,places.displayName,places.formattedAddress,places.location,places.googleMapsUri,places.rating,places.userRatingCount,places.regularOpeningHours.weekdayDescriptions',
    },
    body: JSON.stringify({
      textQuery: query,
      maxResultCount: 1,
    }),
    signal: AbortSignal.timeout(10000),
  });

  const searchData = await searchRes.json().catch(() => ({}));
  if (!searchRes.ok) {
    throw new AppError(
      searchData?.error?.message || 'Failed to fetch temple location from Google Places API.',
      502
    );
  }

  const place = searchData.places?.[0];
  if (!place) {
    return {
      found: false,
      query,
      place: null,
      nearby: [],
    };
  }

  const lat = place.location?.latitude ?? null;
  const lng = place.location?.longitude ?? null;
  let nearby = [];

  if (lat !== null && lng !== null) {
    try {
      const nearbyRes = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'places.displayName,places.formattedAddress,places.googleMapsUri,places.primaryType,places.rating',
        },
        body: JSON.stringify({
          includedTypes: ['train_station', 'lodging', 'restaurant'],
          maxResultCount: 6,
          locationRestriction: {
            circle: {
              center: { latitude: lat, longitude: lng },
              radius: 5000.0,
            },
          },
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (nearbyRes.ok) {
        const nearbyData = await nearbyRes.json().catch(() => ({}));
        nearby = (nearbyData.places || []).map((n) => ({
          name: n.displayName?.text || 'Nearby Place',
          address: n.formattedAddress || '',
          type: (n.primaryType || 'place').replace(/_/g, ' '),
          rating: n.rating || null,
          mapsUrl: n.googleMapsUri || '',
        }));
      }
    } catch {
      // Non-fatal: still return primary place coordinates & map details
    }
  }

  const result = {
    found: true,
    query,
    place: {
      placeId: place.id,
      displayName: place.displayName?.text || templeName,
      formattedAddress: place.formattedAddress || templeLocation,
      latitude: lat,
      longitude: lng,
      rating: place.rating || null,
      userRatingCount: place.userRatingCount || 0,
      googleMapsUrl:
        place.googleMapsUri ||
        (lat !== null && lng !== null
          ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
          : ''),
      directionsUrl:
        lat !== null && lng !== null
          ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
          : '',
      embedUrl:
        lat !== null && lng !== null
          ? `https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`
          : '',
      weekdayHours: place.regularOpeningHours?.weekdayDescriptions || [],
    },
    nearby,
  };

  locationCache.set(cacheKey, { cachedAt: Date.now(), data: result });
  return result;
};

module.exports = { fetchTempleLocationInsights };
