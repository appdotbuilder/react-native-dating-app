import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable, userPhotosTable, userInterestsTable, swipesTable } from '../db/schema';
import { type SearchFilters, type CreateUserProfileInput } from '../schema';
import { searchProfiles } from '../handlers/search_profiles';
import { eq } from 'drizzle-orm';

// Test data
const user1Data: CreateUserProfileInput = {
  email: 'user1@example.com',
  name: 'Alice',
  age: 25,
  bio: 'Love hiking and photography',
  gender: 'female',
  interested_in: 'male',
  location_lat: 40.7128,
  location_lng: -74.0060,
  city: 'New York'
};

const user2Data: CreateUserProfileInput = {
  email: 'user2@example.com',
  name: 'Bob',
  age: 28,
  bio: 'Software developer',
  gender: 'male',
  interested_in: 'female',
  location_lat: 40.7589,
  location_lng: -73.9851,
  city: 'New York'
};

const user3Data: CreateUserProfileInput = {
  email: 'user3@example.com',
  name: 'Charlie',
  age: 35,
  bio: 'Artist and musician',
  gender: 'male',
  interested_in: 'female',
  location_lat: 34.0522,
  location_lng: -118.2437,
  city: 'Los Angeles'
};

const user4Data: CreateUserProfileInput = {
  email: 'user4@example.com',
  name: 'Diana',
  age: 22,
  bio: 'Student',
  gender: 'female',
  interested_in: 'both',
  location_lat: 40.7300,
  location_lng: -74.0000,
  city: 'New York'
};

