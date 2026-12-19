
# CPAN359 - Delivery and Order Logistics Management System

## Team LogiTechXY

## Project Overview

LogiTechXY is a delivery and order logistics management system developed
as part of the CPAN359 course at Humber Polytechnic.

The system provides a centralized platform designed for managing users,
customers, locations, equipment, delivery orders and dispatch operations.

The current implementation includes database models, demonstration data,
authentication, password recovery, administrator account approval, a
common role-based frontend dashboard and the operational modules for
customers, locations, equipment, orders, dispatch, driver status
updates and reports.

## Technology Stack

- Frontend: HTML, CSS and JavaScript
- Backend: Node.js and Express.js
- Database: MongoDB and Mongoose
- Authentication: JSON Web Token (JWT)
- Password Security: bcryptjs
- Version Control: Git and GitHub

## Local Installation and Setup

### Prerequisites

- Node.js and npm
- MongoDB installed and running locally
- Git
- Visual Studio Code (recommended)

### Installation

Clone the repository:

```bash
git clone https://github.com/Davinderkehal/CPAN359-LogiTechXY.git
cd CPAN359-LogiTechXY
npm install
```

Create a local `.env` file using `.env.example` as a template.

```powershell
Copy-Item .env.example .env
```

Configure the following environment variables:

```env
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/logitechxy
DEMO_PASSWORD=your_demo_password
JWT_SECRET=replace_with_your_secret
JWT_EXPIRES_IN=1d
NODE_ENV=development
DEMO_RESET_ENABLED=false
```

Replace the demo password with a password of at least eight characters.
Replace the JWT secret placeholder with a strong, randomly generated secret.

Never commit the actual `.env` file to GitHub.

### Database Initialization

Populate the local MongoDB database with demonstration records:

```bash
node scripts/seed.js
```

Verify database records and relationships:

```bash
node scripts/verifyData.js
```

### Start the Application

```bash
npm run dev
```

Open the application in a web browser:

http://localhost:3000

API health verification:

http://localhost:3000/api/health

## Database Models

| Model | Purpose |
| --- | --- |
| User | User accounts, roles and authentication |
| Customer | Customer and company information |
| Location | Pickup and delivery locations |
| Equipment | Vehicles and transportation equipment |
| Order | Delivery orders and dispatch assignments |

## Initial Demonstration Data

| Record Type | Initial Quantity |
| --- | ---: |
| Administrators | 1 |
| Dispatchers | 2 |
| Drivers | 5 |
| Customers | 5 |
| Locations | 10 |
| Equipment | 10 |
| Orders | 10 |
| Total | 43 |

Additional records may be created during development and testing.

The initial demonstration accounts include:

| Role | Email |
| --- | --- |
| Administrator | admin@logitechxy.example |
| Dispatcher | dispatcher1@logitechxy.example |
| Dispatcher | dispatcher2@logitechxy.example |
| Driver | driver1@logitechxy.example |
| Driver | driver2@logitechxy.example |
| Driver | driver3@logitechxy.example |
| Driver | driver4@logitechxy.example |
| Driver | driver5@logitechxy.example |

Initial account passwords are configured through DEMO_PASSWORD
before database seeding.

Passwords changed during testing may differ from the original
demonstration password.

## Authentication and Security

The authentication module supports:

- New user registration
- Duplicate email prevention
- Administrator account approval
- Administrator account creation, role changes and deactivation
- Immediate loss of access when an account is deactivated
- Secure password hashing
- JWT-based authentication
- Role-based authorization
- Inactive account login restrictions
- Automatic account locking after three failed login attempts
- Account locking for 15 minutes
- Password reset token generation
- Password confirmation validation
- Single-use password reset tokens
- Account recovery and unlocking after password reset
- Backend session verification when the dashboard loads
- Browser session clearing during logout

Newly registered users receive the driver role and remain inactive
until approved by an administrator. Administrators can also create
active accounts directly with any role.

