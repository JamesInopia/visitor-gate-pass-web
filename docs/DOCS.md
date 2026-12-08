# Pass-Abot (visitor-gate-pass)
 
## Project Overview
 
### Statement of the Problem
 
Solinea security staff currently lack a reliable system to track visitor entry. Without proper monitoring, guests can potentially access restricted zones, creating blind spots and compromising the building's security.
 
### Proposed Solution
 
Our proposed solution is a digital visitor gate-pass system. Hosts grant building access to a visitor, who then receives a unique code. The Solinea staff then scans the code at the entrance to verify the pass and view the visitor's details, including purpose of visit, ID credentials, phone number, and the admin who authorized them. Once the pass expires, sensitive user information is permanently deleted. Only a minimal log is kept for accountability.
 
### Project Goal
 
Develop a visitor gate pass system that provides security and administrators with a fast, reliable, and accountable way to track entry, while safeguarding guest privacy through strict data retention limits.
 
## System Overview
 
The system has two front ends that share one backend and database. The **app** (Expo / React Native) is used by visitors, tenants and admins on their phones. The **web** (Next.js) is the admin console, and it also serves the API the app talks to. Both sign in through Supabase Auth and read and write the same Postgres database.
 
### Core Features
 
| Feature                        | Description                                                                                                                                                                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Role-based Accounts            | All users share one Users table with a role of visitor, tenant or admin. Each role sees only the screens and data it needs. An account can be active, suspended or banned.                                                                         |
| Visitor Access Request         | A visitor enters the tenant's full name and room number, the date of the visit, their own contact number, the purpose of the visit and a photo of their ID (taken with the camera or uploaded). The system matches the name and room number to a tenant and sends the request to them. |
| Tenant Approval or Denial      | The tenant gets the request, sees who is asking and why, and accepts or denies it. This keeps the decision with the person being visited. A denied request is deleted and the visitor is shown a "Request denied" notice.                           |
| Gatepass Generation            | An accepted request creates a gatepass with a unique code, shown to the visitor as a QR code with the code text beside it. The tenant chooses when the pass works on the visit date: all day (12:00 am to 11:59 pm) or a set time window.             |
| One Active Pass per Visitor    | Once a visitor's request is accepted, their other pending requests are cancelled and they cannot send new ones until the pass ends. A tenant can still host several visitors.                                                                      |
| Admin Verification             | The admin scans the QR code or types the code to confirm the pass is valid. The result tells them whether it is valid, expired, not yet valid, revoked or unknown. On a visitor's first entry, the admin sees the visitor's details and ID image and must confirm the match before the entry is recorded. |
| Entry and Exit Logging         | Each approved scan is recorded as an Enter or an Exit, with the time and the admin who handled it. A visitor can enter and leave several times in a day. This is where the first entry and last exit times come from.                              |
| Tenant Onboarding              | A visitor can apply to become a tenant by sending their full name, email, room number and an ID photo. An admin reviews the application and approves or rejects it, with an optional note. The visitor sees the outcome.                           |
| Account Management             | Admins can suspend, ban or reinstate an account. Suspending or banning blocks sign-in and revokes their active passes.                                                                                                          |
| Auto Expiry and Archiving      | After a pass expires, the system copies the allowed details into the archive, then deletes the gatepass, the request, the entry logs and the stored ID image, and clears the visitor's contact number from their account. A scheduled job runs this clean-up. |
| Privacy by Design              | ID images and contact details are only kept while the visit is active. The archive holds the visitor's name and contact number, purpose, unit visited, host, authorizing admin, visit date, pass window, and first entry and last exit times.       |
 
### App Features
 
The app is the main tool for visitors and tenants, and the on-site tool for admins at the gate. Which tabs appear depends on the signed-in role.
 
| Feature                  | Description                                                                                                                                                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Login, Sign Up and Reset | Sign in with email and password, create an account, or reset a forgotten password with an emailed one-time code. The session is remembered on the device, and a Sign out button is in the header.                                           |
| Home                     | Shows the user's profile (name, email, and unit or room if they have one). Visitors also see their gatepass status, with a prompt to request one if they have none, and any "Request denied" notices. Tenants see incoming requests, active gatepasses and upcoming gatepasses, each with an empty state. |
| Request a Gatepass       | Visitors fill in a form with the tenant's full name, the tenant's room number, the date of the visit, the purpose, their phone number and a photo of their ID. Opened from a floating button or the empty-state button on My Gatepass.   |
| My Gatepass (Visitor)    | Lists the visitor's pending requests with search. Once a request is accepted, the screen shows the gatepass itself: host, visit date, valid time window, status, the QR code and the code text, so it can be shown at the entrance. A request can be cancelled before it takes effect. |
| Manage Requests (Tenant) | Lists incoming requests with search. A request opens to show the visitor's name, contact number, purpose and date. The tenant accepts it (all day or a From–To time window) or rejects it. An accepted pass can be cancelled before it starts, or ended early once it is active. |
| History (Visitor and Tenant) | Lists past visits that have expired, with detail screens. Each shows the date, purpose, host or visitor, unit, when the request was made and answered, the pass window, and the first entry and last exit times.                      |
| Become a Tenant          | A visitor sends an application (full name, email, room number, ID photo), then checks its status: pending, approved, or rejected with the admin's note. Approval switches the account to the tenant role.                                    |
| Scan Gatepass (Admin)    | Scans QR codes with the phone camera, or accepts a typed code. Shows a clear result banner (entry recorded, exit recorded, expired, not valid yet, invalid or revoked). On a first entry, shows a Verify Visitor ID screen with the ID photo and the visitor's details, and the admin chooses "Let them in" or "Do not allow". Exits and re-entries are recorded straight away. |
| Entry Log (Admin)        | Shows today's scans, newest first, each marked Enter or Exit with the visitor, unit, time and code. Tapping a row opens the scanner with that code filled in.                                                                              |
 
