import pytest
from httpx import AsyncClient
from app.main import app
from app.database import Base, engine
import asyncio

@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()

@pytest.mark.asyncio
async def test_root_endpoint():
    async with AsyncClient(app=app, base_url="http://test") as ac:
        response = await ac.get("/")
    assert response.status_code == 200
    assert response.json() == {"message": "TechKraft API is running"}

@pytest.mark.asyncio
async def test_auth_enforcement():
    # Attempt to access candidates without token
    async with AsyncClient(app=app, base_url="http://test") as ac:
        response = await ac.get("/candidates/")
    assert response.status_code == 401

@pytest.mark.asyncio
async def test_registration_and_login():
    async with AsyncClient(app=app, base_url="http://test") as ac:
        # Register
        reg_resp = await ac.post("/auth/register", json={
            "email": "test_user@example.com",
            "password": "testpassword"
        })
        assert reg_resp.status_code == 200
        assert reg_resp.json()["role"] == "reviewer" # Requirement: hardcoded to reviewer
        
        # Login
        login_resp = await ac.post("/auth/login", data={
            "username": "test_user@example.com",
            "password": "testpassword"
        })
        assert login_resp.status_code == 200
        assert "access_token" in login_resp.json()
