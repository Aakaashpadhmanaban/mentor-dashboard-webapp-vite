import { writeBatch, doc, DocumentData, Firestore } from 'firebase/firestore';

export interface WriteOperation {
    type: 'set' | 'update' | 'delete';
    collection: string;
    id: string;
    data?: DocumentData;
}

/**
 * Executes a large number of write operations by chunking them into batches of 500.
 * This is necessary to avoid hitting Firestore's batch size limit.
 * @param db The Firestore instance.
 * @param operations An array of write operations to perform.
 */
export const executeChunkedWrites = async (db: Firestore, operations: WriteOperation[]): Promise<void> => {
    if (operations.length === 0) {
        return;
    }

    const MAX_WRITES_PER_BATCH = 500;
    const chunks: WriteOperation[][] = [];

    for (let i = 0; i < operations.length; i += MAX_WRITES_PER_BATCH) {
        chunks.push(operations.slice(i, i + MAX_WRITES_PER_BATCH));
    }

    const batchPromises = chunks.map(chunk => {
        const batch = writeBatch(db);
        chunk.forEach(op => {
            const docRef = doc(db, op.collection, op.id);
            switch (op.type) {
                case 'set':
                    if (op.data) batch.set(docRef, op.data);
                    break;
                case 'update':
                     if (op.data) batch.update(docRef, op.data);
                    break;
                case 'delete':
                    batch.delete(docRef);
                    break;
            }
        });
        return batch.commit();
    });

    await Promise.all(batchPromises);
};
