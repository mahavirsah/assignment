from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.future import select
import uvicorn

from .database import engine, Base, AsyncSessionLocal
from .routers import auth, candidates
from .config import settings
from .models import User, Candidate
from .auth import get_password_hash

app = FastAPI(title=settings.PROJECT_NAME)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(candidates.router, prefix="/candidates", tags=["candidates"])

@app.get("/")
async def root():
    return {"message": "TechKraft API is running"}

@app.post("/seed")
async def seed_data():
    async with AsyncSessionLocal() as db:
        # Create Admin
        admin_res = await db.execute(select(User).filter(User.email == "admin@techkraft.com"))
        admin = admin_res.scalars().first()
        hashed_pw = get_password_hash("admin123")
        if not admin:
            db.add(User(email="admin@techkraft.com", hashed_password=hashed_pw, role="admin"))
        else:
            admin.hashed_password = hashed_pw
        
        # Create Candidates
        db.add_all([
            Candidate(name="John Doe", email="john@example.com", role_applied="Software Engineer", status="new", skills=["Python", "FastAPI"], internal_notes="Strong potential"),
            Candidate(name="Jane Smith", email="jane@example.com", role_applied="Product Manager", status="reviewed", skills=["Agile"], internal_notes="Needs more experience"),
        ])
        await db.commit()
    return {"message": "Seeded successfully"}

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
