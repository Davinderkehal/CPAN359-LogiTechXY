
# CPAN359-LogiTechXY

CPAN359 - Delivery and Order Logistics Management System - Team LogiTechXY

## Project Overview

LogiTechXY is a delivery and order logistics management system developed
as part of the CPAN359 course at Humber Polytechnic.

The system provides a centralized platform for managing users,
customers, locations, equipment, delivery orders and dispatch operations.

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

The application runs at:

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

Newly registered users receive the driver role and remain inactive
until approved by an administrator.

## User Roles

| Role | Description |
| --- | --- |
| Administrator | Manages and approves user accounts |
| Dispatcher | Intended to manage orders and dispatch operations |
| Driver | Intended to access assigned delivery operations |

Dispatcher and driver operational permissions will be integrated
with the corresponding application modules.

## Authentication API Endpoints

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| POST | /api/auth/forgot-password | Public |
| POST | /api/auth/reset-password | Public |
| GET | /api/users | Administrator |
| PATCH | /api/users/:id/approve | Administrator |
| GET | /api/health | Public |

Protected endpoints require a valid JWT in the request header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

## Password Recovery Demonstration

Password recovery uses a randomly generated reset token that expires
after 10 minutes. Only the hashed token is stored in the database.

For local academic demonstrations, reset token logging can be enabled
temporarily using:

```env
NODE_ENV=development
DEMO_RESET_ENABLED=true
```

Restart the application after changing the environment settings.

The reset token is displayed in the local server terminal rather than
being delivered through an actual email service.

After completing the demonstration, disable token logging:

```env
DEMO_RESET_ENABLED=false
```

Restart the application again to apply the change.

Reset tokens must not be shared or included in screenshots,
documentation or GitHub commits.

## Authentication Testing

The following scenarios were successfully tested:

- Administrator login
- New user registration
- Duplicate registration rejection
- Inactive user login rejection
- Administrator account approval
- Approved driver login
- Unauthorized access rejection
- Account locking after three failed login attempts
- Login rejection while the account is locked
- Password reset token generation
- Successful password reset
- Old password rejection
- Reset token reuse rejection
- Password confirmation mismatch rejection
- Successful login with the new password
- MongoDB verification of cleared account recovery fields

JavaScript syntax validation was completed successfully for the
server, authentication controllers, middleware and API routes.

## Current Limitations

This application is developed for academic demonstration purposes.

Actual email delivery, email ownership verification, password reset
rate limiting and existing JWT session revocation are not currently
implemented.

Reset token expiration is implemented but has not been independently
tested.

The application requires further security testing and configuration
before production deployment.

## Team Collaboration

Team members should develop their assigned modules in separate
Git feature branches and submit pull requests for integration.

The existing database models and authentication middleware provide
a shared foundation for subsequent application modules.

## Project Status

- Backend foundation: Completed
- Database models and demonstration data: Completed
- Authentication and user management: Implemented and tested
- Frontend and operational module integration: In progress
