import { db } from '../db';
import { userProfilesTable, userPhotosTable, userInterestsTable } from '../db/schema';
import { type FullUserProfile } from '../schema';
import { eq, and, asc } from 'drizzle-orm';

export async function getUserProfile(userId: number): Promise<FullUserProfile | null> {
  try {
    // Get user profile - only return active users
    const profileResult = await db.select()
      .from(userProfilesTable)
      .where(and(
        eq(userProfilesTable.id, userId),
        eq(userProfilesTable.is_active, true)
      ))
      .execute();

    if (profileResult.length === 0) {
      return null;
    }

    const profile = profileResult[0];

    // Get user photos ordered by display_order
    const photos = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.user_id, userId))
      .orderBy(asc(userPhotosTable.display_order))
      .execute();

    // Get user interests ordered by creation date
    const interests = await db.select()
      .from(userInterestsTable)
      .where(eq(userInterestsTable.user_id, userId))
      .orderBy(asc(userInterestsTable.created_at))
      .execute();

    return {
      profile,
      photos,
      interests
    };
  } catch (error) {
    console.error('Get user profile failed:', error);
    throw error;
  }
}