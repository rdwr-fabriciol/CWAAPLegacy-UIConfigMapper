import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import LoginForm from './components/LoginForm';
import FieldSelector from './components/FieldSelector';
import ExportPanel from './components/ExportPanel';
import api from './services/api';
import './App.css';

function App() {
  const [fields, setFields] = useState([]);
  const [categories, setCategories] = useState({});
  const [selectedFields, setSelectedFields] = useState([]);
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [tenantName, setTenantName] = useState('ALL');
  const [appNameFilter, setAppNameFilter] = useState('ALL');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [progress, setProgress] = useState('');
  const [progressSteps, setProgressSteps] = useState([]);

  // Fetch available fields on mount
  useEffect(() => {
    api.getFields()
      .then(data => {
        setFields(data.fields);
        setCategories(data.categories);
        // Select all by default
        setSelectedFields(data.fields.map(f => f.key));
      })
      .catch(err => {
        setStatus({ type: 'error', message: 'Failed to load field definitions.' });
      });
  }, []);

  const handleExport = async () => {
    if (!credentials.username || !credentials.password) {
      setStatus({ type: 'error', message: 'Please enter your username and password.' });
      return;
    }
    if (selectedFields.length === 0) {
      setStatus({ type: 'error', message: 'Please select at least one field to export.' });
      return;
    }

    setLoading(true);
    setStatus({ type: '', message: '' });
    setProgress('Starting export...');
    setProgressSteps([]);

    try {
      const result = await api.exportCSVStream(
        {
          username: credentials.username,
          password: credentials.password,
          selectedFields,
          tenantName,
          appNameFilter
        },
        (progressData) => {
          setProgress(progressData.message);
          setProgressSteps(prev => {
            // Update existing step or add new one
            const stepIndex = prev.findIndex(s => s.phase === progressData.phase);
            if (stepIndex >= 0) {
              const updated = [...prev];
              updated[stepIndex] = { ...progressData, completed: progressData.step.endsWith('_done') || progressData.step === 'done' };
              return updated;
            }
            return [...prev, { ...progressData, completed: progressData.step.endsWith('_done') || progressData.step === 'done' }];
          });
        }
      );

      // Download the CSV file
      const url = window.URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      setStatus({ type: 'success', message: `CSV exported successfully! (${result.totalApps} apps, ${result.totalFields} fields)` });
      setProgress('');
      setProgressSteps([]);
    } catch (error) {
      const errMsg = error.message || 'Export failed.';
      setStatus({ type: 'error', message: errMsg });
      setProgress('');
      setProgressSteps([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePreview = async () => {
    if (!credentials.username || !credentials.password) {
      setStatus({ type: 'error', message: 'Please enter your username and password.' });
      return;
    }
    if (selectedFields.length === 0) {
      setStatus({ type: 'error', message: 'Please select at least one field to preview.' });
      return;
    }

    setLoading(true);
    setStatus({ type: '', message: '' });
    setProgress('Starting preview...');
    setProgressSteps([]);

    try {
      const data = await api.previewDataStream(
        {
          username: credentials.username,
          password: credentials.password,
          selectedFields,
          tenantName,
          appNameFilter
        },
        (progressData) => {
          setProgress(progressData.message);
          setProgressSteps(prev => {
            const stepIndex = prev.findIndex(s => s.phase === progressData.phase);
            if (stepIndex >= 0) {
              const updated = [...prev];
              updated[stepIndex] = { ...progressData, completed: progressData.step.endsWith('_done') || progressData.step === 'done' };
              return updated;
            }
            return [...prev, { ...progressData, completed: progressData.step.endsWith('_done') || progressData.step === 'done' }];
          });
        }
      );

      setStatus({
        type: 'success',
        message: `Preview loaded: ${data.totalApps} application(s) found. Showing first ${Math.min(5, data.preview.length)} rows.`
      });
      setProgress('');
      setProgressSteps([]);
    } catch (error) {
      const errMsg = error.message || 'Preview failed.';
      setStatus({ type: 'error', message: errMsg });
      setProgress('');
      setProgressSteps([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = () => {
    setSelectedFields(fields.map(f => f.key));
  };

  const handleDeselectAll = () => {
    setSelectedFields([]);
  };

  const handleToggleCategory = (category) => {
    const categoryFields = categories[category]?.map(f => f.key) || [];
    const allSelected = categoryFields.every(key => selectedFields.includes(key));

    if (allSelected) {
      setSelectedFields(prev => prev.filter(key => !categoryFields.includes(key)));
    } else {
      setSelectedFields(prev => [...new Set([...prev, ...categoryFields])]);
    }
  };

  const handleToggleField = (fieldKey) => {
    setSelectedFields(prev =>
      prev.includes(fieldKey)
        ? prev.filter(key => key !== fieldKey)
        : [...prev, fieldKey]
    );
  };

  return (
    <div className="app">
      <Header />

      <main className="app-main">
        <div className="app-layout">
          {/* Left Panel - Credentials & Options */}
          <div className="left-panel">
            <LoginForm
              credentials={credentials}
              setCredentials={setCredentials}
              tenantName={tenantName}
              setTenantName={setTenantName}
              appNameFilter={appNameFilter}
              setAppNameFilter={setAppNameFilter}
            />
            <ExportPanel
              onExport={handleExport}
              onPreview={handlePreview}
              loading={loading}
              progress={progress}
              progressSteps={progressSteps}
              status={status}
              selectedCount={selectedFields.length}
              totalCount={fields.length}
            />
          </div>

          {/* Right Panel - Field Selector */}
          <div className="right-panel">
            <FieldSelector
              categories={categories}
              selectedFields={selectedFields}
              onToggleField={handleToggleField}
              onToggleCategory={handleToggleCategory}
              onSelectAll={handleSelectAll}
              onDeselectAll={handleDeselectAll}
            />
          </div>
        </div>
      </main>

      <footer className="app-footer">
        <p>CWAAP Config Mapper &copy; Radware {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
}

export default App;
