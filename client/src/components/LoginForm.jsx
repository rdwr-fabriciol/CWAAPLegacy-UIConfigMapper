import React, { useState } from 'react';
import './LoginForm.css';

function LoginForm({ credentials, setCredentials, tenantName, setTenantName, appNameFilter, setAppNameFilter }) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="card login-card">
      <div className="card-header">
        <span className="icon">🔐</span>
        <h2>Authentication</h2>
      </div>
      <div className="card-body">
        <div className="form-group">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            type="text"
            className="form-input"
            placeholder="Enter your Cloud WAF username"
            value={credentials.username}
            onChange={(e) => setCredentials(prev => ({ ...prev, username: e.target.value }))}
            autoComplete="username"
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <div className="password-wrapper">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              className="form-input"
              placeholder="Enter your password"
              value={credentials.password}
              onChange={(e) => setCredentials(prev => ({ ...prev, password: e.target.value }))}
              autoComplete="current-password"
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? '🙈' : '👁️'}
            </button>
          </div>
        </div>

        <div className="form-divider"></div>

        <div className="form-group">
          <label htmlFor="tenant">Tenant Name</label>
          <input
            id="tenant"
            type="text"
            className="form-input"
            placeholder="ALL (or specific tenant name)"
            value={tenantName}
            onChange={(e) => setTenantName(e.target.value || 'ALL')}
          />
          <span className="form-hint">Leave as "ALL" to retrieve all tenants</span>
        </div>

        <div className="form-group">
          <label htmlFor="appFilter">Application Filter</label>
          <input
            id="appFilter"
            type="text"
            className="form-input"
            placeholder="ALL (or specific app name)"
            value={appNameFilter}
            onChange={(e) => setAppNameFilter(e.target.value || 'ALL')}
          />
          <span className="form-hint">Leave as "ALL" to retrieve all applications</span>
        </div>
      </div>
    </div>
  );
}

export default LoginForm;
