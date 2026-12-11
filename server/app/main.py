"""FastAPI entrypoint for PulseBridge."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, SessionLocal, engine
from app.routers import auth, demo, staff, student
from app.seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db, reset_existing=False)
    finally:
        db.close()
    yield


app = FastAPI(
    title="PulseBridge API",
    description="Privacy-first student support and consented campus case-routing prototype.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(student.router)
app.include_router(staff.router)
app.include_router(demo.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "pulsebridge-api"}
