
# CPAN359 - Delivery and Order Logistics Management System

## Team LogiTechXY

## Project Overview

LogiTechXY is a delivery and order logistics management system developed
as part of the CPAN359 course at Humber Polytechnic.

The system provides a centralized platform designed for managing users,
customers, locations, equipment, delivery orders and dispatch operations.

The current implementation includes database models, demonstration data,
authentication, password recovery, administrator account approval and a
common role-based frontend dashboard.

Operational modules are reserved for further team development
and integration.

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
until approved by an administrator.

The dashboard retrieves the authenticated user's current identity,
role and active account status through the protected session endpoint.

Protected API endpoints enforce authentication and authorization
independently of frontend navigation visibility.

## User Roles

| Role | Description |
| --- | --- |
| Administrator | Manages and approves user accounts |
| Dispatcher | Intended to manage orders and dispatch operations |
| Driver | Intended to access assigned delivery operations |

Dispatcher and driver operational permissions will be integrated
with the corresponding application modules.

## Frontend Features

The application provides the following frontend pages:

| Page | Purpose |
| --- | --- |
| index.html | User login |
| register.html | New user registration |
| forgot-password.html | Password recovery request |
| reset-password.html | Token verification and password reset |
| dashboard.html | Common role-based dashboard |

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
- Administrator user management table
- Administrator account approval with confirmation
- Automatic refresh after account approval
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

These permissions describe the current frontend navigation.

Administrator user management is connected to the backend.

Customers, Locations, Equipment, Orders, Dispatch and Reports
currently contain integration placeholders.

Driver order access is intended to be limited to assigned orders
when the operational backend is implemented.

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
| GET | /api/health | Public |

Protected endpoints require a valid JWT in the request header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

The session endpoint verifies the JWT and retrieves the current
user information from MongoDB.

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

Operational module navigation is implemented, but operational
functionality and corresponding backend authorization remain
pending team integration.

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

The openOperationalModule function in dashboard.js currently
displays the operational module placeholders.

Team members can integrate their assigned functionality using
the existing navigation and dashboard structure.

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
| Common frontend dashboard | Implemented and tested |
| Role-based navigation | Implemented and tested |
| Backend session verification | Implemented and tested |
| Operational modules | Pending team integration |
| Integrated system testing | Pending |
| Final demonstration video | Pending |
| Final project documentation | Pending |

## Academic Information

Course: CPAN359

Institution: Humber Polytechnic

Project: Delivery and Order Logistics Management System

Team: LogiTechXY

Academic Year: 2026
