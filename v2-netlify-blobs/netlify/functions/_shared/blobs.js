const { connectLambda, getStore } = require('@netlify/blobs');

// A single Blobs store holds the whole (small) dataset.
//
// This project's functions use the classic `exports.handler = (event) => {}`
// signature, which Netlify treats as "Lambda compatibility mode" — in that
// mode Netlify does NOT auto-inject the Blobs environment context, so
// getStore(name) fails with "The environment has not been configured to
// use Netlify Blobs" unless connectLambda(event) is called first. See:
// https://github.com/netlify/blobs (README, "Lambda compatibility mode").
function dataStore(event) {
  connectLambda(event);
  return getStore('tew-emission-forecast');
}

module.exports = { dataStore };
