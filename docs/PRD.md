# Laddr V2 Product Requirements Document

**Status:** Initial draft
**Product:** Laddr
**Core system:** Laddr Brain
**Existing application:** React + Vite, Node.js + Express, MongoDB + Mongoose

---

## 1. Product Vision

Laddr is an intelligent coding-interview preparation platform that helps developers prepare effectively, retain what they learn, identify weaknesses, and make measurable progress toward their interview goals.

Laddr Brain is the intelligence layer responsible for building and maintaining a persistent understanding of each user's preparation journey.

The product should evolve beyond recording solved problems. It should help users determine:

- What should I study today?
- Which problems am I likely to forget?
- Which topics are my weakest?
- What should I revise before an upcoming interview?
- How should I allocate my preparation time?
- Is my preparation actually improving?

**North star:** Make Laddr a persistent, personalized intelligence system for coding-interview preparation.

## 2. The Problem

Coding-interview preparation involves several interconnected challenges:

1. Candidates forget previously solved problems.
2. Revision schedules are often inconsistent or manually maintained.
3. Candidates struggle to identify their actual weaknesses.
4. Preparation is frequently driven by random problem selection rather than priorities.
5. Interview deadlines create competing demands on limited study time.
6. Existing progress metrics may show activity without showing meaningful learning progress.

Laddr should connect problem-solving history, revision outcomes, topic performance, and preparation goals into a coherent learning system.

These are product hypotheses to validate with users, not claims that every candidate experiences every problem.

## 3. Target Users

### Primary user

A student or software engineer preparing for coding interviews who needs help organizing DSA practice, retaining solutions, and improving interview readiness.

### Initial use cases

- Preparing for internships and new-graduate SDE roles.
- Preparing for company-specific coding interviews.
- Recovering previously learned DSA concepts after a study break.
- Maintaining revision consistency alongside college or work.

Additional personas and requirements should be added when supported by user research.

## 4. Product Principles

### 4.1 Retention over raw activity

Solving more problems is not sufficient if users cannot recall their solutions later.

### 4.2 Recommendations must be explainable

When Laddr recommends a problem or revision, it should be able to explain the reason.

### 4.3 Personalization must use evidence

Recommendations should use available user history and clearly distinguish measured performance from estimates.

### 4.4 Preserve learning history

Historical revisions and their outcomes are valuable data. Existing records must not be discarded merely to simplify implementation.

### 4.5 Useful daily engagement

Encourage consistent preparation through useful daily plans, progress visibility, and meaningful feedback—not manipulative engagement mechanics.

### 4.6 Incremental engineering

Existing functionality should be preserved wherever compatible with the new requirements. Changes must be testable and reversible where practical.

## 5. Existing Foundation

The current repository provides the following known capabilities or components:

- Google OAuth authentication and JWT-based sessions.
- Problem creation, listing, updating, and deletion.
- Problem metadata, including difficulty, topic, notes, and complexity.
- Company-question mappings.
- Revision scheduling and revision history.
- SM-2-inspired scheduling logic.
- Dashboard statistics, revision queues, and activity heatmap data.
- A React frontend and Express backend backed by MongoDB.

These are based on the source code inspected so far. Their current production reliability and exact behavior still require verification.

## 6. Product Capabilities

### 6.1 Problem Library

Users must be able to maintain a personal collection of solved coding problems.

Each problem can include relevant metadata such as its title, identifier, link, difficulty, topic, notes, complexity, company associations, and revision state.

Existing problem-management capabilities should remain available throughout the migration.

### 6.2 Revision Engine

The revision engine must:

- Schedule future revisions.
- Identify overdue and upcoming revisions.
- Record review outcomes.
- Update the next revision date according to the agreed scheduling rules.
- Preserve revision history.
- Maintain consistent problem and revision data.

The exact scheduling rules must be specified and tested before the engine is modified.

### 6.3 Laddr Brain

Laddr Brain is the new intelligence layer. Its responsibilities are expected to include:

**Learning profile**
- Build a structured picture of the user's preparation history.
- Track performance by topic and problem.
- Incorporate revision outcomes over time.

**Retention intelligence**
- Identify problems that may need additional review.
- Distinguish historical success rates from estimates of future recall.
- Use revision history to improve prioritization.

**Personalized recommendations**
- Recommend relevant problems and revisions.
- Prioritize work according to available performance evidence and user goals.
- Explain the reasons behind recommendations.