The dashboard retrieves the authenticated user's current identity,
role and active account status through the protected session endpoint.

Protected API endpoints enforce authentication and authorization
independently of frontend navigation visibility.

## User Roles

| Role | Description |
| --- | --- |
| Administrator | Manages user accounts and all operational modules |
| Dispatcher | Manages customers, locations, equipment, orders, dispatch and reports |
| Driver | Views assigned deliveries and updates their delivery status |

Operational permissions are enforced by the backend API.

## Frontend Features

The application provides the following frontend pages:

| Page | Purpose |
| --- | --- |
| index.html | User login |
| register.html | New user registration |
| forgot-password.html | Password recovery request |
| reset-password.html | Token verification and password reset |
| dashboard.html | Common role-based dashboard and operational modules |

Frontend functionality includes:

- Responsive application layout
- Login and registration forms
- Show and hide password controls
- Form validation and feedback messages
- Failed login attempt notifications
- Simulated email inbox for local password recovery demonstrations
- Automatic dashboard redirection after successful login
- Backend session verification
- Role-based navigation
- Live registered user and pending approval counts
- Administrator user management table with search and filters
- Administrator account creation, editing and deactivation
- Administrator account approval with confirmation
- Automatic refresh after account approval
- Live order and equipment counts on the dashboard
- Dashboard counts that open the matching list
- Order creation, editing, search and status filtering
- Dispatch assignment, reassignment and cancellation
- Driver delivery status updates with confirmation
- Order status history with the user, date and time of each change
- Customer, location and equipment management with search and filters
- Operational reports with date filtering and printing
- Logout functionality

## Role-Based Navigation

| Module | Administrator | Dispatcher | Driver |
| --- | --- | --- | --- |
| Dashboard | Yes | Yes | Yes |
| User Management | Yes | No | No |
| Customers | Yes | Yes | No |
| Locations | Yes | Yes | No |
| Equipment | Yes | Yes | No |
| Orders | Yes | Yes | Yes |
| Dispatch | Yes | Yes | No |
| Reports | Yes | Yes | No |
| Logout | Yes | Yes | Yes |

These permissions are enforced by both the frontend navigation
and the backend API.

All navigation modules are connected to the backend.

Drivers can only view and update orders that are assigned to them.

## Authentication API Endpoints

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| POST | /api/auth/forgot-password | Public |
| POST | /api/auth/reset-password | Public |
| GET | /api/auth/me | Authenticated user |
| GET | /api/users | Administrator |
| PATCH | /api/users/:id/approve | Administrator |
| POST | /api/users | Administrator |
| PUT | /api/users/:id | Administrator |
| PATCH | /api/users/:id/active | Administrator |
| GET | /api/health | Public |

Protected endpoints require a valid JWT in the request header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

The session endpoint verifies the JWT and retrieves the current
user information from MongoDB.

## Operational Modules

### User Management

- Administrators create accounts with a role and a temporary password.
- Names, email addresses and roles can be edited.
- Accounts can be deactivated and reactivated. A deactivated user
  cannot sign in, and any open session stops working immediately.
- Drivers with active orders cannot be deactivated or moved to
  another role until their orders are reassigned or completed.
- Administrators cannot deactivate their own account or change
  their own role.
- New registrations still wait for administrator approval.

### Orders

- Administrators and dispatchers create, edit, view and search
  delivery orders.
- Order numbers are generated automatically (ORD-0001, ORD-0002
  and so on).
- Pickup and delivery choices are filtered by the selected customer
  and location type.
- Delivered and cancelled orders are closed and cannot be edited.

### Dispatch

- Pending orders are assigned a driver, a vehicle and an optional
  trailer.
- Orders can be reassigned until the driver marks them as picked up.
  The order moves from the previous driver's list to the new driver's
  list, and the change is recorded in the status history.
- Equipment that is in maintenance or already on another active
  order cannot be selected.
- Pending and assigned orders can be cancelled.

### Driver Status Updates

