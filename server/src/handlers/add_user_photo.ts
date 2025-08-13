import { db } from '../db';
import { userPhotosTable, userProfilesTable } from '../db/schema';
import { type AddUserPhotoInput, type UserPhoto } from '../schema';
import { eq } from 'drizzle-orm';

export async function addUserPhoto(input: AddUserPhotoInput): Promise<UserPhoto> {
  try {
    // First verify that the user exists
    const existingUser = await db.select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.id, input.user_id))
      .execute();

    if (existingUser.length === 0) {
      throw new Error('User not found');
    }

    // Handle primary photo logic - if setting as primary, remove primary status from other photos
    if (input.is_primary) {
      await db.update(userPhotosTable)
        .set({ is_primary: false })
        .where(eq(userPhotosTable.user_id, input.user_id))
        .execute();
    }

    // Auto-assign display_order if not provided
    let displayOrder = input.display_order;
    if (displayOrder === undefined) {
      // Get the highest display_order for this user and increment by 1
      const existingPhotos = await db.select()
        .from(userPhotosTable)
        .where(eq(userPhotosTable.user_id, input.user_id))
        .execute();
      
      displayOrder = existingPhotos.length > 0 
        ? Math.max(...existingPhotos.map(p => p.display_order)) + 1 
        : 0;
    }

    // Insert the new photo
    const result = await db.insert(userPhotosTable)
      .values({
        user_id: input.user_id,
        photo_url: input.photo_url,
        is_primary: input.is_primary || false,
        display_order: displayOrder
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Add user photo failed:', error);
    throw error;
  }
}