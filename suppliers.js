const request = require('request');

// The supplier's price list, only what is in stock.
exports.fetchPrices = (base, supplier, done) => {
  request({ url: `${base}/prices`, qs: { supplier }, json: true, timeout: 2000 }, (error, response, body) => {
    if (error) return done(error);
    if (response.statusCode !== 200) return done(new Error(`supplier answered ${response.statusCode}`));
    done(null, body.filter(item => item.stock > 0));
  });
};

exports.download = (url, stream) => new Promise((resolve, reject) => {
  request.get(url).on('error', reject).pipe(stream).on('finish', resolve).on('error', reject);
});