Drivers see only their assigned orders and move each order forward
one step at a time:

Assigned > Picked Up > In Transit > Delivered

Equipment is released automatically when an order is delivered
or cancelled.

### Order Status Flow

| Status | Meaning |
| --- | --- |
| Pending | Created and waiting for a driver |
| Assigned | Driver and equipment assigned |
| Picked Up | Shipment collected by the driver |
| In Transit | Shipment on the way to the delivery location |
| Delivered | Delivery completed and order closed |
| Cancelled | Order cancelled before pickup and closed |

### Order Status History

- Administrators and dispatchers open the history of an order from
  the Orders page.
- Each entry shows the status, what changed, who made the change
  and the date and time.
- Creation, assignment, reassignment, equipment changes, driver
  updates and cancellation are recorded automatically.
- Orders created before this feature was added only show changes
  made afterwards.

### Customers and Locations

- Customer and location records can be added, edited, searched
  and deactivated.
- Locations can belong to one customer or be shared by all customers,
  and are marked as pickup only, delivery only or both.
- Email addresses, phone numbers, provinces and postal codes are
  validated, and postal codes are saved in the A1A 1A1 format.
- Records are deactivated instead of deleted so existing order
  history stays intact.
- Customers and locations used by open orders cannot be deactivated.
- A location used by an open order cannot change its customer or
  change to a type that conflicts with that order.
- Inactive customers and locations are hidden from the order form.

### Equipment

- Trucks, trailers and vans can be added, edited, searched
  and deactivated.
- Equipment numbers must be unique.
- Equipment can be sent to maintenance or marked available.
  The Assigned status is set automatically through dispatch.
- Equipment on an active order cannot be sent to maintenance,
  deactivated or changed to another type.

### Reports

- Totals for orders, deliveries, completion rate and late orders
- Orders by status
- Driver performance
- Customer activity
- Equipment usage by type and status
- Late orders that are past their delivery time and not delivered
- Optional date range filter based on pickup date
- Printing through the browser

### Dashboard Counts

The dashboard displays live counts of open, active and completed
orders and available equipment. Drivers see counts for their own
deliveries only.

Selecting a count opens the matching list. For example, Active Orders
opens the Orders page filtered to assigned, picked up and in transit
orders.

## Operational API Endpoints

All operational endpoints require a valid JWT.

### Orders and Dispatch

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | /api/orders | Administrator, Dispatcher, Driver (assigned orders) |
| GET | /api/orders/stats | Administrator, Dispatcher, Driver (assigned orders) |
| GET | /api/orders/options | Administrator, Dispatcher |
| GET | /api/orders/:id | Administrator, Dispatcher, Driver (assigned orders) |
| POST | /api/orders | Administrator, Dispatcher |
| PUT | /api/orders/:id | Administrator, Dispatcher |
| PATCH | /api/orders/:id/assign | Administrator, Dispatcher |
| PATCH | /api/orders/:id/status | Administrator, Dispatcher, Driver (assigned orders) |
| GET | /api/orders/:id/history | Administrator, Dispatcher |

The order list accepts `search` and `status` query parameters.
The status value `Active` returns assigned, picked up and in
transit orders.

### Customers, Locations and Equipment

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | /api/customers | Administrator, Dispatcher |
| POST | /api/customers | Administrator, Dispatcher |
| PUT | /api/customers/:id | Administrator, Dispatcher |
| PATCH | /api/customers/:id/active | Administrator, Dispatcher |
| GET | /api/locations | Administrator, Dispatcher |
| POST | /api/locations | Administrator, Dispatcher |
| PUT | /api/locations/:id | Administrator, Dispatcher |
| PATCH | /api/locations/:id/active | Administrator, Dispatcher |
| GET | /api/equipment | Administrator, Dispatcher |
| POST | /api/equipment | Administrator, Dispatcher |
| PUT | /api/equipment/:id | Administrator, Dispatcher |
| PATCH | /api/equipment/:id/status | Administrator, Dispatcher |
| PATCH | /api/equipment/:id/active | Administrator, Dispatcher |

