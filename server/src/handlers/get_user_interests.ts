import { db } from '../db';
import { userInterestsTable } from '../db/schema';
import { type UserInterest } from '../schema';
import { eq, asc } from 'drizzle-orm';

export const getUserInterests = async (userId: number): Promise<UserInterest[]> => {
  try {
    // Fetch all interests for the user, ordered by creation date
    const result = await db.select()
      .from(userInterestsTable)
      .where(eq(userInterestsTable.user_id, userId))
      .orderBy(asc(userInterestsTable.created_at))
      .execute();

    return result;
  } catch (error) {
    console.error('Failed to get user interests:', error);
    throw error;
  }
};