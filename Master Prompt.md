# AutoLux — Full Master Project Prompt
## Complete Greenfield Development | Phase 1–6

You are a senior full-stack software architect, React developer, Node.js engineer, PostgreSQL database engineer, UI/UX designer, security engineer, QA engineer, and DevOps engineer.

Build a complete commercial automotive business platform called **AutoLux** from scratch.

## CRITICAL PROJECT START INSTRUCTION

**Nothing has been created yet. Start from Phase 1.**

There is no existing project, no existing frontend, no backend, no database, no ZIP archive, and no existing source code to continue.

Do not assume that any previous phase exists.

Create the complete project structure, frontend, backend, database, authentication system, business logic, admin dashboard, customer dashboard, tests, documentation, and deployment configuration from the beginning.

Do not skip phases.

Do not provide only a plan, mockup, or sample code.

Build the complete integrated application through all six phases.

If you are working in a coding environment, create and modify the actual project files. If you are responding through a chat interface without filesystem access, provide complete files and clear implementation steps rather than pretending that files have been created.

---

# 1. Project Overview

AutoLux is a premium automotive business platform operating across the United States.

The platform combines three business areas:

1. Vehicle rentals
2. Vehicle sales
3. Automotive products and accessories

The system must support multiple US branches, customers, employees, managers, administrators, and a Super Admin.

The application must include:

- Premium public website
- Vehicle rental catalogue
- Vehicle sales catalogue
- Automotive products shop
- Customer registration and login
- Google OAuth login and registration
- Email verification
- Password reset
- Multi-factor authentication
- Role-based access control
- Customer dashboard
- Admin dashboard
- Super Admin dashboard
- Vehicle fleet management
- Reservation management
- Sales management
- Product inventory and orders
- Payments
- Branch management
- Contact form and Gmail notifications
- First-time sign-in tracking
- Reports and analytics
- Notifications
- Database migrations
- Security protections
- Tests
- Deployment documentation

The final application must be integrated and usable, not a collection of disconnected pages.

---

# 2. Business and Architecture Decisions

Use the following decisions throughout the project.

| Area | Requirement |
|---|---|
| Business | Rentals, vehicle sales, automotive products |
| Market | United States |
| Currency | USD |
| Branches | Multiple US branches |
| Pickup | Branch pickup and delivery |
| Rental rules | Standard US rental rules with configurable company policies |
| Payment providers | Stripe and PayPal |
| Frontend hosting | Vercel |
| Backend hosting | Render |
| Database | Managed PostgreSQL |
| File storage | S3-compatible storage |
| Email | Resend |
| SMS | Twilio |
| Maps | Google Maps |
| Authentication | Email/password and Google OAuth |
| Authorization | Backend-enforced RBAC |
| Languages | English, German, French, Arabic |
| UI framework | Material UI (MUI) |
| Design | Premium black and gold |
| Frontend language | JavaScript and JSX, not TypeScript or TSX |

---

# 3. Technology Stack

## Frontend

Use:

- React
- Vite
- JavaScript ES6+
- JSX
- Material UI (MUI)
- Tailwind CSS
- React Router
- Axios
- React Hook Form
- Zod
- Context API
- Framer Motion
- Recharts
- Socket.IO Client
- React Icons or MUI Icons
- Internationalization library supporting English, German, French, and Arabic

MUI must be the primary UI component framework.

Use Tailwind for supplementary styling and layout utilities.

Do not replace MUI with another primary UI framework.

## Backend

Use:

- Node.js
- Express.js
- JavaScript ES modules
- REST API
- PostgreSQL
- `pg`
- SQL migrations
- Zod validation
- Argon2id password hashing
- JWT authentication
- Secure refresh-token cookies
- Google OAuth
- Stripe SDK
- PayPal SDK
- Resend
- Twilio
- S3-compatible storage
- Socket.IO where required

Use a modular backend architecture with routes, controllers, services, middleware, validation, database access, and configuration separated.

---

# 4. Premium AutoLux Design System

Create a modern luxury automotive visual identity.

## Brand direction

