const http = require("http");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// En la versión web, la app pide a /api en su mismo origen y este proxy lo reenvía al servidor.
// Así el navegador no aplica CORS y no hace falta agregar el puerto de la app a CORS_ORIGIN del servidor.
const SERVIDOR = { host: "localhost", port: 3000 };

function proxyDeApi(req, res, next) {
  if (!req.url.startsWith("/api")) {
    next();
    return;
  }

  const headers = { ...req.headers, host: `${SERVIDOR.host}:${SERVIDOR.port}` };
  // Sin Origin el servidor lo trata como un pedido que no viene de un navegador.
  delete headers.origin;
  delete headers.referer;

  const pedido = http.request(
    { ...SERVIDOR, path: req.url, method: req.method, headers },
    (respuesta) => {
      res.writeHead(respuesta.statusCode ?? 502, respuesta.headers);
      respuesta.pipe(res);
    }
  );
  pedido.on("error", () => {
    if (!res.headersSent) {
      res.writeHead(502, { "Content-Type": "application/json" });
    }
    res.end(JSON.stringify({ error: "No se pudo conectar con el servidor en el puerto 3000." }));
  });
  req.pipe(pedido);
}

const enhanceMiddlewareOriginal = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (middleware, server) => {
  const base = enhanceMiddlewareOriginal ? enhanceMiddlewareOriginal(middleware, server) : middleware;
  return (req, res, next) => proxyDeApi(req, res, () => base(req, res, next));
};

module.exports = config;
