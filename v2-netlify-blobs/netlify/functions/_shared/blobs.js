const { getStore } = require('@netlify/blobs');

// A single Blobs store holds the whole (small) dataset. Zero-config
// getStore(name) relies on Netlify auto-injecting site/token context into
// the function, which has proven unreliable on some deploys (observed:
// "The environment has not been configured to use Netlify Blobs" in
// production). Falling back to explicit config with a site-scoped access
// token sidesteps that — both values come from Netlify itself (Site
// settings -> General -> Site details for the ID; User settings ->
// Applications -> New access token), no third-party account needed.
function dataStore() {
  const siteID = process.env.NETLIFY_BLOBS_SITE_ID;
  const token = process.env.NETLIFY_BLOBS_TOKEN;
  if (siteID && token) {
    return getStore({ name: 'tew-emission-forecast', siteID, token });
  }
  return getStore('tew-emission-forecast');
}

module.exports = { dataStore };
