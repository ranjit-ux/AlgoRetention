# Laddr — Product Requirements Document

**Product:** Laddr  
**System:** Laddr Brain  
**Version:** V2  
**Status:** Engineering Specification  
**Baseline:** AlgoRetention V1  
**Document Owner:** Product / Engineering  
**Last Updated:** 2026-08-28

---

# 1. Product Overview

Laddr is a coding-interview retention platform designed to solve a specific problem:

> Developers repeatedly solve coding problems but fail to retain the underlying problem-solving patterns.

Traditional coding platforms optimize for solving more problems.

Laddr optimizes for remembering what has already been learned.

The system records the problems a user has solved, tracks revision performance, schedules future revisions using a spaced-repetition algorithm, and progressively builds a persistent model of the user's coding-interview preparation.

The user-facing product is **Laddr**.

The persistent intelligence layer powering the product is **Laddr Brain**.

---

# 2. Product Vision

Laddr should become a personal coding-interview memory system.

The long-term goal is not merely to tell a user:

> "Revise this problem today."

The goal is to understand:

- what the user has solved
- what the user remembers
- what the user repeatedly forgets
- which topics are weak
- which companies ask related problems
- which problem patterns are becoming stable
- which areas require additional revision
- how interview readiness is changing over time

Laddr Brain continuously maintains this preparation intelligence.

The system should become more useful as the user interacts with it.

---

# 3. Problem Statement

A typical coding-interview preparation workflow has several problems:

1. Users solve problems but do not revisit them.
2. Users forget previously solved problems.
3. Users revise randomly instead of systematically.
4. Users cannot easily identify weak topics.
5. Users repeatedly relearn the same concepts.
6. Users lack a persistent history of their retention.
7. Company-specific preparation is difficult to organize.
8. Existing coding platforms primarily measure solving activity rather than long-term retention.

Laddr addresses these problems through persistent problem tracking, revision scheduling, retention measurement, and personalized preparation intelligence.

---

# 4. Target User

Primary user:

- software engineering interview candidate
- student preparing for placements
- developer preparing for technical interviews
- candidate targeting specific companies
- user solving problems across multiple coding platforms

The initial product is optimized for individual users rather than teams or organizations.

---

# 5. Core Product Principle

The core product loop is:

```text
Solve
  ↓
Log
  ↓
Remember / Forget
  ↓
Revise
  ↓
Measure
  ↓
Schedule
  ↓
Repeat