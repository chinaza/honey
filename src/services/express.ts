import cookieParser from 'cookie-parser';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import { requestLogger } from '../middleware/request-logger';
import http from 'http';
import Config from '../config';
import HttpError from '../utils/error';
import { AddressInfo } from 'net';
import { Metadata } from '../interfaces/express';

/**
 * Event listener for HTTP server "error" event.
 */
const onError = (port: string | number) => {
  return (error: any) => {
    if (error.syscall !== 'listen') {
      throw error;
    }

    const bind = typeof port === 'string' ? `Pipe ${port}` : `Port ${port}`;

    // handle specific listen errors with friendly messages
    switch (error.code) {
      case 'EACCES':
        console.error(`${bind} requires elevated privileges`);
        process.exit(1);
      case 'EADDRINUSE':
        console.error(`${bind} is already in use`);
        process.exit(1);
      default:
        throw error;
    }
  };
};

/**
 * Event listener for HTTP server "listening" event.
 */
const onListening = (server: http.Server) => {
  return () => {
    const addr = server.address();
    const bind =
      typeof addr === 'string'
        ? `pipe ${addr}`
        : `port ${(addr as AddressInfo).port}`;
    console.log(
      `%c Honey Server started on ${bind} `,
      'background: #222; color: #bada55; font-size: 32px'
    );
  };
};

class ExpressApp {
  public app = express();
  public appRoutes = express.Router();
  private fallbackErrMessage = 'Endpoint does not exist';
  private routePrefix = '/api';

  constructor(
    port: string | number,
    private metadata?: Metadata
  ) {
    this.fallbackErrMessage =
      this.metadata?.fallbackErrorMessage || this.fallbackErrMessage;
    this.routePrefix = this.metadata?.routePrefix || this.routePrefix;
    this.initMiddlewares();
    this.setupErrorFallback();
    this.app.set('port', port);
  }

  public listen() {
    const port = Number(this.app.get('port'));
    const server = this.app.listen(port);
    server.on('error', onError(port));
    server.on('listening', onListening(server));
  }

  private initMiddlewares() {
    const corsOptions: cors.CorsOptions = {
      origin: '*',
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
      allowedHeaders: '*',
      exposedHeaders: '*',
      credentials: true,
      optionsSuccessStatus: 204
    };

    this.app.use(requestLogger);
    this.app.use(cors(corsOptions));
    this.app.use(
      express.json({
        limit: '50mb',
        verify(req: any, _res, buf) {
          req.rawBody = buf;
        }
      })
    );
    this.app.use(express.urlencoded({ limit: '50mb', extended: false }));
    // Express 5 (body-parser 2.x) no longer initializes req.body to {},
    // so bodyless requests would leave it undefined. Keep the Express-4
    // contract where downstream code always sees an object.
    this.app.use((req: Request, _res: Response, next: NextFunction) => {
      req.body ??= {};
      next();
    });
    this.app.use(cookieParser());
    this.app.use(this.routePrefix, this.appRoutes);
  }

  private setupErrorFallback() {
    this.app.use((_, res) => {
      const err = new HttpError(this.fallbackErrMessage, 404);

      return res.status(err.status).json({ message: err.message });
    });
    // error handler (arity 4: Express only treats a middleware as an error
    // handler when it declares all four arguments). The error is always
    // logged; outside production the real message is returned for
    // debuggability, while production gets the static message so internal
    // details (SQL, connection targets) are not exposed to clients.
    this.app.use(
      (err: any, _req: Request, res: Response, _next: NextFunction) => {
        console.error(err);
        const message = Config.isLive
          ? 'Something went wrong'
          : err?.message || String(err) || 'Something went wrong';
        return res.status(err?.status || 500).send({ message });
      }
    );
  }
}

export default ExpressApp;
