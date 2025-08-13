import { db } from '../db';
import { userPhotosTable } from '../db/schema';
import { type UserPhoto } from '../schema';
import { eq, asc } from 'drizzle-orm';

export async function getUserPhotos(userId: number): Promise<UserPhoto[]> {
  try {
    // Fetch all photos for the user, ordered by display_order
    const results = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.user_id, userId))
      .orderBy(asc(userPhotosTable.display_order))
      .execute();

    return results;
  } catch (error) {
    console.error('Failed to fetch user photos:', error);
    throw error;
  }
}