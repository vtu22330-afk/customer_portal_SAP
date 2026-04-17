# Customer Portal

This is an Angular-based customer portal application that provides a modern and user-friendly interface for customer interactions.

## Project Structure

```
customerportal/
├── src/                      # Source files
│   ├── app/                  # Application code
│   │   ├── components/       # Angular components
│   │   ├── services/        # Angular services
│   │   ├── models/          # TypeScript interfaces and models
│   │   ├── guards/          # Route guards
│   │   ├── app.component.*  # Root component files
│   │   ├── app-routing.module.ts  # Routing configuration
│   │   ├── app.routes.ts    # Route definitions
│   │   ├── app.config.ts    # Application configuration
│   │   └── material.module.ts # Angular Material module
│   ├── environments/        # Environment configurations
│   ├── index.html          # Main HTML file
│   ├── main.ts             # Application entry point
│   └── styles.scss         # Global styles
├── public/                 # Public assets
├── .angular/              # Angular build files
├── .vscode/              # VS Code configuration
├── node_modules/         # Dependencies
├── angular.json          # Angular workspace configuration
├── package.json          # Project dependencies and scripts
├── tsconfig.json         # TypeScript configuration
└── .gitignore           # Git ignore rules
```

## Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher)
- Angular CLI (v16 or higher)

## Getting Started

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   ng serve
   ```
4. Navigate to `http://localhost:4200/` in your browser

## Development

- The application is built using Angular framework
- Uses Angular Material for UI components
- Follows Angular best practices and coding standards
- Implements lazy loading for better performance

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

## Testing

Run `ng test` to execute the unit tests via Karma.

## Additional Information

- The project uses SCSS for styling
- Implements Angular routing for navigation
- Uses TypeScript for type safety
- Follows modular architecture pattern

## Features

- Customer Authentication
- Sales Dashboard
  - Inquiry Management
  - Sales Order Tracking
  - Delivery Status
- Customer Profile
  - Personal Information
  - Contact Details
- Financial Information
  - Invoice Details
  - Payment History
  - Credit/Debit Memos

## Technology Stack

- Angular 17+
- Angular Material
- NgRx for State Management
- SAP RFC Integration
- TypeScript
- SCSS

## Prerequisites

- Node.js (v18 or higher)
- npm (v9 or higher)
- Angular CLI (v17 or higher)
- Access to SAP RFC Web Services

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd customerportal
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure SAP RFC endpoint:
   - Open `src/app/services/auth.service.ts`
   - Update the `API_URL` constant with your SAP RFC endpoint

4. Start the development server:
   ```bash
   ng serve
   ```

5. Navigate to `http://localhost:4200` in your browser

## Project Structure

```
src/
├── app/
│   ├── components/
│   │   ├── auth/
│   │   │   └── login/
│   │   ├── dashboard/
│   │   ├── profile/
│   │   ├── financial/
│   │   └── layout/
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── customer.service.ts
│   │   └── sap-rfc.service.ts
│   ├── material.module.ts
│   ├── app.component.ts
│   ├── app.config.ts
│   └── app.routes.ts
├── assets/
└── environments/
```

## Development

### Adding New Features

1. Create new components using Angular CLI:
   ```bash
   ng generate component components/feature-name
   ```

2. Add new services:
   ```bash
   ng generate service services/service-name
   ```

3. Update routing in `app.routes.ts`

### SAP Integration

The application integrates with SAP using RFC Web Services. The following function modules are used:

- Z_GET_CUSTOMER_DATA
- Z_GET_SALES_DATA
- Z_GET_FINANCIAL_DATA

## Building for Production

```bash
ng build --configuration production
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.
