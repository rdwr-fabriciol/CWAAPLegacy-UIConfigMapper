// ============================================================================
// CWAAP Config Mapper - Radware Cloud WAF API Client (Node.js)
// Port of Python CWAPI.py to Node.js
// ============================================================================

const axios = require('axios');
const cheerio = require('cheerio');
const https = require('https');

class CloudWAFAPI {
  constructor(username, password) {
    this.username = username;
    this.password = password;
    this.tenantID = '';
    this.bearerToken = '';
    this.cookies = {};
  }

  /**
   * Authenticate via Okta and retrieve bearer token + tenant ID
   */
  async login() {
    // Step 1: Authenticate with Okta
    const authnResponse = await axios.post(
      'https://radware-public.okta.com/api/v1/authn',
      { username: this.username, password: this.password },
      { headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' } }
    );

    if (authnResponse.status !== 200) {
      throw new Error('Authentication failed. Check your credentials.');
    }

    const sessionToken = authnResponse.data.sessionToken;
    if (!sessionToken) {
      throw new Error('Authentication failed. No session token received. Verify credentials.');
    }

      const nonce = authnResponse.data._embedded?.user?.id || '';

      // Step 2: Get authorization with session token
      const params = new URLSearchParams({
        client_id: 'M1Bx6MXpRXqsv3M1JKa6',
        nonce: nonce,
        prompt: 'none',
        redirect_uri: 'https://portal.radwarecloud.com',
        response_mode: 'form_post',
        response_type: 'token',
        sessionToken: sessionToken,
        scope: 'api_scope',
        state: 'parallel_af0ifjsldkj'
      });

      const authorizeResponse = await axios.get(
        `https://radware-public.okta.com/oauth2/aus7ky2d5wXwflK5N1t7/v1/authorize?${params.toString()}`,
        {
          maxRedirects: 5,
          validateStatus: () => true,
          headers: { 'Accept': 'text/html' }
        }
      );

    if (authorizeResponse.status !== 200) {
      throw new Error('Not authorized. Please make sure you are using a Cloud WAF API account.');
    }

    // Step 3: Parse HTML form to extract bearer token
    const $ = cheerio.load(authorizeResponse.data);
    const accessToken = $('form#appForm input[name="access_token"]').val();

    if (!accessToken) {
      throw new Error('Failed to extract access token from authorization response.');
    }

    this.bearerToken = accessToken;

    // Step 4: Get tenant ID
    const summaryResponse = await axios.get(
      'https://portal.radwarecloud.com/v1/users/me/summary',
      { headers: { 'Authorization': `Bearer ${this.bearerToken}` } }
    );

    this.tenantID = summaryResponse.data.tenantEntityId;
    if (!this.tenantID) {
      throw new Error('Failed to retrieve tenant ID.');
    }

    return { tenantID: this.tenantID, token: this.bearerToken };
  }

  /**
   * Look up a tenant by name
   */
  async getTenantID(tenantName) {
    const payload = JSON.stringify({
      filter: { textFilter: tenantName }
    });

    const response = await axios.post(
      'https://portal.radwarecloud.com/v1/gms/accounts',
      payload,
      {
        headers: {
          'Authorization': `Bearer ${this.bearerToken}`,
          'requestEntityids': this.tenantID,
          'Cookie': `Authorization=${this.bearerToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return response.data;
  }

  /**
   * Get application list (first page)
   */
  async getAppList() {
    const response = await axios.get(
      'https://portal.radwarecloud.com/v1/gms/applications?size=200',
      {
        headers: {
          'Authorization': `Bearer ${this.bearerToken}`,
          'requestEntityids': this.tenantID,
          'Cookie': `Authorization=${this.bearerToken}`
        }
      }
    );

    return response.data;
  }

  /**
   * Get applications for MSSP (multi-tenant) with pagination
   */
  async getAppListPage(page = 0) {
    const response = await axios.get(
      `https://portal.radwarecloud.com/v1/gms/applications?size=200&page=${page}`,
      {
        headers: {
          'Authorization': `Bearer ${this.bearerToken}`,
          'requestEntityids': this.tenantID,
          'Cookie': `Authorization=${this.bearerToken}`
        }
      }
    );

    return response.data;
  }

  /**
   * Get applications for a specific tenant with pagination
   */
  async getAppListForTenant(page = 0, tenantId) {
    const response = await axios.get(
      `https://portal.radwarecloud.com/v1/gms/applications?size=200&page=${page}`,
      {
        headers: {
          'Authorization': `Bearer ${this.bearerToken}`,
          'requestEntityids': tenantId,
          'Cookie': `Authorization=${this.bearerToken}`
        }
      }
    );

    return response.data;
  }

  /**
   * Fetch ALL applications across all pages, optionally for a specific tenant
   * @param {string} tenantName
   * @param {string} appNameFilter
   * @param {function} onProgress - optional callback(message) for progress reporting
   */
  async fetchAllApplications(tenantName = 'ALL', appNameFilter = 'ALL', onProgress = null) {
    const report = (msg) => { if (onProgress) onProgress(msg); };

    let tenantId = this.tenantID;

    // If a specific tenant is requested, look it up
    if (tenantName !== 'ALL') {
      report(`Resolving tenant "${tenantName}"...`);
      const tenantData = await this.getTenantID(tenantName);
      const accounts = tenantData?.content || [];
      if (accounts.length > 0) {
        tenantId = accounts[0]?.entityId || tenantId;
      }
      report(`Tenant resolved.`);
    }

    // Get first page to determine total pages
    report('Fetching application list (page 1)...');
    let firstPage;
    if (tenantName === 'ALL') {
      firstPage = await this.getAppListPage(0);
    } else {
      firstPage = await this.getAppListForTenant(0, tenantId);
    }

    const totalPages = firstPage.totalPages || 1;
    const totalElements = firstPage.totalElements || 0;
    let allApps = [...(firstPage.content || [])];
    report(`Page 1/${totalPages} fetched (${allApps.length}/${totalElements} applications so far)`);

    // Fetch remaining pages
    for (let page = 1; page < totalPages; page++) {
      report(`Fetching page ${page + 1} of ${totalPages}...`);
      let pageData;
      if (tenantName === 'ALL') {
        pageData = await this.getAppListPage(page);
      } else {
        pageData = await this.getAppListForTenant(page, tenantId);
      }
      allApps = allApps.concat(pageData.content || []);
      report(`Page ${page + 1}/${totalPages} fetched (${allApps.length}/${totalElements} applications so far)`);
    }

    // Filter by app name if specified
    if (appNameFilter !== 'ALL') {
      allApps = allApps.filter(app => app.name === appNameFilter);
    }

    return {
      totalElements: allApps.length,
      totalPages: totalPages,
      content: allApps
    };
  }
}

module.exports = CloudWAFAPI;
