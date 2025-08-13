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
    
    const calculatePositions = (nodes: TreeNode[], startX: number = 0, y: number = 0, spacing: number = 4) => {
      let currentX = startX;
      
      nodes.forEach((node) => {
        node.position = [currentX, y, 0];
        
        if (node.children.length > 0) {
          const totalWidth = Math.max(3, node.children.length * 2);
          const childSpacing = totalWidth / Math.max(1, node.children.length - 1 || 1);
          const childStartX = currentX - totalWidth / 2;
          
          const branchVariation = 0.3;
          
          node.children.forEach((child, childIndex) => {
            const baseX = childStartX + childIndex * childSpacing;
            const variation = (Math.random() - 0.5) * branchVariation;
            child.position = [baseX + variation, y - 2.5, (Math.random() - 0.5) * 0.5];
            
            if (child.children.length > 0) {
              calculatePositions([child], child.position[0], child.position[1], childSpacing * 0.8);
            }
          });
        }
        
        currentX += spacing;
      });
    };

    calculatePositions(trees, -(trees.length - 1) * 2, 4, 5);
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
      {/* Enhanced tree trunk with more realistic appearance */}
      <mesh position={[0, -0.5, 0]}>
        <cylinderGeometry args={[0.4, 0.6, 3]} />
        <meshStandardMaterial 
          color="#4A5D23" 
          roughness={0.9}
          metalness={0.1}
        />
      </mesh>

      {/* Tree roots */}
      {[...Array(6)].map((_, i) => {
        const angle = (i / 6) * Math.PI * 2;
        const x = Math.cos(angle) * 0.8;
        const z = Math.sin(angle) * 0.8;
        return (
          <mesh key={`root-${i}`} position={[x, -2.2, z]} rotation={[0, angle, Math.PI / 6]}>
            <cylinderGeometry args={[0.1, 0.2, 1]} />
            <meshStandardMaterial color="#3D4A1A" />
          </mesh>
        );
      })}

      {/* Ground with grass texture */}
      <mesh position={[0, -3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[25, 25]} />
        <meshStandardMaterial color="#4A7C59" />
      </mesh>

      {/* Main tree branches - enhanced with better thickness variation */}
      {allNodes.map((node) => {
        if (node.children.length === 0) return null;
        const branchThickness = Math.max(0.05, 0.15 - node.level * 0.03);
        return node.children.map((child) => (
          <TreeBranch
            key={`${node.member.id}-${child.member.id}`}
            from={node.position}
            to={child.position}
            thickness={branchThickness}
          />
        ));
      })}

      {/* Spouse connections */}
      {allNodes.map((node) => {
        if (!node.member.spouse) return null;
        const spouseNode = allNodes.find(n => n.member.id === node.member.spouseId);
        if (!spouseNode || spouseNode.member.id < node.member.id) return null; // Avoid duplicate connections
        
        return (
          <SpouseConnection
            key={`spouse-${node.member.id}-${spouseNode.member.id}`}
            member1={node}
            member2={spouseNode}
          />
        );
      })}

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

      {/* Ambient elements for realism */}
      {/* Small flowers around the base */}
      {[...Array(12)].map((_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        const radius = 2 + Math.random() * 2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        return (
          <mesh key={`flower-${i}`} position={[x, -2.8, z]}>
            <sphereGeometry args={[0.05, 6, 4]} />
            <meshStandardMaterial color={['#FF69B4', '#FFD700', '#FF4500', '#9370DB'][i % 4]} />
          </mesh>
        );
      })}
    </group>
  );
};

export default FamilyTree3D;
