# CrewFlow — Test Cases (Basic to Hard)

This document covers end-to-end functional, edge-case, and security test cases for **CrewFlow** across all user roles (`ADMIN`, `SENIOR_TL`, `TL`, `CAPTAIN`, `INTERN`).

---

## 1. Basic Test Cases (Smoke & Core Flows)

### 1.1 Authentication & Navigation
| ID | Status | Scenario | Steps | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-B01** | `SOLVED` | Standard Login (Admin) | Go to `/login`, enter `admin@gmail.com` / `admin@123`, click **Sign In**. | Redirects to `/dashboard`, loads Admin Workspace, JWT stored, no console/CORS errors. |
| **TC-B02** | `INCOMPLETE` | Standard Login (All Roles) | Log in sequentially as `seniortl@gmail.com`, `tl@gmail.com`, `captain@gmail.com`, `intern@gmail.com`. | Each role loads its respective dashboard (`ManagerDashboard` or `InternDashboard`). |
| **TC-B03** | `SOLVED` | Client-Side Auth Navigation | On `/login`, click **Forgot password?**, then click **Back to login**. | Navigates smoothly via Next.js `<Link>` without a full browser page reload. |
| **TC-B04** | `SOLVED` | Logout Consistency | Log out from **Sidebar** and separately from **TopBar** user menu. | Clears auth store/session and redirects to `/login`. |

### 1.2 User Management
| ID | Status | Scenario | Steps | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-B05** | `INCOMPLETE` | Create User (Happy Path) | As `ADMIN`, open **Add New User**, fill all required fields, select a Group (`Full Stack`, `Marketing`, etc.), submit. | User is created, appears in the table with the selected Group, and toast confirms success. |
| **TC-B06** | `SOLVED` | Compulsory Field Validation | Open **Add New User**, leave `Special ID`, `Phone Number`, or `Group (Project)` empty, click **Create User**. | Form blocks submission and displays validation/toast error. |
| **TC-B07** | `INCOMPLETE` | Senior TL / TL Access | Log in as `SENIOR_TL` or `TL` and open **User Management**. | Page loads (no Access Denied) showing only users in their own team/department. |

### 1.3 Attendance, Completed & Exit, and Leave
| ID | Status | Scenario | Steps | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-B08** | `SOLVED` | Mark Daily Attendance | As `ADMIN` / `TL`, click an attendance cell and select `Present`, `Absent`, or `Late`. | Status updates immediately and persists after page refresh. |
| **TC-B09** | `SOLVED` | Mark Terminated / Discontinued | In **All Attendance**, select `Terminated` or `Discontinued` for an intern. | Reason dialog opens; submitting saves `remarks` and the user appears in **Completed & Exit**. |
| **TC-B10** | `SOLVED` | Completed & Exit Tab | Open **Completed & Exit** (`/dashboard/user-status`). | **Completed** shows average rating; **Terminated** & **Discontinued** show the recorded reason. |
| **TC-B11** | `INCOMPLETE` | Submit Leave Request | As `INTERN`, open **Leave Requests**, select `leaveType`, dates, and a 10+ char reason, submit. | `POST /leaves` includes `leaveType` and trimmed `reason`; request appears as `PENDING`. |

---

## 2. Intermediate Test Cases (State, UX & Role Scoping)

### 2.1 Dashboards & Notifications
| ID | Status | Scenario | Steps | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-I01** | `INCOMPLETE` | Intern Checklist Persistence | As `INTERN`, check/uncheck subtasks on `InternDashboard`, then refresh the page. | Checked state persists; submitted proof subtasks are marked `(submitted)` and disabled. |
| **TC-I02** | `INCOMPLETE` | Per-Row Proof Approval | As `MANAGER`, click **Approve** on one pending proof row. | Only that row's button shows a spinner; other rows do not show spinners. |
| **TC-I03** | `INCOMPLETE` | Notification Reset on Account Switch | Log in as User A (with notifications), log out, log in as User B. | User A's notifications are cleared immediately on logout and never flash for User B. |
| **TC-I04** | `INCOMPLETE` | Keyboard Accessibility (TopBar) | Use `Tab` and `Enter` to open notifications in `TopBar` and activate a notification row. | Notification items are focusable `<button>` elements and trigger on `Enter`/`Space`. |

