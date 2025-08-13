import { db } from '../db';
import { matchesTable } from '../db/schema';
import { eq, and, or } from 'drizzle-orm';

export async function unmatchUser(userId: number, matchedUserId: number): Promise<boolean> {
  try {
    // Update the match to set is_active to false
    // Handle both directions since matches can be stored as (user1, user2) or (user2, user1)
    const result = await db.update(matchesTable)
      .set({
        is_active: false
      })
      .where(
        and(
          or(
            and(
              eq(matchesTable.user1_id, userId),
              eq(matchesTable.user2_id, matchedUserId)
            ),
            and(
              eq(matchesTable.user1_id, matchedUserId),
              eq(matchesTable.user2_id, userId)
            )
          ),
          eq(matchesTable.is_active, true)
        )
      )
      .execute();

    // Return true if at least one match was updated
    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    console.error('Unmatch user failed:', error);
    throw error;
  }
}