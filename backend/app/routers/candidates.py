from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
import asyncio
import json

from ..services import candidate_service
from ..schemas import CandidateRead, CandidateDetail, ScoreRead, ScoreCreate
from ..database import get_db
from ..auth import get_current_user
from ..models import User

router = APIRouter()

@router.get("/", response_model=List[CandidateRead])
async def read_candidates(
    status: Optional[str] = None,
    role_applied: Optional[str] = None,
    skill: Optional[str] = None,
    keyword: Optional[str] = None,
    offset: int = 0,
    limit: int = Query(20, le=50),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return await candidate_service.get_candidates(
        db, status=status, role_applied=role_applied, skill=skill, keyword=keyword, offset=offset, limit=limit
    )

@router.get("/{candidate_id}", response_model=CandidateDetail)
async def read_candidate(
    candidate_id: int, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db_candidate = await candidate_service.get_candidate(db, candidate_id=candidate_id)
    if not db_candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    reviewer_id_filter = current_user.id if current_user.role == "reviewer" else None
    scores = await candidate_service.get_scores_for_candidate(db, candidate_id=candidate_id, reviewer_id=reviewer_id_filter)
    summary = await candidate_service.generate_candidate_summary(db_candidate.name, scores)
    
    return {
        **db_candidate.__dict__,
        "scores": scores,
        "ai_summary": summary,
        "internal_notes": db_candidate.internal_notes if current_user.role == "admin" else None
    }

@router.post("/{candidate_id}/scores", response_model=ScoreRead)
async def create_score(
    candidate_id: int, 
    score: ScoreCreate, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return await candidate_service.create_score(db, candidate_id=candidate_id, score=score, reviewer_id=current_user.id)

@router.post("/{candidate_id}/summary")
async def trigger_summary(
    candidate_id: int, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db_candidate = await candidate_service.get_candidate(db, candidate_id=candidate_id)
    if not db_candidate: raise HTTPException(status_code=404, detail="Candidate not found")
    await asyncio.sleep(2)
    scores = await candidate_service.get_scores_for_candidate(db, candidate_id=candidate_id)
    summary = await candidate_service.generate_candidate_summary(db_candidate.name, scores)
    return {"summary": summary}

@router.delete("/{candidate_id}")
async def delete_candidate(
    candidate_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can delete candidates")
    
    db_candidate = await candidate_service.soft_delete_candidate(db, candidate_id=candidate_id)
    if not db_candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return {"message": "Candidate soft deleted successfully"}

@router.get("/{candidate_id}/stream")
async def stream_updates(
    candidate_id: int, 
    token: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    if not token: raise HTTPException(status_code=401, detail="Token missing")
    current_user = await get_current_user(token, db)
    
    async def event_generator():
        last_count = 0
        while True:
            scores = await candidate_service.get_scores_for_candidate(db, candidate_id=candidate_id)
            if len(scores) > last_count:
                yield f"data: {json.dumps({'new_score': ScoreRead.model_validate(scores[-1]).model_dump()}, default=str)}\n\n"
                last_count = len(scores)
            await asyncio.sleep(3)
    return StreamingResponse(event_generator(), media_type="text/event-stream")
