"""
Pydantic Schemas
"""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


# ==================== 用户相关 ====================

class UserBase(BaseModel):
    phone: str = Field(..., pattern=r"^\d{11}$", description="手机号")
    name: Optional[str] = None


class UserCreate(UserBase):
    password: str = Field(..., min_length=6, description="密码")


class UserLogin(BaseModel):
    phone: str
    password: str


class UserResponse(UserBase):
    id: int
    role: str
    created_at: datetime
    
    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ==================== 店铺相关 ====================

class ShopBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None


class ShopCreate(ShopBase):
    pass


class ShopUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    logo_url: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    wechat_qr: Optional[str] = None
    alipay_qr: Optional[str] = None
    status: Optional[str] = None


class ShopResponse(ShopBase):
    id: int
    slug: str
    owner_id: int
    logo_url: Optional[str]
    wechat_qr: Optional[str]
    alipay_qr: Optional[str]
    status: str
    created_at: datetime
    
    class Config:
        from_attributes = True


# ==================== 菜品相关 ====================

class DishBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    category: Optional[str] = None
    price: float = Field(..., ge=0)
    original_price: Optional[float] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    tags: Optional[List[str]] = None


class DishCreate(DishBase):
    stock: int = Field(-1, description="库存，-1表示无限")


class DishUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = None
    original_price: Optional[float] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    tags: Optional[List[str]] = None
    stock: Optional[int] = None
    status: Optional[str] = None
    sort_order: Optional[int] = None


class DishResponse(DishBase):
    id: int
    shop_id: int
    stock: int
    sold_count: int
    status: str
    sort_order: int
    created_at: datetime
    
    class Config:
        from_attributes = True


# ==================== 分类相关 ====================

class CategoryCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)


class CategoryResponse(CategoryCreate):
    id: int
    shop_id: int
    sort_order: int
    
    class Config:
        from_attributes = True


# ==================== 餐桌相关 ====================

class TableBase(BaseModel):
    table_number: str = Field(..., max_length=20)
    capacity: int = Field(4, ge=1)


class TableCreate(TableBase):
    pass


class TableResponse(TableBase):
    id: int
    shop_id: int
    qr_code: Optional[str]
    status: str
    
    class Config:
        from_attributes = True


# ==================== 订单相关 ====================

class OrderItem(BaseModel):
    dish_id: int
    name: str
    price: float
    quantity: int = Field(..., ge=1)
    note: Optional[str] = None


class OrderCreate(BaseModel):
    table_id: Optional[int] = None
    items: List[OrderItem]
    customer_note: Optional[str] = None
    customer_phone: Optional[str] = None


class OrderUpdate(BaseModel):
    status: Optional[str] = None
    payment_status: Optional[str] = None


class OrderResponse(BaseModel):
    id: int
    shop_id: int
    table_id: Optional[int]
    order_number: str
    items: List[Dict[str, Any]]
    total_amount: float
    status: str
    customer_note: Optional[str]
    payment_method: Optional[str]
    payment_status: str
    created_at: datetime
    
    class Config:
        from_attributes = True


# ==================== AI 相关 ====================

class ChatMessage(BaseModel):
    role: str  # user/assistant
    content: str


class ChatRequest(BaseModel):
    message: str
    shop_id: Optional[int] = None
    session_id: Optional[int] = None
    context: Optional[Dict[str, Any]] = None


class ChatResponse(BaseModel):
    message: str
    suggestions: Optional[List[str]] = None
    actions: Optional[List[Dict[str, Any]]] = None  # 触发的动作


class DishGenerateRequest(BaseModel):
    description: str = Field(..., description="菜品描述，如：一份辣子鸡，辣一点的")


class DishGenerateResponse(BaseModel):
    name: str
    category: str
    price: float
    description: str
    tags: List[str]


class RecommendRequest(BaseModel):
    shop_id: int
    preferences: Optional[Dict[str, Any]] = None  # 口味、人数、预算等
    history: Optional[List[int]] = None  # 历史点过的菜品ID


class RecommendResponse(BaseModel):
    dishes: List[DishResponse]
    reason: str


# ==================== 通用响应 ====================

class MessageResponse(BaseModel):
    message: str
    success: bool = True
