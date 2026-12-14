# YummuGreens - restaurant dashboards

Activity tracking application for a restaurant: revenue, sales, stock, margins and analytics, shown in dashboards.

The API reads data directly from the SQL Server database of the restaurant's management software (invoices, items, stock) and serves it to the React front end.

## Stack

| Part | Technologies |
|---|---|
| Frontend (`src/`) | React |
| API (`server.js`, `routes/`, `controllers/`) | Node.js, Express, SQL Server (`mssql`), JWT, bcryptjs, Helmet |

## Pages

Dashboard, Sales, Stock, Margins, Analytics.

## Run locally

```bash
npm install
node server.js   # API
npm start        # React front end
```

The connection file `config/database.js` is not in version control: create it with the SQL Server credentials before starting the API.
