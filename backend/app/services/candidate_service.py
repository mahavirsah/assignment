from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_, and_
import asyncio
from typing import List, Optional, AsyncGenerator

from ..models import Candidate, Score, User
from ..schemas import CandidateCreate, ScoreCreate
from ..auth import get_password_hash

async def get_candidates(
    db: AsyncSession, 
    status: Optional[str] = None,
    role_applied: Optional[str] = None,
    skill: Optional[str] = None,
    keyword: Optional[str] = None,
    offset: int = 0,
    limit: int = 20
):
    query = select(Candidate).filter(Candidate.deleted_at == None)
    filters = []
    if status: filters.append(Candidate.status == status)
    if role_applied: filters.append(Candidate.role_applied == role_applied)
    if skill: filters.append(Candidate.skills.contains(skill))
    if keyword:
        filters.append(or_(
            Candidate.name.ilike(f"%{keyword}%"),
            Candidate.email.ilike(f"%{keyword}%"),
            Candidate.role_applied.ilike(f"%{keyword}%")
        ))
    if filters: query = query.filter(and_(*filters))
    query = query.offset(offset).limit(min(limit, 50))
    result = await db.execute(query)
    return result.scalars().all()

async def get_candidate(db: AsyncSession, candidate_id: int):
    result = await db.execute(select(Candidate).filter(Candidate.id == candidate_id, Candidate.deleted_at == None))
    return result.scalars().first()

async def soft_delete_candidate(db: AsyncSession, candidate_id: int):
    from datetime import datetime
    result = await db.execute(select(Candidate).filter(Candidate.id == candidate_id))
    db_candidate = result.scalars().first()
    if db_candidate:
        db_candidate.deleted_at = datetime.utcnow()
        db_candidate.status = "archived"
        await db.commit()
    return db_candidate

async def create_score(db: AsyncSession, candidate_id: int, score: ScoreCreate, reviewer_id: int):
    db_score = Score(**score.model_dump(), candidate_id=candidate_id, reviewer_id=reviewer_id)
    db.add(db_score)
    await db.commit()
    await db.refresh(db_score)
    return db_score

async def get_scores_for_candidate(db: AsyncSession, candidate_id: int, reviewer_id: Optional[int] = None):
    query = select(Score).filter(Score.candidate_id == candidate_id)
    if reviewer_id: query = query.filter(Score.reviewer_id == reviewer_id)
    result = await db.execute(query)
    return result.scalars().all()

# AI Logic
async def generate_candidate_summary(candidate_name: str, scores: list) -> str:
    await asyncio.sleep(1)
    score_summary = ", ".join([f"{s.category}: {s.score}" for s in scores])
    return f"Candidate {candidate_name} Analysis: {score_summary}. Shows good technical alignment."

async def stream_candidate_summary(candidate_name: str, scores: list) -> AsyncGenerator[str, None]:
    text = f"Streaming AI Analysis for {candidate_name}..."
    for char in text:
        yield char
        await asyncio.sleep(0.01)
