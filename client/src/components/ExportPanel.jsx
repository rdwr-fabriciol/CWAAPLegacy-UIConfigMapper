import React from 'react';
import './ExportPanel.css';

const PHASE_LABELS = {
  1: 'Authentication',
  2: 'Fetching Data',
  3: 'Extracting Fields',
  4: 'Generating Output',
  5: 'Complete'
};

function ExportPanel({ onExport, onPreview, loading, progress, progressSteps, status, selectedCount, totalCount }) {
  // Calculate overall progress percentage
  const getProgressPercent = () => {
    if (!progressSteps || progressSteps.length === 0) return 0;
    const latestStep = progressSteps[progressSteps.length - 1];
    if (!latestStep) return 0;
    const completedPhases = progressSteps.filter(s => s.completed).length;
    const totalPhases = latestStep.totalPhases || 5;
    return Math.round((completedPhases / totalPhases) * 100);
  };

  return (
    <div className="card export-card">
      <div className="card-header">
        <span className="icon">📥</span>
        <h2>Export</h2>
      </div>
      <div className="card-body">
        <div className="export-summary">
          <div className="summary-item">
            <span className="summary-label">Selected Fields</span>
            <span className="summary-value">{selectedCount} / {totalCount}</span>
          </div>
        </div>

        <div className="export-buttons">
          <button
            className="btn btn-primary btn-full"
            onClick={onExport}
            disabled={loading || selectedCount === 0}
          >
            {loading ? (
              <>
                <span className="spinner"></span>
                Exporting...
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M2 12h12v2H2zM8 2v8M4 7l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Export to CSV
              </>
            )}
          </button>

          <button
            className="btn btn-secondary btn-full"
            onClick={onPreview}
            disabled={loading || selectedCount === 0}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="3" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M1 8s3-5 7-5 7 5 7 5-3 5-7 5-7-5-7-5z" stroke="currentColor" strokeWidth="1.5"/>
            </svg>
            Preview Data
          </button>
        </div>

        {loading && progressSteps && progressSteps.length > 0 && (
          <div className="progress-panel">
            <div className="progress-bar-container">
              <div className="progress-bar-fill" style={{ width: `${getProgressPercent()}%` }}></div>
            </div>
            <div className="progress-percent">{getProgressPercent()}%</div>

            <div className="progress-steps">
              {progressSteps.map((step, index) => (
                <div key={index} className={`progress-step ${step.completed ? 'completed' : 'active'}`}>
                  <div className="step-indicator">
                    {step.completed ? (
                      <span className="step-check">✓</span>
                    ) : (
                      <span className="step-spinner"></span>
                    )}
                  </div>
                  <div className="step-content">
                    <div className="step-label">{PHASE_LABELS[step.phase] || `Step ${step.phase}`}</div>
                    <div className="step-message">{step.message}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {progress && (!progressSteps || progressSteps.length === 0) && (
          <div className="progress-text">
            <span className="spinner"></span>
            {progress}
          </div>
        )}

        {status.message && (
          <div className={`status-message ${status.type}`}>
            <span className="status-icon">
              {status.type === 'success' ? '✅' : status.type === 'error' ? '❌' : 'ℹ️'}
            </span>
            <span>{status.message}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default ExportPanel;
