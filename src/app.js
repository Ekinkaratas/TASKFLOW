const express = require('express');

const logger = require('./middleware/logger.middleware');
const { globalErrorHandler } = require('./middleware/errorHandler.middleware');
const HttpError = require('./utils/httpError');

const tasksRouter = require('./route/tasks.route');
const reportsRouter = require('./route/reports.route');

const app = express();

app.use(logger({ skip: ['/health'] }));
app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/tasks', tasksRouter);
app.use('/reports', reportsRouter);

app.use((req, res, next) => {
  next(
    new HttpError(404, `Route bulunamadı: ${req.method} ${req.originalUrl}`)
  );
});

app.use(globalErrorHandler);

module.exports = app;