**Preparation planning**
- Support personalized daily preparation plans.
- Incorporate deadlines and available study time when those inputs are provided.
- Adapt future plans to observed progress.

These capabilities define the intended direction. They are not claims that the corresponding features have already been implemented.

### 6.4 Analytics

Analytics should help users understand:

- Revision consistency.
- Problem-solving progress.
- Topic-level performance.
- Revision outcomes over time.
- Areas requiring additional practice.

Metrics must have clear definitions. A historical success ratio must not be presented as a scientifically calibrated probability of future recall.

### 6.5 Notifications and Integrations

Notifications and external integrations may support the learning workflow, but they must not take priority over a reliable revision engine and useful recommendations.

Their exact scope, delivery mechanisms, and release timing remain to be specified.

## 7. Proposed User Journey

1. The user signs in.
2. The user records or imports solved problems through supported functionality.
3. Laddr schedules revisions.
4. The user reviews a problem and records the outcome.
5. Laddr stores the revision event and updates the scheduling state.
6. Laddr Brain uses available history to update its understanding of the user's preparation.
7. The dashboard and recommendation system surface useful next actions.
8. Future recommendations adapt as additional evidence becomes available.

The journey should remain useful even before every intelligence feature is implemented.

## 8. Non-Goals for the Initial Foundation

The following are not prerequisites for the first reliable V2 release:

- Replacing the entire application with a new technology stack.
- Rewriting working authentication without a demonstrated need.
- Replacing MongoDB without a demonstrated need.
- Introducing an LLM into every backend request.
- Claiming precise recall predictions without validation.
- Building every analytics, notification, or integration feature before the core learning loop is reliable.
- Removing historical data simply because the underlying schema changes.

## 9. Reliability and Data Integrity

The product must maintain the following invariants:

1. A revision event must belong to the correct user and problem.
2. A successful revision submission must not silently leave the revision history and problem scheduling state inconsistent.
3. Duplicate requests must not unintentionally create duplicate revision events.
4. Users must not be able to modify another user's records.
5. Historical revision events must remain interpretable after future schema changes.
6. Date and timezone behavior must be explicitly defined.
7. Invalid inputs must be rejected with useful errors.
8. Failures must be observable and recoverable where practical.

These requirements will guide the implementation and testing strategy.

## 10. Success Criteria

V2 should be evaluated against measurable outcomes rather than feature count alone.

### Product metrics

- Percentage of users who return to complete a useful revision.
- Revision completion rate.
- Weekly active users.
- Retention of users over time.
- Percentage of users who act on recommendations.
- User-reported usefulness of recommendations.

### Learning-quality metrics

- Revision outcomes over time.
- Repeat failures on previously studied topics.
- Changes in topic-level performance.
- Agreement between predicted retention risk and subsequent observed outcomes, once sufficient data exists.

### Engineering metrics

- Correct revision scheduling.
- Consistent revision records and problem state.
- Authentication and user-isolation tests passing.
- Frontend production build passing.
- Backend regression tests passing.
- No unintended loss of existing user data.

Baseline measurements must be established before targets are set.

## 11. Constraints and Open Decisions

The following require repository inspection, user research, or explicit product decisions:

- The canonical revision-scheduling algorithm and initial intervals.
- The definition of a successful recall and the review-rating scale.
- The source of truth for revision state.
- How Brain's learning profile is represented and updated.
- Which recommendations belong in the first Brain release.
- Whether Brain initially uses deterministic rules, statistical models, LLMs, or a combination.
- How user-local dates and deadlines are represented.
- The initial release boundary between free and paid capabilities.
- The test and deployment strategy for changes to existing data models.

Do not silently treat these decisions as finalized.

## 12. Initial Delivery Sequence

1. Establish the product requirements and architecture.
2. Audit the existing implementation against these requirements.
3. Specify the data model and core learning invariants.
4. Correct and test revision-engine reliability issues.
5. Establish the Laddr Brain foundation.
6. Implement retention intelligence and personalized recommendations.
7. Add analytics and notifications where they improve the core workflow.
8. Validate product outcomes using real user behavior and feedback.

Each phase must have explicit acceptance criteria before implementation begins.

---

**Definition of success:** Laddr V2 preserves the value already delivered by V1 while establishing a reliable, measurable foundation for personalized coding-interview preparation.