import { db } from '../db';
import { userInterestsTable, userProfilesTable } from '../db/schema';
import { type AddUserInterestInput, type UserInterest } from '../schema';
import { eq, and } from 'drizzle-orm';

export async function addUserInterest(input: AddUserInterestInput): Promise<UserInterest> {
  try {
    // Normalize the interest - trim whitespace and convert to lowercase
    const normalizedInterest = input.interest.toLowerCase().trim();
    
    // Verify the user exists
    const user = await db.select()
      .from(userProfilesTable)
      .where(eq(userProfilesTable.id, input.user_id))
      .execute();
    
    if (user.length === 0) {
      throw new Error(`User with ID ${input.user_id} not found`);
    }

    // Check for duplicate interests (case-insensitive)
    const existingInterest = await db.select()
      .from(userInterestsTable)
      .where(
        and(
          eq(userInterestsTable.user_id, input.user_id),
          eq(userInterestsTable.interest, normalizedInterest)
        )
      )
      .execute();

    if (existingInterest.length > 0) {
      throw new Error(`Interest "${normalizedInterest}" already exists for this user`);
    }

    // Insert the new interest
    const result = await db.insert(userInterestsTable)
      .values({
        user_id: input.user_id,
        interest: normalizedInterest
      })
      .returning()
      .execute();

    return result[0];
  } catch (error) {
    console.error('Add user interest failed:', error);
    throw error;
  }
}