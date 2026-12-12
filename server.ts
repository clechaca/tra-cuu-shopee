import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();

  app.use(express.json());

  // Server-side proxy for SPX Express Vietnam tracking API (avoids browser CORS restriction)
  app.get('/api/spx-tracking', async (req, res) => {
    const rawTrackingNo = typeof req.query.trackingNo === 'string' ? req.query.trackingNo.trim() : '';

    if (!rawTrackingNo) {
      res.status(400).json({ error: 'Thiếu mã vận đơn (trackingNo).' });
      return;
    }

    if (!/^[A-Za-z0-9_-]{4,64}$/.test(rawTrackingNo)) {
      res.status(400).json({ error: 'Mã vận đơn không đúng định dạng hợp lệ.' });
      return;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const spxUrl = `https://spx.vn/shipment/order/open/order/get_order_info?spx_tn=${encodeURIComponent(
        rawTrackingNo
      )}&language_code=vi`;

      const upstream = await fetch(spxUrl, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
        },
      });

      clearTimeout(timeoutId);

      if (!upstream.ok) {
        res.status(upstream.status).json({
          error: `SPX trả về mã lỗi HTTP ${upstream.status}.`,
        });
        return;
      }

      const payload = await upstream.json();
      res.setHeader('Cache-Control', 'no-store');
      res.json(payload);
    } catch (err) {
      clearTimeout(timeoutId);
      const isAbort = err instanceof Error && err.name === 'AbortError';
      res.status(isAbort ? 504 : 502).json({
        error: isAbort
          ? 'Quá thời gian chờ phản hồi từ máy chủ SPX.'
          : 'Không thể kết nối tới máy chủ tra cứu SPX.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Production build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
