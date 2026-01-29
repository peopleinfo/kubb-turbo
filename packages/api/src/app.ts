/**
 * Express App Configuration
 * Uses tsoa-generated routes
 */

import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import swaggerUi from "swagger-ui-express";
import { RegisterRoutes } from "./generated/routes";

// Create Express app
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req: Request, _res: Response, next: NextFunction) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// Register tsoa routes
RegisterRoutes(app);

// Swagger UI (serve generated OpenAPI spec)
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const swaggerDocument = require("../openapi.json");
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
} catch {
  console.log("OpenAPI spec not found. Run 'pnpm tsoa:spec' to generate.");
}

// Error handling
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Error:", err.message);
  res.status(500).json({ error: err.message });
});

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Not found" });
});

export { app };

// Start server if run directly
const PORT = process.env.PORT || 3001;

if (import.meta.url === `file://${process.argv[1]}`) {
  app.listen(PORT, () => {
    console.log(`🚀 Counter API server running at http://localhost:${PORT}`);
    console.log(`📚 Swagger docs: http://localhost:${PORT}/docs`);
    console.log(`📊 Health check: http://localhost:${PORT}/v1/health`);
    console.log(`🔢 Counter: http://localhost:${PORT}/v1/counter`);
  });
}
