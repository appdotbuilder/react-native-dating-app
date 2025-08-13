import { db } from '../db';
import { userPhotosTable } from '../db/schema';
import { type UpdateUserPhotoInput, type UserPhoto } from '../schema';
import { eq, and, ne } from 'drizzle-orm';

export const updateUserPhoto = async (input: UpdateUserPhotoInput): Promise<UserPhoto> => {
  try {
    // First, fetch the current photo to get user_id and validate existence
    const currentPhoto = await db.select()
      .from(userPhotosTable)
      .where(eq(userPhotosTable.id, input.id))
      .execute();

    if (currentPhoto.length === 0) {
      throw new Error(`Photo with id ${input.id} not found`);
    }

    const photo = currentPhoto[0];

    // If setting this photo as primary, unset all other photos for this user
    if (input.is_primary === true) {
      await db.update(userPhotosTable)
        .set({ is_primary: false })
        .where(
          and(
            eq(userPhotosTable.user_id, photo.user_id),
            ne(userPhotosTable.id, input.id)
          )
        )
        .execute();
    }

    // Update the photo with the new values
    const updateData: any = {};
    
    if (input.is_primary !== undefined) {
      updateData.is_primary = input.is_primary;
    }
    
    if (input.display_order !== undefined) {
      updateData.display_order = input.display_order;
    }

    // Only perform update if there are fields to update
    if (Object.keys(updateData).length === 0) {
      // No changes requested, return current photo
      return {
        id: photo.id,
        user_id: photo.user_id,
        photo_url: photo.photo_url,
        is_primary: photo.is_primary,
        display_order: photo.display_order,
        created_at: photo.created_at
      };
    }

    const result = await db.update(userPhotosTable)
      .set(updateData)
      .where(eq(userPhotosTable.id, input.id))
      .returning()
      .execute();

    const updatedPhoto = result[0];
    return {
      id: updatedPhoto.id,
      user_id: updatedPhoto.user_id,
      photo_url: updatedPhoto.photo_url,
      is_primary: updatedPhoto.is_primary,
      display_order: updatedPhoto.display_order,
      created_at: updatedPhoto.created_at
    };
  } catch (error) {
    console.error('Photo update failed:', error);
    throw error;
  }
};