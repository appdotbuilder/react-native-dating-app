import { db } from '../db';
import { swipesTable, matchesTable } from '../db/schema';
import { type SwipeActionInput, type Match } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function swipeProfile(input: SwipeActionInput): Promise<{ isMatch: boolean; match?: Match }> {
  try {
    // Check if user has already swiped on this profile
    const existingSwipe = await db.select()
      .from(swipesTable)
      .where(and(
        eq(swipesTable.swiper_id, input.swiper_id),
        eq(swipesTable.swiped_id, input.swiped_id)
      ))
      .execute();

    // Prevent duplicate swipes
    if (existingSwipe.length > 0) {
      throw new Error('User has already swiped on this profile');
    }

    // Record the swipe
    await db.insert(swipesTable)
      .values({
        swiper_id: input.swiper_id,
        swiped_id: input.swiped_id,
        is_like: input.is_like
      })
      .execute();

    // If this was a like, check if the other user has also liked this user (match check)
    if (input.is_like) {
      const reciprocalLike = await db.select()
        .from(swipesTable)
        .where(and(
          eq(swipesTable.swiper_id, input.swiped_id),
          eq(swipesTable.swiped_id, input.swiper_id),
          eq(swipesTable.is_like, true)
        ))
        .execute();

      // If there's a reciprocal like, create a match
      if (reciprocalLike.length > 0) {
        // Check if match already exists to avoid duplicates
        const existingMatch = await db.select()
          .from(matchesTable)
          .where(and(
            eq(matchesTable.user1_id, Math.min(input.swiper_id, input.swiped_id)),
            eq(matchesTable.user2_id, Math.max(input.swiper_id, input.swiped_id))
          ))
          .execute();

        if (existingMatch.length === 0) {
          // Create new match with consistent user ordering (smaller id as user1)
          const matchResult = await db.insert(matchesTable)
            .values({
              user1_id: Math.min(input.swiper_id, input.swiped_id),
              user2_id: Math.max(input.swiper_id, input.swiped_id)
            })
            .returning()
            .execute();

          const match = matchResult[0];
          return { isMatch: true, match };
        }
      }
    }

    return { isMatch: false };
  } catch (error) {
    console.error('Swipe operation failed:', error);
    throw error;
  }
}