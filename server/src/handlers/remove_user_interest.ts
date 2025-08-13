import { db } from '../db';
import { userInterestsTable } from '../db/schema';
import { eq } from 'drizzle-orm';

export async function removeUserInterest(interestId: number): Promise<boolean> {
  try {
    // Delete the interest record by ID
    const result = await db.delete(userInterestsTable)
      .where(eq(userInterestsTable.id, interestId))
      .execute();

    // Check if any rows were affected (deleted)
    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    console.error('Interest removal failed:', error);
    throw error;
  }
}