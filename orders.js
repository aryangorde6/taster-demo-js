const { promisify } = require('util');
const post = promisify(require('request').post);

// Returns the order number. A 409 means that it was ordered before, which is fine.
exports.placeOrder = async (base, token, order) => {
  const { statusCode, body, headers } = await post({
    url: `${base}/orders`, json: order, auth: { bearer: token }, headers: { 'x-shop': 'corner' },
  });
  if (statusCode === 409) return { number: headers['x-order'], again: true };
  if (statusCode >= 400) throw new Error(body.message);
  return { number: body.number, again: false };
};
