"""
数据库连接和会话管理
"""
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from sqlalchemy import Column, Integer, String, Float, Text, JSON, ForeignKey, DateTime, Boolean
from datetime import datetime

from app.core.config import settings

# 创建异步引擎
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.DEBUG,
    future=True
)

# 创建异步会话工厂
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False
)

# 声明基类
Base = declarative_base()


# ==================== 数据模型 ====================

class User(Base):
    """用户表"""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    phone = Column(String(20), unique=True, index=True)
    password_hash = Column(String(255))
    role = Column(String(20), default="merchant")  # merchant/customer
    name = Column(String(100))
    created_at = Column(DateTime, default=datetime.utcnow)


class Shop(Base):
    """店铺表"""
    __tablename__ = "shops"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    slug = Column(String(50), unique=True, index=True)  # 店铺短链接
    owner_id = Column(Integer, ForeignKey("users.id"))
    description = Column(Text)
    logo_url = Column(String(500))
    address = Column(String(200))
    phone = Column(String(20))
    wechat_qr = Column(String(500))  # 微信收款码
    alipay_qr = Column(String(500))  # 支付宝收款码
    status = Column(String(20), default="active")  # active/inactive
    created_at = Column(DateTime, default=datetime.utcnow)


class Dish(Base):
    """菜品表"""
    __tablename__ = "dishes"
    
    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), index=True)
    name = Column(String(100), nullable=False)
    category = Column(String(50))  # 分类：主食、小吃、饮料等
    price = Column(Float, nullable=False)
    original_price = Column(Float)  # 原价（可选）
    description = Column(Text)
    image_url = Column(String(500))
    tags = Column(JSON)  # ["辣", "招牌", "新品"]
    stock = Column(Integer, default=-1)  # -1 表示无限
    sold_count = Column(Integer, default=0)  # 销量
    status = Column(String(20), default="available")  # available/unavailable
    sort_order = Column(Integer, default=0)  # 排序
    created_at = Column(DateTime, default=datetime.utcnow)


class Category(Base):
    """菜品分类表"""
    __tablename__ = "categories"
    
    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), index=True)
    name = Column(String(50), nullable=False)
    sort_order = Column(Integer, default=0)


class Table(Base):
    """餐桌表"""
    __tablename__ = "tables"
    
    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), index=True)
    table_number = Column(String(20), nullable=False)  # 桌号
    qr_code = Column(String(500))  # 餐桌专属二维码
    capacity = Column(Integer, default=4)  # 座位数
    status = Column(String(20), default="available")  # available/occupied


class Order(Base):
    """订单表"""
    __tablename__ = "orders"
    
    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), index=True)
    table_id = Column(Integer, ForeignKey("tables.id"))
    order_number = Column(String(20), unique=True, index=True)  # 订单号
    items = Column(JSON, nullable=False)  # 订单项列表
    total_amount = Column(Float, nullable=False)
    status = Column(String(20), default="pending")  # pending/preparing/ready/completed/cancelled
    customer_note = Column(Text)  # 顾客备注
    customer_phone = Column(String(20))  # 顾客手机号
    payment_method = Column(String(20))  # wechat/alipay
    payment_status = Column(String(20), default="unpaid")  # unpaid/paid/refunded
    paid_at = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ChatSession(Base):
    """AI 对话会话"""
    __tablename__ = "chat_sessions"
    
    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), index=True)
    session_type = Column(String(20))  # merchant/customer
    messages = Column(JSON)  # 对话历史
    context = Column(JSON)  # 上下文信息
    created_at = Column(DateTime, default=datetime.utcnow)


# ==================== 数据库操作 ====================

async def get_db():
    """获取数据库会话"""
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def create_tables():
    """创建所有表"""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