All three lists accept a `search` query parameter.

- Customers accept `status` (`active`, `inactive` or `all`).
- Locations accept `status`, `customer` and `type`.
- Equipment accepts `type`, `status` and `active`.

### Reports

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | /api/reports/summary | Administrator, Dispatcher |

The optional `from` and `to` query parameters filter orders
by pickup date.

## Password Recovery Demonstration

Password recovery uses a randomly generated reset token that expires
after 10 minutes. Only the hashed token is stored in the database.

For local academic demonstrations, simulated email delivery can be
enabled temporarily using:

```env
NODE_ENV=development
DEMO_RESET_ENABLED=true
```

Restart the application after changing the environment settings.

The simulated email inbox is restricted to local requests and the
demonstration driver account:

driver5@logitechxy.example

### Demonstration Procedure

1. Open the application login page.
2. Select Forgot Password.
3. Enter the demonstration driver's email address.
4. Request a password reset.
5. Retrieve the token from the simulated email inbox.
6. Copy the verification token.
7. Continue to the Reset Password page.
8. Enter the verification token and a new password.
9. Confirm the new password.
10. Submit the password reset request.
11. Return to the login page.
12. Sign in using the updated password.

The simulated inbox allows the password recovery workflow to be
demonstrated through the frontend without retrieving a token
from the server terminal.

No actual email is sent. This demonstration does not verify
ownership of an email account.

After completing the demonstration, disable simulated email delivery:

```env
DEMO_RESET_ENABLED=false
```

Restart the application again to apply the change.

Demo mode must remain disabled outside controlled local demonstrations.
Do not expose the demo-enabled server to other users or networks.

Reset tokens, JWTs and sensitive configuration values must not be
included in screenshots, documentation or GitHub commits.

## Authentication Testing

The following backend scenarios were successfully tested:

- Administrator login
- New user registration
- Duplicate registration rejection
- Inactive user login rejection
- Administrator account approval
- Approved driver login
- Unauthorized administrator API access rejection
- Account locking after three failed login attempts
- Login rejection while the account is locked
- Password reset token generation
- Successful password reset
- Old password rejection
- Reset token reuse rejection
- Password confirmation mismatch rejection
- Successful login with the new password
- MongoDB verification of cleared account recovery fields
- Session endpoint rejection without a JWT
- Session endpoint acceptance with a valid JWT
- Session endpoint rejection with an invalid JWT

## Frontend Testing

The following frontend scenarios were successfully demonstrated:

- Login page rendering
- New user registration
- Password recovery request
- Simulated email inbox display
- Password reset through the frontend
- Successful login after password reset
- Automatic dashboard redirection
- Administrator dashboard display
- Live registered user count
- Live pending approval count
- Registered user table display
- Administrator account approval confirmation
- Successful account approval notification
- Updated account status after approval
- Newly approved driver login
- Driver-specific navigation
- Dispatcher-specific navigation
- Administrator and driver dashboard access after
  backend session verification was integrated

During frontend testing, the database contained 10 registered
users. The pending approval count changed from one to zero
after administrator approval.

These counts represent the local testing database and may differ
in other team members' environments.

JavaScript syntax validation was completed successfully for the
authentication controller, authentication routes and all five
frontend JavaScript files.

## Operational Module Testing

Automated API checks were run against a separate copy of the
demonstration database so the main demonstration data was not
changed. All 261 checks passed, covering:

- Authentication and role restrictions on every operational endpoint
- Driver access limited to assigned orders
- Order creation, editing, search and status filtering
- Field validation and error messages
- Driver assignment, reassignment and equipment conflicts
- Status history entries, order and access restrictions
- Dashboard counts matching the lists they open for each role
- User account creation, editing, role changes, deactivation
  and reactivation
