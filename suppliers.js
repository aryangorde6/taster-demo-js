// An empty answer is undefined, and one that is not JSON stays text.
const parse = text => {
  try { return JSON.parse(text); } catch { return text || undefined; }
};

// The supplier's price list, only what is in stock.
exports.fetchPrices = (base, supplier, done) => {
  const answer = (error, response) => {
    if (error) return done(error);
    if (response.statusCode !== 200) return done(new Error(`supplier answered ${response.statusCode}`));
    done(null, parse(response.body).filter(item => item.stock > 0));
  };
  // nextTick: what `done` throws must not end up in the promise.
  import('got').then(({ default: got }) => got(`${base}/prices`, {
    searchParams: { supplier },
    headers: { accept: 'application/json' },
    timeout: { lookup: 2000, connect: 2000, socket: 2000 },
    throwHttpErrors: false, retry: { limit: 0 },
  })).then(
    response => process.nextTick(answer, null, response),
    error => process.nextTick(answer, error),
  );
};

exports.download = async (url, stream) => {
  const { default: got } = await import('got');
  return new Promise((resolve, reject) => {
    // As before, the answer is saved as it was sent, whatever its status.
    got.stream(url, { throwHttpErrors: false, decompress: false, retry: { limit: 0 } })
      .on('error', reject).pipe(stream).on('finish', resolve).on('error', reject);
  });
};
