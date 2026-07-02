const { getStore } = require('@netlify/blobs');

// A single Blobs store holds the whole (small) dataset. No external
// account is needed — Netlify Blobs is part of the Netlify platform and
// auto-configures itself from the function's deploy context.
function dataStore() {
  return getStore('tew-emission-forecast');
}

module.exports = { dataStore };
