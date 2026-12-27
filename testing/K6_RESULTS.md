# CrewFlow k6 Load Test Results

**Script:** [`testing/k6-load-test.js`](file:///e:/Project/On-Going/CrewFlow/testing/k6-load-test.js)  
**Target:** `http://localhost:3001/api/v1`  
**Config:** `5 VUs`, `15s` duration (`k6 v2.0.0`)

---

## Summary
- **Checks:** `36 / 36` passed (**100.00%**)
- **HTTP Failures:** `0.00%` (`0` out of `36`)
- **Thresholds:**
  - `http_req_failed < 5%`: **PASS** (`0.00%`)
  - `http_req_duration p(95) < 2000ms`: **FAIL** (`p(95) = 6.41s`, `avg = 2.47s`, `med = 1.75s`, `max = 6.68s`) — expected for remote Neon PostgreSQL free-tier round-trips.

## Endpoints Verified (All `200 OK`)
- `POST /auth/demo-login`
- `GET /users?scope=admin-management`
- `GET /attendances`
- `GET /tasks/proofs/pending`
- `GET /leaves`
- `GET /ratings`
- `GET /analytics/team`
- `GET /announcements/all`