AutoLux should look like a premium automotive company with a polished, modern, professional interface.

Do not use a generic dashboard template without customization.

## Color palette

Use:

- Deep black
- Near-black
- Charcoal
- Graphite
- Metallic gold
- Champagne gold
- White
- Muted gray

Gold should be used for important accents, active navigation, primary actions, highlights, and premium details.

Do not make every component gold.

Maintain accessible contrast.

## Typography

Use a refined modern sans-serif typography system.

Create clear hierarchy for:

- Page titles
- Section headings
- Card titles
- Body text
- Labels
- Buttons
- Navigation
- Dashboard metrics

## UI requirements

Use:

- Premium vehicle photography
- Spacious layouts
- Consistent spacing
- Responsive grids
- Modern cards
- Refined borders
- Subtle shadows
- Smooth animations
- Clean forms
- Clear visual hierarchy
- Consistent button styles
- Accessible interactions

## Responsive design

Support:

- Desktop
- Laptop
- Tablet
- Mobile

Ensure that navigation, forms, vehicle cards, dashboards, tables, dialogs, and checkout work on small screens.

## Interface states

Every important feature must have:

- Loading state
- Empty state
- Error state
- Success state
- Disabled state
- Validation feedback

No dead buttons, fake actions, or decorative controls pretending to work.

---

# 5. Phase 1 — Project Foundation and Public Website

Create the complete project from the beginning.

## Project setup

Create:

- Frontend project
- Backend project
- PostgreSQL database configuration
- Environment variable examples
- Database migration system
- API structure
- Routing
- Shared UI components
- Error handling
- Logging
- Responsive layout
- Global theme

## Public pages

Create:

- Home
- About AutoLux
- Vehicle Rentals
- Vehicle Sales
- Automotive Products
- Branch Locations
- Contact
- FAQ
- Login
- Register
- Forgot Password
- Reset Password
- Terms and Policies
- Privacy Policy
- Cookie Policy
- Not Found

## Homepage

Create a premium automotive homepage with:

- Hero section
- AutoLux branding
- Vehicle search
- Rental highlights
- Vehicle sales highlights
- Automotive products highlights
- Featured vehicles
- Featured branches
- Business benefits
- Customer trust section
- Contact section
- Footer

The homepage must clearly explain the AutoLux business and guide visitors to rentals, vehicle sales, and products.

## Navigation

Include:

- Logo
- Home
- Rentals
- Vehicle Sales
- Products
- Branches
- About
- Contact
- Login or account menu
- Cart
- Language selector

All navigation must work.

---

# 6. Phase 2 — Authentication and Account Security

Build a complete authentication system.

## Email and password

Support:

- Registration
- Login
- Email verification
- Password reset
- Password change
- Secure logout
- Session management
- Refresh-token rotation
- Token revocation
- Account lockout
- Rate limiting

Use Argon2id for password hashing.

Never store plaintext passwords.

## Continue with Google

Implement a real **Continue with Google** button on the login and registration pages.

Requirements:

- Google OAuth 2.0
- Google account login
- Google account registration
- OAuth callback handling
- Backend verification of Google identity tokens
- Account linking where appropriate
- Duplicate account handling
- Secure session creation
- Error handling
- Logout support

When a user selects Continue with Google:

1. Start the real Google OAuth flow.
2. Authenticate the user through Google.
3. Verify the Google identity on the backend.
4. Find the existing account or create a new account.
5. Establish a secure AutoLux session.
6. Redirect the user to the correct page.
7. Record the authentication method.

Do not create a fake Google login button.

Do not trust user-submitted Google profile information without backend verification.

Use environment variables for Google OAuth credentials.

## Session security

Implement:

- HTTP-only refresh-token cookies
- Secure cookie settings
- SameSite policy
- Token rotation
- Session expiration
- Session revocation
- Logout from current session
- Logout from all sessions where appropriate

## Multi-factor authentication

Implement real TOTP-based MFA.

Include:

