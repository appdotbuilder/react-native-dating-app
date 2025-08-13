import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { SearchFilters as SearchFiltersType } from '../../../server/src/schema';

interface SearchFiltersProps {
  filters: SearchFiltersType;
  onFiltersChange: (filters: SearchFiltersType) => void;
  onClose: () => void;
}

export function SearchFilters({ filters, onFiltersChange, onClose }: SearchFiltersProps) {
  const [localFilters, setLocalFilters] = useState<SearchFiltersType>(filters);
  const [newInterest, setNewInterest] = useState('');

  const handleApplyFilters = () => {
    onFiltersChange(localFilters);
    onClose();
  };

  const handleResetFilters = () => {
    const resetFilters: SearchFiltersType = {
      user_id: filters.user_id,
      min_age: 18,
      max_age: 35,
      max_distance_km: 25,
      gender: undefined,
      interests: []
    };
    setLocalFilters(resetFilters);
  };

  const addInterestFilter = () => {
    if (newInterest.trim() && !localFilters.interests?.includes(newInterest.trim())) {
      setLocalFilters((prev: SearchFiltersType) => ({
        ...prev,
        interests: [...(prev.interests || []), newInterest.trim()]
      }));
      setNewInterest('');
    }
  };

  const removeInterestFilter = (interest: string) => {
    setLocalFilters((prev: SearchFiltersType) => ({
      ...prev,
      interests: prev.interests?.filter((i: string) => i !== interest) || []
    }));
  };

  return (
    <div className="p-4 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">🔍 Discovery Filters</h2>
        <Button variant="ghost" onClick={onClose}>
          ✕
        </Button>
      </div>

      {/* Age Range */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Age Range</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Age: {localFilters.min_age} - {localFilters.max_age}</Label>
            <div className="mt-2 px-2">
              <Slider
                value={[localFilters.min_age || 18, localFilters.max_age || 35]}
                onValueChange={([min, max]: number[]) => {
                  setLocalFilters((prev: SearchFiltersType) => ({
                    ...prev,
                    min_age: min,
                    max_age: max
                  }));
                }}
                min={18}
                max={100}
                step={1}
                className="w-full"
              />
            </div>
            <div className="flex justify-between text-sm text-gray-500 mt-1">
              <span>18</span>
              <span>100</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Distance */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Maximum Distance</CardTitle>
        </CardHeader>
        <CardContent>
          <div>
            <Label>
              {localFilters.max_distance_km ? 
                `Within ${localFilters.max_distance_km} km` : 
                'Any distance'
              }
            </Label>
            <div className="mt-2 px-2">
              <Slider
                value={[localFilters.max_distance_km || 50]}
                onValueChange={([distance]: number[]) => {
                  setLocalFilters((prev: SearchFiltersType) => ({
                    ...prev,
                    max_distance_km: distance
                  }));
                }}
                min={1}
                max={500}
                step={1}
                className="w-full"
              />
            </div>
            <div className="flex justify-between text-sm text-gray-500 mt-1">
              <span>1 km</span>
              <span>500+ km</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Gender Preference */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Show me</CardTitle>
        </CardHeader>
        <CardContent>
          <Select 
            value={localFilters.gender || 'all'} 
            onValueChange={(value: string) => {
              setLocalFilters((prev: SearchFiltersType) => ({
                ...prev,
                gender: value === 'all' ? undefined : value as 'male' | 'female' | 'other'
              }));
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select gender preference" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Everyone 💫</SelectItem>
              <SelectItem value="male">Men 👨</SelectItem>
              <SelectItem value="female">Women 👩</SelectItem>
              <SelectItem value="other">Non-binary 🌈</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Interests */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Common Interests</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex space-x-2">
            <Input
              value={newInterest}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewInterest(e.target.value)}
              placeholder="Add interest to filter by..."
              onKeyPress={(e: React.KeyboardEvent) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addInterestFilter();
                }
              }}
              maxLength={50}
            />
            <Button 
              onClick={addInterestFilter}
              disabled={!newInterest.trim()}
              className="bg-pink-500 hover:bg-pink-600"
            >
              Add
            </Button>
          </div>
          
          {localFilters.interests && localFilters.interests.length > 0 ? (
            <div>
              <Label className="text-sm text-gray-600 mb-2 block">
                Filter by these interests:
              </Label>
              <div className="flex flex-wrap gap-2">
                {localFilters.interests.map((interest: string) => (
                  <Badge 
                    key={interest}
                    variant="secondary" 
                    className="bg-pink-100 text-pink-700 cursor-pointer hover:bg-pink-200"
                    onClick={() => removeInterestFilter(interest)}
                  >
                    {interest} ✕
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Tap interests to remove them
              </p>
            </div>
          ) : (
            <div className="text-center py-4 text-gray-500">
              <div className="text-2xl mb-2">🎯</div>
              <p className="text-sm">No interest filters set</p>
              <p className="text-xs">Add interests to find people with similar hobbies</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Popular Interests (predefined options) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Popular Interests</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {[
              'Travel', 'Photography', 'Music', 'Fitness', 'Cooking', 'Reading',
              'Movies', 'Hiking', 'Art', 'Gaming', 'Coffee', 'Dancing',
              'Yoga', 'Netflix', 'Dogs', 'Cats', 'Wine', 'Fashion'
            ].map((interest: string) => (
              <Button
                key={interest}
                variant="outline"
                size="sm"
                className={`text-xs ${
                  localFilters.interests?.includes(interest) 
                    ? 'bg-pink-100 border-pink-300 text-pink-700' 
                    : 'hover:bg-pink-50'
                }`}
                onClick={() => {
                  if (localFilters.interests?.includes(interest)) {
                    removeInterestFilter(interest);
                  } else {
                    setLocalFilters((prev: SearchFiltersType) => ({
                      ...prev,
                      interests: [...(prev.interests || []), interest]
                    }));
                  }
                }}
              >
                {interest}
                {localFilters.interests?.includes(interest) && ' ✓'}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Action buttons */}
      <div className="flex space-x-3 pt-4">
        <Button 
          variant="outline" 
          onClick={handleResetFilters}
          className="flex-1"
        >
          Reset All
        </Button>
        <Button 
          onClick={handleApplyFilters}
          className="flex-2 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700"
        >
          Apply Filters 🔥
        </Button>
      </div>

      {/* Filter summary */}
      <Card className="bg-pink-50 border-pink-200">
        <CardContent className="p-4">
          <h3 className="font-semibold text-pink-800 mb-2">Current Filters:</h3>
          <div className="text-sm text-pink-700 space-y-1">
            <p>• Ages {localFilters.min_age} - {localFilters.max_age}</p>
            <p>• Within {localFilters.max_distance_km || 'any'} {localFilters.max_distance_km ? 'km' : 'distance'}</p>
            <p>• Gender: {localFilters.gender ? (localFilters.gender === 'male' ? 'Men' : localFilters.gender === 'female' ? 'Women' : 'Non-binary') : 'Everyone'}</p>
            {localFilters.interests && localFilters.interests.length > 0 && (
              <p>• Interests: {localFilters.interests.length} selected</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}