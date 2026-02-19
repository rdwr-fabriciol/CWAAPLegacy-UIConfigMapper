import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const api = {
  /**
   * Get available fields and categories
   */
  async getFields() {
    const response = await axios.get(`${API_BASE}/api/fields`);
    return response.data;
  },

  /**
   * Export data as CSV (returns a Blob)
   */
  async exportCSV({ username, password, selectedFields, tenantName, appNameFilter }) {
    const response = await axios.post(
      `${API_BASE}/api/export`,
      { username, password, selectedFields, tenantName, appNameFilter },
      { responseType: 'blob' }
    );

    // Check if the response is actually an error JSON
    if (response.data.type === 'application/json') {
      const text = await response.data.text();
      const errorData = JSON.parse(text);
      throw new Error(errorData.error || 'Export failed');
    }

    return response.data;
  },

  /**
   * Export data as CSV with SSE progress streaming.
   * @param {object} params - { username, password, selectedFields, tenantName, appNameFilter }
   * @param {function} onProgress - callback({ step, message, phase, totalPhases })
   * @returns {Promise<{ blob: Blob, filename: string, totalApps: number, totalFields: number }>}
   */
  exportCSVStream({ username, password, selectedFields, tenantName, appNameFilter }, onProgress) {
    return new Promise((resolve, reject) => {
      const body = JSON.stringify({ username, password, selectedFields, tenantName, appNameFilter });

      fetch(`${API_BASE}/api/export-stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body
      }).then(response => {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        function processChunk() {
          reader.read().then(({ done, value }) => {
            if (done) return;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop(); // keep incomplete line in buffer

            let currentEvent = '';
            for (const line of lines) {
              if (line.startsWith('event: ')) {
                currentEvent = line.slice(7).trim();
              } else if (line.startsWith('data: ')) {
                const data = JSON.parse(line.slice(6));
                if (currentEvent === 'progress' && onProgress) {
                  onProgress(data);
                } else if (currentEvent === 'result') {
                  // Decode base64 CSV into a Blob
                  const csvBytes = Uint8Array.from(atob(data.csv), c => c.charCodeAt(0));
                  const blob = new Blob([csvBytes], { type: 'text/csv;charset=utf-8' });
                  resolve({
                    blob,
                    filename: data.filename,
                    totalApps: data.totalApps,
                    totalFields: data.totalFields
                  });
                } else if (currentEvent === 'error') {
                  reject(new Error(data.error));
                }
              }
            }
            processChunk();
          }).catch(reject);
        }
        processChunk();
      }).catch(reject);
    });
  },

  /**
   * Preview data with SSE progress streaming.
   * @param {object} params
   * @param {function} onProgress - callback({ step, message, phase, totalPhases })
   * @returns {Promise<object>}
   */
  previewDataStream({ username, password, selectedFields, tenantName, appNameFilter }, onProgress) {
    return new Promise((resolve, reject) => {
      const body = JSON.stringify({ username, password, selectedFields, tenantName, appNameFilter });

      fetch(`${API_BASE}/api/preview-stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body
      }).then(response => {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        function processChunk() {
          reader.read().then(({ done, value }) => {
            if (done) return;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop();

            let currentEvent = '';
            for (const line of lines) {
              if (line.startsWith('event: ')) {
                currentEvent = line.slice(7).trim();
              } else if (line.startsWith('data: ')) {
                const data = JSON.parse(line.slice(6));
                if (currentEvent === 'progress' && onProgress) {
                  onProgress(data);
                } else if (currentEvent === 'result') {
                  resolve(data);
                } else if (currentEvent === 'error') {
                  reject(new Error(data.error));
                }
              }
            }
            processChunk();
          }).catch(reject);
        }
        processChunk();
      }).catch(reject);
    });
  },

  /**
   * Preview data (returns JSON with first 5 rows)
   */
  async previewData({ username, password, selectedFields, tenantName, appNameFilter }) {
    const response = await axios.post(
      `${API_BASE}/api/preview`,
      { username, password, selectedFields, tenantName, appNameFilter }
    );
    return response.data;
  }
};

export default api;