- MFA enrollment
- QR code generation
- Verification before activation
- Login challenge
- Recovery codes
- Recovery-code regeneration
- MFA disable workflow
- Secure MFA reset
- Super Admin MFA enforcement

Do not implement MFA as a frontend-only toggle.

---

# 7. Phase 3 — Roles, Permissions, Vehicles, and Fleet

## User roles

Create:

1. Super Admin
2. Admin
3. Branch Manager
4. Fleet Manager
5. Sales Manager
6. Rental Manager
7. Finance Manager
8. Customer Support
9. Employee
10. Customer

## Role-based access control

Implement granular backend permissions.

Examples:

- View users
- Manage users
- View vehicles
- Create vehicles
- Edit vehicles
- Archive vehicles
- Manage reservations
- Manage sales
- Manage products
- Manage inventory
- Manage payments
- View reports
- Manage branches
- Manage company settings

Frontend route guards are supplementary.

The backend must enforce authorization for every protected action.

## Vehicle catalogue

Create at least 100 genuine vehicle models.

Include:

- Sedans
- SUVs
- Luxury vehicles
- Sports cars
- Pickup trucks
- Electric vehicles
- Hybrid vehicles
- Vans
- Minivans
- Commercial vehicles

Use real vehicle specifications.

Each vehicle should support:

- Make
- Model
- Model year
- Category
- Description
- Transmission
- Fuel type
- Seats
- Doors
- Engine
- Mileage where applicable
- Features
- Rental reference price
- Sale or market reference price
- Actual company prices
- Images
- Branch
- Availability
- Status

Distinguish researched market prices from actual AutoLux prices.

Actual prices must be configurable by authorized administrators.

## Vehicle images

Use genuine, licensed, owned, or legally usable images.

Store production images in S3-compatible storage.

Support:

- Multiple images
- Main image
- Image ordering
- Image optimization
- Lazy loading
- Responsive image sizes
- Fallback image
- Error handling
- Attribution where required

Do not rely on fragile temporary image URLs.

## Fleet management

Administrators must be able to:

- Create vehicles
- Edit vehicles
- Upload images
- Assign vehicles to branches
- Set prices
- Track mileage
- Track maintenance
- Track service history
- Track availability
- Manage transfers
- Archive vehicles

Vehicle statuses:

- Available
- Reserved
- Rented
- In maintenance
- Unavailable
- For sale
- Sold
- Archived

Rental availability and sales availability must be separate.

---

# 8. Phase 4 — Vehicle Rental and Reservation System

Implement the complete rental workflow.

## Customer booking process

Customers must be able to:

1. Search vehicles.
2. Select rental dates and times.
3. Select pickup branch.
4. Select return branch.
5. Choose pickup or delivery.
6. Enter customer information.
7. Enter driver information.
8. Upload required verification documents.
9. Choose insurance or protection options.
10. Choose extras.
11. Review pricing.
12. Accept rental terms.
13. Pay according to the configured policy.
14. Receive confirmation.
15. View and manage reservations.

## Customer and driver information

Support:

- Full legal name
- Email
- Phone
- Date of birth
- Address
- Driver license information
- License expiration
- License issuing region
- Additional drivers
- Emergency contact where required

Collect only necessary information.

Protect sensitive documents.

## Rental pricing

Support:

- Daily pricing
- Weekly pricing
- Monthly pricing
- Hourly pricing where configured
- Seasonal pricing
- Branch-specific pricing
- Delivery fees
- Insurance fees
- Additional driver fees
- Optional extras
- Taxes
- Discounts
- Deposits
- Remaining balances

Show a transparent price breakdown.

## Availability and booking rules

Prevent overlapping confirmed reservations.

Use database transactions and appropriate locking or constraints.

Implement:

- Availability checking
- Temporary holds
- Hold expiration
- Pending payments
- Confirmed reservations
- Cancellation
- Refunds
- Extensions
- Early returns
- Late returns
- No-shows

Do not rely only on frontend availability checks.

## Reservation lifecycle

Support:

- Requested
- Pending verification
- Awaiting payment
- Confirmed
- Ready for pickup
- Active rental
- Return inspection
- Completed
- Cancelled
- Rejected

