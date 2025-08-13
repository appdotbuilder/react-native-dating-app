import { db } from '../db';
import { matchesTable, userProfilesTable, userPhotosTable, userInterestsTable } from '../db/schema';
import { type FullUserProfile } from '../schema';
import { eq, and, or, asc } from 'drizzle-orm';

export const getMatches = async (userId: number): Promise<FullUserProfile[]> => {
  try {
    // Get all active matches for the user (where user is either user1 or user2)
    const matchesQuery = await db
      .select()
      .from(matchesTable)
      .innerJoin(
        userProfilesTable,
        or(
          and(
            eq(matchesTable.user1_id, userId),
            eq(matchesTable.user2_id, userProfilesTable.id)
          ),
          and(
            eq(matchesTable.user2_id, userId),
            eq(matchesTable.user1_id, userProfilesTable.id)
          )
        )
      )
      .where(eq(matchesTable.is_active, true))
      .execute();

    // Extract matched user profiles
    const matchedProfiles = matchesQuery.map(result => result.user_profiles);

    // Get photos and interests for each matched user
    const fullProfiles: FullUserProfile[] = [];

    for (const profile of matchedProfiles) {
      // Get photos for this user, ordered by display_order
      const photos = await db
        .select()
        .from(userPhotosTable)
        .where(eq(userPhotosTable.user_id, profile.id))
        .orderBy(asc(userPhotosTable.display_order))
        .execute();

      // Get interests for this user
      const interests = await db
        .select()
        .from(userInterestsTable)
        .where(eq(userInterestsTable.user_id, profile.id))
        .execute();

      // Convert numeric fields for profile (location_lat and location_lng are real columns)
      const fullProfile: FullUserProfile = {
        profile: {
          ...profile,
          location_lat: profile.location_lat ? parseFloat(profile.location_lat.toString()) : null,
          location_lng: profile.location_lng ? parseFloat(profile.location_lng.toString()) : null
        },
        photos,
        interests
      };

      fullProfiles.push(fullProfile);
    }

    return fullProfiles;
  } catch (error) {
    console.error('Get matches failed:', error);
    throw error;
  }
};