import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { Member } from '../types';

interface FamilyTree3DProps {
  members: Member[];
  onMemberSelect: (member: Member) => void;
}

interface TreeNode {
  member: Member;
  position: [number, number, number];
  children: TreeNode[];
  level: number;
}

const FamilyTree3D: React.FC<FamilyTree3DProps> = ({ members, onMemberSelect }) => {
  const treeRef = useRef<THREE.Group>(null);

  const treeStructure = useMemo(() => {
    const rootMembers = members.filter(member => !member.parentId);
    
    const buildTree = (member: Member, level: number = 0): TreeNode => {
      const children = members.filter(m => m.parentId === member.id);
      return {
        member,
        position: [0, 0, 0], // Will be calculated later
        children: children.map(child => buildTree(child, level + 1)),
        level
      };
    };

    const trees = rootMembers.map(root => buildTree(root));
    
    const calculatePositions = (nodes: TreeNode[], centerX: number = 0, centerY: number = 0) => {
      if (nodes.length === 0) return;
      
      nodes.forEach((node, index) => {
        const angle = (index / nodes.length) * Math.PI * 2;
        const canopyRadius = Math.max(3, nodes.length * 1.2);
        const canopyHeight = 3.5;
        
        const radiusVariation = canopyRadius * (0.4 + Math.random() * 0.6);
        const heightVariation = canopyHeight + (Math.random() - 0.5) * 2;
        
        node.position = [
          centerX + Math.cos(angle) * radiusVariation,
          centerY + heightVariation,
          Math.sin(angle) * radiusVariation
        ];
        
        if (node.children.length > 0) {
          positionChildrenInCanopy(node, node.position, 0, canopyRadius);
        }
      });
    };

    const positionChildrenInCanopy = (parentNode: TreeNode, parentPos: [number, number, number], depth: number, maxRadius: number) => {
      const children = parentNode.children;
      if (children.length === 0) return;
      
      const canopyRadius = Math.max(1.5, maxRadius - depth * 0.3);
      const heightVariation = 2.5;
      
      children.forEach((child, index) => {
        const baseAngle = (index / children.length) * Math.PI * 2;
        const angleVariation = (Math.random() - 0.5) * Math.PI * 0.8;
        const angle = baseAngle + angleVariation;
        
        const radiusVariation = canopyRadius * (0.3 + Math.random() * 0.7);
        const heightOffset = (Math.random() - 0.5) * heightVariation;
        
        child.position = [
          Math.cos(angle) * radiusVariation,
          Math.max(2.5, parentPos[1] + heightOffset),
          Math.sin(angle) * radiusVariation
        ];
        
        if (child.children.length > 0) {
          positionChildrenInCanopy(child, child.position, depth + 1, canopyRadius);
        }
      });
    };

    calculatePositions(trees, 0, 0);
    return trees;
  }, [members]);

  const getAllNodes = (trees: TreeNode[]): TreeNode[] => {
    const nodes: TreeNode[] = [];
    const traverse = (node: TreeNode) => {
      nodes.push(node);
      node.children.forEach(traverse);
    };
    trees.forEach(traverse);
    return nodes;
  };

  const allNodes = getAllNodes(treeStructure);

  const livingNodes = allNodes.filter(node => node.member.lifeStatus === 'ALIVE');
  const recentlyDeceasedNodes = allNodes.filter(node => {
    if (node.member.lifeStatus !== 'DECEASED' || !node.member.dateOfDeath) return false;
    const daysSinceDeath = Math.floor((Date.now() - new Date(node.member.dateOfDeath).getTime()) / (1000 * 60 * 60 * 24));
    return daysSinceDeath <= 40;
  });
  const longDeceasedNodes = allNodes.filter(node => {
    if (node.member.lifeStatus !== 'DECEASED' || !node.member.dateOfDeath) return false;
    const daysSinceDeath = Math.floor((Date.now() - new Date(node.member.dateOfDeath).getTime()) / (1000 * 60 * 60 * 24));
    return daysSinceDeath > 40;
  });

  useFrame((state) => {
    if (treeRef.current) {
      treeRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.1) * 0.05;
    }
  });

  const MemberLeaf: React.FC<{ node: TreeNode; color: string; isUnderTree?: boolean }> = ({ 
    node, 
    color, 
    isUnderTree = false 
  }) => {
    const meshRef = useRef<THREE.Mesh>(null);
    const groupRef = useRef<THREE.Group>(null);
    
    useFrame((state) => {
      if (meshRef.current) {
        meshRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.8 + node.position[0]) * 0.1;
        if (isUnderTree) {
          meshRef.current.position.y = node.position[1] + Math.sin(state.clock.elapsedTime * 0.5 + node.position[0]) * 0.05;
        }
      }
    });

    const finalPosition: [number, number, number] = isUnderTree 
      ? [node.position[0] + (Math.random() - 0.5) * 3, -2.5, node.position[2] + (Math.random() - 0.5) * 3]
      : node.position;

    const leafGeometry = useMemo(() => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0.5);
      shape.quadraticCurveTo(0.3, 0.3, 0.4, 0);
      shape.quadraticCurveTo(0.3, -0.3, 0, -0.5);
      shape.quadraticCurveTo(-0.3, -0.3, -0.4, 0);
      shape.quadraticCurveTo(-0.3, 0.3, 0, 0.5);
      
      const extrudeSettings = {
        depth: 0.05,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 2,
        bevelSize: 0.02,
        bevelThickness: 0.02
      };
      
      return new THREE.ExtrudeGeometry(shape, extrudeSettings);
    }, []);

    const hasChildren = node.children.length > 0;
    const hasSpouse = node.member.spouse;
    const isRoot = !node.member.parentId;

    return (
      <group ref={groupRef} position={finalPosition}>
        {/* Main leaf */}
        <mesh
          ref={meshRef}
          onClick={() => onMemberSelect(node.member)}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
          geometry={leafGeometry}
        >
          <meshStandardMaterial 
            color={color} 
            roughness={0.3}
            metalness={0.1}
          />
        </mesh>
        
        {/* Relationship indicators */}
        {hasChildren && (
          <mesh position={[0.6, 0, 0]}>
            <sphereGeometry args={[0.08, 8, 6]} />
            <meshStandardMaterial color="#FFD700" />
          </mesh>
        )}
        
        {hasSpouse && (
          <mesh position={[-0.6, 0, 0]}>
            <ringGeometry args={[0.06, 0.1, 8]} />
            <meshStandardMaterial color="#FF69B4" />
          </mesh>
        )}
        
        {isRoot && (
          <mesh position={[0, 0.7, 0]}>
            <coneGeometry args={[0.1, 0.2, 6]} />
            <meshStandardMaterial color="#8B4513" />
          </mesh>
        )}
        
        {/* Member name with better positioning */}
        <Text
          position={[0, -0.8, 0]}
          fontSize={0.15}
          color={isUnderTree ? "#8B4513" : "#2D3748"}
          anchorX="center"
          anchorY="middle"
          maxWidth={2}
        >
          {`${node.member.firstName}\n${node.member.lastName}`}
        </Text>
        
        {/* Gender indicator */}
        {node.member.gender && (
          <Text
            position={[0, -1.1, 0]}
            fontSize={0.1}
            color="#718096"
            anchorX="center"
            anchorY="middle"
          >
            {node.member.gender === 'MALE' ? '♂' : node.member.gender === 'FEMALE' ? '♀' : '⚧'}
          </Text>
        )}
      </group>
    );
  };

  const TreeBranch: React.FC<{ from: [number, number, number]; to: [number, number, number]; thickness?: number }> = ({ 
    from, 
    to, 
    thickness = 0.08 
  }) => {
    const direction = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const length = direction.length();
    const midpoint: [number, number, number] = [
      (from[0] + to[0]) / 2,
      (from[1] + to[1]) / 2,
      (from[2] + to[2]) / 2
    ];

    const quaternion = new THREE.Quaternion();
    quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());

    return (
      <mesh position={midpoint} quaternion={quaternion}>
        <cylinderGeometry args={[thickness * 0.7, thickness, length]} />
        <meshStandardMaterial 
          color="#654321" 
          roughness={0.8}
          metalness={0.1}
        />
      </mesh>
    );
  };

  const SpouseConnection: React.FC<{ member1: TreeNode; member2: TreeNode }> = ({ member1, member2 }) => {
    const midpoint: [number, number, number] = [
      (member1.position[0] + member2.position[0]) / 2,
      (member1.position[1] + member2.position[1]) / 2 + 0.3,
      (member1.position[2] + member2.position[2]) / 2
    ];

    return (
      <group position={midpoint}>
        <mesh>
          <torusGeometry args={[0.2, 0.03, 8, 16]} />
          <meshStandardMaterial color="#FFD700" />
        </mesh>
        <Text
          position={[0, 0.4, 0]}
          fontSize={0.1}
          color="#8B4513"
          anchorX="center"
          anchorY="middle"
        >
          ♥
        </Text>
      </group>
    );
  };

  return (
    <group ref={treeRef}>
      {/* Enhanced tree trunk with realistic bark texture and taper */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.8, 6, 12]} />
        <meshStandardMaterial 
          color="#654321" 
          roughness={0.95}
          metalness={0.05}
        />
      </mesh>

      {/* Main trunk branches extending upward */}
      {[...Array(4)].map((_, i) => {
        const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const x = Math.cos(angle) * 0.4;
        const z = Math.sin(angle) * 0.4;
        const height = 2 + Math.random() * 0.5;
        return (
          <mesh key={`trunk-branch-${i}`} position={[x, 2.5 + height/2, z]} rotation={[Math.random() * 0.2 - 0.1, angle, Math.random() * 0.3 - 0.15]}>
            <cylinderGeometry args={[0.08, 0.2, height, 8]} />
            <meshStandardMaterial color="#5D4E37" roughness={0.9} />
          </mesh>
        );
      })}

      {/* Tree roots - more realistic and varied */}
      {[...Array(8)].map((_, i) => {
        const angle = (i / 8) * Math.PI * 2;
        const x = Math.cos(angle) * (1.2 + Math.random() * 0.5);
        const z = Math.sin(angle) * (1.2 + Math.random() * 0.5);
        const rootLength = 1.5 + Math.random() * 0.8;
        return (
          <mesh key={`root-${i}`} position={[x, -2.5 + rootLength/2, z]} rotation={[0, angle, Math.PI / 3 + Math.random() * 0.3]}>
            <cylinderGeometry args={[0.05, 0.25, rootLength, 6]} />
            <meshStandardMaterial color="#3D2914" roughness={0.95} />
          </mesh>
        );
      })}

      {/* Ground with more natural grass appearance */}
      <mesh position={[0, -3.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#2D5016" roughness={0.9} />
      </mesh>

      {/* Secondary ground layer for depth */}
      <mesh position={[0, -3.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[25, 25]} />
        <meshStandardMaterial color="#4A7C59" roughness={0.8} transparent opacity={0.8} />
      </mesh>

      {/* Enhanced main tree branches with natural curves */}
      {allNodes.map((node) => {
        if (node.children.length === 0) return null;
        const branchThickness = Math.max(0.04, 0.18 - node.level * 0.04);
        return node.children.map((child) => {
          const midPoint: [number, number, number] = [
            (node.position[0] + child.position[0]) / 2 + (Math.random() - 0.5) * 0.3,
            (node.position[1] + child.position[1]) / 2 + 0.2,
            (node.position[2] + child.position[2]) / 2 + (Math.random() - 0.5) * 0.3
          ];
          
          return (
            <group key={`branch-group-${node.member.id}-${child.member.id}`}>
              <TreeBranch
                from={node.position}
                to={midPoint}
                thickness={branchThickness}
              />
              <TreeBranch
                from={midPoint}
                to={child.position}
                thickness={branchThickness * 0.7}
              />
            </group>
          );
        });
      })}

      {/* Connect root nodes to trunk */}
      {treeStructure.map((rootNode) => (
        <TreeBranch
          key={`trunk-connection-${rootNode.member.id}`}
          from={[0, 2.8, 0]}
          to={rootNode.position}
          thickness={0.25}
        />
      ))}

      {/* Spouse connections with enhanced visibility */}
      {allNodes.map((node) => {
        if (!node.member.spouse) return null;
        const spouseNode = allNodes.find(n => n.member.id === node.member.spouseId);
        if (!spouseNode || spouseNode.member.id < node.member.id) return null;
        
        return (
          <SpouseConnection
            key={`spouse-${node.member.id}-${spouseNode.member.id}`}
            member1={node}
            member2={spouseNode}
          />
        );
      })}

      {/* Dense decorative foliage throughout canopy for realistic appearance */}
      {useMemo(() => {
        const decorativeLeaves = [];
        const canopyRadius = 5;
        const canopyHeight = 6;
        const leafCount = 120; // Dense foliage like reference image
        
        for (let i = 0; i < leafCount; i++) {
          const angle = Math.random() * Math.PI * 2;
          const radius = Math.random() * canopyRadius;
          const height = 2 + Math.random() * canopyHeight;
          
          const clusterAngle = Math.floor(Math.random() * 8) * (Math.PI / 4);
          const clusterRadius = radius * (0.7 + Math.random() * 0.6);
          
          const position: [number, number, number] = [
            Math.cos(angle + clusterAngle * 0.3) * clusterRadius,
            height,
            Math.sin(angle + clusterAngle * 0.3) * clusterRadius
          ];
          
          const leafColors = ['#22C55E', '#16A34A', '#15803D', '#166534', '#14532D'];
          const color = leafColors[Math.floor(Math.random() * leafColors.length)];
          const scale = 0.15 + Math.random() * 0.25;
          
          decorativeLeaves.push(
            <mesh
              key={`decorative-leaf-${i}`}
              position={position}
              rotation={[Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI]}
              scale={[scale, scale, scale]}
            >
              <meshStandardMaterial color={color} roughness={0.4} metalness={0.1} />
              <extrudeGeometry
                args={[
                  (() => {
                    const shape = new THREE.Shape();
                    shape.moveTo(0, 0.5);
                    shape.quadraticCurveTo(0.3, 0.3, 0.4, 0);
                    shape.quadraticCurveTo(0.3, -0.3, 0, -0.5);
                    shape.quadraticCurveTo(-0.3, -0.3, -0.4, 0);
                    shape.quadraticCurveTo(-0.3, 0.3, 0, 0.5);
                    return shape;
                  })(),
                  {
                    depth: 0.02,
                    bevelEnabled: true,
                    bevelSegments: 1,
                    steps: 1,
                    bevelSize: 0.01,
                    bevelThickness: 0.01
                  }
                ]}
              />
            </mesh>
          );
        }
        return decorativeLeaves;
      }, [])}

      {/* Living members (vibrant green leaves on tree) */}
      {livingNodes.map((node) => (
        <MemberLeaf
          key={`living-${node.member.id}`}
          node={node}
          color="#22C55E"
        />
      ))}

      {/* Recently deceased members (silver leaves on tree) */}
      {recentlyDeceasedNodes.map((node) => (
        <MemberLeaf
          key={`recent-${node.member.id}`}
          node={node}
          color="#9CA3AF"
        />
      ))}

      {/* Long deceased members (fallen brown leaves under tree) */}
      {longDeceasedNodes.map((node) => (
        <MemberLeaf
          key={`fallen-${node.member.id}`}
          node={node}
          color="#92400E"
          isUnderTree={true}
        />
      ))}

      {/* Enhanced ambient elements for realism */}
      {/* Small flowers and mushrooms around the base */}
      {[...Array(16)].map((_, i) => {
        const angle = (i / 16) * Math.PI * 2;
        const radius = 3 + Math.random() * 3;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const isFlower = i % 3 !== 0;
        
        if (isFlower) {
          return (
            <group key={`flower-${i}`} position={[x, -3.2, z]}>
              {/* Flower petals */}
              {[...Array(5)].map((_, petalIndex) => {
                const petalAngle = (petalIndex / 5) * Math.PI * 2;
                const petalX = Math.cos(petalAngle) * 0.08;
                const petalZ = Math.sin(petalAngle) * 0.08;
                return (
                  <mesh key={`petal-${petalIndex}`} position={[petalX, 0.02, petalZ]}>
                    <sphereGeometry args={[0.03, 6, 4]} />
                    <meshStandardMaterial color={['#FF69B4', '#FFD700', '#FF4500', '#9370DB', '#FF1493'][i % 5]} />
                  </mesh>
                );
              })}
              {/* Flower center */}
              <mesh position={[0, 0.02, 0]}>
                <sphereGeometry args={[0.02, 6, 4]} />
                <meshStandardMaterial color="#FFD700" />
              </mesh>
            </group>
          );
        } else {
          return (
            <group key={`mushroom-${i}`} position={[x, -3.3, z]}>
              <mesh position={[0, 0.05, 0]}>
                <cylinderGeometry args={[0.02, 0.02, 0.1]} />
                <meshStandardMaterial color="#F5DEB3" />
              </mesh>
              <mesh position={[0, 0.12, 0]}>
                <sphereGeometry args={[0.06, 8, 6]} />
                <meshStandardMaterial color="#8B4513" />
              </mesh>
            </group>
          );
        }
      })}

      {/* Grass patches for more natural ground */}
      {[...Array(20)].map((_, i) => {
        const x = (Math.random() - 0.5) * 20;
        const z = (Math.random() - 0.5) * 20;
        const distance = Math.sqrt(x * x + z * z);
        if (distance < 2) return null; // Don't place too close to trunk
        
        return (
          <mesh key={`grass-${i}`} position={[x, -3.4, z]} rotation={[0, Math.random() * Math.PI * 2, 0]}>
            <coneGeometry args={[0.1, 0.2, 3]} />
            <meshStandardMaterial color="#228B22" />
          </mesh>
        );
      })}
    </group>
  );
};

export default FamilyTree3D;
