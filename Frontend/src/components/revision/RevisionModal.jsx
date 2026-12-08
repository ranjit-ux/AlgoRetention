import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { revisionProblem } from "@/services/revisionApi";
import { useRef, useState } from "react";
import { recordBrainInteraction } from "@/services/brainApi";

const RevisionModal = ({
    open,
    setOpen,
    problem,
    onRevisionComplete,
    completionContext,
}) => {
    const [isRevised, setIsRevised] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    // Reuse the same key if the same review attempt is retried.
    const idempotencyKeyRef = useRef(null);
    const submittingRef = useRef(false);

    const handleOpenChange = (nextOpen) => {
        if (submittingRef.current) {
            return;
        }

        if (!nextOpen) {
            setIsRevised(false);
            setErrorMessage("");
            idempotencyKeyRef.current = null;
        }

        setOpen(nextOpen);
    };

    const handleReview = async (quality) => {
        if (!problem?._id || !isRevised || submittingRef.current) {
            return;
        }

        submittingRef.current = true;
        setIsSubmitting(true);
        setErrorMessage("");

        // Create once per review attempt; retain on failure for retries.
        if (!idempotencyKeyRef.current) {
            idempotencyKeyRef.current = crypto.randomUUID();
        }

        try {
            await revisionProblem(
                problem._id,
                quality,
                idempotencyKeyRef.current
            );

            // Revision persistence succeeded. The review attempt is complete.
            idempotencyKeyRef.current = null;
            setIsRevised(false);
            setErrorMessage("");

            // Refresh the revision queue.
            onRevisionComplete?.();

            // Record Brain completion independently.
            // A tracking failure must never turn a successful revision into a failure.
            if (
                completionContext?.recommendationId &&
                completionContext?.recommendation
            ) {
                recordBrainInteraction({
                    event: "completed",
                    recommendationId: completionContext.recommendationId,
                    recommendation: completionContext.recommendation,
                }).catch((err) => {
                    console.warn(
                        "Revision saved, but failed to record Brain completion:",
                        err
                    );
                });
            }

            setOpen(false);
        } catch (error) {
            console.error("Failed to record revision:", error);

            const status = error?.response?.status;

            if (status === 409) {
                setErrorMessage(
                    "This review key conflicts with another request. Close and reopen the revision dialog before trying again."
                );
            } else {
                setErrorMessage(
                    error?.response?.data?.message ||
                    "Couldn't save your revision. Please try again."
                );
            }
        } finally {
            submittingRef.current = false;
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={handleOpenChange}
        >
            <DialogContent className="sm:max-w-md rounded-3xl">
                <DialogHeader>
                    <DialogTitle>
                        Complete Revision
                    </DialogTitle>
                </DialogHeader>

                {!problem ? (
                    <p className="text-sm text-muted-foreground">
                        Select a problem to record a revision.
                    </p>
                ) : (
                    <div className="space-y-6 py-2">
                        <div className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                checked={isRevised}
                                disabled={isSubmitting}
                                onChange={(event) =>
                                    setIsRevised(event.target.checked)
                                }
                                className="h-4 w-4 cursor-pointer"
                            />

                            <span className="text-sm font-medium">
                                I revised this problem
                            </span>
                        </div>

                        <div className="pt-2">
                            <p className="font-medium mb-3 text-center">
                                How well did you remember?
                            </p>

                            <div className="grid grid-cols-2 gap-3">
                                <Button
                                    disabled={!isRevised || isSubmitting}
                                    variant="destructive"
                                    onClick={() => handleReview(0)}
                                >
                                    Again
                                </Button>

                                <Button
                                    disabled={!isRevised || isSubmitting}
                                    variant="secondary"
                                    onClick={() => handleReview(3)}
                                >
                                    Hard
                                </Button>

                                <Button
                                    disabled={!isRevised || isSubmitting}
                                    className="bg-amber-500 hover:bg-amber-600"
                                    onClick={() => handleReview(4)}
                                >
                                    Good
                                </Button>

                                <Button
                                    disabled={!isRevised || isSubmitting}
                                    className="bg-emerald-500 hover:bg-emerald-600"
                                    onClick={() => handleReview(5)}
                                >
                                    Easy
                                </Button>
                            </div>
                        </div>

                        {isSubmitting && (
                            <p
                                role="status"
                                className="text-sm text-muted-foreground text-center"
                            >
                                Saving your revision...
                            </p>
                        )}

                        {errorMessage && (
                            <p
                                role="alert"
                                className="text-sm text-destructive text-center"
                            >
                                {errorMessage}
                            </p>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default RevisionModal;