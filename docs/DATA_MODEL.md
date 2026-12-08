# Laddr V2 Data Model Specification

**Status:** Initial draft
**Rule:** Proposed changes must be compared against the actual Mongoose schemas before implementation.

## 1. Design Principles

- Preserve existing user and learning history.
- Separate authoritative records from derived intelligence.
- Maintain explicit ownership of user-specific data.
- Make revision events interpretable over time.
- Avoid duplicating information without a defined reason.
- Introduce migrations for incompatible schema changes.

## 2. User

**Purpose:** Represent an authenticated user and the user's preparation state.

The existing User model must be inspected before changing its fields.

The audit must establish:

- Authentication identifiers.
- Profile fields.
- Current and best streak representation.
- Preparation preferences, if any.
- Timezone representation, if required.
- Existing indexes and uniqueness constraints.

Do not add every proposed preference field immediately. Add fields only when a defined feature requires them.

## 3. Problem

**Purpose:** Represent a problem in a user's personal preparation library.

Known existing fields include:

- User reference.
- Title and problem identifier.
- Link.
- Difficulty.
- Topic and optional custom topic.
- Notes.
- Time and space complexity.
- Company associations.
- Solved and last-revision dates.
- Next-revision date.
- Revision count.
- SM-2-related scheduling fields.
- Successful and failed revision counters.
- Retention score.

The exact schema, validation rules, indexes, default values, and semantics must be verified against `Backend/src/models/Problem.js`.

Scheduling fields should have a clearly defined authoritative update path.

## 4. RevisionRecord

**Purpose:** Preserve the history of individual revision events.

Known fields include:

- User reference.
- Problem reference.
- Revision date.
- Review quality.
- Previous and resulting interval.
- Previous and resulting easiness factor.
- Previous and resulting repetition count.
- Outcome information.

The complete existing schema must be inspected before any field is renamed or removed.

Revision history should be treated as an important historical record. Corrections and migrations must not silently erase it.

## 5. CompanyQuestionMapping

**Purpose:** Associate supported problem identifiers with company-question information.

The current model and imported dataset must be inspected to establish:

- Mapping keys.
- Company representation.
- Uniqueness constraints.
- Indexes.
- Import and update behavior.

Company mappings should remain separate from user-specific revision history.

## 6. Brain Learning Profile

**Purpose:** Maintain a derived representation of a user's learning progress.

This is a proposed V2 capability, not a confirmed existing schema.

Potential information includes:

- Topic-level revision performance.
- Historical success and failure counts.
- Recent performance trends.
- Revision consistency.
- Evidence-based retention-risk indicators.
- Last calculation time.
- Source-data version or profile version.

The initial design must determine whether these values should be computed on demand, cached, or persisted.

A derived profile must be refreshable when source data changes.

## 7. Recommendation

**Purpose:** Represent a suggested next action for a user.

Potential fields include:

- User reference.
- Recommended problem or action.
- Recommendation type.
- Explanation.
- Priority.
- Supporting evidence.
- Generation timestamp.
- Expiration or refresh criteria, if needed.

These fields are conceptual. The initial implementation should not introduce a recommendation collection until persistence requirements and refresh behavior are established.

## 8. Data Integrity

The data model must support these invariants:

1. Every user-specific problem belongs to an authorized user.
2. Every revision event references a valid user and problem.
3. Revision history and current scheduling state remain consistent.
4. Repeated submission of the same request cannot accidentally duplicate an event.
5. Derived learning information can be reconciled with its source records.
6. Date handling follows an explicitly defined timezone policy.
7. Existing records remain readable during compatible migrations.

## 9. Migration Strategy

Before modifying a schema:

1. Inspect the current Mongoose model.
2. Identify existing production data and its field semantics.
3. Document the proposed difference.
4. Determine whether a migration is necessary.
5. Test the migration against representative data.
6. Verify backward compatibility and recovery options.
7. Deploy only after acceptance tests pass.

Do not delete collections, reset production data, or rename existing fields merely to match this document.

## 10. Data Model Acceptance Criteria

The data model is ready for implementation when:

- Existing schemas and indexes have been inventoried.
- Authoritative scheduling fields are identified.
- Revision event semantics are documented.
- Derived Brain data is separated from source records.
- Required migrations are explicitly listed.
- Ownership and consistency rules have corresponding tests.
