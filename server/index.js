// ============================================================================
// CWAAP Config Mapper - Express Server
// ============================================================================

const express = require('express');
const cors = require('cors');
const path = require('path');
const CloudWAFAPI = require('./cwapi');
const { AVAILABLE_FIELDS, extractAllData, convertToCSV } = require('./dataExtractor');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Serve React static files in production
app.use(express.static(path.join(__dirname, '..', 'public')));

// ── API Routes ──

/**
 * GET /api/fields
 * Returns all available fields organized by category
 */
app.get('/api/fields', (req, res) => {
  // Group fields by category
  const categories = {};
  AVAILABLE_FIELDS.forEach(field => {
    if (!categories[field.category]) {
      categories[field.category] = [];
    }
    categories[field.category].push({ key: field.key, label: field.label });
  });

  res.json({
    success: true,
    fields: AVAILABLE_FIELDS,
    categories
  });
});

/**
 * POST /api/export
 * Login, fetch data, extract selected fields, and return CSV
 */
app.post('/api/export', async (req, res) => {
  const { username, password, selectedFields, tenantName, appNameFilter } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, error: 'Username and password are required.' });
  }

  if (!selectedFields || selectedFields.length === 0) {
    return res.status(400).json({ success: false, error: 'Please select at least one field to export.' });
  }

  try {
    // Login
    const api = new CloudWAFAPI(username, password);
    await api.login();

    // Fetch all applications
    const data = await api.fetchAllApplications(
      tenantName || 'ALL',
      appNameFilter || 'ALL'
    );

    const apps = data.content || [];

    if (apps.length === 0) {
      return res.status(404).json({ success: false, error: 'No applications found.' });
    }

    // Extract data
    const extractedData = extractAllData(apps, selectedFields);

    // Convert to CSV
    const csv = convertToCSV(extractedData, selectedFields);

    // Send CSV as downloadable file
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
    const filename = `CW_ConfigMapper_${timestamp}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);

  } catch (error) {
    console.error('Export error:', error.message);

    let errorMessage = 'An error occurred during export.';
    if (error.response) {
      if (error.response.status === 401) {
        errorMessage = 'Authentication failed. Please check your credentials.';
      } else if (error.response.status === 403) {
        errorMessage = 'Access denied. Your account may not have sufficient permissions.';
      } else {
        errorMessage = `API Error (${error.response.status}): ${error.response.statusText}`;
      }
    } else if (error.message) {
      errorMessage = error.message;
    }

    res.status(500).json({ success: false, error: errorMessage });
  }
});

/**
 * POST /api/export-stream
 * SSE endpoint: Login, fetch data with progress, extract selected fields, and return CSV
 * Sends progress events as SSE, then a final 'result' or 'error' event.
 */
app.post('/api/export-stream', async (req, res) => {
  const { username, password, selectedFields, tenantName, appNameFilter } = req.body;

  // Set up SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  if (!username || !password) {
    sendEvent('error', { error: 'Username and password are required.' });
    return res.end();
  }

  if (!selectedFields || selectedFields.length === 0) {
    sendEvent('error', { error: 'Please select at least one field to export.' });
    return res.end();
  }

  try {
    // Step 1: Login
    sendEvent('progress', { step: 'auth', message: 'Authenticating with Radware Cloud WAF...', phase: 1, totalPhases: 5 });
    const api = new CloudWAFAPI(username, password);
    await api.login();
    sendEvent('progress', { step: 'auth_done', message: 'Authentication successful', phase: 1, totalPhases: 5 });

    // Step 2: Fetch applications with progress
    sendEvent('progress', { step: 'fetch', message: 'Fetching application data...', phase: 2, totalPhases: 5 });
    const data = await api.fetchAllApplications(
      tenantName || 'ALL',
      appNameFilter || 'ALL',
      (progressMsg) => {
        sendEvent('progress', { step: 'fetch', message: progressMsg, phase: 2, totalPhases: 5 });
      }
    );

    const apps = data.content || [];

    if (apps.length === 0) {
      sendEvent('error', { error: 'No applications found.' });
      return res.end();
    }

    sendEvent('progress', { step: 'fetch_done', message: `Fetched ${apps.length} application(s)`, phase: 2, totalPhases: 5 });

    // Step 3: Extract data
    sendEvent('progress', { step: 'extract', message: `Extracting data from ${apps.length} application(s)...`, phase: 3, totalPhases: 5 });
    const extractedData = extractAllData(apps, selectedFields);
    sendEvent('progress', { step: 'extract_done', message: `Data extracted (${selectedFields.length} fields)`, phase: 3, totalPhases: 5 });

    // Step 4: Convert to CSV
    sendEvent('progress', { step: 'csv', message: 'Generating CSV file...', phase: 4, totalPhases: 5 });
    const csv = convertToCSV(extractedData, selectedFields);
    sendEvent('progress', { step: 'csv_done', message: 'CSV generated', phase: 4, totalPhases: 5 });

    // Step 5: Send result as base64-encoded CSV
    sendEvent('progress', { step: 'done', message: 'Export complete!', phase: 5, totalPhases: 5 });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
    const filename = `CW_ConfigMapper_${timestamp}.csv`;
    sendEvent('result', {
      csv: Buffer.from(csv, 'utf-8').toString('base64'),
      filename,
      totalApps: apps.length,
      totalFields: selectedFields.length
    });
    res.end();

  } catch (error) {
    console.error('Export stream error:', error.message);

    let errorMessage = 'An error occurred during export.';
    if (error.response) {
      if (error.response.status === 401) {
        errorMessage = 'Authentication failed. Please check your credentials.';
      } else if (error.response.status === 403) {
        errorMessage = 'Access denied. Your account may not have sufficient permissions.';
      } else {
        errorMessage = `API Error (${error.response.status}): ${error.response.statusText}`;
      }
    } else if (error.message) {
      errorMessage = error.message;
    }

    sendEvent('error', { error: errorMessage });
    res.end();
  }
});

/**
 * POST /api/preview-stream
 * SSE endpoint: Login, fetch data with progress, preview
 */
app.post('/api/preview-stream', async (req, res) => {
  const { username, password, selectedFields, tenantName, appNameFilter } = req.body;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  if (!username || !password) {
    sendEvent('error', { error: 'Username and password are required.' });
    return res.end();
  }

  if (!selectedFields || selectedFields.length === 0) {
    sendEvent('error', { error: 'Please select at least one field to preview.' });
    return res.end();
  }

  try {
    sendEvent('progress', { step: 'auth', message: 'Authenticating with Radware Cloud WAF...', phase: 1, totalPhases: 4 });
    const api = new CloudWAFAPI(username, password);
    await api.login();
    sendEvent('progress', { step: 'auth_done', message: 'Authentication successful', phase: 1, totalPhases: 4 });

    sendEvent('progress', { step: 'fetch', message: 'Fetching application data...', phase: 2, totalPhases: 4 });
    const data = await api.fetchAllApplications(
      tenantName || 'ALL',
      appNameFilter || 'ALL',
      (progressMsg) => {
        sendEvent('progress', { step: 'fetch', message: progressMsg, phase: 2, totalPhases: 4 });
      }
    );

    const apps = data.content || [];
    sendEvent('progress', { step: 'fetch_done', message: `Fetched ${apps.length} application(s)`, phase: 2, totalPhases: 4 });

    sendEvent('progress', { step: 'extract', message: `Extracting data from ${apps.length} application(s)...`, phase: 3, totalPhases: 4 });
    const extractedData = extractAllData(apps, selectedFields);
    sendEvent('progress', { step: 'extract_done', message: `Data extracted (${selectedFields.length} fields)`, phase: 3, totalPhases: 4 });

    // Build labels map
    const fieldLabels = {};
    AVAILABLE_FIELDS.forEach(f => { fieldLabels[f.key] = f.label; });

    sendEvent('progress', { step: 'done', message: 'Preview ready!', phase: 4, totalPhases: 4 });
    sendEvent('result', {
      success: true,
      totalApps: apps.length,
      preview: extractedData.slice(0, 5),
      headers: selectedFields.map(key => ({ key, label: fieldLabels[key] || key }))
    });
    res.end();

  } catch (error) {
    console.error('Preview stream error:', error.message);
    let errorMessage = error.message || 'An error occurred during preview.';
    if (error.response?.status === 401) {
      errorMessage = 'Authentication failed. Please check your credentials.';
    }
    sendEvent('error', { error: errorMessage });
    res.end();
  }
});

/**
 * POST /api/preview
 * Login, fetch data, and return a preview (first 5 rows) as JSON
 */
app.post('/api/preview', async (req, res) => {
  const { username, password, selectedFields, tenantName, appNameFilter } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, error: 'Username and password are required.' });
  }

  if (!selectedFields || selectedFields.length === 0) {
    return res.status(400).json({ success: false, error: 'Please select at least one field to preview.' });
  }

  try {
    const api = new CloudWAFAPI(username, password);
    await api.login();

    const data = await api.fetchAllApplications(
      tenantName || 'ALL',
      appNameFilter || 'ALL'
    );

    const apps = data.content || [];
    const extractedData = extractAllData(apps, selectedFields);

    // Build labels map
    const fieldLabels = {};
    AVAILABLE_FIELDS.forEach(f => { fieldLabels[f.key] = f.label; });

    res.json({
      success: true,
      totalApps: apps.length,
      preview: extractedData.slice(0, 5),
      headers: selectedFields.map(key => ({ key, label: fieldLabels[key] || key }))
    });

  } catch (error) {
    console.error('Preview error:', error.message);
    let errorMessage = error.message || 'An error occurred during preview.';
    if (error.response?.status === 401) {
      errorMessage = 'Authentication failed. Please check your credentials.';
    }
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Catch-all: serve React app for any other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n  ╔══════════════════════════════════════════════╗`);
  console.log(`  ║   CWAAP Config Mapper - Server Running       ║`);
  console.log(`  ║   Port: ${PORT}                                 ║`);
  console.log(`  ║   URL:  http://localhost:${PORT}                ║`);
  console.log(`  ╚══════════════════════════════════════════════╝\n`);
});
