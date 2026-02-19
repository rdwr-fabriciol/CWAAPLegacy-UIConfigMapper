import React from 'react';
import './Header.css';

function Header() {
  return (
    <header className="header">
      <div className="header-content">
        <div className="header-brand">
          <div className="header-logo">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <rect width="32" height="32" rx="8" fill="#EE3124"/>
              <path d="M8 10h16v3H8zM8 15h12v3H8zM8 20h14v3H8z" fill="white"/>
            </svg>
          </div>
          <div className="header-titles">
            <h1 className="header-title">CWAAP Config Mapper</h1>
            <p className="header-subtitle">Cloud WAF Configuration Export Tool</p>
          </div>
        </div>
        <div className="header-badge">
          <span className="badge">Radware</span>
        </div>
      </div>
    </header>
  );
}

export default Header;
