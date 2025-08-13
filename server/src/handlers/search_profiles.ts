import { db } from '../db';
import { userProfilesTable, userPhotosTable, userInterestsTable, swipesTable } from '../db/schema';
import { type SearchFilters, type FullUserProfile } from '../schema';
import { eq, and, gte, lte, ne, inArray, sql, notInArray } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';

// Helper function to calculate distance between two coordinates using Haversine formula
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function searchProfiles(filters: SearchFilters): Promise<FullUserProfile[]> {
  try {
    // Get user's own profile to determine their interested_in preference
    const userProfile = await db.select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.id, filters.user_id))
      .limit(1)
      .execute();

    if (userProfile.length === 0) {
      throw new Error('User not found');
    }

    const currentUser = userProfile[0];

    // Get IDs of profiles the user has already swiped on
    const swipedProfiles = await db.select({ swiped_id: swipesTable.swiped_id })
      .from(swipesTable)
      .where(eq(swipesTable.swiper_id, filters.user_id))
      .execute();

    const swipedProfileIds = swipedProfiles.map(s => s.swiped_id);

    // Build conditions array
    const conditions: SQL<unknown>[] = [];

    // Exclude user's own profile
    conditions.push(ne(userProfilesTable.id, filters.user_id));

    // Only include active profiles
    conditions.push(eq(userProfilesTable.is_active, true));

    // Exclude already swiped profiles
    if (swipedProfileIds.length > 0) {
      conditions.push(notInArray(userProfilesTable.id, swipedProfileIds));
    }

    // Filter by gender based on user's interested_in preference
    if (currentUser.interested_in !== 'both') {
      conditions.push(eq(userProfilesTable.gender, currentUser.interested_in));
    }

    // Filter by gender preference if specified
    if (filters.gender) {
      conditions.push(eq(userProfilesTable.gender, filters.gender));
    }

    // Filter by age range
    if (filters.min_age !== undefined) {
      conditions.push(gte(userProfilesTable.age, filters.min_age));
    }

    if (filters.max_age !== undefined) {
      conditions.push(lte(userProfilesTable.age, filters.max_age));
    }

    // Build and execute the query with all conditions
    const potentialMatches = await db.select()
      .from(userProfilesTable)
      .where(conditions.length === 1 ? conditions[0] : and(...conditions))
      .execute();

    // Filter by distance if location is available
    let filteredByDistance = potentialMatches;
    if (filters.max_distance_km && currentUser.location_lat && currentUser.location_lng) {
      filteredByDistance = potentialMatches.filter(profile => {
        if (!profile.location_lat || !profile.location_lng) {
          return false;
        }
        const distance = calculateDistance(
          currentUser.location_lat!,
          currentUser.location_lng!,
          profile.location_lat,
          profile.location_lng
        );
        return distance <= filters.max_distance_km!;
      });
    }

    // Get user IDs for fetching photos and interests
    const userIds = filteredByDistance.map(profile => profile.id);

    if (userIds.length === 0) {
      return [];
    }

    // Fetch photos for all users
    const photos = await db.select()
      .from(userPhotosTable)
      .where(inArray(userPhotosTable.user_id, userIds))
      .execute();

    // Fetch interests for all users
    const interests = await db.select()
      .from(userInterestsTable)
      .where(inArray(userInterestsTable.user_id, userIds))
      .execute();

    // Filter by common interests if specified
    let finalProfiles = filteredByDistance;
    if (filters.interests && filters.interests.length > 0) {
      const userInterestMap = new Map<number, string[]>();
      interests.forEach(interest => {
        if (!userInterestMap.has(interest.user_id)) {
          userInterestMap.set(interest.user_id, []);
        }
        userInterestMap.get(interest.user_id)!.push(interest.interest.toLowerCase());
      });

      const filterInterestsLower = filters.interests.map(i => i.toLowerCase());
      finalProfiles = filteredByDistance.filter(profile => {
        const profileInterests = userInterestMap.get(profile.id) || [];
        return filterInterestsLower.some(interest => 
          profileInterests.includes(interest)
        );
      });
    }

    // Group photos and interests by user_id
    const photosByUser = new Map<number, typeof photos>();
    photos.forEach(photo => {
      if (!photosByUser.has(photo.user_id)) {
        photosByUser.set(photo.user_id, []);
      }
      photosByUser.get(photo.user_id)!.push(photo);
    });

    const interestsByUser = new Map<number, typeof interests>();
    interests.forEach(interest => {
      if (!interestsByUser.has(interest.user_id)) {
        interestsByUser.set(interest.user_id, []);
      }
      interestsByUser.get(interest.user_id)!.push(interest);
    });

    // Build the final result
    const result: FullUserProfile[] = finalProfiles.map(profile => ({
      profile,
      photos: photosByUser.get(profile.id) || [],
      interests: interestsByUser.get(profile.id) || []
    }));

    return result;
  } catch (error) {
    console.error('Profile search failed:', error);
    throw error;
  }
}