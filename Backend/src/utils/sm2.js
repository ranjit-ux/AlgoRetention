export const calculateSM2 = (
    quality,
    repetition,
    interval,
    easinessFactor,
    currentDate = new Date()
) => {
    if (![0, 3, 4, 5].includes(quality)) {
        throw new RangeError(
            "Quality must be 0, 3, 4 or 5"
        );
    }

    if (!Number.isInteger(repetition) || repetition < 0) {
        throw new RangeError(
            "Repetition must be a non-negative integer"
        );
    }

    if (!Number.isFinite(interval) || interval < 1) {
        throw new RangeError(
            "Interval must be a finite number greater than or equal to 1"
        );
    }

    if (
        !Number.isFinite(easinessFactor) ||
        easinessFactor < 1.3
    ) {
        throw new RangeError(
            "Easiness factor must be a finite number greater than or equal to 1.3"
        );
    }

    if (
        !(currentDate instanceof Date) ||
        Number.isNaN(currentDate.getTime())
    ) {
        throw new TypeError(
            "currentDate must be a valid Date"
        );
    }

    let newRepetition = repetition;
    let newInterval = interval;
    let newEF = easinessFactor;

    if (quality < 3) {
        newRepetition = 0;
        newInterval = 1;
    } else {
        if (newRepetition === 0) {
            newInterval = 3;
        } else if (newRepetition === 1) {
            newInterval = 8;
        } else {
            newInterval = Math.round(
                newInterval * newEF
            );
        }

        newRepetition += 1;
    }

    newEF = newEF + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

    if (newEF < 1.3) {
        newEF = 1.3;
    }

    const nextRevisionDate = new Date(currentDate);

    nextRevisionDate.setDate(nextRevisionDate.getDate() + newInterval);

    return {
        repetition: newRepetition,
        interval: newInterval,
        easinessFactor: Number(
            newEF.toFixed(2)
        ),
        nextRevisionDate,
    };
};