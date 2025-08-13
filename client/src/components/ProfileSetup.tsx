import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import type { CreateUserProfileInput } from '../../../server/src/schema';

interface ProfileSetupProps {
  onProfileCreate: (profile: CreateUserProfileInput) => Promise<void>;
  isLoading: boolean;
}

export function ProfileSetup({ onProfileCreate, isLoading }: ProfileSetupProps) {
  const [formData, setFormData] = useState<CreateUserProfileInput>({
    email: '',
    name: '',
    age: 18,
    bio: null,
    gender: 'female',
    interested_in: 'male',
    location_lat: null,
    location_lng: null,
    city: null
  });

  const [currentStep, setCurrentStep] = useState(1);
  const [locationPermission, setLocationPermission] = useState<'granted' | 'denied' | 'pending'>('pending');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onProfileCreate(formData);
    } catch (error) {
      console.error('Profile creation failed:', error);
    }
  };

  const handleLocationRequest = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position: GeolocationPosition) => {
          setFormData((prev: CreateUserProfileInput) => ({
            ...prev,
            location_lat: position.coords.latitude,
            location_lng: position.coords.longitude
          }));
          setLocationPermission('granted');
        },
        (error: GeolocationPositionError) => {
          console.error('Location access denied:', error);
          setLocationPermission('denied');
        }
      );
    } else {
      setLocationPermission('denied');
    }
  };

  const nextStep = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <div className="p-4 space-y-6">
      {/* Progress indicator */}
      <div className="flex justify-center space-x-2">
        {[1, 2, 3, 4].map((step: number) => (
          <div
            key={step}
            className={`w-3 h-3 rounded-full ${
              step <= currentStep ? 'bg-pink-500' : 'bg-gray-200'
            }`}
          />
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-center text-xl">
            {currentStep === 1 && '✨ Welcome to LoveMatch!'}
            {currentStep === 2 && '📝 Tell us about yourself'}
            {currentStep === 3 && '💕 Dating preferences'}
            {currentStep === 4 && '📍 Location & finish'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Step 1: Basic Info */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setFormData((prev: CreateUserProfileInput) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="your@email.com"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setFormData((prev: CreateUserProfileInput) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Your name"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    type="number"
                    min="18"
                    max="100"
                    value={formData.age}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setFormData((prev: CreateUserProfileInput) => ({ ...prev, age: parseInt(e.target.value) || 18 }))
                    }
                    required
                  />
                </div>
              </div>
            )}

            {/* Step 2: Bio and Gender */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="bio">Bio (Optional)</Label>
                  <Textarea
                    id="bio"
                    value={formData.bio || ''}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                      setFormData((prev: CreateUserProfileInput) => ({ 
                        ...prev, 
                        bio: e.target.value || null 
                      }))
                    }
                    placeholder="Tell people a bit about yourself..."
                    maxLength={500}
                    rows={4}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {(formData.bio || '').length}/500 characters
                  </p>
                </div>
                
                <div>
                  <Label htmlFor="gender">I am</Label>
                  <Select 
                    value={formData.gender} 
                    onValueChange={(value: 'male' | 'female' | 'other') =>
                      setFormData((prev: CreateUserProfileInput) => ({ ...prev, gender: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select your gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="female">Woman 👩</SelectItem>
                      <SelectItem value="male">Man 👨</SelectItem>
                      <SelectItem value="other">Other 🌈</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Step 3: Preferences */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="interested_in">I'm interested in</Label>
                  <Select 
                    value={formData.interested_in} 
                    onValueChange={(value: 'male' | 'female' | 'both') =>
                      setFormData((prev: CreateUserProfileInput) => ({ ...prev, interested_in: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Who are you interested in?" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Men 👨</SelectItem>
                      <SelectItem value="female">Women 👩</SelectItem>
                      <SelectItem value="both">Everyone 💫</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <Card className="bg-pink-50 border-pink-200">
                  <CardContent className="p-4">
                    <p className="text-sm text-pink-700 mb-2">
                      💡 <strong>Tip:</strong> Complete profiles get more matches! 
                      You can add photos and interests after creating your profile.
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Step 4: Location */}
            {currentStep === 4 && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="city">City (Optional)</Label>
                  <Input
                    id="city"
                    value={formData.city || ''}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setFormData((prev: CreateUserProfileInput) => ({ ...prev, city: e.target.value || null }))
                    }
                    placeholder="Your city"
                  />
                </div>
                
                <Card className="border-purple-200">
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-2">📍 Enable Location</h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Allow location access to find matches near you and see distance in profiles.
                    </p>
                    
                    {locationPermission === 'pending' && (
                      <Button 
                        type="button" 
                        onClick={handleLocationRequest}
                        className="w-full bg-purple-500 hover:bg-purple-600"
                      >
                        Enable Location
                      </Button>
                    )}
                    
                    {locationPermission === 'granted' && (
                      <div className="text-green-600 text-sm">
                        ✅ Location enabled! You'll see matches near you.
                      </div>
                    )}
                    
                    {locationPermission === 'denied' && (
                      <div className="text-orange-600 text-sm">
                        ⚠️ Location disabled. You can still use the app, but won't see distance-based matches.
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex justify-between pt-6">
              {currentStep > 1 && (
                <Button type="button" variant="outline" onClick={prevStep}>
                  Back
                </Button>
              )}
              
              {currentStep < 4 ? (
                <Button 
                  type="button" 
                  onClick={nextStep}
                  className="ml-auto bg-pink-500 hover:bg-pink-600"
                  disabled={
                    (currentStep === 1 && (!formData.email || !formData.name)) ||
                    (currentStep === 2 && !formData.gender)
                  }
                >
                  Next
                </Button>
              ) : (
                <Button 
                  type="submit" 
                  disabled={isLoading}
                  className="ml-auto bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700"
                >
                  {isLoading ? 'Creating Profile...' : '🎉 Create Profile'}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}