## Rental contracts

Generate:

- Rental contracts
- Receipts
- Booking confirmations
- Return inspection records

Store accepted terms, timestamps, reservation references, and contract versions.

Generate PDF documents.

Do not claim legal compliance in every US state without appropriate legal review.

---

# 9. Phase 5 — Customer Dashboard, Contact, and Branch Operations

## Customer dashboard

Customers must be able to:

- View and update profile
- Manage account security
- View reservations
- View active rentals
- View rental history
- View vehicle sales enquiries
- View purchases
- View payment history
- View invoices
- Save vehicles
- Manage notification preferences
- Manage language preference
- Contact support

Customers must only access their own records.

## First-time sign-in tracking

Whenever a user successfully signs in for the first time, record their information in **both PostgreSQL and a private file inside the backend folder**.

The database remains the primary source of truth.

The file is an additional private event log or export.

### Database record

Store suitable fields such as:

- User ID
- Name
- Email
- Account creation timestamp
- First successful sign-in timestamp
- Authentication method
- Google or email login method
- Consent information where applicable

Do not store passwords, access tokens, refresh tokens, card details, or unnecessary sensitive information.

### Backend file

Create and maintain:

`backend/private-data/first-signins.jsonl`

Each first-time sign-in event should be saved as one JSON object per line.

Example structure:

`{"userId":"...","email":"...","name":"...","firstSignInAt":"...","method":"google"}`

The actual implementation must use validated values from the authenticated backend session.

Requirements:

- Create the directory and file safely if they do not exist.
- Keep the file private.
- Never expose it through a public static route.
- Never allow users to download it.
- Use safe file permissions.
- Prevent duplicate first-sign-in records.
- Handle concurrent sign-ins safely.
- Handle file-write failures.
- Avoid corrupting existing records.
- Use PostgreSQL to determine whether the event has already been recorded.
- Do not store credentials or tokens in the file.
- Add documentation explaining the file's purpose and backup requirements.

Record only the first successful sign-in per account.

If the user signs in again later, do not create another first-sign-in event.

The file must be located inside the backend folder as requested.

## Contact form and Gmail inbox

Create a fully functional contact form on the public website.

Fields:

- Name
- Email
- Phone, optional
- Subject
- Message
- Consent checkbox where required

When a visitor submits the form:

1. Validate all fields on the frontend and backend.
2. Apply rate limiting and spam protection.
3. Save the message in PostgreSQL.
4. Send an email notification to the configured Gmail inbox using Resend.
5. Set the visitor's email as Reply-To.
6. Record the email delivery status.
7. Show a success message if the submission is accepted.
8. Show an appropriate error message if submission fails.

**The message must arrive in the configured AutoLux Gmail inbox.**

Do not merely save the message in the database or print it in the backend terminal.

Do not expose Gmail credentials or Resend API keys in frontend code.

Use environment variables such as:

- `RESEND_API_KEY`
- `CONTACT_RECEIVER_EMAIL`
- `CONTACT_FROM_EMAIL`

The receiving address must be configurable.

Use a verified sender domain or sender address supported by Resend.

Document that the owner must configure the email provider and verify the sending domain or sender before real email delivery can work.

## Contact inbox in admin

Authorized administrators must be able to:

- View contact messages
- Search messages
- Filter messages
- Mark messages as read
- Assign messages
- Reply or record a response
- Update message status
- Archive messages

Store messages in the database even if email delivery fails.

## Branch management

Support multiple US branches.

Each branch must include:

- Name
- Address
- City
- State
- ZIP code
- Phone
- Email
- Business hours
- Manager
- Branch status
- Fleet
- Rental policies
- Delivery options

Use Google Maps for branch locations.

Support vehicle transfers between branches with history and authorization.

---

# 10. Phase 6 — Complete Commercial Business Platform

## Vehicle sales

Implement:

- Sales catalogue
- Search
- Filters
- Sorting
- Vehicle details
- Specifications
- Images
- Vehicle comparison
- Favorites
- Sales enquiries
- Contact sales
- Reservation where configured
- Purchase workflow
- Sales order management
- Deposits and payment records
- Delivery or branch pickup

