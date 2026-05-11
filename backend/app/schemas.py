from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from datetime import datetime

# Auth
class UserBase(BaseModel):
    email: EmailStr

class UserCreate(UserBase):
    password: str

class UserRead(UserBase):
    id: int
    role: str
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

# Score
class ScoreBase(BaseModel):
    category: str
    score: int = Field(..., ge=1, le=5)
    note: Optional[str] = None

class ScoreCreate(ScoreBase):
    pass

class ScoreRead(ScoreBase):
    id: int
    candidate_id: int
    reviewer_id: int
    created_at: datetime
    class Config:
        from_attributes = True

# Candidate
class CandidateBase(BaseModel):
    name: str
    email: EmailStr
    role_applied: str
    status: str = "new"
    skills: List[str] = []

class CandidateCreate(CandidateBase):
    internal_notes: Optional[str] = None

class CandidateRead(CandidateBase):
    id: int
    created_at: datetime
    class Config:
        from_attributes = True

class CandidateDetail(CandidateRead):
    scores: List[ScoreRead] = []
    ai_summary: Optional[str] = None
    internal_notes: Optional[str] = None
