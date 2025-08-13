import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable, userPhotosTable, userInterestsTable } from '../db/schema';
import { getUserProfile } from '../handlers/get_user_profile';

describe('getUserProfile', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return complete user profile with photos and interests', async () => {
    // Create test user
    const userResult = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        bio: 'Test bio',
        gender: 'male',
        interested_in: 'female',
        location_lat: 40.7128,
        location_lng: -74.0060,
        city: 'New York',
        is_active: true
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Add photos with different display orders
    await db.insert(userPhotosTable)
      .values([
        {
          user_id: userId,
          photo_url: 'https://example.com/photo1.jpg',
          is_primary: true,
          display_order: 1
        },
        {
          user_id: userId,
          photo_url: 'https://example.com/photo2.jpg',
          is_primary: false,
          display_order: 3
        },
        {
          user_id: userId,
          photo_url: 'https://example.com/photo3.jpg',
          is_primary: false,
          display_order: 2
        }
      ])
      .execute();

    // Add interests
    await db.insert(userInterestsTable)
      .values([
        {
          user_id: userId,
          interest: 'Photography'
        },
        {
          user_id: userId,
          interest: 'Travel'
        },
        {
          user_id: userId,
          interest: 'Cooking'
        }
      ])
      .execute();

    const result = await getUserProfile(userId);

    expect(result).not.toBeNull();
    expect(result!.profile.id).toEqual(userId);
    expect(result!.profile.email).toEqual('test@example.com');
    expect(result!.profile.name).toEqual('Test User');
    expect(result!.profile.age).toEqual(25);
    expect(result!.profile.bio).toEqual('Test bio');
    expect(result!.profile.gender).toEqual('male');
    expect(result!.profile.interested_in).toEqual('female');
    expect(result!.profile.location_lat).toEqual(40.7128);
    expect(result!.profile.location_lng).toEqual(-74.0060);
    expect(result!.profile.city).toEqual('New York');
    expect(result!.profile.is_active).toEqual(true);
    expect(result!.profile.created_at).toBeInstanceOf(Date);
    expect(result!.profile.updated_at).toBeInstanceOf(Date);

    // Check photos are ordered by display_order
    expect(result!.photos).toHaveLength(3);
    expect(result!.photos[0].display_order).toEqual(1);
    expect(result!.photos[0].is_primary).toEqual(true);
    expect(result!.photos[0].photo_url).toEqual('https://example.com/photo1.jpg');
    expect(result!.photos[1].display_order).toEqual(2);
    expect(result!.photos[2].display_order).toEqual(3);

    // Check interests
    expect(result!.interests).toHaveLength(3);
    expect(result!.interests.map(i => i.interest)).toEqual(['Photography', 'Travel', 'Cooking']);
    result!.interests.forEach(interest => {
      expect(interest.user_id).toEqual(userId);
      expect(interest.created_at).toBeInstanceOf(Date);
    });
  });

  it('should return null for non-existent user', async () => {
    const result = await getUserProfile(999);
    expect(result).toBeNull();
  });

  it('should return null for inactive user', async () => {
    // Create inactive user
    const userResult = await db.insert(userProfilesTable)
      .values({
        email: 'inactive@example.com',
        name: 'Inactive User',
        age: 30,
        bio: null,
        gender: 'female',
        interested_in: 'male',
        location_lat: null,
        location_lng: null,
        city: null,
        is_active: false
      })
      .returning()
      .execute();

    const result = await getUserProfile(userResult[0].id);
    expect(result).toBeNull();
  });

  it('should return profile with empty photos and interests arrays', async () => {
    // Create user without photos or interests
    const userResult = await db.insert(userProfilesTable)
      .values({
        email: 'minimal@example.com',
        name: 'Minimal User',
        age: 28,
        bio: null,
        gender: 'other',
        interested_in: 'both',
        location_lat: null,
        location_lng: null,
        city: null,
        is_active: true
      })
      .returning()
      .execute();

    const result = await getUserProfile(userResult[0].id);

    expect(result).not.toBeNull();
    expect(result!.profile.id).toEqual(userResult[0].id);
    expect(result!.profile.email).toEqual('minimal@example.com');
    expect(result!.profile.bio).toBeNull();
    expect(result!.profile.location_lat).toBeNull();
    expect(result!.profile.location_lng).toBeNull();
    expect(result!.profile.city).toBeNull();
    expect(result!.photos).toHaveLength(0);
    expect(result!.interests).toHaveLength(0);
  });

  it('should return profile with photos only', async () => {
    // Create user with photos but no interests
    const userResult = await db.insert(userProfilesTable)
      .values({
        email: 'photos@example.com',
        name: 'Photos User',
        age: 32,
        bio: 'I love photos',
        gender: 'female',
        interested_in: 'both',
        location_lat: 37.7749,
        location_lng: -122.4194,
        city: 'San Francisco',
        is_active: true
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Add single photo
    await db.insert(userPhotosTable)
      .values({
        user_id: userId,
        photo_url: 'https://example.com/single.jpg',
        is_primary: true,
        display_order: 0
      })
      .execute();

    const result = await getUserProfile(userId);

    expect(result).not.toBeNull();
    expect(result!.profile.name).toEqual('Photos User');
    expect(result!.photos).toHaveLength(1);
    expect(result!.photos[0].photo_url).toEqual('https://example.com/single.jpg');
    expect(result!.photos[0].is_primary).toEqual(true);
    expect(result!.interests).toHaveLength(0);
  });

  it('should return profile with interests only', async () => {
    // Create user with interests but no photos
    const userResult = await db.insert(userProfilesTable)
      .values({
        email: 'interests@example.com',
        name: 'Interests User',
        age: 26,
        bio: 'I have many interests',
        gender: 'male',
        interested_in: 'female',
        location_lat: 51.5074,
        location_lng: -0.1278,
        city: 'London',
        is_active: true
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Add single interest
    await db.insert(userInterestsTable)
      .values({
        user_id: userId,
        interest: 'Music'
      })
      .execute();

    const result = await getUserProfile(userId);

    expect(result).not.toBeNull();
    expect(result!.profile.name).toEqual('Interests User');
    expect(result!.photos).toHaveLength(0);
    expect(result!.interests).toHaveLength(1);
    expect(result!.interests[0].interest).toEqual('Music');
  });
});