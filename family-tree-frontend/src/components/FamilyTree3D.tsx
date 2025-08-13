import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, Sphere, Cylinder, Box } from '@react-three/drei';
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
    
    const calculatePositions = (nodes: TreeNode[], startX: number = 0, y: number = 0, spacing: number = 3) => {
      let currentX = startX;
      
      nodes.forEach((node, index) => {
        node.position = [currentX, y, 0];
        
        if (node.children.length > 0) {
          const childSpacing = spacing / Math.max(1, node.children.length - 1);
          const childStartX = currentX - (node.children.length - 1) * childSpacing / 2;
          calculatePositions(node.children, childStartX, y - 2, childSpacing);
        }
        
        currentX += spacing;
      });
    };

    calculatePositions(trees, -(trees.length - 1) * 1.5, 0, 3);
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
    
    useFrame((state) => {
      if (meshRef.current) {
        meshRef.current.position.y = node.position[1] + Math.sin(state.clock.elapsedTime + node.position[0]) * 0.1;
        if (isUnderTree) {
          meshRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.5 + node.position[0]) * 0.1;
        }
      }
    });

    const finalPosition: [number, number, number] = isUnderTree 
      ? [node.position[0] + (Math.random() - 0.5) * 2, -3, node.position[2] + (Math.random() - 0.5) * 2]
      : node.position;

    return (
      <group position={finalPosition}>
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
        >
          {/* Leaf shape */}
          <sphereGeometry args={[0.3, 8, 6]} />
          <meshStandardMaterial color={color} />
        </mesh>
        
        {/* Member name */}
        <Text
          position={[0, -0.6, 0]}
          fontSize={0.2}
          color="black"
          anchorX="center"
          anchorY="middle"
        >
          {`${node.member.firstName}\n${node.member.lastName}`}
        </Text>
      </group>
    );
  };

  const TreeBranch: React.FC<{ from: [number, number, number]; to: [number, number, number] }> = ({ from, to }) => {
    const direction = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const length = direction.length();
    const midpoint: [number, number, number] = [
      (from[0] + to[0]) / 2,
      (from[1] + to[1]) / 2,
      (from[2] + to[2]) / 2
    ];

    return (
      <mesh position={midpoint} lookAt={to}>
        <cylinderGeometry args={[0.05, 0.05, length]} />
        <meshStandardMaterial color="#8B4513" />
      </mesh>
    );
  };

  return (
    <group ref={treeRef}>
      {/* Tree trunk */}
      <mesh position={[0, -1, 0]}>
        <cylinderGeometry args={[0.3, 0.4, 2]} />
        <meshStandardMaterial color="#654321" />
      </mesh>

      {/* Ground */}
      <mesh position={[0, -4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#90EE90" />
      </mesh>

      {/* Tree branches */}
      {allNodes.map((node) => {
        if (node.children.length === 0) return null;
        return node.children.map((child, index) => (
          <TreeBranch
            key={`${node.member.id}-${child.member.id}`}
            from={node.position}
            to={child.position}
          />
        ));
      })}

      {/* Living members (green leaves on tree) */}
      {livingNodes.map((node) => (
        <MemberLeaf
          key={`living-${node.member.id}`}
          node={node}
          color="#22C55E"
        />
      ))}

      {/* Recently deceased members (gray leaves on tree) */}
      {recentlyDeceasedNodes.map((node) => (
        <MemberLeaf
          key={`recent-${node.member.id}`}
          node={node}
          color="#6B7280"
        />
      ))}

      {/* Long deceased members (brown leaves under tree) */}
      {longDeceasedNodes.map((node) => (
        <MemberLeaf
          key={`fallen-${node.member.id}`}
          node={node}
          color="#92400E"
          isUnderTree={true}
        />
      ))}
    </group>
  );
};

export default FamilyTree3D;
