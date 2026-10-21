import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { createRegistrationRouter } from "./routes/event-registration";
import { registrationStore } from "./lib/registration-store";
import { createSevakRouter } from "./routes/ai-sevak";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
// Before broad legacy parsers/CORS: limited JSON only, no cross-origin access.
app.use("/api/ai-sevak", createSevakRouter());
app.use("/api/event-registration", createRegistrationRouter(registrationStore, process.env.NODE_ENV === "development"));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

export default app;