### Web Features
 
The web is the admin console. Only admin accounts can sign in. It also hosts the API that the app uses.
 
| Feature                  | Description                                                                                                                                                                                                 |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin Login              | Email and password sign-in. Accounts that are not admins are turned away, and every admin page and action checks the admin role again on the server.                                                      |
| Analytics                | Live counters for visitors inside now, visits today, active passes and pending requests. Charts for visits over time, visits by hour of arrival, average visit length and most visited tenants, with a selectable time range and frequency. |
| Archive                  | A searchable, sortable table of finished visits (visitor, contact, unit, tenant, authorizing admin, first entry, last exit, archived time), with a date filter.                                             |
| Grant Access             | The gate screen on the web. The admin types a gatepass code, checks it, and for a first entry reviews the submitted ID image before confirming the entry. Entry Log for today sits beside it, and clicking a row puts its code in the box. Auto-refreshes. |
| Accounts                 | Lists all accounts with search and role and status filters. Admins can suspend, ban or reinstate an account. Tenant Requests (visitors applying to become tenants) are reviewed here: the admin opens the application, views the submitted ID, and approves or rejects it with an optional note. |
| API for the App          | Endpoints used by the app for profile, requests, visits, scanning (preview, record and ID image), entry log, history, notices and tenant applications. Each checks the caller's role. A protected clean-up endpoint runs the expiry and archiving job on a schedule. |
 
### User Requirements
 
| User      | Requirement                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Accessible Pages                                                  |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| All Users | • Must sign in with their own account.<br>• Should only see data relevant to their role.<br>• Can sign up, reset a forgotten password with an emailed code, and sign out.<br>• Can see their profile details.                                                                                                                                                                                                                                                                  | • Home                                                            |
| Visitor   | • Can request a gatepass without needing to know anything beyond the tenant's room number and full name.<br>• Must give the visit date, purpose, a contact number and a photo of their ID.<br>• Can see whether the request is pending, approved or denied, and gets a notice if it is denied.<br>• Can show a gatepass QR code (or its code text) on their phone at the entrance.<br>• Can hold only one accepted gatepass at a time.<br>• Can cancel a request or an upcoming pass.<br>• Can see their past visits.<br>• Can apply to become a tenant and see the result. | • My Gatepass<br>• History<br>• Become a Tenant                   |
| Tenant    | • Gets notified when someone requests to visit them.<br>• Can see the visitor's name, purpose of visit, visit date and contact details before deciding.<br>• Can accept or reject a request.<br>• Can choose when the pass works: all day or a set time window on the visit date.<br>• Can cancel a pass before it starts, or end it early.<br>• Can see their active and upcoming gatepasses and their past visitors.                                                          | • Manage Requests<br>• History                                    |
| Admin     | • Can quickly validate a code and tell whether it is valid, expired, not yet valid or revoked.<br>• Can view the visitor's ID image only while the gatepass is valid, to check it matches the person at the gate, and must confirm it before a first entry is recorded.<br>• Can record when a visitor enters and leaves, including repeat entries on the same day.<br>• Can see today's entry log.<br>• Can search and sort the archive.<br>• Can see live and historical visit analytics.<br>• Can review tenant applications and approve or reject them.<br>• Can suspend, ban or reinstate accounts. | • Scan Gatepass (app)<br>• Entry Log (app)<br>• Grant Access (web)<br>• Analytics (web)<br>• Archive (web)<br>• Accounts (web) |
 

## Technical Diagrams

### System Architecture

![Entity Relationship Diagram](../public/visitor-gate-pass-architecture-overview.png)

### Entity Relationship Diagram

![Entity Relationship Diagram](../public/visitor-gate-pass-erd.png)

### Business Process Flowchart (App)

![Business Process Flow Chart - App](../public/visitor-gate-pass-process-flow-app.png)

### Business Process Flowchart (Web)

![Business Process Flow Chart - Web](../public/visitor-gate-pass-process-flow-web.png)

### User Flow Diagram (App)

![User Flow Diagram - App](../public/visitor-gate-pass-user-flow-diagram-app.png)

### User Flow Diagram (Web)

![User Flow Diagram - Web](../public/visitor-gate-pass-user-flow-diagram-web.png)

### User Flow Diagram (App)

![Data Flow Diagram - App](../public/visitor-gate-pass-data-flow-diagram-app.png)

### User Flow Diagram (Web)

![Data Flow Diagram - Web](../public/visitor-gate-pass-data-flow-diagram-web.png)

## Project Members and Roles

| Member                 | Role                                        |
| ---------------------- | ------------------------------------------- |
| James Angelo T. Inopia | • Project Manager<br>• Full-Stack Developer |
| Harvey Tyson Ablen     | • Full-Stack Developer                      |
| Noah Gabriel K. Lonoy  | • UI/UX                                     |

## Links for Project Documentations

| Document         | Link                                                                                                              |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| Project Timeline | [Notion: Timeline + Kanban Board](https://app.notion.com/p/visitor-gate-pass-3f0afb6c56fa80588ce6e929efadc1f2)    |
| UI/UX            | [Figma: Design](https://www.figma.com/design/5AaSP8R0aBq6gnQbEmDZfz/Untitled?node-id=0-1&p=f&t=IOQmSWIRMIFyszM-0) |
