import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Member, FamilyTreeData } from '../types';
import { apiClient } from '../lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { TreePine, Users, Heart, Calendar, User } from 'lucide-react';
import { useToast } from '../hooks/use-toast';

const SimpleFamilyTreePage: React.FC = () => {
  const { user } = useAuth();
  const [treeData, setTreeData] = useState<FamilyTreeData | null>(null);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchFamilyTree();
  }, []);

  const fetchFamilyTree = async () => {
    try {
      const data = await apiClient.getFamilyTree();
      setTreeData(data);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load family tree data",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMemberSelect = (member: Member) => {
    setSelectedMember(member);
  };

  const getRelationshipInfo = (member: Member): string[] => {
    const relationships: string[] = [];
    
    if (member.parent) {
      relationships.push(`Child of ${member.parent.firstName} ${member.parent.lastName}`);
    }
    
    if (member.spouse) {
      relationships.push(`Spouse of ${member.spouse.firstName} ${member.spouse.lastName}`);
    }
    
    if (member.children && member.children.length > 0) {
      relationships.push(`Parent of ${member.children.length} child${member.children.length > 1 ? 'ren' : ''}`);
    }
    
    return relationships;
  };

  const getDaysDeceased = (dateOfDeath: string) => {
    const deathDate = new Date(dateOfDeath);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - deathDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const renderFamilyMemberCard = (member: Member) => {
    const isDeceased = member.lifeStatus === 'DECEASED';
    const daysSinceDeath = member.dateOfDeath ? getDaysDeceased(member.dateOfDeath) : 0;
    const isLongDeceased = isDeceased && daysSinceDeath > 40;

    return (
      <Card 
        key={member.id} 
        className={`cursor-pointer transition-all hover:shadow-lg ${
          selectedMember?.id === member.id ? 'ring-2 ring-blue-500' : ''
        } ${isLongDeceased ? 'opacity-60 border-amber-300' : ''}`}
        onClick={() => handleMemberSelect(member)}
      >
        <CardContent className="p-4">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-full ${
              member.lifeStatus === 'ALIVE' ? 'bg-green-100' : 
              isLongDeceased ? 'bg-amber-100' : 'bg-gray-100'
            }`}>
              <User className={`h-4 w-4 ${
                member.lifeStatus === 'ALIVE' ? 'text-green-600' : 
                isLongDeceased ? 'text-amber-600' : 'text-gray-600'
              }`} />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-sm">
                {member.firstName} {member.lastName}
              </h3>
              <div className="flex items-center space-x-2 mt-1">
                <Badge 
                  variant={member.lifeStatus === 'ALIVE' ? 'default' : 'secondary'}
                  className="text-xs"
                >
                  {member.lifeStatus}
                </Badge>
                {isLongDeceased && (
                  <Badge variant="outline" className="text-xs text-amber-600">
                    Under Tree
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <TreePine className="h-12 w-12 text-green-600 mx-auto mb-4 animate-pulse" />
          <p className="text-lg text-gray-600">Loading family tree...</p>
        </div>
      </div>
    );
  }

  if (!treeData || treeData.members.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <TreePine className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">No Family Members Found</h2>
          <p className="text-gray-600 mb-4">
            {user?.role === 'ADMIN' 
              ? 'Start building your family tree by adding members in the dashboard.'
              : 'The family tree is empty. Contact an administrator to add family members.'
            }
          </p>
        </div>
      </div>
    );
  }

  const livingMembers = treeData.members.filter(m => m.lifeStatus === 'ALIVE');
  const recentlyDeceasedMembers = treeData.members.filter(m => {
    if (m.lifeStatus !== 'DECEASED' || !m.dateOfDeath) return false;
    const daysSinceDeath = getDaysDeceased(m.dateOfDeath);
    return daysSinceDeath <= 40;
  });
  const longDeceasedMembers = treeData.members.filter(m => {
    if (m.lifeStatus !== 'DECEASED' || !m.dateOfDeath) return false;
    const daysSinceDeath = getDaysDeceased(m.dateOfDeath);
    return daysSinceDeath > 40;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Family Tree Visualization */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TreePine className="h-5 w-5 mr-2 text-green-600" />
                  Sadat Family Tree
                </CardTitle>
                <CardDescription>
                  Family members organized by life status - 3D visualization coming soon
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Living Members - On Tree */}
                <div>
                  <h3 className="text-lg font-semibold text-green-700 mb-3 flex items-center">
                    <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                    Living Members (On Tree)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {livingMembers.map(renderFamilyMemberCard)}
                  </div>
                </div>

                {/* Recently Deceased - On Tree */}
                {recentlyDeceasedMembers.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-700 mb-3 flex items-center">
                      <div className="w-3 h-3 bg-gray-500 rounded-full mr-2"></div>
                      Recently Deceased (On Tree)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {recentlyDeceasedMembers.map(renderFamilyMemberCard)}
                    </div>
                  </div>
                )}

                {/* Long Deceased - Under Tree */}
                {longDeceasedMembers.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold text-amber-700 mb-3 flex items-center">
                      <div className="w-3 h-3 bg-amber-600 rounded-full mr-2"></div>
                      Long Deceased (Under Tree - 40+ days)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {longDeceasedMembers.map(renderFamilyMemberCard)}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Member Details Panel */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="h-5 w-5 mr-2" />
                  {selectedMember ? 'Member Details' : 'Family Overview'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedMember ? (
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold">
                        {selectedMember.firstName} {selectedMember.lastName}
                      </h3>
                      <Badge variant={selectedMember.lifeStatus === 'ALIVE' ? 'default' : 'secondary'}>
                        {selectedMember.lifeStatus}
                      </Badge>
                    </div>

                    {selectedMember.gender && (
                      <div>
                        <p className="text-sm text-gray-600">Gender</p>
                        <p className="font-medium">{selectedMember.gender}</p>
                      </div>
                    )}

                    {selectedMember.dateOfBirth && (
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-gray-500" />
                        <div>
                          <p className="text-sm text-gray-600">Born</p>
                          <p className="font-medium">
                            {new Date(selectedMember.dateOfBirth).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    )}

                    {selectedMember.dateOfDeath && (
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-gray-500" />
                        <div>
                          <p className="text-sm text-gray-600">Passed Away</p>
                          <p className="font-medium">
                            {new Date(selectedMember.dateOfDeath).toLocaleDateString()}
                          </p>
                          <p className="text-xs text-gray-500">
                            {getDaysDeceased(selectedMember.dateOfDeath)} days ago
                            {getDaysDeceased(selectedMember.dateOfDeath) > 40 && (
                              <span className="block text-amber-600">
                                (Appears under tree)
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    )}

                    <div>
                      <p className="text-sm text-gray-600 mb-2">Relationships</p>
                      <div className="space-y-1">
                        {getRelationshipInfo(selectedMember).map((relationship, index) => (
                          <div key={index} className="flex items-center space-x-2">
                            <Heart className="h-3 w-3 text-red-500" />
                            <p className="text-sm">{relationship}</p>
                          </div>
                        ))}
                        {getRelationshipInfo(selectedMember).length === 0 && (
                          <p className="text-sm text-gray-500">No relationships recorded</p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="text-center">
                      <p className="text-sm text-gray-600 mb-4">
                        Click on a family member to view their details
                      </p>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Total Members:</span>
                        <span className="font-medium">{treeData.members.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Living:</span>
                        <span className="font-medium text-green-600">
                          {livingMembers.length}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Recently Deceased:</span>
                        <span className="font-medium text-gray-600">
                          {recentlyDeceasedMembers.length}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Long Deceased:</span>
                        <span className="font-medium text-amber-600">
                          {longDeceasedMembers.length}
                        </span>
                      </div>
                    </div>

                    <div className="pt-4 border-t">
                      <h4 className="text-sm font-medium mb-2">Legend</h4>
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                          <span>Living members (on tree)</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
                          <span>Recently deceased (on tree)</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 bg-amber-600 rounded-full"></div>
                          <span>Long deceased (under tree)</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SimpleFamilyTreePage;
