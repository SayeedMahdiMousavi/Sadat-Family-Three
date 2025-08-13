from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
from enum import Enum

class UserRole(str, Enum):
    ADMIN = "ADMIN"
    VIEWER = "VIEWER"

class LifeStatus(str, Enum):
    ALIVE = "ALIVE"
    DECEASED = "DECEASED"

class Gender(str, Enum):
    MALE = "MALE"
    FEMALE = "FEMALE"
    OTHER = "OTHER"

class UserBase(BaseModel):
    email: EmailStr
    firstName: str
    lastName: str
    role: UserRole = UserRole.VIEWER

class UserCreate(UserBase):
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    id: str
    isActive: bool
    createdAt: datetime
    updatedAt: datetime

class Token(BaseModel):
    access_token: str
    token_type: str

class MemberBase(BaseModel):
    firstName: str
    lastName: str
    lifeStatus: LifeStatus = LifeStatus.ALIVE
    dateOfBirth: Optional[datetime] = None
    dateOfDeath: Optional[datetime] = None
    gender: Optional[Gender] = None
    parentId: Optional[str] = None
    spouseId: Optional[str] = None

class MemberCreate(MemberBase):
    pass

class MemberUpdate(BaseModel):
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    lifeStatus: Optional[LifeStatus] = None
    dateOfBirth: Optional[datetime] = None
    dateOfDeath: Optional[datetime] = None
    gender: Optional[Gender] = None
    parentId: Optional[str] = None
    spouseId: Optional[str] = None

class Member(MemberBase):
    id: str
    createdAt: datetime
    updatedAt: datetime
    children: Optional[List['Member']] = None
    parent: Optional['Member'] = None
    spouse: Optional['Member'] = None

class FamilyTreeResponse(BaseModel):
    members: List[Member]
    relationships: List[dict]
