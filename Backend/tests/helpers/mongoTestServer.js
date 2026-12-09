
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { MongoMemoryReplSet } from "mongodb-memory-server";

const ROOT_DIR = "D:\\MongoTemp\\laddr-tests";
const BINARY_DIR = path.join(ROOT_DIR, "binaries");

export async function createTestReplicaSet(testName) {
    if (!/^[a-z0-9-]+$/i.test(testName)) {
        throw new Error("Invalid MongoDB test name.");
    }

    const dbPath = path.join(ROOT_DIR, testName);

    await mkdir(BINARY_DIR, { recursive: true });

    // Remove only this test suite's previous temporary database.
    await rm(dbPath, {
        recursive: true,
        force: true,
    });

    await mkdir(dbPath, {
        recursive: true,
    });

    const replicaSet = await MongoMemoryReplSet.create({
        binary: {
            downloadDir: BINARY_DIR,
        },
        instanceOpts: [
            {
                dbPath,
            },
        ],
        replSet: {
            count: 1,
            storageEngine: "wiredTiger",
        },
    });

    return replicaSet;
}
