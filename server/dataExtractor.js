// ============================================================================
// CWAAP Config Mapper - Data Extractor
// Extracts all available fields from Cloud WAF application JSON response
// ============================================================================

/**
 * All available fields organized by category.
 * Each field has a key (used internally), label (displayed to user), and category.
 */
const AVAILABLE_FIELDS = [
  // ── Basic Info ──
  { key: 'id', label: 'ID', category: 'Basic Info' },
  { key: 'name', label: 'Name', category: 'Basic Info' },
  { key: 'assetType', label: 'Asset Type', category: 'Basic Info' },
  { key: 'description', label: 'Description', category: 'Basic Info' },
  { key: 'deploymentStatus', label: 'Deployment Status', category: 'Basic Info' },
  { key: 'tenant', label: 'Tenant (Workflow)', category: 'Basic Info' },
  { key: 'creationDate', label: 'Creation Date', category: 'Basic Info' },
  { key: 'mainDomain', label: 'Main Domain', category: 'Basic Info' },

  // ── Network ──
  { key: 'operationMode', label: 'Operation Mode', category: 'Network' },
  { key: 'originServers', label: 'Origin Servers (FQDNS)', category: 'Network' },
  { key: 'serviceConfig', label: 'Service Configuration', category: 'Network' },
  { key: 'healthChecks', label: 'Health Checks', category: 'Network' },
  { key: 'ipRange', label: 'IP Range', category: 'Network' },
  { key: 'recordTypes', label: 'DNS Record Types', category: 'Network' },
  { key: 'popDetails', label: 'PoPs Details', category: 'Network' },

  // ── Security ──
  { key: 'ddosProtectionStatus', label: 'DDoS Protection Status', category: 'Security' },
  { key: 'antibotStatus', label: 'Antibot Status', category: 'Security' },
  { key: 'vulnerabilitiesStatus', label: 'Vulnerabilities Status', category: 'Security' },
  { key: 'vulnerabilitiesConfig', label: 'Vulnerabilities Configuration', category: 'Security' },
  { key: 'databaseStatus', label: 'Database Protection Status', category: 'Security' },
  { key: 'databaseConfig', label: 'Database Protection Configuration', category: 'Security' },
  { key: 'allowExtensionStatus', label: 'Allowed File Extension Status', category: 'Security' },
  { key: 'allowExtensionConfig', label: 'Allowed File Extension Configuration', category: 'Security' },
  { key: 'apiProtectionStatus', label: 'API Protection Status', category: 'Security' },
  { key: 'apiDiscoveryStatus', label: 'API Discovery Status', category: 'Security' },
  { key: 'geoBlocking', label: 'Geo Blocking', category: 'Security' },
  { key: 'accessControlList', label: 'Access Control List', category: 'Security' },
  { key: 'httpProtocolCompliance', label: 'HTTP Protocol Compliance Protection', category: 'Security' },
  { key: 'ipReputationProtection', label: 'IP Reputation Protection', category: 'Security' },
  { key: 'attackersFeed', label: 'Attackers Feed', category: 'Security' },
  { key: 'rateLimit', label: 'Rate Limit', category: 'Security' },

  // ── SSL/TLS ──
  { key: 'certificateDetails', label: 'Certificate Details', category: 'SSL/TLS' },
  { key: 'tlsSslVersions', label: 'TLS/SSL Versions', category: 'SSL/TLS' },
  { key: 'cipherSuite', label: 'Cipher Suite', category: 'SSL/TLS' },

  // ── Settings ──
  { key: 'hstsEnabled', label: 'HSTS Enabled', category: 'Settings' },
  { key: 'hstsAge', label: 'HSTS Age', category: 'Settings' },
  { key: 'http2Enabled', label: 'HTTP/2 Enabled', category: 'Settings' },
  { key: 'mux', label: 'MUX', category: 'Settings' },
  { key: 'compressionEnabled', label: 'Compression Enabled', category: 'Settings' },
  { key: 'redirect', label: 'Redirect', category: 'Settings' },
  { key: 'cdnEnabled', label: 'CDN Enabled', category: 'Settings' },
  { key: 'mtlsEnabled', label: 'mTLS Enabled', category: 'Settings' },
  { key: 'ssrfEnabled', label: 'SSRF Enabled', category: 'Settings' },
  { key: 'awBypassEnabled', label: 'AW Bypass Enabled', category: 'Settings' },
  { key: 'customDeployment', label: 'Custom Deployment', category: 'Settings' },
  { key: 'jsonParsing', label: 'JSON Parsing', category: 'Settings' },
  { key: 'bigFileConfig', label: 'Big File Configuration', category: 'Settings' },
  { key: 'accessLogsEnabled', label: 'Access Logs Enabled', category: 'Settings' },

  // ── Advanced ──
  { key: 'advancedRules', label: 'Advanced Rules', category: 'Advanced' },
  { key: 'tunableStreamParameters', label: 'Tunable Stream Parameters', category: 'Advanced' },
  { key: 'tunableHttpParameters', label: 'Tunable HTTP Parameters', category: 'Advanced' },
];

