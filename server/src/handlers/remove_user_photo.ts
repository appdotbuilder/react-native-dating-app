import { db } from '../db';
import { userPhotosTable } from '../db/schema';
import { eq } from 'drizzle-orm';

export async function removeUserPhoto(photoId: number): Promise<boolean> {
  try {
    // Delete the photo record
    const result = await db.delete(userPhotosTable)
      .where(eq(userPhotosTable.id, photoId))
      .returning()
      .execute();

    // Return true if a photo was successfully deleted, false otherwise
    return result.length > 0;
  } catch (error) {
    console.error('Photo removal failed:', error);
    throw error;
  }
}