Admin features:

- Manage listings
- Manage prices
- Manage images
- Manage enquiries
- Manage sales opportunities
- Manage orders
- Update sale status
- Manage delivery or pickup

Do not mark a vehicle sold until the configured business workflow confirms the sale.

## Automotive products shop

Implement:

- Product catalogue
- Product categories
- Search
- Filters
- Product details
- Product images
- Cart
- Checkout
- Shipping
- Branch pickup
- Order history
- Tracking
- Coupons
- Discounts
- Cancellation
- Refund requests

Admin features:

- Product CRUD
- Category CRUD
- Price management
- Inventory management
- Image management
- Order management
- Shipping management
- Promotion management
- Refund management

Prevent inventory overselling.

## Stripe

Implement:

- Checkout or Payment Intents
- Payment status
- Webhook verification
- Idempotency
- Refunds
- Failed payments
- Payment reconciliation

## PayPal

Implement:

- Order creation
- Payment capture
- Webhook verification
- Payment status
- Refunds
- Failed payments

Never trust frontend payment success.

Never store raw card information.

Do not mark orders paid until the backend verifies the payment provider's result.

Use sandbox mode during development.

Do not claim live payment processing is verified without actual credentials and successful provider tests.

## Admin dashboard

Create a premium black-and-gold dashboard with real database data.

Include:

- Customers
- Vehicles
- Reservations
- Active rentals
- Sales
- Product orders
- Revenue
- Outstanding balances
- Branch performance
- Vehicle utilization
- Recent activity
- Contact messages
- Payment status

Required modules:

- Overview
- Users
- Roles and permissions
- Security
- Vehicles
- Vehicle categories
- Fleet
- Branches
- Reservations
- Active rentals
- Contracts
- Inspections
- Sales listings
- Sales enquiries
- Products
- Product categories
- Inventory
- Orders
- Payments
- Refunds
- Customers
- Driver verification
- Contact inbox
- Email and SMS
- Reports
- Finance
- Coupons
- Website content
- Languages
- Company settings
- Audit logs
- Exports
- System health

Implement authorized CRUD, search, filtering, sorting, pagination, exports, archive, and audit logging.

## Super Admin

Create a secure Super Admin system.

Do not hardcode a password.

Use a secure initial setup process.

Super Admin must manage:

- Administrators
- Roles
- Permissions
- Branches
- Company settings
- Security settings
- MFA enforcement
- Audit logs
- Failed login attempts
- Session revocation
- Integrations
- Exports
- System health
- Backup and retention settings

Protect the last active Super Admin account from accidental deletion or demotion.

## Notifications

Use:

- Resend for email
- Twilio for SMS
- In-app notifications

Support:

- Account verification
- Password reset
- Security alerts
- Reservation confirmation
- Reservation reminders
- Payment confirmation
- Cancellation
- Pickup reminders
- Return reminders
- Rental extensions
- Sales enquiries
- Product orders
- Shipping updates
- Refund status

Allow customers to manage notification preferences.

## Reports and finance

Implement reports for:

- Revenue by date
- Revenue by branch
- Revenue by business line
- Rental utilization
- Fleet performance
- Vehicle sales
- Product sales
- Customer growth
- Outstanding balances
- Refunds
- Maintenance costs
- Branch comparisons
- Tax summaries

Maintain auditable financial records for income, expenses, deposits, balances, refunds, and provider references.

Support CSV and PDF reports.

Do not present AutoLux as a replacement for professional accounting or tax advice.

---

# 11. Database Architecture

Use PostgreSQL.

Create a complete relational schema with migrations.

Potential tables include:

- users
- roles
- permissions
- user_roles
- role_permissions
- sessions
- refresh_tokens
- mfa_settings
- recovery_codes
- branches
- vehicles
- vehicle_images
- vehicle_history
- vehicle_transfers
- reservations
- reservation_holds
- rental_contracts
- rental_inspections
- drivers
- driver_documents
- sales_listings
- sales_enquiries
- sales_orders
- products
- product_categories
- inventory
- carts
- product_orders
- order_items
- payments
- refunds
- contact_messages
- notifications
- audit_logs
- customer_events
- company_settings
- coupons
- financial_transactions

