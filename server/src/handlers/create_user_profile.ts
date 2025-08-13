import { db } from '../db';
import { userProfilesTable } from '../db/schema';
import { type CreateUserProfileInput, type UserProfile } from '../schema';

export async function createUserProfile(input: CreateUserProfileInput): Promise<UserProfile> {
  try {
    // Insert user profile record
    const result = await db.insert(userProfilesTable)
      .values({
        email: input.email,
        name: input.name,
        age: input.age,
        bio: input.bio,
        gender: input.gender,
        interested_in: input.interested_in,
        location_lat: input.location_lat,
        location_lng: input.location_lng,
        city: input.city,
        is_active: true, // Default to active
        updated_at: new Date() // Set updated_at to current time
      })
      .returning()
      .execute();

    // Return the created user profile
    return result[0];
  } catch (error) {
    console.error('User profile creation failed:', error);
    throw error;
  }
}