describe('searchProfiles', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should find potential matches based on gender preference', async () => {
    // Create test users
    const users = await db.insert(userProfilesTable)
      .values([user1Data, user2Data, user3Data, user4Data])
      .returning()
      .execute();

    const [user1, user2, user3, user4] = users;

    const filters: SearchFilters = {
      user_id: user1.id // Alice looking for males
    };

    const result = await searchProfiles(filters);

    // Should return Bob and Charlie (males), not Diana (female, but Alice is interested in males)
    expect(result).toHaveLength(2);
    
    const profileIds = result.map(p => p.profile.id);
    expect(profileIds).toContain(user2.id); // Bob
    expect(profileIds).toContain(user3.id); // Charlie
    expect(profileIds).not.toContain(user1.id); // Not Alice herself
    expect(profileIds).not.toContain(user4.id); // Not Diana
  });

  it('should filter by age range', async () => {
    const users = await db.insert(userProfilesTable)
      .values([user1Data, user2Data, user3Data, user4Data])
      .returning()
      .execute();

    const [user1] = users;

    const filters: SearchFilters = {
      user_id: user1.id,
      min_age: 25,
      max_age: 30
    };

    const result = await searchProfiles(filters);

    // Should only return Bob (age 28), not Charlie (age 35) or Diana (age 22)
    expect(result).toHaveLength(1);
    expect(result[0].profile.name).toBe('Bob');
    expect(result[0].profile.age).toBe(28);
  });

  it('should exclude already swiped profiles', async () => {
    const users = await db.insert(userProfilesTable)
      .values([user1Data, user2Data, user3Data])
      .returning()
      .execute();

    const [user1, user2, user3] = users;

    // Alice already swiped on Bob
    await db.insert(swipesTable)
      .values({
        swiper_id: user1.id,
        swiped_id: user2.id,
        is_like: true
      })
      .execute();

    const filters: SearchFilters = {
      user_id: user1.id
    };

    const result = await searchProfiles(filters);

    // Should only return Charlie, not Bob (already swiped)
    expect(result).toHaveLength(1);
    expect(result[0].profile.name).toBe('Charlie');
  });

  it('should filter by distance', async () => {
    const users = await db.insert(userProfilesTable)
      .values([user1Data, user2Data, user3Data])
      .returning()
      .execute();

    const [user1] = users;

    const filters: SearchFilters = {
      user_id: user1.id,
      max_distance_km: 50 // 50km radius
    };

    const result = await searchProfiles(filters);

    // Should return Bob (in NYC, close to Alice) but not Charlie (in LA, far away)
    expect(result).toHaveLength(1);
    expect(result[0].profile.name).toBe('Bob');
    expect(result[0].profile.city).toBe('New York');
  });

  it('should filter by common interests', async () => {
    const users = await db.insert(userProfilesTable)
      .values([user1Data, user2Data, user3Data])
      .returning()
      .execute();

    const [user1, user2, user3] = users;

    // Add interests
    await db.insert(userInterestsTable)
      .values([
        { user_id: user1.id, interest: 'hiking' },
        { user_id: user1.id, interest: 'photography' },
        { user_id: user2.id, interest: 'programming' },
        { user_id: user2.id, interest: 'hiking' },
        { user_id: user3.id, interest: 'music' },
        { user_id: user3.id, interest: 'art' }
      ])
      .execute();

    const filters: SearchFilters = {
      user_id: user1.id,
      interests: ['hiking']
    };

    const result = await searchProfiles(filters);

    // Should only return Bob (has hiking interest), not Charlie
    expect(result).toHaveLength(1);
    expect(result[0].profile.name).toBe('Bob');
    
    // Check that interests are included
    expect(result[0].interests).toHaveLength(2);
    const interestNames = result[0].interests.map(i => i.interest);
    expect(interestNames).toContain('hiking');
    expect(interestNames).toContain('programming');
  });

  it('should include photos and interests in results', async () => {
    const users = await db.insert(userProfilesTable)
      .values([user1Data, user2Data])
      .returning()
      .execute();

    const [user1, user2] = users;

    // Add photos
    await db.insert(userPhotosTable)
      .values([
        {
          user_id: user2.id,
          photo_url: 'https://example.com/photo1.jpg',
          is_primary: true,
          display_order: 1
        },
        {
          user_id: user2.id,
          photo_url: 'https://example.com/photo2.jpg',
          is_primary: false,
          display_order: 2
        }
      ])
      .execute();

    // Add interests
    await db.insert(userInterestsTable)
      .values([
        { user_id: user2.id, interest: 'programming' },
        { user_id: user2.id, interest: 'gaming' }
      ])
      .execute();

    const filters: SearchFilters = {
      user_id: user1.id
    };

    const result = await searchProfiles(filters);

    expect(result).toHaveLength(1);
    
    const profile = result[0];
    expect(profile.profile.name).toBe('Bob');
    
    // Check photos
    expect(profile.photos).toHaveLength(2);
    expect(profile.photos[0].photo_url).toBe('https://example.com/photo1.jpg');
    expect(profile.photos[0].is_primary).toBe(true);
    
    // Check interests
    expect(profile.interests).toHaveLength(2);
    const interestNames = profile.interests.map(i => i.interest);
    expect(interestNames).toContain('programming');
    expect(interestNames).toContain('gaming');
  });

  it('should exclude inactive profiles', async () => {
    const inactiveUser = {
      ...user2Data,
      email: 'inactive@example.com'
    };

    const users = await db.insert(userProfilesTable)
      .values([user1Data, inactiveUser])
      .returning()
      .execute();

    const [user1, user2] = users;

    // Set user2 as inactive
    await db.update(userProfilesTable)
      .set({ is_active: false })
      .where(eq(userProfilesTable.id, user2.id))
      .execute();

    const filters: SearchFilters = {
      user_id: user1.id
    };

    const result = await searchProfiles(filters);

    // Should return empty array since Bob is inactive
    expect(result).toHaveLength(0);
  });

  it('should handle user with interested_in both genders', async () => {
    const users = await db.insert(userProfilesTable)
      .values([user1Data, user2Data, user4Data])
      .returning()
      .execute();

    const [, , user4] = users;

    const filters: SearchFilters = {
      user_id: user4.id // Diana interested in both
    };

    const result = await searchProfiles(filters);

    // Should return both Alice and Bob
    expect(result).toHaveLength(2);
    
    const names = result.map(p => p.profile.name);
    expect(names).toContain('Alice');
    expect(names).toContain('Bob');
  });

  it('should handle case-insensitive interest matching', async () => {
    const users = await db.insert(userProfilesTable)
      .values([user1Data, user2Data])
      .returning()
      .execute();

    const [user1, user2] = users;

    // Add interests with different cases
    await db.insert(userInterestsTable)
      .values([
        { user_id: user2.id, interest: 'HIKING' }, // Uppercase
      ])
      .execute();

    const filters: SearchFilters = {
      user_id: user1.id,
      interests: ['hiking'] // Lowercase
    };

    const result = await searchProfiles(filters);

    // Should match despite case difference
    expect(result).toHaveLength(1);
    expect(result[0].profile.name).toBe('Bob');
  });

  it('should return empty array when no matches found', async () => {
    const users = await db.insert(userProfilesTable)
      .values([user1Data])
      .returning()
      .execute();

    const [user1] = users;

    const filters: SearchFilters = {
      user_id: user1.id,
      min_age: 50 // No users this old
    };

    const result = await searchProfiles(filters);

    expect(result).toHaveLength(0);
  });

  it('should throw error for non-existent user', async () => {
    const filters: SearchFilters = {
      user_id: 999 // Non-existent user
    };

    await expect(searchProfiles(filters)).rejects.toThrow(/User not found/i);
  });
});