-- Create stock_history table
CREATE TABLE IF NOT EXISTS stock_history (
    symbol VARCHAR(30) NOT NULL,
    trade_date DATE NOT NULL,
    open_price NUMERIC(15,2),
    high_price NUMERIC(15,2),
    low_price NUMERIC(15,2),
    close_price NUMERIC(15,2),
    volume BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_stock_history
    PRIMARY KEY(symbol, trade_date)
);

-- Create stock_imports table
CREATE TABLE IF NOT EXISTS stock_imports (
    id BIGSERIAL PRIMARY KEY,
    symbol VARCHAR(30),
    imported_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    raw_json JSONB
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_stock_history_symbol ON stock_history(symbol);
CREATE INDEX IF NOT EXISTS idx_stock_imports_symbol ON stock_imports(symbol);
