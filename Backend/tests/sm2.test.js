import test from "node:test";
import assert from "node:assert/strict";

import { calculateSM2 } from "../src/utils/sm2.js";

const referenceDate = new Date(
    "2026-01-10T12:00:00.000Z"
);

test("first successful review schedules 3 days later", () => {
    const result = calculateSM2(
        4,
        0,
        1,
        2.5,
        referenceDate
    );

    assert.equal(result.repetition, 1);
    assert.equal(result.interval, 3);
    assert.equal(result.easinessFactor, 2.5);

    assert.equal(
        result.nextRevisionDate.toISOString(),
        "2026-01-13T12:00:00.000Z"
    );
});

test("second successful review schedules 8 days later", () => {
    const result = calculateSM2(
        4,
        1,
        3,
        2.5,
        referenceDate
    );

    assert.equal(result.repetition, 2);
    assert.equal(result.interval, 8);

    assert.equal(
        result.nextRevisionDate.toISOString(),
        "2026-01-18T12:00:00.000Z"
    );
});

test("later successful reviews multiply the interval by EF", () => {
    const result = calculateSM2(
        4,
        2,
        8,
        2.5,
        referenceDate
    );

    assert.equal(result.repetition, 3);
    assert.equal(result.interval, 20);
    assert.equal(result.easinessFactor, 2.5);
});

test("failed recall resets repetition and interval", () => {
    const result = calculateSM2(
        0,
        4,
        20,
        2.5,
        referenceDate
    );

    assert.equal(result.repetition, 0);
    assert.equal(result.interval, 1);
    assert.equal(result.easinessFactor, 1.7);
});

test("easiness factor never falls below 1.3", () => {
    const result = calculateSM2(
        0,
        0,
        1,
        1.3,
        referenceDate
    );

    assert.equal(result.easinessFactor, 1.3);
});

test("calculation does not mutate the supplied reference date", () => {
    const originalTime = referenceDate.getTime();

    calculateSM2(
        5,
        0,
        1,
        2.5,
        referenceDate
    );

    assert.equal(
        referenceDate.getTime(),
        originalTime
    );
});

test("identical inputs produce identical results", () => {
    const first = calculateSM2(
        4,
        2,
        8,
        2.5,
        referenceDate
    );

    const second = calculateSM2(
        4,
        2,
        8,
        2.5,
        referenceDate
    );

    assert.deepEqual(first, second);
});

test("invalid quality is rejected", () => {
    assert.throws(
        () => calculateSM2(
            2,
            0,
            1,
            2.5,
            referenceDate
        ),
        RangeError
    );
});

test("invalid repetition is rejected", () => {
    assert.throws(
        () => calculateSM2(
            4,
            -1,
            1,
            2.5,
            referenceDate
        ),
        RangeError
    );
});

test("invalid reference date is rejected", () => {
    assert.throws(
        () => calculateSM2(
            4,
            0,
            1,
            2.5,
            new Date("invalid")
        ),
        TypeError
    );
});