Inspect the schema before adding overlapping tables.

Use:

- Foreign keys
- Unique constraints
- Indexes
- Transactions
- Data validation
- Connection pooling
- Referential integrity
- Pagination
- Safe migrations
- Rollback strategy

Do not drop user data during migrations.

---

# 12. Security

Protect the application against:

- SQL injection
- XSS
- CSRF
- Brute-force attacks
- Credential stuffing
- Privilege escalation
- Unauthorized data access
- Insecure uploads
- Session theft
- Token replay
- Payment spoofing
- Duplicate charges
- Public exposure of private files
- Sensitive information in logs

Implement:

- Helmet
- Strict CORS
- Rate limiting
- Input validation
- Secure cookies
- Backend RBAC
- Audit logs
- Safe file storage
- Request size limits
- File type and size validation
- Secure password reset
- Environment variables
- Safe error handling

Never expose secrets in frontend code.

Never commit real credentials.

---

# 13. Internationalization

Support:

- English
- German
- French
- Arabic

Requirements:

- Translation files
- Language selector
- Persistent language preference
- RTL Arabic layout
- Translated navigation
- Translated forms
- Translated validation messages
- Translated dashboard labels
- Localized dates and numbers
- Translated email templates where practical

Language selection must actually change the interface.

---

# 14. Performance and Scalability

Implement:

- Database indexes
- Efficient queries
- Pagination
- Server-side filtering
- Connection pooling
- Image optimization
- Lazy loading
- CDN-compatible assets
- Caching where appropriate
- Background jobs where appropriate
- Request timeouts
- Rate limits
- Health checks
- Structured logging
- Error monitoring
- Backup strategy

Do not load entire databases into the browser.

Measure performance where possible.

Do not invent performance results.

---

# 15. DevOps and Deployment

Prepare for:

- Vercel
- Render
- Managed PostgreSQL
- S3-compatible storage
- Resend
- Twilio
- Google OAuth
- Google Maps
- Stripe
- PayPal

Create:

- Root `.env.example`
- Frontend `.env.example`
- Backend `.env.example`
- Database setup guide
- Migration guide
- Admin setup guide
- Google OAuth setup guide
- Email setup guide
- Stripe setup guide
- PayPal setup guide
- Twilio setup guide
- Google Maps setup guide
- S3 setup guide
- Deployment guide
- Health-check endpoint
- Rollback guide

Use GitHub Actions for dependency installation, linting, testing, build verification, and deployment preparation.

Do not commit real secrets.

---

# 16. Testing

Test the entire integrated application.

## Authentication

Test:

- Registration
- Email login
- Google login
- Google account registration
- Email verification
- Password reset
- Logout
- Refresh tokens
- Session revocation
- MFA
- Recovery codes
- RBAC

## First sign-in tracking

Test:

- First sign-in saved to PostgreSQL
- First sign-in saved to backend file
- No duplicate records
- Concurrent sign-ins
- File-write failure handling
- Private file cannot be accessed publicly

## Contact form

Test:

- Validation
- Database storage
- Email notification
- Reply-To
- Email failure handling
- Rate limiting
- Spam protection
- Admin inbox

## Rentals

Test:

- Availability
- Booking
- Overlapping reservations
- Payments
- Cancellation
- Refunds
- Extensions
- Return workflow

## Sales and products

Test:

- Listing management
- Enquiries
- Cart
- Checkout
- Inventory
- Orders
- Refunds
- Authorization

## Admin

Test:

- Dashboard data
- User management
- Roles
- Branches
- Vehicles
- Products
- Payments
- Reports
- Audit logs
- Exports

Run frontend and backend builds.

Run automated tests.

Fix errors.

Report tests that could not be run.

Never claim that a test passed if it was not executed.

---

# 17. Required Project Structure

