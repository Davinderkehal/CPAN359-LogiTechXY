# Sprint 3 – Revised Product Backlog and Completed Stories

## Sprint 3 Objective

Complete the remaining user stories from the product backlog and
bring the stories identified during Sprint 2 (US-14 to US-17) into
the main backlog with estimates and acceptance conditions.

## Individual Contribution – Sajan Thavarasa

- Completed the remaining development stories: US-06.2, US-07.2,
  US-08.2 and US-09.
- Tested the completed stories for the administrator, dispatcher
  and driver roles.
- Added US-14 to US-17 to the main product backlog with priorities,
  story points, and pre- and post-conditions.
- Recalculated the total estimated size of the backlog.


## Revised Product Backlog

| Rank | Story ID | Story title | Priority | Points | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | US-01.1 | Sign in and sign out | Must have | 3 | Completed |
| 2 | US-02 | Create delivery order | Must have | 5 | Completed |
| 3 | US-03 | View delivery orders | Must have | 3 | Completed |
| 4 | US-01.2 | Role-based access | Must have | 5 | Completed |
| 5 | US-06.1 | Assign order to driver | Must have | 5 | Completed |
| 6 | US-06.3 | View my assigned deliveries | Must have | 3 | Completed |
| 7 | US-07.1 | Update delivery status | Must have | 3 | Completed |
| 8 | US-04 | Edit delivery order | Must have | 3 | Completed |
| 9 | US-05 | Search delivery orders | Must have | 3 | Completed |
| 10 | US-08.1 | Dashboard order counts | Must have | 3 | Completed |
| 11 | US-10 | User registration | Must have | 3 | Completed |
| 12 | US-11 | Administrator account approval | Must have | 3 | Completed |
| 13 | US-12 | Automatic account locking | Must have | 3 | Completed |
| 14 | US-13 | Password recovery | Must have | 5 | Completed (Demo) |
| 15 | US-14 | Manage customers | Should have | 3 | Completed |
| 16 | US-15 | Manage locations | Should have | 5 | Completed |
| 17 | US-16 | Manage equipment | Should have | 5 | Completed |
| 18 | US-09 | Manage user accounts | Should have | 5 | Completed |
| 19 | US-06.2 | Reassign order to another driver | Should have | 3 | Completed |
| 20 | US-07.2 | View status history | Should have | 3 | Completed |
| 21 | US-17 | View operational reports | Could have | 5 | Completed |
| 22 | US-08.2 | Dashboard order lists | Could have | 2 | Completed |
| | | **Total estimated size** | | **81** | |

| Priority | Stories | Points |
| --- | --- | --- |
| Must have | 14 | 50 |
| Should have | 6 | 24 |
| Could have | 2 | 7 |
| **Total** | **22** | **81** |

### Product Backlog Evolution

The original Sprint 1 product backlog contained 14 user stories
and 49 story points.

During Sprint 2, four authentication and security stories
(US-10 to US-13) were incorporated, increasing the backlog
to 18 user stories and 63 story points.

During Sprint 3, US-14 to US-17 were formally incorporated
into the consolidated product backlog with priorities,
revised estimates and acceptance conditions.

The final consolidated backlog contains 22 user stories
and 81 estimated story points, subject to team confirmation.

This revision addresses the Sprint 2 instructor feedback
by incorporating all newly identified stories into the main
product backlog while retaining previously completed stories.

Password recovery is implemented as a controlled academic
demonstration rather than a production email delivery service.


## Stories Completed in Sprint 3

### US-06.2 – Reassign order to another driver (3 points)

As a dispatcher, I want to move an assigned order to a different
driver, so that the delivery can still go ahead when the first
driver is unavailable.

Pre-conditions:

- The dispatcher is signed in.
- The order is assigned and has not been picked up.
- The new driver has an active account.

Post-conditions:

- The order appears in the new driver's list and is removed from
  the previous driver's list.
- Equipment that is no longer used on the order becomes available.
- The change is recorded in the status history.

### US-07.2 – View status history (3 points)

As a dispatcher, I want to see when each status change was made and
by whom, so that I can answer questions about a delivery.

Pre-conditions:

- The dispatcher or administrator is signed in.
- The order exists in the system.

Post-conditions:

- Each recorded change shows the status, details, user, date and time.
- Changes are listed in the order they happened.
- The order is not modified by viewing its history.

### US-08.2 – Dashboard order lists (2 points)

As a dispatcher, I want to select a count on the dashboard and see
the matching orders, so that I can act on them quickly.

Pre-conditions:

- The user is signed in and the dashboard counts are displayed.

Post-conditions:

- The matching list opens with the filter already applied.
- The number of orders listed matches the count.
- Drivers only see their own orders.

### US-09 – Manage user accounts (5 points)

As an administrator, I want to create user accounts, assign roles
and deactivate accounts so that only current staff can use the
system.

Pre-conditions:

- The administrator is signed in.
- The email address is not used by another account.

Post-conditions:

- The account is saved with the selected role.
- A deactivated user can no longer sign in or continue an open
  session.
- Drivers with active orders cannot be deactivated until their
  orders are reassigned or completed.

## Stories Added to the Backlog from Sprint 2

### US-14 – Manage customers (3 points)

As a dispatcher, I want to add, edit, search and deactivate customer
records so that orders are created with accurate customer details.

Pre-conditions:

- The dispatcher or administrator is signed in.
- The company name is not used by another customer.

Post-conditions:

- The customer is saved and can be selected on the order form.
- Deactivated customers are hidden from the order form and their
  past orders are kept.
- Customers with open orders cannot be deactivated.

### US-15 – Manage locations (5 points)

As a dispatcher, I want to manage pickup and delivery locations so
that each order uses a valid address.

Pre-conditions:

- The dispatcher or administrator is signed in.
- The customer is active, or the location is shared by all customers.

Post-conditions:

- The location is saved with a valid address and postal code.
- The order form only offers locations that match the customer and
  the pickup or delivery type.
- Locations used by open orders cannot be deactivated.

### US-16 – Manage equipment (5 points)

As a dispatcher, I want to manage trucks, trailers and vans and
record when they are in maintenance so that only available equipment
is assigned to orders.

Pre-conditions:

- The dispatcher or administrator is signed in.
- The equipment number is not already in use.

Post-conditions:

- The equipment is saved with its type and status.
- Equipment in maintenance cannot be assigned to an order.
- Equipment on an active order cannot be deactivated or sent to
  maintenance.

### US-17 – View operational reports (5 points)

As an administrator or dispatcher, I want to view reports on orders,
drivers, customers and equipment so that I can review delivery
performance.

Pre-conditions:

- The administrator or dispatcher is signed in.
- A date range, if entered, starts before it ends.

Post-conditions:

- Totals, status breakdown, driver performance, customer activity,
  equipment usage and late orders are displayed.
- The report only includes orders in the selected date range.
- The report can be printed.

## Course Information

- Course: CPAN359 – Software Development Using Agile Methodology
- Submission Date: December 19, 2026
