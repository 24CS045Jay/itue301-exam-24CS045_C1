// Global middleware: logs [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
function requestLogger(req, res, next) {
  const startTime = Date.now();

  res.on('finish', function () {
    const duration = Date.now() - startTime;
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${duration} ms]`);
  });

  next();
}

module.exports = requestLogger;