- Step-by-step driver status updates
- Protection of delivered and cancelled orders
- Equipment release after delivery and cancellation
- Customer, location and equipment creation, editing, search
  and filters
- Duplicate customer name and equipment number rejection
- Deactivation rules for records used by open orders
- Inactive records hidden from the order form and dispatch
- Equipment in maintenance blocked from dispatch
- Report totals, date filtering and late order detection
- Existing user management and health endpoints

The following scenarios were also tested in the browser:

- Dispatcher adding a customer and a location, then selecting
  them on the order form
- Dispatcher creating, editing and searching orders
- Dispatcher assigning a driver, vehicle and trailer
- Driver viewing assigned deliveries and updating the status
- Administrator creating, filtering and deactivating user accounts
- Reassigning an order and viewing the change in its history
- Opening order lists from the dashboard counts
- Dispatcher adding equipment and sending equipment to maintenance
- Report generation with and without a date range
- Administrator access to every navigation module, including
  User Management
- Driver navigation limited to Dashboard and Orders, with other
  modules denied

## Current Limitations

This application is developed for academic demonstration purposes.

Actual email delivery, email ownership verification, password reset
rate limiting and existing JWT session revocation are not currently
implemented.

Logout clears the browser session but does not revoke an already
issued JWT before its expiration.

Session verification occurs when the dashboard loads.

Reset token expiration is implemented but has not been independently
tested.

Additional regression testing is required for logout, direct dashboard
access after logout and disabled password recovery demo mode.

The simulated email inbox is not a production password recovery service.

Late orders are based on the planned delivery date and time and
only include orders that have not been delivered.

Reports are generated on request and can be printed through the
browser, but are not exported to files.

The application requires further security testing and configuration
before production deployment.

## Team Collaboration

Team members should develop their assigned modules in separate
Git feature branches and submit pull requests for integration.

The existing database models, authentication middleware and
common dashboard provide a shared foundation for subsequent
application modules.

### Frontend Integration Guidance

The common dashboard is located in:

- public/dashboard.html
- public/css/dashboard.css
- public/js/dashboard.js

Operational navigation is defined in dashboard.html.

The MODULE_SECTIONS object in dashboard.js connects each
navigation item to its page section and loading function.

Operational frontend scripts are located in:

- public/js/orders.js (orders, dispatch and shared request helpers)
- public/js/records.js (shared form and table helpers)
- public/js/customers.js
- public/js/locations.js
- public/js/equipment.js
- public/js/reports.js
- public/js/users.js
- public/js/history.js

Operational styles are located in public/css/orders.css and
public/css/records.css.

Backend logic is located in the controllers and routes folders,
with shared validation helpers in utils/validation.js.

New protected API routes should reuse the existing protect and
authorize middleware where appropriate.

Frontend navigation restrictions must not replace backend
authorization checks.

Team members should preserve existing authentication and
administrator approval functionality during integration.

## Project Status

| Component | Status |
| --- | --- |
| Backend foundation | Completed |
| Database models | Completed |
| Initial demonstration data | Completed |
| Authentication | Implemented and tested |
| Account locking | Implemented and tested |
| Password recovery | Implemented and demonstrated |
| Administrator account approval | Implemented and tested |
| User account management | Implemented and tested |
| Common frontend dashboard | Implemented and tested |
| Role-based navigation | Implemented and tested |
| Backend session verification | Implemented and tested |
| Orders and dispatch | Implemented and tested |
| Driver status updates | Implemented and tested |
| Order status history | Implemented and tested |
| Dashboard order lists | Implemented and tested |
| Customers and locations | Implemented and tested |
| Equipment management | Implemented and tested |
| Reports | Implemented and tested |
| Initial functional testing | Completed |
| Integrated system testing | Pending |
| Final demonstration video | Pending |
| Final project documentation | Pending |

## Academic Information

Course: CPAN359

Institution: Humber Polytechnic

Project: Delivery and Order Logistics Management System

Team: LogiTechXY

Academic Year: 2026
