import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import leetcodeRoutes from './routes/leetcode.js';
import careersRoutes from './routes/careers.js';
import interviewRoutes from './routes/interview.js';
import chatbotRoutes from './routes/chatbot.js';

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : '*',
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'RozgaarHub Express API',
    timestamp: new Date().toISOString(),
    aiConfigured: Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY || process.env.OLLAMA_BASE_URL),
  });
});

app.use('/api/leetcode', leetcodeRoutes);
app.use('/api/careers', careersRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/chat', chatbotRoutes);

app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`RozgaarHub Express API running on http://localhost:${PORT}`);
});
