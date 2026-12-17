import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/authRoutes.js';
import companyRoutes from './routes/companyRoutes.js';
import vehicleRoutes from './routes/vehicleRoutes.js';
import valuationRoutes from './routes/valuationRoutes.js';
import scrapRequestRoutes from './routes/scrapRequestRoutes.js';
import offerRoutes from './routes/offerRoutes.js';
import scrapJobRoutes from './routes/scrapJobRoutes.js';
import certificateRoutes from './routes/certificateRoutes.js';
import claimRoutes from './routes/claimRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();

// Resolve paths for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Standard Middlewares
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded vehicle & company documents statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Welcome API Route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to the Scrap X Vehicle Scrapping Marketplace API!'
  });
});

// Mount Resource Routes (strict MVC)
app.use('/api/auth', authRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/valuations', valuationRoutes);
app.use('/api/scrap-requests', scrapRequestRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/jobs', scrapJobRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/claims', claimRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);

// Error Handling Middlewares (must remain last)
app.use(notFound);
app.use(errorHandler);

export default app;
