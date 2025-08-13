import { type AddUserInterestInput, type UserInterest } from '../schema';

export async function addUserInterest(input: AddUserInterestInput): Promise<UserInterest> {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is adding an interest to a user's profile.
    // Should check for duplicate interests and normalize interest names.
    return Promise.resolve({
        id: 0, // Placeholder ID
        user_id: input.user_id,
        interest: input.interest.toLowerCase().trim(), // Normalize interest
        created_at: new Date()
    } as UserInterest);
}