# Stock Import Feature - Setup Guide

## Overview
This feature allows users to import stock historical data from Yahoo Finance JSON responses into PostgreSQL.

## Database Setup

### 1. Create Tables

Connect to your PostgreSQL database and run the SQL schema:

```bash
psql -U postgres -d SA -f src/db/schema.sql
```

Or manually run the queries in `src/db/schema.sql`:
- Creates `stock_history` table
- Creates `stock_imports` table for archiving raw JSON
- Creates indexes for faster lookups

## Backend Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Environment Configuration
The `.env` file is already configured with:
- `PORT=3000`
- `DB_HOST=localhost`
- `DB_PORT=5432`
- `DB_USER=postgres`
- `DB_PASSWORD=Chandu@777`
- `DB_NAME=SA`

### 3. Start the Server
```bash
npm start
```

Server will run on `http://localhost:3000`

## Frontend Setup

### 1. Install Dependencies
```bash
cd Frontend/SA
npm install
```

### 2. Start Angular App
```bash
ng serve
```

App will run on `http://localhost:4200`

## Using the Stock Import Feature

### 1. Get Yahoo Finance Data
Visit [Yahoo Finance](https://finance.yahoo.com) and get historical data for a stock symbol (e.g., RELIANCE.NS)

### 2. Get the JSON Response
Open Developer Tools → Network tab → Look for XHR requests to Yahoo API
Copy the full JSON response

### 3. Use the Import UI
1. Navigate to `http://localhost:4200/stock-import`
2. Enter the Stock Symbol (e.g., `RELIANCE.NS`)
3. Paste the Yahoo JSON response in the textarea
4. Click "Import"
5. View the results showing how many records were inserted vs updated

### Sample Yahoo JSON Format
```json
{
  "chart": {
    "result": [
      {
        "timestamp": [1711929600, 1712016000],
        "indicators": {
          "quote": [
            {
              "open": [2980, 3000],
              "high": [3010, 3050],
              "low": [2970, 2990],
              "close": [3005, 3040],
              "volume": [1234567, 1456789]
            }
          ]
        }
      }
    ]
  }
}
```

## API Endpoint

### POST `/api/stocks/import`

**Request Body:**
```json
{
  "symbol": "RELIANCE.NS",
  "rawJson": "{...full yahoo json...}"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "totalRecords": 100,
  "inserted": 50,
  "updated": 50
}
```

**Error Response (400/500):**
```json
{
  "success": false,
  "message": "Error description"
}
```

## What Gets Stored

### stock_history Table
- Stores parsed stock price data
- Automatically updates existing records (UPSERT)
- Tracks `updated_at` timestamp

### stock_imports Table
- Archives raw Yahoo JSON responses
- Useful for reprocessing or debugging
- Includes `imported_at` timestamp

## Features

✅ Parse Yahoo Finance JSON  
✅ UPSERT logic (insert new, update existing)  
✅ Archive raw JSON for audit trail  
✅ Error handling and validation  
✅ Clean Angular UI with loading states  