// ── Helper functions ──

function safe(obj, ...keys) {
  let current = obj;
  for (const key of keys) {
    if (current == null || typeof current !== 'object') return undefined;
    current = current[key];
  }
  return current;
}

function safeGet(obj, path, defaultValue = 'N/A') {
  const keys = path.split('.');
  let current = obj;
  for (const key of keys) {
    if (current == null || typeof current !== 'object') return defaultValue;
    current = current[key];
  }
  return current != null ? current : defaultValue;
}

function formatTimestamp(ts) {
  if (typeof ts === 'number') {
    return new Date(ts).toISOString().replace('T', ' ').substring(0, 19);
  }
  return 'N/A';
}

// ── Field extractors ──

const fieldExtractors = {
  id: (app) => app.id || 'N/A',

  name: (app) => app.name || 'N/A',

  assetType: (app) => app.applicationAssetType || 'N/A',

  description: (app) => safeGet(app, 'generalInfo.description'),

  deploymentStatus: (app) => app.deploymentStatus || 'N/A',

  tenant: (app) => {
    const workflowName = app.workflowName || 'N/A';
    return workflowName.split('.')[0];
  },

  creationDate: (app) => formatTimestamp(app.creationDate),

  mainDomain: (app) => safeGet(app, 'featuresData.wafFeatureData.mainDomain.mainDomain'),

  operationMode: (app) => {
    const opMode = safeGet(app, 'featuresData.wafFeatureData.operationMode', {});
    return typeof opMode === 'object' ? (opMode.mode || 'N/A') : opMode;
  },

  originServers: (app) => {
    const opMode = safe(app, 'featuresData', 'wafFeatureData', 'operationMode') || {};
    const mode = opMode.mode || 'N/A';

    if (mode === 'FAILOVER') {
      const primary = (opMode.failoverMode || {}).primaryAddress || {};
      const secondary = (opMode.failoverMode || {}).secondaryAddress || {};
      return `Primary - ${primary.addressType || 'N/A'}: ${primary.address || 'N/A'}\nSecondary - ${secondary.addressType || 'N/A'}: ${secondary.address || 'N/A'}`;
    } else if (mode === 'LOAD_BALANCE') {
      const servers = ((opMode.loadBalanceMode || {}).serverAddresses || []);
      if (servers.length > 0) {
        return servers.map(srv => `${srv.addressType}: ${srv.address}`).join('\n');
      }
    }
    return 'N/A';
  },

  serviceConfig: (app) => {
    const services = app.applicationServices || [];
    if (services.length === 0) return 'N/A';
    return services.map(svc =>
      `Front Port: ${svc.frontPort || 'N/A'}, Back Port: ${svc.backPort || 'N/A'}, Protocol: ${svc.type || 'N/A'}, Enabled: ${svc.enabled ?? 'N/A'}`
    ).join('\n');
  },

  healthChecks: (app) => {
    const hcData = app.healthChecks || [];
    if (hcData.length === 0) return 'N/A';
    return hcData.map(hc =>
      `ID: ${hc.id || 'N/A'}, Type: ${hc.type || 'N/A'}, Port: ${hc.port || 'N/A'}, Hostname: ${hc.hostname || 'N/A'}, URL: ${hc.url || 'N/A'}, Response_code: ${hc.responseCode || 'N/A'}`
    ).join('\n');
  },

  ipRange: (app) => {
    const range = safe(app, 'featuresData', 'wafFeatureData', 'ipRange');
    if (Array.isArray(range) && range.length > 0) return range.join(', ');
    return 'N/A';
  },

  recordTypes: (app) => {
    const records = safe(app, 'featuresData', 'wafFeatureData', 'dns', 'dnsRecords') || [];
    if (records.length === 0) return 'N/A';
    return records.map(rec => `${rec.type}: ${rec.value}`).join('\n');
  },

  popDetails: (app) => {
    const pops = app.alconPopConfigurationContexts || [];
    if (pops.length === 0) return 'N/A';
    return pops.map(pop =>
      Object.entries(pop).map(([key, value]) => `${key}: ${value}`).join('\n')
    ).join('\n\n');
  },

  ddosProtectionStatus: (app) =>
    safeGet(app, 'featuresData.wafFeatureData.protectionConfiguration.ddosProtection.protectionStatus'),

  antibotStatus: (app) =>
    safeGet(app, 'featuresData.wafFeatureData.protectionConfiguration.antibotProtection.protectionStatus'),

  vulnerabilitiesStatus: (app) =>
    safeGet(app, 'featuresData.wafFeatureData.protectionConfiguration.vulnerabilityProtection.protectionStatus'),

  vulnerabilitiesConfig: (app) => {
    const items = safe(app, 'featuresData', 'wafFeatureData', 'protectionConfiguration', 'vulnerabilityProtection', 'vulnerabilityList', 'vulnerabilityItems') || [];
    if (items.length === 0) return 'N/A';
    return items.map(item =>
      `RuleID: ${item.ruleId || 'N/A'}, Pattern: ${item.pattern || 'N/A'}, Details: ${item.details || 'N/A'}`
    ).join('\n');
  },

  databaseStatus: (app) =>
    safeGet(app, 'featuresData.wafFeatureData.protectionConfiguration.databaseProtection.protectionStatus'),

  databaseConfig: (app) => {
    const items = safe(app, 'featuresData', 'wafFeatureData', 'protectionConfiguration', 'databaseProtection', 'databaseProtectionList', 'databaseProtectionItems') || [];
    if (items.length === 0) return 'N/A';
    return items.map(item => {
      const ruleIds = (item.ruleIds || []).join(', ') || 'None';
      return `Page: ${item.page || 'N/A'}\nParameter: ${item.parameter || 'N/A'}\nRuleIDs: ${ruleIds}\nRegex: ${item.regex ?? 'N/A'}\nDiscardAllRules: ${item.discardAllRules ?? 'N/A'}`;
    }).join('\n---\n');
  },

  allowExtensionStatus: (app) =>
    safeGet(app, 'featuresData.wafFeatureData.protectionConfiguration.allowedFileExtensionProtection.protectionStatus'),

  allowExtensionConfig: (app) => {
    const items = safe(app, 'featuresData', 'wafFeatureData', 'protectionConfiguration', 'allowedFileExtensionProtection', 'allowList', 'allowListItems') || [];
    if (items.length === 0) return 'N/A';
    return items.map(item =>
      `URI: ${item.uri || 'N/A'}, Method: ${item.method || 'N/A'}, Acceptable: ${item.acceptable ?? 'N/A'}, Regex: ${item.regex ?? 'N/A'}`
    ).join('\n');
  },

  apiProtectionStatus: (app) => app.apiProtectionEnabled ?? 'N/A',

  apiDiscoveryStatus: (app) => app.apiDiscoveryEnabled ?? 'N/A',

  geoBlocking: (app) => {
    const geo = app.geoBlocking || {};
    const mode = geo.geoBlockingMode || 'N/A';
    const countries = (geo.countries || []);
    const excludedIps = (geo.excludedIps || []);
    const parts = [mode];
    if (countries.length > 0) parts.push('Countries: ' + countries.join(', '));
    if (excludedIps.length > 0) parts.push('Excluded IPs: ' + excludedIps.join(', '));
    return parts.join(' | ');
  },

  // ── NEW FIELDS ──

  accessControlList: (app) => {
    const acl = safe(app, 'featuresData', 'wafFeatureData', 'accessControlList') || {};
    const defaultOp = acl.defaultOperation || 'N/A';
    const items = acl.accessControlListItems || [];

    let result = `Default Operation: ${defaultOp}`;
    if (items.length > 0) {
      const itemDetails = items.map((item, idx) => {
        const parts = [`--- ACL Entry ${idx + 1} ---`];
        for (const [key, value] of Object.entries(item)) {
          if (typeof value === 'object' && value !== null) {
            parts.push(`${key}: ${JSON.stringify(value)}`);
          } else {
            parts.push(`${key}: ${value}`);
          }
        }
        return parts.join('\n');
      }).join('\n');
      result += '\n' + itemDetails;
    } else {
      result += '\nNo ACL items configured';
    }
    return result;
  },

  httpProtocolCompliance: (app) =>
    safeGet(app, 'featuresData.wafFeatureData.protectionConfiguration.httpProtocolComplianceProtection.protectionStatus'),

  ipReputationProtection: (app) =>
    safeGet(app, 'featuresData.wafFeatureData.protectionConfiguration.ipReputationProtection.protectionStatus'),

  attackersFeed: (app) => {
    const feed = app.attackersFeed || {};
    const mode = feed.attackersFeedMode || 'N/A';
    const excludedIps = feed.excludedIps || [];
    const enabled = app.attackersFeedEnabled ?? 'N/A';

    let result = `Enabled: ${enabled}\nMode: ${mode}`;
    if (excludedIps.length > 0) {
      result += `\nExcluded IPs: ${excludedIps.map(ip => typeof ip === 'object' ? (ip.ip || JSON.stringify(ip)) : ip).join(', ')}`;
    } else {
      result += '\nExcluded IPs: None';
    }
    return result;
  },

  rateLimit: (app) => {
    const rl = app.rateLimit || {};
    const mode = rl.rateLimitMode || 'N/A';
    const rules = rl.rateLimitRules || [];
    const excludes = rl.rateLimitExcludes || [];

    let result = `Mode: ${mode}`;

    if (rules.length > 0) {
      result += `\nRules (${rules.length}):`;
      rules.forEach((rule, idx) => {
        result += `\n  Rule ${idx + 1}: ${JSON.stringify(rule)}`;
      });
    } else {
      result += '\nRules: None';
    }

    if (excludes.length > 0) {
      result += `\nExcludes (${excludes.length}):`;
      excludes.forEach((excl, idx) => {
        result += `\n  Exclude ${idx + 1}: ${JSON.stringify(excl)}`;
      });
    } else {
      result += '\nExcludes: None';
    }

    return result;
  },

  // ── SSL/TLS ──

  certificateDetails: (app) => {
    const certData = app.certificate;

    if (!certData) {
      // Check certificate group
      const certGroup = app.certificateGroup || {};
      const sslCerts = certGroup.sslCertificates || [];
      if (sslCerts.length === 0) return 'N/A';

      const lines = [
        `Group ID: ${certGroup.groupId || 'N/A'}`,
        `Group Name: ${certGroup.groupName || 'N/A'}`,
        `Default Fingerprint: ${certGroup.defaultCertFingerprint || 'N/A'}`
      ];

      sslCerts.forEach((cert, idx) => {
        lines.push(`--- Certificate ${idx + 1} ---`);
        lines.push(`Fingerprint: ${cert.fingerprint || 'N/A'}`);
        lines.push(`Protected Domains: ${cert.protectedDomains || 'N/A'}`);
      });

      return lines.join('\n');
    }

    return [
      `Fingerprint: ${certData.fingerprint || 'N/A'}`,
      `ID: ${certData.id || 'N/A'}`,
      `Protected Domains: ${certData.protectedDomains || 'N/A'}`,
      `Issuer: ${certData.issuer || 'N/A'}`,
      `Certificate Chain: ${certData.certificateChain || 'N/A'}`,
      `Key Size: ${certData.keySize || 'N/A'}`,
      `Type: ${certData.certificateType || 'N/A'}`,
      `Kind: ${certData.certificateKind || 'N/A'}`,
      `CA: ${certData.caCertificate || 'N/A'}`,
      `Valid From: ${formatTimestamp(certData.validFrom)}`,
      `Valid To: ${formatTimestamp(certData.validTo)}`
    ].join('\n');
  },

  tlsSslVersions: (app) => {
    const protocols = safe(app, 'applicationSecuritySettings', 'securityProtocolSet') || {};
    const entries = Object.entries(protocols);
    if (entries.length === 0) return 'N/A';
    return entries.map(([key, value]) => `${key}: ${value}`).join('\n');
  },

  cipherSuite: (app) => {
    const suite = safe(app, 'applicationSecuritySettings', 'cipherSuite') || {};
    const name = suite.name || 'N/A';
    const ciphers = suite.ciphers || [];
    if (!Array.isArray(ciphers) || ciphers.length === 0) return `Name: ${name}\nCiphers: N/A`;
    return `Name: ${name}\n${ciphers.map(c => `Ciphers: ${c}`).join('\n')}`;
  },

  // ── Settings ──

  hstsEnabled: (app) => app.hstsEnabled ?? 'N/A',
  hstsAge: (app) => app.hstsAge ?? 'N/A',
  http2Enabled: (app) => app.http2Enabled ?? 'N/A',
  mux: (app) => app.mux ?? 'N/A',
  compressionEnabled: (app) => app.compressionEnabled ?? 'N/A',
  redirect: (app) => {
    const r = app.redirect;
    if (!r || typeof r !== 'object') return r ?? 'N/A';
    const port = r.targetPort ?? '';
    const code = r.responseCode ?? '';
    return `Port: ${port} | Response Code: ${code}`;
  },
  cdnEnabled: (app) => app.cdnEnabled ?? 'N/A',
  mtlsEnabled: (app) => app.mtlsEnabled ?? 'N/A',
  ssrfEnabled: (app) => app.ssrfEnabled ?? 'N/A',
  awBypassEnabled: (app) => app.awBypassEnabled ?? 'N/A',
  customDeployment: (app) => app.customDeployment ?? 'N/A',

  jsonParsing: (app) => {
    try {
      return safeGet(app, 'jsonParsing.jsonParsingMode');
    } catch {
      return 'N/A';
    }
  },

  bigFileConfig: (app) => {
    const config = app.bigFileConfiguration || {};
    const enabled = config.enabled;
    const size = config.fileSize;
    if (enabled == null && size == null) return 'N/A';
    return `Enabled: ${enabled ?? 'N/A'}, File Size: ${size ?? 'N/A'}`;
  },

  accessLogsEnabled: (app) => app.accessLogsEnabled ?? 'N/A',

  // ── Advanced ──

  advancedRules: (app) => {
    const rules = app.advancedRules || {};
    const ruleTypes = ['redirectRules', 'securityRules', 'deliveryRules', 'responseDeliveryRules'];
    const sections = [];

    for (const ruleType of ruleTypes) {
      const ruleList = rules[ruleType] || [];
      if (ruleList.length > 0) {
        const names = ruleList.map(r => r.name || 'Unnamed').join(', ');
        sections.push(`${ruleType}: ${names}`);
      } else {
        sections.push(`${ruleType}: No rules created`);
      }
    }

    return sections.join('\n');
  },

  tunableStreamParameters: (app) => {
    const streamParams = safe(app, 'tunableParameters', 'tunableStreamParameters') || {};
    if (Object.keys(streamParams).length === 0) return 'N/A';

    const lines = [];
    for (const [key, value] of Object.entries(streamParams)) {
      if (typeof value === 'object' && value !== null) {
        lines.push(`${key}:`);
        for (const [subKey, subValue] of Object.entries(value)) {
          lines.push(`  ${subKey}: ${subValue}`);
        }
      } else {
        lines.push(`${key}: ${value}`);
      }
    }
    return lines.join('\n');
  },

  tunableHttpParameters: (app) => {
    const httpParams = safe(app, 'tunableParameters', 'tunableHttpParameters') || {};
    if (Object.keys(httpParams).length === 0) return 'N/A';

    const clientHeader = httpParams.clientHeaderBufferSize || 'N/A';
    const largeHeader = httpParams.largeClientHeaderBuffer || {};
    const largeNumber = largeHeader.number ?? 'N/A';
    const largeSize = largeHeader.size || 'N/A';

    let result = `clientHeaderBufferSize: ${clientHeader}`;
    result += `\nlargeClientHeaderBuffer: number=${largeNumber}, size=${largeSize}`;

    // Include other tunableHttpParameters if present
    for (const [key, value] of Object.entries(httpParams)) {
      if (key === 'clientHeaderBufferSize' || key === 'largeClientHeaderBuffer') continue;
      if (typeof value === 'object' && value !== null) {
        result += `\n${key}: ${JSON.stringify(value)}`;
      } else {
        result += `\n${key}: ${value}`;
      }
    }

    return result;
  },
};

