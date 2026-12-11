from __future__ import annotations

# Optional project environment: Python 3.11+, FastAPI, Pydantic v2, Uvicorn.
# Not imported by the zero-dependency study workbench server.
import asyncio
import json
from contextlib import asynccontextmanager
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from .core import Metrics, sse

metrics = Metrics()
capacity = asyncio.Semaphore(8)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Production: create an async model client here and close it on exit.
    yield


app = FastAPI(lifespan=lifespan)


class ChatInput(BaseModel):
    message: str = Field(min_length=1, max_length=4000)


@app.get('/health')
def health():
    return {'status':'ok','model_adapter':'deterministic-fixture'}


@app.get('/metrics')
def get_metrics():
    return metrics.report()


@app.post('/chat')
async def chat(body: ChatInput, request: Request, x_request_id: str = Header(default='')):
    if not x_request_id:
        raise HTTPException(400, 'x-request-id required')

    async def generate():
        started = asyncio.get_running_loop().time()
        async with capacity:
            try:
                # Fixture exercises streaming and cancellation without uploading user input.
                for word in ['已收到：', body.message]:
                    if await request.is_disconnected():
                        return
                    yield sse(word)
                    await asyncio.sleep(0)
                yield sse(json.dumps({'request_id':x_request_id}), 'done')
            finally:
                metrics.record(x_request_id, 'generation', asyncio.get_running_loop().time()-started, True)
    return StreamingResponse(generate(), media_type='text/event-stream', headers={'X-Accel-Buffering':'no','Cache-Control':'no-cache'})
