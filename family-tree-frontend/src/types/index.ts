export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'VIEWER';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Member {
  id: string;
  firstName: string;
  lastName: string;
  lifeStatus: 'ALIVE' | 'DECEASED';
  dateOfBirth?: string;
  dateOfDeath?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  parentId?: string;
  spouseId?: string;
  createdAt: string;
  updatedAt: string;
  children?: Member[];
  parent?: Member;
  spouse?: Member;
}

export interface FamilyTreeData {
  members: Member[];
  relationships: Array<{
    type: 'parent-child' | 'spouse';
    parentId?: string;
    childId?: string;
    spouse1Id?: string;
    spouse2Id?: string;
  }>;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: 'ADMIN' | 'VIEWER';
}
