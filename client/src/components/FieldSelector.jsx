import React, { useState } from 'react';
import './FieldSelector.css';

const CATEGORY_ICONS = {
  'Basic Info': '📋',
  'Network': '🌐',
  'Security': '🛡️',
  'SSL/TLS': '🔒',
  'Settings': '⚙️',
  'Advanced': '🔧'
};

function FieldSelector({ categories, selectedFields, onToggleField, onToggleCategory, onSelectAll, onDeselectAll }) {
  const [expandedCategories, setExpandedCategories] = useState(
    Object.keys(categories).reduce((acc, cat) => ({ ...acc, [cat]: true }), {})
  );

  const [searchTerm, setSearchTerm] = useState('');

  const toggleExpand = (category) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const filteredCategories = {};
  for (const [category, fields] of Object.entries(categories)) {
    const filtered = fields.filter(f =>
      f.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.key.toLowerCase().includes(searchTerm.toLowerCase())
    );
    if (filtered.length > 0) {
      filteredCategories[category] = filtered;
    }
  }

  const totalFields = Object.values(categories).reduce((sum, fields) => sum + fields.length, 0);

  return (
    <div className="card field-selector-card">
      <div className="card-header">
        <span className="icon">📊</span>
        <h2>Select Export Fields</h2>
        <div className="field-counter">
          {selectedFields.length}/{totalFields}
        </div>
      </div>

      <div className="field-toolbar">
        <div className="field-search">
          <input
            type="text"
            className="form-input search-input"
            placeholder="Search fields..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button className="search-clear" onClick={() => setSearchTerm('')}>✕</button>
          )}
        </div>
        <div className="field-actions">
          <button className="btn btn-sm btn-secondary" onClick={onSelectAll}>
            Select All
          </button>
          <button className="btn btn-sm btn-secondary" onClick={onDeselectAll}>
            Deselect All
          </button>
        </div>
      </div>

      <div className="field-categories">
        {Object.entries(filteredCategories).map(([category, fields]) => {
          const categoryFieldKeys = fields.map(f => f.key);
          const selectedInCategory = categoryFieldKeys.filter(key => selectedFields.includes(key)).length;
          const allSelected = selectedInCategory === fields.length;
          const someSelected = selectedInCategory > 0 && !allSelected;
          const isExpanded = expandedCategories[category];

          return (
            <div key={category} className="field-category">
              <div className="category-header" onClick={() => toggleExpand(category)}>
                <div className="category-left">
                  <span className={`expand-icon ${isExpanded ? 'expanded' : ''}`}>▸</span>
                  <span className="category-icon">{CATEGORY_ICONS[category] || '📁'}</span>
                  <span className="category-name">{category}</span>
                  <span className="category-count">{selectedInCategory}/{fields.length}</span>
                </div>
                <div className="category-right">
                  <label className="checkbox-wrapper category-checkbox" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={el => { if (el) el.indeterminate = someSelected; }}
                      onChange={() => onToggleCategory(category)}
                    />
                    <span className="checkmark"></span>
                  </label>
                </div>
              </div>

              {isExpanded && (
                <div className="category-fields">
                  {fields.map(field => (
                    <label key={field.key} className="field-item">
                      <label className="checkbox-wrapper">
                        <input
                          type="checkbox"
                          checked={selectedFields.includes(field.key)}
                          onChange={() => onToggleField(field.key)}
                        />
                        <span className="checkmark"></span>
                      </label>
                      <span className="field-label">{field.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default FieldSelector;
