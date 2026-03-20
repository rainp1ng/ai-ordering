"""
AI 扫码点餐系统 - 后端主入口
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.core.database import create_tables
from app.api import merchant, customer, ai


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期"""
    # 启动时创建表
    await create_tables()
    yield
    # 关闭时的清理工作


app = FastAPI(
    title="AI 点餐系统",
    description="AI 驱动的智能扫码点餐系统",
    version="1.0.0",
    lifespan=lifespan
)

# CORS 配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 开发环境允许所有来源
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(merchant.router, prefix="/api/merchant", tags=["商家端"])
app.include_router(customer.router, prefix="/api/customer", tags=["消费者端"])
app.include_router(ai.router, prefix="/api/ai", tags=["AI服务"])


@app.get("/")
async def root():
    return {"message": "AI 点餐系统 API", "docs": "/docs"}


@app.get("/health")
async def health():
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
