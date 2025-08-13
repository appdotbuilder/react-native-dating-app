import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/utils/trpc';
import type { FullUserProfile, SearchFilters, CreateUserProfileInput } from '../../server/src/schema';

// Import our components
import { ProfileSetup } from './components/ProfileSetup';
import { DiscoveryStack } from './components/DiscoveryStack';
import { MatchesList } from './components/MatchesList';
import { ProfileView } from './components/ProfileView';
import { SearchFilters as SearchFiltersComponent } from './components/SearchFilters';

// Navigation tabs
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type TabType = 'discovery' | 'matches' | 'profile' | 'setup' | 'filters';

function App() {
  const [currentUser, setCurrentUser] = useState<FullUserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<TabType>('setup');
  const [discoveryProfiles, setDiscoveryProfiles] = useState<FullUserProfile[]>([]);
  const [matches, setMatches] = useState<FullUserProfile[]>([]);
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({
    user_id: 1, // Default user ID - in real app this would come from auth
    min_age: 18,
    max_age: 35,
    max_distance_km: 25
  });
  const [isLoading, setIsLoading] = useState(false);

  // Mock current user ID - in real app this would come from authentication
  const CURRENT_USER_ID = 1;

  const loadUserProfile = useCallback(async () => {
    try {
      const profile = await trpc.getUserProfile.query({ userId: CURRENT_USER_ID });
      setCurrentUser(profile);
      if (profile) {
        setActiveTab('discovery');
      } else {
        setActiveTab('setup');
      }
    } catch (error) {
      console.error('Failed to load user profile:', error);
      setActiveTab('setup');
    }
  }, []);

  const loadDiscoveryProfiles = useCallback(async () => {
    if (!currentUser) return;
    
    setIsLoading(true);
    try {
      const profiles = await trpc.searchProfiles.query({
        ...searchFilters,
        user_id: CURRENT_USER_ID
      });
      setDiscoveryProfiles(profiles);
    } catch (error) {
      console.error('Failed to load discovery profiles:', error);
      // Using stub data since backend has placeholder implementation
      setDiscoveryProfiles([]);
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, searchFilters]);

  const loadMatches = useCallback(async () => {
    if (!currentUser) return;
    
    try {
      const userMatches = await trpc.getMatches.query({ userId: CURRENT_USER_ID });
      setMatches(userMatches);
    } catch (error) {
      console.error('Failed to load matches:', error);
      // Using stub data since backend has placeholder implementation
      setMatches([]);
    }
  }, [currentUser]);

  useEffect(() => {
    loadUserProfile();
  }, [loadUserProfile]);

  useEffect(() => {
    if (currentUser && activeTab === 'discovery') {
      loadDiscoveryProfiles();
    }
  }, [currentUser, activeTab, loadDiscoveryProfiles]);

  useEffect(() => {
    if (currentUser && activeTab === 'matches') {
      loadMatches();
    }
  }, [currentUser, activeTab, loadMatches]);

  const handleProfileCreate = async (profileData: CreateUserProfileInput) => {
    setIsLoading(true);
    try {
      const newProfile = await trpc.createUserProfile.mutate(profileData);
      // Reload user profile to get the complete data with photos and interests
      await loadUserProfile();
    } catch (error) {
      console.error('Failed to create profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwipe = async (profileId: number, isLike: boolean) => {
    try {
      const result = await trpc.swipeProfile.mutate({
        swiper_id: CURRENT_USER_ID,
        swiped_id: profileId,
        is_like: isLike
      });
      
      // Remove the swiped profile from discovery
      setDiscoveryProfiles((prev: FullUserProfile[]) => 
        prev.filter((profile: FullUserProfile) => profile.profile.id !== profileId)
      );
      
      // If it was a match (result.matched would be true), reload matches
      // Note: This assumes the handler returns match information
      if (isLike) {
        loadMatches();
      }
    } catch (error) {
      console.error('Failed to swipe profile:', error);
    }
  };

  const handleUnmatch = async (matchedUserId: number) => {
    try {
      await trpc.unmatchUser.mutate({
        userId: CURRENT_USER_ID,
        matchedUserId: matchedUserId
      });
      
      // Remove from matches list
      setMatches((prev: FullUserProfile[]) => 
        prev.filter((match: FullUserProfile) => match.profile.id !== matchedUserId)
      );
    } catch (error) {
      console.error('Failed to unmatch user:', error);
    }
  };

  const handleFiltersUpdate = (filters: SearchFilters) => {
    setSearchFilters(filters);
    if (activeTab === 'discovery') {
      loadDiscoveryProfiles();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50">
      {/* Mobile-style container */}
      <div className="max-w-md mx-auto bg-white min-h-screen shadow-lg relative">
        {/* Header */}
        <div className="bg-gradient-to-r from-pink-500 to-purple-600 text-white p-4 shadow-md">
          <h1 className="text-2xl font-bold text-center">💕 LoveMatch</h1>
        </div>

        {/* Main Content */}
        <div className="flex-1 pb-20">
          {activeTab === 'setup' && (
            <ProfileSetup 
              onProfileCreate={handleProfileCreate}
              isLoading={isLoading}
            />
          )}
          
          {activeTab === 'discovery' && currentUser && (
            <div className="relative">
              {/* Stub Notice */}
              <Card className="m-4 p-3 bg-yellow-50 border-yellow-200">
                <p className="text-sm text-yellow-700">
                  🚧 <strong>Demo Mode:</strong> Discovery profiles are currently stubbed. 
                  Backend integration pending for search functionality.
                </p>
              </Card>
              
              <DiscoveryStack
                profiles={discoveryProfiles}
                onSwipe={handleSwipe}
                isLoading={isLoading}
                onOpenFilters={() => setActiveTab('filters')}
              />
            </div>
          )}
          
          {activeTab === 'matches' && currentUser && (
            <div className="relative">
              {/* Stub Notice */}
              <Card className="m-4 p-3 bg-yellow-50 border-yellow-200">
                <p className="text-sm text-yellow-700">
                  🚧 <strong>Demo Mode:</strong> Matches are currently stubbed. 
                  Backend integration pending for match functionality.
                </p>
              </Card>
              
              <MatchesList
                matches={matches}
                onUnmatch={handleUnmatch}
              />
            </div>
          )}
          
          {activeTab === 'profile' && currentUser && (
            <ProfileView
              profile={currentUser}
              isOwnProfile={true}
              onEdit={() => {
                // Could add profile editing functionality
                console.log('Edit profile');
              }}
            />
          )}
          
          {activeTab === 'filters' && (
            <SearchFiltersComponent
              filters={searchFilters}
              onFiltersChange={handleFiltersUpdate}
              onClose={() => setActiveTab('discovery')}
            />
          )}
        </div>

        {/* Bottom Navigation - Only show if user has profile */}
        {currentUser && (
          <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200">
            <div className="flex justify-around py-2">
              <Button
                variant={activeTab === 'discovery' ? 'default' : 'ghost'}
                className={`flex-1 mx-1 ${activeTab === 'discovery' ? 'bg-pink-500 hover:bg-pink-600' : ''}`}
                onClick={() => setActiveTab('discovery')}
              >
                <span className="text-lg">🔥</span>
                <span className="ml-1 text-xs">Discover</span>
              </Button>
              
              <Button
                variant={activeTab === 'matches' ? 'default' : 'ghost'}
                className={`flex-1 mx-1 ${activeTab === 'matches' ? 'bg-pink-500 hover:bg-pink-600' : ''}`}
                onClick={() => setActiveTab('matches')}
              >
                <span className="text-lg">💬</span>
                <span className="ml-1 text-xs">Matches</span>
              </Button>
              
              <Button
                variant={activeTab === 'profile' ? 'default' : 'ghost'}
                className={`flex-1 mx-1 ${activeTab === 'profile' ? 'bg-pink-500 hover:bg-pink-600' : ''}`}
                onClick={() => setActiveTab('profile')}
              >
                <span className="text-lg">👤</span>
                <span className="ml-1 text-xs">Profile</span>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;