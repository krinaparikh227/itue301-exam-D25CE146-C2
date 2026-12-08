function requestLogger(req, res, next) {
  const startNs = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Math.max(
      0,
      Math.round(Number(process.hrtime.bigint() - startNs) / 1e6),
    );
    const requestPath = (req.originalUrl || req.url || '').split('?')[0];
    console.log(`[${req.method}] ${requestPath} ${res.statusCode} ${durationMs}ms`);
  });

  next();
}

module.exports = requestLogger;
