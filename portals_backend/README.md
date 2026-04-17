# Customer Portal Backend

This is the backend server for the Customer Portal application. It handles authentication and SAP integration.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file in the root directory with the following variables:
```
PORT=3000
SAP_SERVICE_URL=your_sap_service_url
```

3. Start the development server:
```bash
npm run dev
```

## API Endpoints

### Authentication
- POST `/auth` - Authenticate user with SAP
  - Request body: `{ "I_CUSTOMER_ID": "string", "I_PASSWORD": "string" }`
  - Response: `{ "success": boolean, "message": string, "user": { "customerId": string, "customerName": string } }`

## Development

The server runs on port 3000 by default. Make sure this port is available or update it in the `.env` file.

## Integration with Frontend

The frontend application is configured to connect to this backend at `http://localhost:3000`. No additional configuration is needed in the frontend application. 