const CORS_HEADERS = {
  'Content-Type': 'application/json',
};

function json(statusCode, body) {
  return { statusCode, headers: CORS_HEADERS, body: JSON.stringify(body) };
}

function handleErrors(handler) {
  return async (event, context) => {
    try {
      return await handler(event, context);
    } catch (err) {
      const statusCode = err.statusCode || 500;
      if (statusCode === 500) console.error(err);
      return json(statusCode, { error: err.message || 'Internal error' });
    }
  };
}

module.exports = { json, handleErrors };
