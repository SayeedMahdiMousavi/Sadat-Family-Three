from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from app.models import Member, MemberCreate, MemberUpdate, FamilyTreeResponse, User
from app.auth import get_current_user, get_admin_user
from app.database import get_db
from prisma import Prisma

router = APIRouter(prefix="/members", tags=["members"])

@router.get("/", response_model=List[Member])
async def get_all_members(current_user: User = Depends(get_current_user)):
    async with get_db() as db:
        members = await db.member.find_many(
            include={
                "children": True,
                "parent": True,
                "spouse": True
            }
        )
        return members

@router.get("/tree", response_model=FamilyTreeResponse)
async def get_family_tree(current_user: User = Depends(get_current_user)):
    async with get_db() as db:
        members_data = await db.member.find_many(
            include={
                "children": True,
                "parent": True,
                "spouse": True
            }
        )
        
        members = []
        for member_data in members_data:
            member_dict = member_data.model_dump()
            members.append(Member(**member_dict))
        
        relationships = []
        for member_data in members_data:
            if member_data.parentId:
                relationships.append({
                    "type": "parent-child",
                    "parentId": member_data.parentId,
                    "childId": member_data.id
                })
            if member_data.spouseId:
                relationships.append({
                    "type": "spouse",
                    "spouse1Id": member_data.id,
                    "spouse2Id": member_data.spouseId
                })
        
        return FamilyTreeResponse(members=members, relationships=relationships)

@router.get("/{member_id}", response_model=Member)
async def get_member(member_id: str, current_user: User = Depends(get_current_user)):
    async with get_db() as db:
        member = await db.member.find_unique(
            where={"id": member_id},
            include={
                "children": True,
                "parent": True,
                "spouse": True
            }
        )
        if not member:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Member not found"
            )
        return member

@router.post("/", response_model=Member)
async def create_member(member: MemberCreate, current_user: User = Depends(get_admin_user)):
    async with get_db() as db:
        if member.parentId:
            parent = await db.member.find_unique(where={"id": member.parentId})
            if not parent:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Parent not found"
                )
        
        if member.spouseId:
            spouse = await db.member.find_unique(where={"id": member.spouseId})
            if not spouse:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Spouse not found"
                )
        
        db_member = await db.member.create(
            data=member.model_dump(),
            include={
                "children": True,
                "parent": True,
                "spouse": True
            }
        )
        return db_member

@router.put("/{member_id}", response_model=Member)
async def update_member(
    member_id: str, 
    member_update: MemberUpdate, 
    current_user: User = Depends(get_admin_user)
):
    async with get_db() as db:
        existing_member = await db.member.find_unique(where={"id": member_id})
        if not existing_member:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Member not found"
            )
        
        update_data = member_update.model_dump(exclude_unset=True)
        
        if "parentId" in update_data and update_data["parentId"]:
            parent = await db.member.find_unique(where={"id": update_data["parentId"]})
            if not parent:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Parent not found"
                )
        
        if "spouseId" in update_data and update_data["spouseId"]:
            spouse = await db.member.find_unique(where={"id": update_data["spouseId"]})
            if not spouse:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Spouse not found"
                )
        
        updated_member = await db.member.update(
            where={"id": member_id},
            data=update_data,
            include={
                "children": True,
                "parent": True,
                "spouse": True
            }
        )
        return updated_member

@router.delete("/{member_id}")
async def delete_member(member_id: str, current_user: User = Depends(get_admin_user)):
    async with get_db() as db:
        existing_member = await db.member.find_unique(where={"id": member_id})
        if not existing_member:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Member not found"
            )
        
        await db.member.delete(where={"id": member_id})
        return {"message": "Member deleted successfully"}
