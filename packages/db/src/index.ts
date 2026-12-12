import { randomUUID } from "node:crypto";
import { MongoClient, type Db, type Document, type Filter, type Sort } from "mongodb";

let client: MongoClient;
let database: Db;

export async function connectDatabase(uri: string, name: string) {
    client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000, ignoreUndefined: true });
    try {
        await client.connect();
        database = client.db(name);
        await Promise.all([
            database.collection("users").createIndex({ email: 1 }, { unique: true }),
            database.collection("workflows").createIndex({ userId: 1, updatedAt: -1 }),
            database.collection("credentials").createIndex({ userId: 1, createdAt: -1 }),
            database.collection("executions").createIndex({ workflowId: 1, endedAt: -1 }),
            database.collection("nodeExecutions").createIndex({ executionId: 1, nodeId: 1 }),
        ]);
    } catch (error) {
        await client.close();
        throw error;
    }
}

export const ExecutionStatus = {
    PENDING: "PENDING",
    RUNNING: "RUNNING",
    SUCCESS: "SUCCESS",
    FAILED: "FAILED",
} as const;

export type Platform = "telegram";

type StoredDocument = Document & { _id: string };
type Selection = Record<string, boolean>;
type Query = {
    where?: Filter<StoredDocument>;
    select?: Selection;
    orderBy?: Record<string, "asc" | "desc">;
};

function projection(select?: Selection) {
    return { ...select, _id: 0 };
}

function documents(name: string, defaults: () => Document = () => ({})) {
    const collection = () => database.collection<StoredDocument>(name);
    return {
        async create({ data, select }: { data: Document; select?: Selection }): Promise<Document> {
            const document = { ...defaults(), ...data, id: randomUUID() };
            await collection().insertOne({ ...document, _id: document.id });
            return select
                ? Object.fromEntries(Object.entries(document).filter(([key]) => select[key]))
                : document;
        },
        findFirst({ where = {}, select }: Query) {
            return collection().findOne(where, { projection: projection(select) });
        },
        findMany({ where = {}, select, orderBy = {} }: Query) {
            const sort: Sort = Object.entries(orderBy).map(([key, direction]) => [key, direction === "asc" ? 1 : -1] as const);
            return collection().find(where, { projection: projection(select), sort }).toArray();
        },
        update({ where, data }: { where: Filter<StoredDocument>; data: Document }) {
            return collection().findOneAndUpdate(where, { $set: data }, {
                returnDocument: "after",
                projection: projection(),
            });
        },
        delete({ where }: { where: Filter<StoredDocument> }) {
            return collection().deleteOne(where);
        },
    };
}

const timestamps = () => ({ createdAt: new Date(), updatedAt: new Date() });

export const records = {
    user: documents("users", () => ({ createdAt: new Date() })),
    workflow: documents("workflows", timestamps),
    credential: documents("credentials", timestamps),
    trigger: documents("triggers", timestamps),
    execution: documents("executions", () => ({
        startedAt: new Date(),
        endedAt: null,
        status: ExecutionStatus.PENDING,
    })),
    nodeExecution: documents("nodeExecutions", () => ({ startedAt: new Date() })),
};

export async function deleteWorkflowRecords(id: string, userId: string) {
    return client.withSession(session => session.withTransaction(async () => {
        const { deletedCount } = await database.collection("workflows").deleteOne({ id, userId }, { session });
        if (!deletedCount) return false;
        const executions = database.collection("executions");
        const related = await executions.find({ workflowId: id }, { session, projection: { id: 1 } }).toArray();
        await database.collection("nodeExecutions").deleteMany({ executionId: { $in: related.map(run => run.id) } }, { session });
        await executions.deleteMany({ workflowId: id }, { session });
        return true;
    }));
}
