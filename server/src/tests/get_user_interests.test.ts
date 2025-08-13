import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable, userInterestsTable } from '../db/schema';
import { getUserInterests } from '../handlers/get_user_interests';

describe('getUserInterests', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when user has no interests', async () => {
    // Create a user profile first
    const userResult = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        gender: 'male',
        interested_in: 'female'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    const interests = await getUserInterests(userId);

    expect(interests).toEqual([]);
  });

  it('should return user interests ordered by creation date', async () => {
    // Create a user profile first
    const userResult = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        gender: 'male',
        interested_in: 'female'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Add interests with slight delay to ensure different timestamps
    const interest1 = await db.insert(userInterestsTable)
      .values({
        user_id: userId,
        interest: 'Photography'
      })
      .returning()
      .execute();

    // Small delay to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    const interest2 = await db.insert(userInterestsTable)
      .values({
        user_id: userId,
        interest: 'Travel'
      })
      .returning()
      .execute();

    await new Promise(resolve => setTimeout(resolve, 10));

    const interest3 = await db.insert(userInterestsTable)
      .values({
        user_id: userId,
        interest: 'Cooking'
      })
      .returning()
      .execute();

    const interests = await getUserInterests(userId);

    expect(interests).toHaveLength(3);
    expect(interests[0].interest).toEqual('Photography');
    expect(interests[1].interest).toEqual('Travel');
    expect(interests[2].interest).toEqual('Cooking');
    
    // Verify all fields are present
    interests.forEach(interest => {
      expect(interest.id).toBeDefined();
      expect(interest.user_id).toEqual(userId);
      expect(interest.interest).toBeDefined();
      expect(interest.created_at).toBeInstanceOf(Date);
    });

    // Verify they are ordered by creation date (ascending)
    for (let i = 1; i < interests.length; i++) {
      expect(interests[i].created_at >= interests[i - 1].created_at).toBe(true);
    }
  });

  it('should only return interests for specified user', async () => {
    // Create two user profiles
    const user1Result = await db.insert(userProfilesTable)
      .values({
        email: 'user1@example.com',
        name: 'User One',
        age: 25,
        gender: 'male',
        interested_in: 'female'
      })
      .returning()
      .execute();

    const user2Result = await db.insert(userProfilesTable)
      .values({
        email: 'user2@example.com',
        name: 'User Two',
        age: 28,
        gender: 'female',
        interested_in: 'male'
      })
      .returning()
      .execute();

    const user1Id = user1Result[0].id;
    const user2Id = user2Result[0].id;

    // Add interests for both users
    await db.insert(userInterestsTable)
      .values([
        { user_id: user1Id, interest: 'Photography' },
        { user_id: user1Id, interest: 'Music' },
        { user_id: user2Id, interest: 'Dancing' },
        { user_id: user2Id, interest: 'Reading' }
      ])
      .execute();

    const user1Interests = await getUserInterests(user1Id);
    const user2Interests = await getUserInterests(user2Id);

    expect(user1Interests).toHaveLength(2);
    expect(user1Interests.every(interest => interest.user_id === user1Id)).toBe(true);
    expect(user1Interests.map(i => i.interest).sort()).toEqual(['Music', 'Photography']);

    expect(user2Interests).toHaveLength(2);
    expect(user2Interests.every(interest => interest.user_id === user2Id)).toBe(true);
    expect(user2Interests.map(i => i.interest).sort()).toEqual(['Dancing', 'Reading']);
  });

  it('should handle non-existent user gracefully', async () => {
    const nonExistentUserId = 999;

    const interests = await getUserInterests(nonExistentUserId);

    expect(interests).toEqual([]);
  });

  it('should return interests with correct data types', async () => {
    // Create a user profile first
    const userResult = await db.insert(userProfilesTable)
      .values({
        email: 'test@example.com',
        name: 'Test User',
        age: 25,
        gender: 'male',
        interested_in: 'female'
      })
      .returning()
      .execute();

    const userId = userResult[0].id;

    // Add an interest
    await db.insert(userInterestsTable)
      .values({
        user_id: userId,
        interest: 'Gaming'
      })
      .execute();

    const interests = await getUserInterests(userId);

    expect(interests).toHaveLength(1);
    
    const interest = interests[0];
    expect(typeof interest.id).toBe('number');
    expect(typeof interest.user_id).toBe('number');
    expect(typeof interest.interest).toBe('string');
    expect(interest.created_at).toBeInstanceOf(Date);
    
    expect(interest.user_id).toEqual(userId);
    expect(interest.interest).toEqual('Gaming');
  });
});