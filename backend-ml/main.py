from fastapi import FastAPI

app = FastAPI(title="Marketplace ML Service")


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/recommendations/{user_id}")
def recommendations(user_id: str):
    return {"user_id": user_id, "recommendations": []}
