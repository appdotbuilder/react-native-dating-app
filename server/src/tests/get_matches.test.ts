import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable, matchesTable, userPhotosTable, userInterestsTable } from '../db/schema';
import { getMatches } from '../handlers/get_matches';

describe('getMatches', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when user has no matches', async () => {
    // Create a user with no matches
    const [user] = await db.insert(userProfilesTable).values({
      email: 'lonely@test.com',
      name: 'Lonely User',
      age: 25,
      bio: 'Looking for matches',
      gender: 'male',
      interested_in: 'female',
      location_lat: 40.7128,
      location_lng: -74.0060,
      city: 'New York'
    }).returning().execute();

    const result = await getMatches(user.id);
    
    expect(result).toEqual([]);
  });

  it('should return active matches where user is user1', async () => {
    // Create test users
    const [user1] = await db.insert(userProfilesTable).values({
      email: 'user1@test.com',
      name: 'User One',
      age: 25,
      bio: 'First user',
      gender: 'male',
      interested_in: 'female',
      location_lat: 40.7128,
      location_lng: -74.0060,
      city: 'New York'
    }).returning().execute();

    const [user2] = await db.insert(userProfilesTable).values({
      email: 'user2@test.com',
      name: 'User Two',
      age: 27,
      bio: 'Second user',
      gender: 'female',
      interested_in: 'male',
      location_lat: 40.7580,
      location_lng: -73.9855,
      city: 'New York'
    }).returning().execute();

    // Create a match where user1 is user1_id
    await db.insert(matchesTable).values({
      user1_id: user1.id,
      user2_id: user2.id,
      is_active: true
    }).execute();

    const result = await getMatches(user1.id);
    
    expect(result).toHaveLength(1);
    expect(result[0].profile.id).toEqual(user2.id);
    expect(result[0].profile.name).toEqual('User Two');
    expect(result[0].profile.email).toEqual('user2@test.com');
    expect(result[0].photos).toEqual([]);
    expect(result[0].interests).toEqual([]);
  });

  it('should return active matches where user is user2', async () => {
    // Create test users
    const [user1] = await db.insert(userProfilesTable).values({
      email: 'user1@test.com',
      name: 'User One',
      age: 25,
      bio: 'First user',
      gender: 'male',
      interested_in: 'female',
      location_lat: 40.7128,
      location_lng: -74.0060,
      city: 'New York'
    }).returning().execute();

    const [user2] = await db.insert(userProfilesTable).values({
      email: 'user2@test.com',
      name: 'User Two',
      age: 27,
      bio: 'Second user',
      gender: 'female',
      interested_in: 'male',
      location_lat: 40.7580,
      location_lng: -73.9855,
      city: 'New York'
    }).returning().execute();

    // Create a match where user2 is user2_id
    await db.insert(matchesTable).values({
      user1_id: user1.id,
      user2_id: user2.id,
      is_active: true
    }).execute();

    const result = await getMatches(user2.id);
    
    expect(result).toHaveLength(1);
    expect(result[0].profile.id).toEqual(user1.id);
    expect(result[0].profile.name).toEqual('User One');
    expect(result[0].profile.email).toEqual('user1@test.com');
    expect(result[0].photos).toEqual([]);
    expect(result[0].interests).toEqual([]);
  });

  it('should not return inactive matches', async () => {
    // Create test users
    const [user1] = await db.insert(userProfilesTable).values({
      email: 'user1@test.com',
      name: 'User One',
      age: 25,
      bio: 'First user',
      gender: 'male',
      interested_in: 'female',
      location_lat: 40.7128,
      location_lng: -74.0060,
      city: 'New York'
    }).returning().execute();

    const [user2] = await db.insert(userProfilesTable).values({
      email: 'user2@test.com',
      name: 'User Two',
      age: 27,
      bio: 'Second user',
      gender: 'female',
      interested_in: 'male',
      location_lat: 40.7580,
      location_lng: -73.9855,
      city: 'New York'
    }).returning().execute();

    // Create an inactive match
    await db.insert(matchesTable).values({
      user1_id: user1.id,
      user2_id: user2.id,
      is_active: false
    }).execute();

    const result = await getMatches(user1.id);
    
    expect(result).toEqual([]);
  });

  it('should return multiple matches', async () => {
    // Create test users
    const [user1] = await db.insert(userProfilesTable).values({
      email: 'user1@test.com',
      name: 'User One',
      age: 25,
      bio: 'First user',
      gender: 'male',
      interested_in: 'both',
      location_lat: 40.7128,
      location_lng: -74.0060,
      city: 'New York'
    }).returning().execute();

    const [user2] = await db.insert(userProfilesTable).values({
      email: 'user2@test.com',
      name: 'User Two',
      age: 27,
      bio: 'Second user',
      gender: 'female',
      interested_in: 'male',
      location_lat: 40.7580,
      location_lng: -73.9855,
      city: 'New York'
    }).returning().execute();

    const [user3] = await db.insert(userProfilesTable).values({
      email: 'user3@test.com',
      name: 'User Three',
      age: 29,
      bio: 'Third user',
      gender: 'male',
      interested_in: 'male',
      location_lat: 40.6782,
      location_lng: -73.9442,
      city: 'Brooklyn'
    }).returning().execute();

    // Create multiple matches
    await db.insert(matchesTable).values([
      {
        user1_id: user1.id,
        user2_id: user2.id,
        is_active: true
      },
      {
        user1_id: user3.id,
        user2_id: user1.id,
        is_active: true
      }
    ]).execute();

    const result = await getMatches(user1.id);
    
    expect(result).toHaveLength(2);
    const matchedIds = result.map(match => match.profile.id).sort();
    expect(matchedIds).toEqual([user2.id, user3.id].sort());
  });

  it('should include photos ordered by display_order', async () => {
    // Create test users
    const [user1] = await db.insert(userProfilesTable).values({
      email: 'user1@test.com',
      name: 'User One',
      age: 25,
      bio: 'First user',
      gender: 'male',
      interested_in: 'female',
      location_lat: 40.7128,
      location_lng: -74.0060,
      city: 'New York'
    }).returning().execute();

    const [user2] = await db.insert(userProfilesTable).values({
      email: 'user2@test.com',
      name: 'User Two',
      age: 27,
      bio: 'Second user',
      gender: 'female',
      interested_in: 'male',
      location_lat: 40.7580,
      location_lng: -73.9855,
      city: 'New York'
    }).returning().execute();

    // Create photos for user2 (the matched user)
    await db.insert(userPhotosTable).values([
      {
        user_id: user2.id,
        photo_url: 'https://example.com/photo3.jpg',
        is_primary: false,
        display_order: 2
      },
      {
        user_id: user2.id,
        photo_url: 'https://example.com/photo1.jpg',
        is_primary: true,
        display_order: 0
      },
      {
        user_id: user2.id,
        photo_url: 'https://example.com/photo2.jpg',
        is_primary: false,
        display_order: 1
      }
    ]).execute();

    // Create match
    await db.insert(matchesTable).values({
      user1_id: user1.id,
      user2_id: user2.id,
      is_active: true
    }).execute();

    const result = await getMatches(user1.id);
    
    expect(result).toHaveLength(1);
    expect(result[0].photos).toHaveLength(3);
    
    // Verify photos are ordered by display_order
    expect(result[0].photos[0].photo_url).toEqual('https://example.com/photo1.jpg');
    expect(result[0].photos[0].display_order).toEqual(0);
    expect(result[0].photos[0].is_primary).toEqual(true);
    
    expect(result[0].photos[1].photo_url).toEqual('https://example.com/photo2.jpg');
    expect(result[0].photos[1].display_order).toEqual(1);
    
    expect(result[0].photos[2].photo_url).toEqual('https://example.com/photo3.jpg');
    expect(result[0].photos[2].display_order).toEqual(2);
  });

  it('should include interests for matched users', async () => {
    // Create test users
    const [user1] = await db.insert(userProfilesTable).values({
      email: 'user1@test.com',
      name: 'User One',
      age: 25,
      bio: 'First user',
      gender: 'male',
      interested_in: 'female',
      location_lat: 40.7128,
      location_lng: -74.0060,
      city: 'New York'
    }).returning().execute();

    const [user2] = await db.insert(userProfilesTable).values({
      email: 'user2@test.com',
      name: 'User Two',
      age: 27,
      bio: 'Second user',
      gender: 'female',
      interested_in: 'male',
      location_lat: 40.7580,
      location_lng: -73.9855,
      city: 'New York'
    }).returning().execute();

    // Create interests for user2 (the matched user)
    await db.insert(userInterestsTable).values([
      {
        user_id: user2.id,
        interest: 'hiking'
      },
      {
        user_id: user2.id,
        interest: 'cooking'
      },
      {
        user_id: user2.id,
        interest: 'photography'
      }
    ]).execute();

    // Create match
    await db.insert(matchesTable).values({
      user1_id: user1.id,
      user2_id: user2.id,
      is_active: true
    }).execute();

    const result = await getMatches(user1.id);
    
    expect(result).toHaveLength(1);
    expect(result[0].interests).toHaveLength(3);
    
    const interestNames = result[0].interests.map(interest => interest.interest).sort();
    expect(interestNames).toEqual(['cooking', 'hiking', 'photography']);
  });

  it('should handle numeric location coordinates correctly', async () => {
    // Create test users with location coordinates
    const [user1] = await db.insert(userProfilesTable).values({
      email: 'user1@test.com',
      name: 'User One',
      age: 25,
      bio: 'First user',
      gender: 'male',
      interested_in: 'female',
      location_lat: 40.7128,
      location_lng: -74.0060,
      city: 'New York'
    }).returning().execute();

    const [user2] = await db.insert(userProfilesTable).values({
      email: 'user2@test.com',
      name: 'User Two',
      age: 27,
      bio: 'Second user',
      gender: 'female',
      interested_in: 'male',
      location_lat: 37.7749,
      location_lng: -122.4194,
      city: 'San Francisco'
    }).returning().execute();

    // Create match
    await db.insert(matchesTable).values({
      user1_id: user1.id,
      user2_id: user2.id,
      is_active: true
    }).execute();

    const result = await getMatches(user1.id);
    
    expect(result).toHaveLength(1);
    expect(typeof result[0].profile.location_lat).toBe('number');
    expect(typeof result[0].profile.location_lng).toBe('number');
    expect(result[0].profile.location_lat).toEqual(37.7749);
    expect(result[0].profile.location_lng).toEqual(-122.4194);
  });

  it('should handle null location coordinates', async () => {
    // Create test users with null location coordinates
    const [user1] = await db.insert(userProfilesTable).values({
      email: 'user1@test.com',
      name: 'User One',
      age: 25,
      bio: 'First user',
      gender: 'male',
      interested_in: 'female',
      location_lat: null,
      location_lng: null,
      city: null
    }).returning().execute();

    const [user2] = await db.insert(userProfilesTable).values({
      email: 'user2@test.com',
      name: 'User Two',
      age: 27,
      bio: 'Second user',
      gender: 'female',
      interested_in: 'male',
      location_lat: null,
      location_lng: null,
      city: null
    }).returning().execute();

    // Create match
    await db.insert(matchesTable).values({
      user1_id: user1.id,
      user2_id: user2.id,
      is_active: true
    }).execute();

    const result = await getMatches(user1.id);
    
    expect(result).toHaveLength(1);
    expect(result[0].profile.location_lat).toBeNull();
    expect(result[0].profile.location_lng).toBeNull();
    expect(result[0].profile.city).toBeNull();
  });
});