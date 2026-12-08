const NodeCache = require('node-cache');

const DOCTORS_CACHE_KEY = 'doctors:all';
const DOCTORS_CACHE_TTL_SECONDS = 60;

// Shared in-memory cache instance with 60-second standard TTL
const cache = new NodeCache({
  stdTTL: DOCTORS_CACHE_TTL_SECONDS,
  checkperiod: 120,
});

module.exports = cache;
module.exports.cache = cache;
module.exports.DOCTORS_CACHE_KEY = DOCTORS_CACHE_KEY;
module.exports.DOCTORS_CACHE_TTL_SECONDS = DOCTORS_CACHE_TTL_SECONDS;
