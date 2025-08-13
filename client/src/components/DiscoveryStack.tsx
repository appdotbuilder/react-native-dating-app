import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ProfileCard } from './ProfileCard';
import type { FullUserProfile } from '../../../server/src/schema';

interface DiscoveryStackProps {
  profiles: FullUserProfile[];
  onSwipe: (profileId: number, isLike: boolean) => Promise<void>;
  isLoading: boolean;
  onOpenFilters: () => void;
}

export function DiscoveryStack({ profiles, onSwipe, isLoading, onOpenFilters }: DiscoveryStackProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const currentProfile = profiles[currentIndex];

  const handleSwipe = async (isLike: boolean) => {
    if (!currentProfile || isAnimating) return;

    setIsAnimating(true);
    
    try {
      await onSwipe(currentProfile.profile.id, isLike);
      
      // Move to next profile after a brief animation
      setTimeout(() => {
        setCurrentIndex((prev: number) => prev + 1);
        setIsAnimating(false);
      }, 300);
    } catch (error) {
      console.error('Swipe failed:', error);
      setIsAnimating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-4">
        <div className="flex justify-center items-center h-96">
          <div className="text-center">
            <div className="text-4xl mb-4">💕</div>
            <p className="text-gray-500">Finding your perfect matches...</p>
          </div>
        </div>
      </div>
    );
  }

  if (profiles.length === 0 || currentIndex >= profiles.length) {
    return (
      <div className="p-4">
        {/* Filters button */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold">Discover</h2>
          <Button variant="outline" onClick={onOpenFilters}>
            <span className="mr-2">🔍</span>
            Filters
          </Button>
        </div>

        <Card className="text-center py-12">
          <CardContent>
            <div className="text-6xl mb-4">🎉</div>
            <h3 className="text-xl font-semibold mb-2">You're all caught up!</h3>
            <p className="text-gray-600 mb-6">
              No more profiles to show. Check back later for new matches or adjust your filters.
            </p>
            <Button onClick={onOpenFilters} className="bg-pink-500 hover:bg-pink-600">
              Adjust Filters
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {/* Header with filters */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Discover</h2>
        <Button variant="outline" onClick={onOpenFilters}>
          <span className="mr-2">🔍</span>
          Filters
        </Button>
      </div>

      {/* Profile stack indicator */}
      <div className="flex justify-center space-x-1">
        {profiles.slice(currentIndex, currentIndex + 3).map((_, index: number) => (
          <div
            key={index}
            className={`w-2 h-2 rounded-full ${
              index === 0 ? 'bg-pink-500' : 'bg-gray-300'
            }`}
          />
        ))}
        <span className="ml-2 text-sm text-gray-500">
          {currentIndex + 1} of {profiles.length}
        </span>
      </div>

      {/* Profile card stack */}
      <div className="relative" style={{ height: '500px' }}>
        {/* Show up to 3 cards in stack for depth */}
        {profiles.slice(currentIndex, currentIndex + 3).map((profile: FullUserProfile, stackIndex: number) => (
          <div
            key={profile.profile.id}
            className={`absolute inset-0 transition-all duration-300 ${
              isAnimating && stackIndex === 0 ? 'opacity-0 transform scale-95' : ''
            }`}
            style={{
              zIndex: 10 - stackIndex,
              transform: `translateY(${stackIndex * 4}px) scale(${1 - stackIndex * 0.02})`,
            }}
          >
            <ProfileCard 
              profile={profile} 
              isInteractive={stackIndex === 0 && !isAnimating}
              onSwipe={stackIndex === 0 ? handleSwipe : undefined}
            />
          </div>
        ))}
      </div>

      {/* Action buttons */}
      <div className="flex justify-center space-x-8 pt-4">
        <Button
          size="lg"
          variant="outline"
          className="w-16 h-16 rounded-full border-red-200 hover:bg-red-50 hover:border-red-300"
          onClick={() => handleSwipe(false)}
          disabled={isAnimating}
        >
          <span className="text-2xl">❌</span>
        </Button>
        
        <Button
          size="lg"
          variant="outline"
          className="w-20 h-20 rounded-full border-pink-200 hover:bg-pink-50 hover:border-pink-300"
          onClick={() => handleSwipe(true)}
          disabled={isAnimating}
        >
          <span className="text-3xl">💖</span>
        </Button>
      </div>

      {/* Swipe hint */}
      <div className="text-center text-sm text-gray-500">
        <p>Tap ❌ to pass • Tap 💖 to like</p>
        <p className="text-xs mt-1">Or swipe left/right on the card</p>
      </div>
    </div>
  );
}