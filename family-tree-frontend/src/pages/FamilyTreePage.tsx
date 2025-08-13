import React, { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment } from '@react-three/drei';
import { useAuth } from '../contexts/AuthContext';
import { Member, FamilyTreeData } from '../types';
import { apiClient } from '../lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { TreePine, Users, Heart, Calendar } from 'lucide-react';
import { useToast } from '../hooks/use-toast';
import FamilyTree3D from '../components/FamilyTree3D';

const FamilyTreePage: React.FC = () => {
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* 3D Tree Visualization */}
          <div className="lg:col-span-3">
            <Card className="h-[600px]">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TreePine className="h-5 w-5 mr-2 text-green-600" />
                  Sadat Family Tree
                </CardTitle>
                <CardDescription>
                  Interactive 3D visualization - Click and drag to rotate, scroll to zoom
                </CardDescription>
              </CardHeader>
              <CardContent className="h-[500px] p-0">
                <Canvas camera={{ position: [0, 5, 10], fov: 60 }}>
                  <ambientLight intensity={0.6} />
                  <directionalLight position={[10, 10, 5]} intensity={1} />
                  <FamilyTree3D 
                    members={treeData.members} 
                    onMemberSelect={handleMemberSelect}
                  />
                  <OrbitControls 
                    enablePan={true}
                    enableZoom={true}
                    enableRotate={true}
                    minDistance={5}
                    maxDistance={50}
                  />
                  <Environment preset="park" />
                </Canvas>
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
                        Click on a family member in the tree to view their details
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
                          {treeData.members.filter(m => m.lifeStatus === 'ALIVE').length}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Deceased:</span>
                        <span className="font-medium text-gray-600">
                          {treeData.members.filter(m => m.lifeStatus === 'DECEASED').length}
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

export default FamilyTreePage;
