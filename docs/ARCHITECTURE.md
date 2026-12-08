# Laddr V2 System Architecture

**Status:** Initial draft
**Authority:** Subject to validation against the existing repository

## 1. Architectural Objective

Extend the existing Laddr application with a reliable intelligence layer while preserving compatible V1 functionality.

The architecture must separate core application operations from learning intelligence, allowing the product to remain useful even if recommendation generation is unavailable.

## 2. Existing Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite |
| Routing | React Router |
| API client | Axios |
| Backend | Node.js, Express |
| Authentication | Google OAuth, JWT |
| Database | MongoDB, Mongoose |
| Deployment | Existing Vercel configuration |

These technologies are the known repository baseline, not a requirement to prohibit future changes.

## 3. Logical Components

### 3.1 Frontend

Responsible for:

- Authentication and session handling.
- Problem library and problem details.
- Revision queue and review submission.
- Dashboard and analytics.
- Displaying Brain-generated recommendations.

The frontend must not independently determine authoritative scheduling state.

### 3.2 Core API

The existing Express application remains responsible for:

- Authentication and authorization.
- Problem management.
- Revision submission and history.
- Scheduling state.
- Dashboard data.
- Validating requests and enforcing user-level data isolation.

Existing routes should remain compatible unless a documented migration requires otherwise.

### 3.3 Revision Engine

Responsible for:

- Applying the agreed scheduling algorithm.
- Recording review outcomes.
- Updating the next revision date.
- Preserving a consistent relationship between revision events and current problem state.

The precise algorithm and transaction strategy must be established during the implementation audit.

### 3.4 Laddr Brain

Brain is a distinct application layer responsible for:

- Maintaining a derived learning profile.
- Assessing topic-level performance.
- Identifying revision priorities.
- Producing explainable recommendations.
- Supporting personalized preparation plans.

Brain should consume validated application data through explicit interfaces. It must not bypass core authorization or mutate scheduling state independently.

The initial implementation may use deterministic rules. More complex models should be introduced only when justified by product requirements and available data.

### 3.5 Persistence Layer

MongoDB remains the existing persistence layer.

The architecture should distinguish:

- Authoritative records, such as users, problems and revision events.
- Derived information, such as topic summaries and recommendation candidates.

Derived information must be reproducible or refreshable from authoritative data wherever practical.

## 4. High-Level Data Flow

1. A user requests a page or action from the frontend.
2. The frontend calls the authenticated Express API.
3. The API validates the request and user permissions.
4. Core operations read or update authoritative records.
5. Brain receives the required authorized data or a defined internal event.
6. Brain produces derived learning insights and recommendations.
7. The frontend retrieves and displays available results.

Recommendation failures must not prevent ordinary problem management or revision submission.

## 5. Initial Brain Boundaries

Brain must not initially:

- Replace the authentication system.
- Become a second source of truth for revision dates.
- Rewrite historical revision events.
- Require an LLM for ordinary CRUD requests.
- Introduce a new database without an established need.

The first Brain release should favor understandable, testable rules and explicit data contracts.

## 6. Reliability Requirements

- Preserve user-level authorization on all protected operations.
- Validate all external inputs.
- Keep revision events and scheduling state consistent.
- Define idempotency behavior for revision submissions.
- Define user-local date semantics.
- Log failures without exposing secrets.
- Test core functionality independently of Brain.
- Make schema changes backward-compatible where practical.

## 7. Proposed Implementation Boundaries

The existing Express application remains the entry point.

The Brain directory is a proposed module boundary, not evidence of an existing implementation. Its exports, services, and data contracts must be designed after inspecting current code and agreeing on the learning profile.

Do not introduce additional services, queues, or infrastructure until the initial implementation demonstrates a need.

## 8. Architecture Acceptance Criteria

The architecture is ready for implementation when:

1. Core API responsibilities are documented.
2. Brain's responsibilities and exclusions are explicit.
3. Authoritative and derived data are distinguished.
4. Revision consistency requirements are defined.
5. Existing frontend and API compatibility requirements are understood.
6. The implementation plan identifies the actual files that need to change.