/**
 * Extract data for a single application based on selected fields
 */
function extractAppData(app, selectedFields) {
  const row = {};

  for (const fieldKey of selectedFields) {
    const extractor = fieldExtractors[fieldKey];
    if (extractor) {
      try {
        row[fieldKey] = extractor(app);
      } catch (err) {
        row[fieldKey] = 'Error extracting';
      }
    }
  }

  return row;
}

/**
 * Extract data for all applications
 */
function extractAllData(apps, selectedFields) {
  return apps.map(app => extractAppData(app, selectedFields));
}

/**
 * Convert extracted data to CSV string
 */
function convertToCSV(data, selectedFields) {
  if (data.length === 0) return '';

  // Build headers from selected fields with their labels
  const fieldMap = {};
  AVAILABLE_FIELDS.forEach(f => { fieldMap[f.key] = f.label; });

  const headers = selectedFields.map(key => fieldMap[key] || key);

  // Escape CSV value
  const escapeCSV = (val) => {
    if (val == null) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.map(escapeCSV).join(',')];

  for (const row of data) {
    const values = selectedFields.map(key => escapeCSV(row[key]));
    lines.push(values.join(','));
  }

  return lines.join('\r\n');
}

module.exports = {
  AVAILABLE_FIELDS,
  extractAppData,
  extractAllData,
  convertToCSV
};
