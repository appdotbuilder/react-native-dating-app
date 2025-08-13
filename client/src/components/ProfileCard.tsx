import { useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { FullUserProfile } from '../../../server/src/schema';

interface ProfileCardProps {
  profile: FullUserProfile;
  isInteractive?: boolean;
  onSwipe?: (isLike: boolean) => void;
}

export function ProfileCard({ profile, isInteractive = false, onSwipe }: ProfileCardProps) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [showFullBio, setShowFullBio] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const startX = useRef(0);

  const photos = profile.photos.sort((a, b) => a.display_order - b.display_order);
  const currentPhoto = photos[currentPhotoIndex] || null;
  
  // Calculate age from profile data (assuming age is current age)
  const age = profile.profile.age;

  // Handle touch/mouse events for swiping
  const handleStart = (clientX: number) => {
    if (!isInteractive) return;
    setIsDragging(true);
    startX.current = clientX;
    setDragOffset(0);
  };

  const handleMove = (clientX: number) => {
    if (!isDragging || !isInteractive) return;
    const offset = clientX - startX.current;
    setDragOffset(offset);
  };

  const handleEnd = () => {
    if (!isDragging || !isInteractive || !onSwipe) {
      setIsDragging(false);
      setDragOffset(0);
      return;
    }

    const threshold = 100;
    if (Math.abs(dragOffset) > threshold) {
      onSwipe(dragOffset > 0);
    }
    
    setIsDragging(false);
    setDragOffset(0);
  };

  const nextPhoto = () => {
    if (photos.length > 1) {
      setCurrentPhotoIndex((prev: number) => (prev + 1) % photos.length);
    }
  };

  const prevPhoto = () => {
    if (photos.length > 1) {
      setCurrentPhotoIndex((prev: number) => (prev - 1 + photos.length) % photos.length);
    }
  };

  const getCardStyle = () => {
    if (!isDragging) return {};
    
    const rotation = dragOffset * 0.1;
    const opacity = Math.max(0.7, 1 - Math.abs(dragOffset) / 200);
    
    return {
      transform: `translateX(${dragOffset}px) rotate(${rotation}deg)`,
      opacity: opacity,
    };
  };

  const getOverlayStyle = () => {
    if (!isDragging || Math.abs(dragOffset) < 50) return { opacity: 0 };
    
    const isLike = dragOffset > 0;
    return {
      opacity: Math.min(0.8, Math.abs(dragOffset) / 150),
      backgroundColor: isLike ? 'rgba(34, 197, 94, 0.9)' : 'rgba(239, 68, 68, 0.9)',
    };
  };

  return (
    <Card 
      ref={cardRef}
      className="relative overflow-hidden bg-white shadow-lg cursor-pointer select-none"
      style={getCardStyle()}
      onMouseDown={(e) => handleStart(e.clientX)}
      onMouseMove={(e) => handleMove(e.clientX)}
      onMouseUp={handleEnd}
      onMouseLeave={handleEnd}
      onTouchStart={(e) => handleStart(e.touches[0].clientX)}
      onTouchMove={(e) => handleMove(e.touches[0].clientX)}
      onTouchEnd={handleEnd}
    >
      {/* Swipe overlay */}
      <div 
        className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
        style={getOverlayStyle()}
      >
        <div className="text-white text-4xl font-bold">
          {dragOffset > 0 ? '💖 LIKE' : '❌ NOPE'}
        </div>
      </div>

      <CardContent className="p-0 h-full">
        {/* Photo section */}
        <div className="relative h-80 bg-gradient-to-br from-pink-200 to-purple-200">
          {currentPhoto ? (
            <img 
              src={currentPhoto.photo_url}
              alt={profile.profile.name}
              className="w-full h-full object-cover"
              onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjEwMCIgaGVpZ2h0PSIxMDAiIGZpbGw9IiNGM0Y0RjYiLz48dGV4dCB4PSI1MCIgeT0iNTAiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzlDQTNBRiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPk5vIFBob3RvPC90ZXh0Pjwvc3ZnPg==';
              }}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-pink-200 to-purple-200">
              <div className="text-center text-gray-500">
                <div className="text-6xl mb-2">📸</div>
                <p>No photos yet</p>
              </div>
            </div>
          )}

          {/* Photo navigation dots */}
          {photos.length > 1 && (
            <div className="absolute top-4 left-0 right-0 flex justify-center space-x-1">
              {photos.map((_, index: number) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full ${
                    index === currentPhotoIndex ? 'bg-white' : 'bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Photo navigation areas (invisible) */}
          {photos.length > 1 && (
            <>
              <button 
                className="absolute left-0 top-0 w-1/2 h-full z-10"
                onClick={prevPhoto}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              />
              <button 
                className="absolute right-0 top-0 w-1/2 h-full z-10"
                onClick={nextPhoto}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              />
            </>
          )}
        </div>

        {/* Profile info */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-2xl font-bold text-gray-900">
              {profile.profile.name}, {age}
            </h2>
            {profile.profile.city && (
              <span className="text-sm text-gray-500">📍 {profile.profile.city}</span>
            )}
          </div>

          {/* Bio */}
          {profile.profile.bio && (
            <div className="mb-4">
              <p className={`text-gray-700 leading-relaxed ${!showFullBio && 'line-clamp-3'}`}>
                {profile.profile.bio}
              </p>
              {profile.profile.bio.length > 120 && (
                <Button 
                  variant="link" 
                  className="p-0 h-auto text-pink-500 text-sm"
                  onClick={() => setShowFullBio(!showFullBio)}
                >
                  {showFullBio ? 'Show less' : 'Show more'}
                </Button>
              )}
            </div>
          )}

          {/* Interests */}
          {profile.interests.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-600">Interests</h3>
              <div className="flex flex-wrap gap-2">
                {profile.interests.slice(0, 6).map((interest) => (
                  <Badge 
                    key={interest.id}
                    variant="secondary" 
                    className="bg-pink-100 text-pink-700 hover:bg-pink-200"
                  >
                    {interest.interest}
                  </Badge>
                ))}
                {profile.interests.length > 6 && (
                  <Badge variant="outline" className="text-gray-500">
                    +{profile.interests.length - 6} more
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Additional info */}
          <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between text-sm text-gray-500">
            <span>Looking for: {profile.profile.interested_in === 'both' ? 'Everyone' : profile.profile.interested_in}</span>
            {photos.length > 0 && (
              <span>{photos.length} photo{photos.length !== 1 ? 's' : ''}</span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}