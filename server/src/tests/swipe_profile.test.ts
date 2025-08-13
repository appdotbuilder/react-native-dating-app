import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { userProfilesTable, swipesTable, matchesTable } from '../db/schema';
import { type SwipeActionInput } from '../schema';
import { swipeProfile } from '../handlers/swipe_profile';
import { eq, and } from 'drizzle-orm';

describe('swipeProfile', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Create test users before each test
  let user1Id: number;
  let user2Id: number;

  beforeEach(async () => {
    // Create test users
    const user1Result = await db.insert(userProfilesTable)
      .values({
        email: 'user1@test.com',
        name: 'User 1',
        age: 25,
        gender: 'male',
        interested_in: 'female'
      })
      .returning()
      .execute();

    const user2Result = await db.insert(userProfilesTable)
      .values({
        email: 'user2@test.com',
        name: 'User 2',
        age: 24,
        gender: 'female',
        interested_in: 'male'
      })
      .returning()
      .execute();

    user1Id = user1Result[0].id;
    user2Id = user2Result[0].id;
  });

  it('should record a like swipe without creating a match', async () => {
    const input: SwipeActionInput = {
      swiper_id: user1Id,
      swiped_id: user2Id,
      is_like: true
    };

    const result = await swipeProfile(input);

    // Should not create a match (no reciprocal like yet)
    expect(result.isMatch).toBe(false);
    expect(result.match).toBeUndefined();

    // Verify swipe was recorded
    const swipes = await db.select()
      .from(swipesTable)
      .where(eq(swipesTable.swiper_id, user1Id))
      .execute();

    expect(swipes).toHaveLength(1);
    expect(swipes[0].swiped_id).toEqual(user2Id);
    expect(swipes[0].is_like).toBe(true);
  });

  it('should record a dislike swipe', async () => {
    const input: SwipeActionInput = {
      swiper_id: user1Id,
      swiped_id: user2Id,
      is_like: false
    };

    const result = await swipeProfile(input);

    expect(result.isMatch).toBe(false);
    expect(result.match).toBeUndefined();

    // Verify swipe was recorded
    const swipes = await db.select()
      .from(swipesTable)
      .where(eq(swipesTable.swiper_id, user1Id))
      .execute();

    expect(swipes).toHaveLength(1);
    expect(swipes[0].is_like).toBe(false);
  });

  it('should create a match when both users like each other', async () => {
    // User 1 likes User 2
    await swipeProfile({
      swiper_id: user1Id,
      swiped_id: user2Id,
      is_like: true
    });

    // User 2 likes User 1 (creates match)
    const result = await swipeProfile({
      swiper_id: user2Id,
      swiped_id: user1Id,
      is_like: true
    });

    expect(result.isMatch).toBe(true);
    expect(result.match).toBeDefined();
    expect(result.match!.user1_id).toEqual(Math.min(user1Id, user2Id));
    expect(result.match!.user2_id).toEqual(Math.max(user1Id, user2Id));
    expect(result.match!.is_active).toBe(true);

    // Verify match was saved to database
    const matches = await db.select()
      .from(matchesTable)
      .execute();

    expect(matches).toHaveLength(1);
    expect(matches[0].user1_id).toEqual(Math.min(user1Id, user2Id));
    expect(matches[0].user2_id).toEqual(Math.max(user1Id, user2Id));
  });

  it('should prevent duplicate swipes', async () => {
    const input: SwipeActionInput = {
      swiper_id: user1Id,
      swiped_id: user2Id,
      is_like: true
    };

    // First swipe should succeed
    await swipeProfile(input);

    // Second identical swipe should fail
    await expect(swipeProfile(input)).rejects.toThrow(/already swiped/i);

    // Verify only one swipe was recorded
    const swipes = await db.select()
      .from(swipesTable)
      .where(eq(swipesTable.swiper_id, user1Id))
      .execute();

    expect(swipes).toHaveLength(1);
  });

  it('should not create duplicate matches', async () => {
    // User 1 likes User 2
    await swipeProfile({
      swiper_id: user1Id,
      swiped_id: user2Id,
      is_like: true
    });

    // User 2 likes User 1 (creates match)
    const firstResult = await swipeProfile({
      swiper_id: user2Id,
      swiped_id: user1Id,
      is_like: true
    });

    expect(firstResult.isMatch).toBe(true);

    // Create a third user
    const user3Result = await db.insert(userProfilesTable)
      .values({
        email: 'user3@test.com',
        name: 'User 3',
        age: 26,
        gender: 'male',
        interested_in: 'female'
      })
      .returning()
      .execute();

    const user3Id = user3Result[0].id;

    // User 3 likes User 2
    await swipeProfile({
      swiper_id: user3Id,
      swiped_id: user2Id,
      is_like: true
    });

    // User 2 likes User 3 (should create new match)
    const secondResult = await swipeProfile({
      swiper_id: user2Id,
      swiped_id: user3Id,
      is_like: true
    });

    expect(secondResult.isMatch).toBe(true);

    // Verify we have exactly 2 matches
    const matches = await db.select()
      .from(matchesTable)
      .execute();

    expect(matches).toHaveLength(2);
  });

  it('should not create match if first user disliked', async () => {
    // User 1 dislikes User 2
    await swipeProfile({
      swiper_id: user1Id,
      swiped_id: user2Id,
      is_like: false
    });

    // User 2 likes User 1 (should not create match)
    const result = await swipeProfile({
      swiper_id: user2Id,
      swiped_id: user1Id,
      is_like: true
    });

    expect(result.isMatch).toBe(false);
    expect(result.match).toBeUndefined();

    // Verify no matches were created
    const matches = await db.select()
      .from(matchesTable)
      .execute();

    expect(matches).toHaveLength(0);
  });

  it('should maintain consistent user ordering in matches', async () => {
    // Test with user2 having higher ID swiping first
    await swipeProfile({
      swiper_id: user2Id,
      swiped_id: user1Id,
      is_like: true
    });

    const result = await swipeProfile({
      swiper_id: user1Id,
      swiped_id: user2Id,
      is_like: true
    });

    expect(result.isMatch).toBe(true);
    // user1Id should be smaller, so it should be user1_id
    expect(result.match!.user1_id).toEqual(Math.min(user1Id, user2Id));
    expect(result.match!.user2_id).toEqual(Math.max(user1Id, user2Id));
  });
});