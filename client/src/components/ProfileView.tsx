import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FullUserProfile } from '../../../server/src/schema';

interface ProfileViewProps {
  profile: FullUserProfile;
  isOwnProfile: boolean;
  onEdit?: () => void;
}

export function ProfileView({ profile, isOwnProfile, onEdit }: ProfileViewProps) {
  const [showAddPhoto, setShowAddPhoto] = useState(false);
  const [showAddInterest, setShowAddInterest] = useState(false);
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newInterest, setNewInterest] = useState('');
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0);

  const sortedPhotos = profile.photos.sort((a, b) => a.display_order - b.display_order);
  const primaryPhoto = sortedPhotos.find(photo => photo.is_primary) || sortedPhotos[0];

  const handleAddPhoto = () => {
    // This would call the addUserPhoto API
    console.log('Adding photo:', newPhotoUrl);
    setNewPhotoUrl('');
    setShowAddPhoto(false);
    // In real implementation: await trpc.addUserPhoto.mutate({ user_id: profile.profile.id, photo_url: newPhotoUrl })
  };

  const handleAddInterest = () => {
    // This would call the addUserInterest API
    console.log('Adding interest:', newInterest);
    setNewInterest('');
    setShowAddInterest(false);
    // In real implementation: await trpc.addUserInterest.mutate({ user_id: profile.profile.id, interest: newInterest })
  };

  return (
    <div className="p-4 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">
          {isOwnProfile ? 'Your Profile' : profile.profile.name}
        </h2>
        {isOwnProfile && (
          <Button variant="outline" onClick={onEdit}>
            ✏️ Edit
          </Button>
        )}
      </div>

      {/* Profile Header */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start space-x-6">
            {/* Main profile photo */}
            <div className="relative">
              <Avatar className="w-24 h-24">
                <AvatarImage 
                  src={primaryPhoto?.photo_url} 
                  alt={profile.profile.name}
                />
                <AvatarFallback className="text-2xl bg-gradient-to-br from-pink-200 to-purple-200">
                  {profile.profile.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              
              {profile.profile.is_active && (
                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-400 border-3 border-white rounded-full flex items-center justify-center">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                </div>
              )}
            </div>

            {/* Profile info */}
            <div className="flex-1">
              <h1 className="text-2xl font-bold mb-1">
                {profile.profile.name}, {profile.profile.age}
              </h1>
              
              {profile.profile.city && (
                <p className="text-gray-600 mb-2">📍 {profile.profile.city}</p>
              )}
              
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <span>
                  {profile.profile.gender === 'male' ? '👨' : profile.profile.gender === 'female' ? '👩' : '🌈'} 
                  {profile.profile.gender}
                </span>
                <span>
                  Looking for {profile.profile.interested_in === 'both' ? 'everyone' : profile.profile.interested_in}
                </span>
              </div>
              
              {profile.profile.bio && (
                <p className="mt-3 text-gray-700 leading-relaxed">
                  {profile.profile.bio}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Photos Section */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-lg">Photos ({sortedPhotos.length})</CardTitle>
            {isOwnProfile && (
              <Dialog open={showAddPhoto} onOpenChange={setShowAddPhoto}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <span className="mr-2">📸</span>
                    Add Photo
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Photo</DialogTitle>
                    <DialogDescription>
                      Add a photo URL to your profile. Make sure it's a clear, recent photo of yourself.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="photo-url">Photo URL</Label>
                      <Input
                        id="photo-url"
                        value={newPhotoUrl}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewPhotoUrl(e.target.value)}
                        placeholder="https://example.com/photo.jpg"
                        type="url"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowAddPhoto(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleAddPhoto}
                      disabled={!newPhotoUrl}
                      className="bg-pink-500 hover:bg-pink-600"
                    >
                      Add Photo
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {sortedPhotos.length > 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {sortedPhotos.map((photo, index: number) => (
                <div 
                  key={photo.id}
                  className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer"
                  onClick={() => setSelectedPhotoIndex(index)}
                >
                  <img 
                    src={photo.photo_url}
                    alt={`Photo ${index + 1}`}
                    className="w-full h-full object-cover hover:opacity-90 transition-opacity"
                    onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                      e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgdmlld0JveD0iMCAwIDEwMCAxMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjEwMCIgaGVpZ2h0PSIxMDAiIGZpbGw9IiNGM0Y0RjYiLz48dGV4dCB4PSI1MCIgeT0iNTAiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxMCIgZmlsbD0iIzlDQTNBRiIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkVycm9yPC90ZXh0Pjwvc3ZnPg==';
                    }}
                  />
                  {photo.is_primary && (
                    <Badge className="absolute top-1 left-1 bg-pink-500 text-xs">
                      Primary
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <div className="text-4xl mb-2">📸</div>
              <p>No photos added yet</p>
              {isOwnProfile && (
                <p className="text-sm mt-1">Add photos to get more matches!</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Interests Section */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-lg">Interests ({profile.interests.length})</CardTitle>
            {isOwnProfile && (
              <Dialog open={showAddInterest} onOpenChange={setShowAddInterest}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <span className="mr-2">+</span>
                    Add Interest
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Interest</DialogTitle>
                    <DialogDescription>
                      Add an interest or hobby to help others find common ground with you.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="interest">Interest</Label>
                      <Input
                        id="interest"
                        value={newInterest}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewInterest(e.target.value)}
                        placeholder="e.g., Photography, Hiking, Coffee"
                        maxLength={50}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowAddInterest(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleAddInterest}
                      disabled={!newInterest.trim()}
                      className="bg-pink-500 hover:bg-pink-600"
                    >
                      Add Interest
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {profile.interests.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {profile.interests.map((interest) => (
                <Badge 
                  key={interest.id}
                  variant="secondary" 
                  className="bg-pink-100 text-pink-700 hover:bg-pink-200"
                >
                  {interest.interest}
                </Badge>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-gray-500">
              <div className="text-3xl mb-2">🎯</div>
              <p>No interests added yet</p>
              {isOwnProfile && (
                <p className="text-sm mt-1">Add interests to find people with similar hobbies!</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Profile Stats (for own profile) */}
      {isOwnProfile && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Profile Stats</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-pink-500">0</div>
                <div className="text-sm text-gray-500">Likes Sent</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-purple-500">0</div>
                <div className="text-sm text-gray-500">Matches</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-500">
                  {profile.profile.is_active ? '✅' : '❌'}
                </div>
                <div className="text-sm text-gray-500">
                  {profile.profile.is_active ? 'Active' : 'Inactive'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Photo viewer modal */}
      {selectedPhotoIndex !== null && sortedPhotos.length > 0 && (
        <Dialog open={true} onOpenChange={() => setSelectedPhotoIndex(0)}>
          <DialogContent className="max-w-lg">
            <div className="relative">
              <img 
                src={sortedPhotos[selectedPhotoIndex]?.photo_url}
                alt={`Photo ${selectedPhotoIndex + 1}`}
                className="w-full h-auto max-h-96 object-contain rounded-lg"
              />
              
              {sortedPhotos.length > 1 && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black/50 text-white hover:bg-black/70"
                    onClick={() => setSelectedPhotoIndex(
                      (prev: number) => (prev - 1 + sortedPhotos.length) % sortedPhotos.length
                    )}
                  >
                    ←
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black/50 text-white hover:bg-black/70"
                    onClick={() => setSelectedPhotoIndex(
                      (prev: number) => (prev + 1) % sortedPhotos.length
                    )}
                  >
                    →
                  </Button>
                </>
              )}
              
              <div className="text-center mt-2 text-sm text-gray-500">
                Photo {selectedPhotoIndex + 1} of {sortedPhotos.length}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}