### 2.2 Team Chat & Audit Logs
| ID | Status | Scenario | Steps | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-I05** | `INCOMPLETE` | Chat Positioning & Pagination | Open **User Management** with 50+ users and click **Next** at bottom-right. | Side-tab chat button sits at `right-0 top-1/2` and does not overlap **Next**. |
| **TC-I06** | `SOLVED` | Chat Filters (All / Team / Direct) | Open **Team Chat**, switch between **All**, **Team**, and **Direct** tabs, send a message in each. | Messages stay isolated to the selected room (`General`, department, or `dm:<id1>:<id2>`). |
| **TC-I07** | `INCOMPLETE` | Admin Department Switching in Chat | As `ADMIN` on **Team** tab, switch departments in the dropdown and send a message. | Admin can join and message any department room. |
| **TC-I08** | `SOLVED` | Audit Log Detail Modal | As `ADMIN`, open **Audit Logs** and click any row's **Details** cell. | Modal opens showing actor, timestamp, IP address, and formatted JSON payload. |

---

## 3. Hard Test Cases (Security, Concurrency & Edge Cases)

### 3.1 Authorization & Access Control
| ID | Status | Scenario | Steps | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-H01** | `INCOMPLETE` | Direct URL Access by Intern | Log in as `INTERN` and manually navigate to `/dashboard/users` or `/dashboard/audit`. | Renders `<AccessDenied />` on frontend; direct API calls to `/api/v1/users` or `/api/v1/audit` return `403`. |
| **TC-H02** | `INCOMPLETE` | Chat Hierarchy Enforcement | Log in as `SENIOR_TL`, open **Direct** chat member list. | Only shows same-department members and higher-level roles (`ADMIN`), not other departments' peers/interns. |
| **TC-H03** | `INCOMPLETE` | Socket.IO Spoofing Prevention | Connect a Socket.IO client without a JWT, or emit `join_room` for another user's `dm:` room, or emit `send_announcement` as `INTERN`. | Handshake rejects missing/invalid JWT; `join_room` and `send_announcement` emit `Unauthorized` errors. |
| **TC-H04** | `INCOMPLETE` | Mass Assignment Protection | Send `PUT /api/v1/users/:id` or `PATCH /api/v1/users/:id/profile` with extra fields like `{ "role": "ADMIN", "points": 99999 }`. | Strict Zod schema (`.strict()`) rejects unknown/protected fields with `400`. |

### 3.2 Concurrency, Resilience & Fallbacks
| ID | Status | Scenario | Steps | Expected Result |
| :--- | :--- | :--- | :--- | :--- |
| **TC-H05** | `INCOMPLETE` | Concurrent 401 Token Refresh | Expire the access token and trigger 3+ parallel API calls (e.g. dashboard load). | Single-flight `refreshPromise` sends **only one** `/auth/refresh` request; all queued requests retry with the new token. |
| **TC-H06** | `INCOMPLETE` | Leave Reason Whitespace Bypass | In **Leave Requests**, enter 12 spaces (`"            "`) as the reason and submit. | `.trim().min(10)` rejects whitespace-only input. |
| **TC-H07** | `INCOMPLETE` | Unsupported Role Fallback | Mock/set `user.role` to `"UNKNOWN_ROLE"` and load `/dashboard`. | Renders `<AccessDenied />` instead of a blank dashboard. |
| **TC-H08** | `INCOMPLETE` | Backend Boot Without Redis | Stop local Redis / unset `REDIS_URL` and start `node server.js`. | Socket.IO Redis adapter times out in ~2s and falls back to the in-memory adapter without hanging `app.listen()`. |
| **TC-H09** | `INCOMPLETE` | Error Boundary Isolation | Throw a runtime error inside a dashboard child component. | `DashboardErrorBoundary` catches it, calls `reportClientError` with `{ digest, route, boundary }` (no raw secrets), and keeps navigation/sidebar working. |
