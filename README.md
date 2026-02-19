# CWAAP Config Mapper - Web UI

A professional web-based tool for exporting Radware Cloud WAF (CWAAP) application configurations to CSV. Built with **React**, **Express.js**, and **Node.js**.

## Features

- **Web UI** with modern dark theme and Radware branding
- **Field Selection** – Choose exactly which configuration fields to include in your export
- **Categorized Fields** – Fields organized by: Basic Info, Network, Security, SSL/TLS, Settings, Advanced
- **Search & Filter** – Quickly find fields with the search bar
- **Select/Deselect All** – Bulk toggle fields by category or globally
- **Tenant & App Filtering** – Export all tenants/apps or filter to specific ones
- **CSV Download** – Direct browser download of the generated CSV
- **Data Preview** – Preview the first 5 rows before exporting

## Available Export Fields

### Basic Info
ID, Name, Asset Type, Description, Deployment Status, Tenant, Creation Date, Main Domain

### Network
Operation Mode, Origin Servers, Service Configuration, Health Checks, IP Range, DNS Record Types, PoPs Details

### Security
DDoS Protection Status, Antibot Status, Vulnerabilities (Status + Config), Database Protection (Status + Config), Allowed File Extensions (Status + Config), API Protection Status, API Discovery Status, Geo Blocking, **Access Control List**, **HTTP Protocol Compliance Protection**, **IP Reputation Protection**, **Attackers Feed**, **Rate Limit**

### SSL/TLS
Certificate Details, TLS/SSL Versions, Cipher Suite

### Settings
HSTS Enabled/Age, HTTP/2 Enabled, MUX, **Compression Enabled**, Redirect, CDN Enabled, mTLS Enabled, SSRF Enabled, AW Bypass Enabled, Custom Deployment, JSON Parsing, Big File Configuration, **Access Logs Enabled**

### Advanced
**Advanced Rules** (Redirect, Security, Delivery, Response Delivery), **Tunable Parameters**, **Tunable HTTP Parameters** (clientHeaderBufferSize, largeClientHeaderBuffer)

## Prerequisites

- **Node.js** >= 16.x
- **npm** >= 8.x

## Quick Start

### 1. Install dependencies

```bash
cd cwaap-config-mapper-web

# Install all dependencies (server + client)
npm run install-all
```

### 2. Start the application

```bash
# Start both server and client (development mode)
npm start
```

This will start:
- **Express server** on `http://localhost:5000`
- **React dev server** on `http://localhost:3000` (proxied to backend)

### 3. Open in browser

Navigate to `http://localhost:3000`

## Production Build

```bash
# Build the React client
npm run build

# Start only the Express server (serves the built React app)
npm run server
```

Then navigate to `http://localhost:5000`

## Project Structure

```
cwaap-config-mapper-web/
├── package.json              # Root package (manages both server + client)
├── server/
│   ├── index.js              # Express server entry point
│   ├── cwapi.js              # Radware Cloud WAF API client (Node.js port)
│   └── dataExtractor.js      # Data extraction logic + field definitions
├── client/
│   ├── package.json          # React app dependencies
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── index.js           # React entry point
│       ├── index.css          # Global styles
│       ├── App.js             # Main app component
│       ├── App.css            # App layout styles
│       ├── services/
│       │   └── api.js         # API service layer
│       └── components/
│           ├── Header.jsx     # App header with branding
│           ├── Header.css
│           ├── LoginForm.jsx  # Credentials + filters form
│           ├── LoginForm.css
│           ├── FieldSelector.jsx  # Field selection panel
│           ├── FieldSelector.css
│           ├── ExportPanel.jsx    # Export/preview controls
│           └── ExportPanel.css
└── README.md
```

## API Endpoints

| Method | Endpoint        | Description                          |
|--------|----------------|--------------------------------------|
| GET    | `/api/fields`  | Get all available fields + categories |
| POST   | `/api/export`  | Login, fetch, extract, return CSV    |
| POST   | `/api/preview` | Login, fetch, return JSON preview    |

## Environment Variables

| Variable              | Default                 | Description          |
|-----------------------|------------------------|----------------------|
| `PORT`                | `5000`                 | Express server port  |
| `REACT_APP_API_URL`   | `http://localhost:5000` | API base URL         |

## Credits

Based on the original Python CWAAP Config Mapper script by the Radware team.
