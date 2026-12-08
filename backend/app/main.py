from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models
from .database import Base, engine
from .routes import router
from .seed import seed_currencies

Base.metadata.create_all(bind=engine)
seed_currencies()

app = FastAPI(title="Stozia RFQ Quote Comparison")
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",  # any local port, in case Vite moves off 5173
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router)


@app.get("/health")
def health():
    return {"status": "ok"}