import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable, userInterestsTable } from '../db/schema';
import { type AddUserInterestInput } from '../schema';
import { addUserInterest } from '../handlers/add_user_interest';
import { eq, and } from 'drizzle-orm';

describe('addUserInterest', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testUserId: number;

  beforeEach(async () => {
    // Create a test user for all tests
    const userResult = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        gender: 'male',
        interested_in: 'female',
        bio: null,
        location_lat: null,
        location_lng: null,
        city: null,
        is_active: true
      })
      .returning()
      .execute();
    
    testUserId = userResult[0].id;
  });

  it('should add a new interest to a user', async () => {
    const input: AddUserInterestInput = {
      user_id: testUserId,
      interest: 'Photography'
    };

    const result = await addUserInterest(input);

    expect(result.id).toBeDefined();
    expect(result.user_id).toBe(testUserId);
    expect(result.interest).toBe('photography'); // Should be normalized to lowercase
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should normalize interest text by trimming and lowercasing', async () => {
    const input: AddUserInterestInput = {
      user_id: testUserId,
      interest: '  ROCK CLIMBING  '
    };

    const result = await addUserInterest(input);

    expect(result.interest).toBe('rock climbing');
  });

  it('should save interest to database', async () => {
    const input: AddUserInterestInput = {
      user_id: testUserId,
      interest: 'Hiking'
    };

    const result = await addUserInterest(input);

    // Verify it was saved to database
    const interests = await db.select()
      .from(userInterestsTable)
      .where(eq(userInterestsTable.id, result.id))
      .execute();

    expect(interests).toHaveLength(1);
    expect(interests[0].user_id).toBe(testUserId);
    expect(interests[0].interest).toBe('hiking');
    expect(interests[0].created_at).toBeInstanceOf(Date);
  });

  it('should reject duplicate interests (case-insensitive)', async () => {
    // Add first interest
    await addUserInterest({
      user_id: testUserId,
      interest: 'tennis'
    });

    // Try to add the same interest with different casing
    const duplicateInput: AddUserInterestInput = {
      user_id: testUserId,
      interest: 'TENNIS'
    };

    await expect(addUserInterest(duplicateInput))
      .rejects
      .toThrow(/interest "tennis" already exists/i);
  });

  it('should reject duplicate interests with extra whitespace', async () => {
    // Add first interest
    await addUserInterest({
      user_id: testUserId,
      interest: 'cooking'
    });

    // Try to add the same interest with whitespace
    const duplicateInput: AddUserInterestInput = {
      user_id: testUserId,
      interest: '  COOKING  '
    };

    await expect(addUserInterest(duplicateInput))
      .rejects
      .toThrow(/interest "cooking" already exists/i);
  });

  it('should reject interest for non-existent user', async () => {
    const input: AddUserInterestInput = {
      user_id: 99999, // Non-existent user ID
      interest: 'Reading'
    };

    await expect(addUserInterest(input))
      .rejects
      .toThrow(/user with id 99999 not found/i);
  });

  it('should allow same interest for different users', async () => {
    // Create second user
    const secondUserResult = await db.insert(userProfilesTable)
      .values({
        email: 'user2@example.com',
        name: 'User Two',
        age: 30,
        gender: 'female',
        interested_in: 'male',
        bio: null,
        location_lat: null,
        location_lng: null,
        city: null,
        is_active: true
      })
      .returning()
      .execute();

    const secondUserId = secondUserResult[0].id;

    // Add same interest to both users
    await addUserInterest({
      user_id: testUserId,
      interest: 'Movies'
    });

    const result = await addUserInterest({
      user_id: secondUserId,
      interest: 'movies' // Same interest, different user
    });

    expect(result.user_id).toBe(secondUserId);
    expect(result.interest).toBe('movies');

    // Verify both interests exist in database
    const allInterests = await db.select()
      .from(userInterestsTable)
      .where(eq(userInterestsTable.interest, 'movies'))
      .execute();

    expect(allInterests).toHaveLength(2);
    const userIds = allInterests.map(interest => interest.user_id).sort();
    expect(userIds).toEqual([testUserId, secondUserId].sort());
  });

  it('should handle multiple interests for same user', async () => {
    const interests = ['basketball', 'music', 'travel'];
    
    for (const interest of interests) {
      await addUserInterest({
        user_id: testUserId,
        interest: interest
      });
    }

    // Verify all interests were added
    const userInterests = await db.select()
      .from(userInterestsTable)
      .where(eq(userInterestsTable.user_id, testUserId))
      .execute();

    expect(userInterests).toHaveLength(3);
    const savedInterests = userInterests.map(i => i.interest).sort();
    expect(savedInterests).toEqual(['basketball', 'music', 'travel']);
  });
});