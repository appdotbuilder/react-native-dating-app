import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import type { FullUserProfile } from '../../../server/src/schema';

interface MatchesListProps {
  matches: FullUserProfile[];
  onUnmatch: (matchedUserId: number) => Promise<void>;
}

export function MatchesList({ matches, onUnmatch }: MatchesListProps) {
  const [selectedMatch, setSelectedMatch] = useState<FullUserProfile | null>(null);

  if (matches.length === 0) {
    return (
      <div className="p-4">
        <h2 className="text-xl font-semibold mb-6">Your Matches</h2>
        
        <Card className="text-center py-12">
          <CardContent>
            <div className="text-6xl mb-4">💔</div>
            <h3 className="text-xl font-semibold mb-2">No matches yet</h3>
            <p className="text-gray-600 mb-6">
              Start swiping to find your perfect matches! 
              When you and someone else both like each other, you'll see them here.
            </p>
            <div className="text-sm text-gray-500">
              💡 Complete your profile with photos and interests to get more matches
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4">
      <h2 className="text-xl font-semibold mb-6">
        Your Matches 
        <Badge className="ml-2 bg-pink-500">{matches.length}</Badge>
      </h2>

      <div className="space-y-4">
        {matches.map((match: FullUserProfile) => {
          const primaryPhoto = match.photos.find(photo => photo.is_primary) || match.photos[0];
          
          return (
            <Card 
              key={match.profile.id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setSelectedMatch(match)}
            >
              <CardContent className="p-4">
                <div className="flex items-center space-x-4">
                  {/* Profile photo */}
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full overflow-hidden bg-gradient-to-br from-pink-200 to-purple-200">
                      {primaryPhoto ? (
                        <img 
                          src={primaryPhoto.photo_url}
                          alt={match.profile.name}
                          className="w-full h-full object-cover"
                          onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                            e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHZpZXdCb3g9IjAgMCA2NCA2NCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIGZpbGw9IiNGM0Y0RjYiIHJ4PSIzMiIvPjx0ZXh0IHg9IjMyIiB5PSIzMiIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjEwIiBmaWxsPSIjOUNBM0FGIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+Tm8gUGhvdG88L3RleHQ+PC9zdmc+';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="text-2xl">👤</span>
                        </div>
                      )}
                    </div>
                    {/* Online indicator (could be dynamic) */}
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-400 border-2 border-white rounded-full"></div>
                  </div>

                  {/* Profile info */}
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-lg">
                        {match.profile.name}, {match.profile.age}
                      </h3>
                      <span className="text-xs text-gray-500">
                        💕 Matched
                      </span>
                    </div>
                    
                    {match.profile.city && (
                      <p className="text-sm text-gray-500 mb-1">
                        📍 {match.profile.city}
                      </p>
                    )}
                    
                    {match.profile.bio && (
                      <p className="text-sm text-gray-600 line-clamp-1">
                        {match.profile.bio}
                      </p>
                    )}
                    
                    {match.interests.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {match.interests.slice(0, 3).map((interest) => (
                          <Badge 
                            key={interest.id}
                            variant="secondary" 
                            className="text-xs bg-pink-100 text-pink-700"
                          >
                            {interest.interest}
                          </Badge>
                        ))}
                        {match.interests.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{match.interests.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Chat indicator */}
                  <div className="text-pink-500">
                    <span className="text-2xl">💬</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Match Detail Modal */}
      {selectedMatch && (
        <AlertDialog open={!!selectedMatch} onOpenChange={() => setSelectedMatch(null)}>
          <AlertDialogContent className="max-w-sm">
            <AlertDialogHeader>
              <div className="text-center">
                <div className="w-24 h-24 rounded-full overflow-hidden bg-gradient-to-br from-pink-200 to-purple-200 mx-auto mb-4">
                  {selectedMatch.photos[0] ? (
                    <img 
                      src={selectedMatch.photos[0].photo_url}
                      alt={selectedMatch.profile.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="text-4xl">👤</span>
                    </div>
                  )}
                </div>
                <AlertDialogTitle className="text-xl">
                  {selectedMatch.profile.name}, {selectedMatch.profile.age}
                </AlertDialogTitle>
              </div>
              <AlertDialogDescription className="text-center">
                {selectedMatch.profile.bio && (
                  <p className="mb-4">{selectedMatch.profile.bio}</p>
                )}
                
                {selectedMatch.interests.length > 0 && (
                  <div className="mb-4">
                    <h4 className="font-semibold mb-2">Interests:</h4>
                    <div className="flex flex-wrap gap-2 justify-center">
                      {selectedMatch.interests.map((interest) => (
                        <Badge 
                          key={interest.id}
                          variant="secondary" 
                          className="bg-pink-100 text-pink-700"
                        >
                          {interest.interest}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-col space-y-2">
              <Button className="w-full bg-pink-500 hover:bg-pink-600">
                💬 Start Chatting
              </Button>
              <div className="flex space-x-2 w-full">
                <AlertDialogCancel className="flex-1">Close</AlertDialogCancel>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" className="flex-1 text-red-600 border-red-200">
                      Unmatch
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Unmatch {selectedMatch.profile.name}?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to unmatch? This action cannot be undone and you won't be able to message each other.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={() => {
                          onUnmatch(selectedMatch.profile.id);
                          setSelectedMatch(null);
                        }}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        Unmatch
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}