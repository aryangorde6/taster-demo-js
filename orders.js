// An empty answer is undefined, and one that is not JSON stays text.
const parse = text => {
  try { return JSON.parse(text); } catch { return text || undefined; }
};

// Returns the order number. A 409 means that it was ordered before, which is fine.
exports.placeOrder = async (base, token, order) => {
  if (token === undefined) throw new Error('no auth mechanism defined');
  const { default: got } = await import('got');
  const response = await got.post(`${base}/orders`, {
    json: order,
    headers: { accept: 'application/json', authorization: `Bearer ${token || ''}`, 'x-shop': 'corner' },
    throwHttpErrors: false, followRedirect: false, retry: { limit: 0 },
  });
  const { statusCode, headers } = response;
  const body = parse(response.body);
  if (statusCode === 409) return { number: headers['x-order'], again: true };
  if (statusCode >= 400) throw new Error(body.message);
  return { number: body.number, again: false };
};