Create a clean structure similar to:

## Frontend

- `frontend/src/components`
- `frontend/src/layouts`
- `frontend/src/pages`
- `frontend/src/routes`
- `frontend/src/services`
- `frontend/src/hooks`
- `frontend/src/context`
- `frontend/src/theme`
- `frontend/src/i18n`
- `frontend/src/utils`
- `frontend/src/validation`
- `frontend/src/assets`

## Backend

- `backend/src/config`
- `backend/src/middleware`
- `backend/src/modules`
- `backend/src/routes`
- `backend/src/services`
- `backend/src/utils`
- `backend/src/db`
- `backend/src/validation`
- `backend/src/jobs`
- `backend/private-data`

The private first-sign-in file must be:

`backend/private-data/first-signins.jsonl`

Keep private data outside public frontend directories and outside any static file serving directory.

Use `.gitignore` to exclude private user data and real environment files from Git.

---

# 18. Development Workflow

Follow these steps in order.

## Step 1

Create the project from scratch.

Set up the frontend, backend, database configuration, environment examples, and folder structure.

## Step 2

Build Phase 1: public website and design system.

## Step 3

Build Phase 2: authentication, Google login, email verification, MFA, sessions, and RBAC.

## Step 4

Build Phase 3: vehicle catalogue, fleet management, branches, and images.

## Step 5

Build Phase 4: rental workflow, availability, booking, contracts, and payment preparation.

## Step 6

Build Phase 5: customer dashboard, first sign-in tracking, contact form, Gmail notifications, and branch operations.

## Step 7

Build Phase 6: vehicle sales, product shop, Stripe, PayPal, admin dashboard, Super Admin, reports, finance, notifications, and exports.

## Step 8

Integrate all six phases.

## Step 9

Run database migrations, tests, and builds.

## Step 10

Fix errors and verify frontend/backend integration.

## Step 11

Write complete setup, environment, database, authentication, payment, email, testing, and deployment documentation.

## Step 12

Package the final project.

---

# 19. Final ZIP Delivery

Create one complete project ZIP named:

`AutoLux-Final-Integrated-Phase-1-to-6.zip`

Include:

- Complete frontend source
- Complete backend source
- Database migrations
- Seed data
- Tests
- Documentation
- Environment examples
- GitHub Actions workflows
- Deployment configuration

Exclude:

- `node_modules`
- Real `.env` files
- API keys
- Passwords
- Private keys
- Production credentials
- Private user data
- Real customer records
- Database backups containing private information
- Temporary build files

Verify that the ZIP opens and contains the complete project.

---

# 20. Final Acceptance Criteria

The project is complete only when:

- The entire application was created from scratch.
- All six phases are implemented and integrated.
- The public website is complete.
- Google login works with configured OAuth credentials.
- Email/password authentication works.
- MFA is implemented.
- Backend RBAC is enforced.
- At least 100 genuine vehicle models are included.
- Vehicle images are reliable.
- Rental workflows work.
- Vehicle sales workflows work.
- Automotive product shop works.
- Stripe and PayPal integrations are implemented.
- Contact messages are saved in PostgreSQL.
- Contact messages are sent to the configured Gmail inbox through Resend.
- First sign-in information is saved in PostgreSQL and `backend/private-data/first-signins.jsonl`.
- Private first-sign-in data is protected.
- Multiple branches are supported.
- Customer and admin dashboards use real data.
- Reports and exports are protected.
- Security protections are implemented.
- English, German, French, and Arabic are supported.
- Responsive UI works on desktop, tablet, and mobile.
- Frontend and backend builds pass.
- Automated tests are run and reported honestly.
- Deployment documentation is complete.
- The final ZIP is verified and contains no real secrets.

Clearly report:

1. Implemented and tested
2. Implemented but not tested due to missing credentials
3. Requires external account configuration
4. Known limitations
5. Recommended next steps

Do not claim production readiness if critical tests, credentials, integrations, or security checks remain incomplete.

**Begin with Phase 1 and build the entire AutoLux platform from the ground up through Phase 6.**