import { db } from '../db';
import { userProfilesTable } from '../db/schema';
import { type UpdateUserProfileInput, type UserProfile } from '../schema';
import { eq } from 'drizzle-orm';

export const updateUserProfile = async (input: UpdateUserProfileInput): Promise<UserProfile> => {
  try {
    // Build update object with only provided fields
    const updateData: any = {
      updated_at: new Date()
    };

    // Only include fields that are explicitly provided
    if (input.name !== undefined) {
      updateData.name = input.name;
    }
    if (input.age !== undefined) {
      updateData.age = input.age;
    }
    if (input.bio !== undefined) {
      updateData.bio = input.bio;
    }
    if (input.gender !== undefined) {
      updateData.gender = input.gender;
    }
    if (input.interested_in !== undefined) {
      updateData.interested_in = input.interested_in;
    }
    if (input.location_lat !== undefined) {
      updateData.location_lat = input.location_lat;
    }
    if (input.location_lng !== undefined) {
      updateData.location_lng = input.location_lng;
    }
    if (input.city !== undefined) {
      updateData.city = input.city;
    }
    if (input.is_active !== undefined) {
      updateData.is_active = input.is_active;
    }

    // Update user profile record
    const result = await db.update(userProfilesTable)
      .set(updateData)
      .where(eq(userProfilesTable.id, input.id))
      .returning()
      .execute();

    if (result.length === 0) {
      throw new Error(`User profile with ID ${input.id} not found`);
    }

    return result[0];
  } catch (error) {
    console.error('User profile update failed:', error);
    throw error;
  }
};