"""
商家端 API 路由
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List, Optional
import secrets
import string

from app.core.database import get_db, Shop, Dish, Category, Table, Order, User
from app.schemas.schemas import (
    ShopCreate, ShopUpdate, ShopResponse,
    DishCreate, DishUpdate, DishResponse,
    CategoryCreate, CategoryResponse,
    TableCreate, TableResponse,
    OrderResponse, OrderUpdate,
    MessageResponse
)
from app.core.config import settings

router = APIRouter()


# ==================== 店铺管理 ====================

@router.post("/shops", response_model=ShopResponse)
async def create_shop(
    data: ShopCreate,
    owner_id: int = 1,  # TODO: 从 JWT 获取
    db: AsyncSession = Depends(get_db)
):
    """创建店铺"""
    # 生成唯一 slug
    slug = ''.join(secrets.choice(string.ascii_lowercase + string.digits) for _ in range(6))
    
    shop = Shop(
        name=data.name,
        slug=slug,
        owner_id=owner_id,
        description=data.description,
        address=data.address,
        phone=data.phone
    )
    db.add(shop)
    await db.flush()
    await db.refresh(shop)
    
    return shop


@router.get("/shops", response_model=List[ShopResponse])
async def list_shops(
    owner_id: int = 1,  # TODO: 从 JWT 获取
    db: AsyncSession = Depends(get_db)
):
    """获取商家的店铺列表"""
    result = await db.execute(
        select(Shop).where(Shop.owner_id == owner_id)
    )
    return result.scalars().all()


@router.get("/shops/{shop_id}", response_model=ShopResponse)
async def get_shop(shop_id: int, db: AsyncSession = Depends(get_db)):
    """获取店铺详情"""
    result = await db.execute(
        select(Shop).where(Shop.id == shop_id)
    )
    shop = result.scalar_one_or_none()
    if not shop:
        raise HTTPException(status_code=404, detail="店铺不存在")
    return shop


@router.put("/shops/{shop_id}", response_model=ShopResponse)
async def update_shop(
    shop_id: int,
    data: ShopUpdate,
    db: AsyncSession = Depends(get_db)
):
    """更新店铺信息"""
    result = await db.execute(
        select(Shop).where(Shop.id == shop_id)
    )
    shop = result.scalar_one_or_none()
    if not shop:
        raise HTTPException(status_code=404, detail="店铺不存在")
    
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(shop, key, value)
    
    await db.flush()
    await db.refresh(shop)
    return shop


# ==================== 菜品管理 ====================

@router.post("/shops/{shop_id}/dishes", response_model=DishResponse)
async def create_dish(
    shop_id: int,
    data: DishCreate,
    db: AsyncSession = Depends(get_db)
):
    """添加菜品"""
    # 检查店铺是否存在
    shop = await db.execute(select(Shop).where(Shop.id == shop_id))
    if not shop.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="店铺不存在")
    
    dish = Dish(
        shop_id=shop_id,
        name=data.name,
        category=data.category,
        price=data.price,
        original_price=data.original_price,
        description=data.description,
        image_url=data.image_url,
        tags=data.tags,
        stock=data.stock
    )
    db.add(dish)
    await db.flush()
    await db.refresh(dish)
    
    return dish


@router.get("/shops/{shop_id}/dishes", response_model=List[DishResponse])
async def list_dishes(
    shop_id: int,
    category: Optional[str] = None,
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """获取菜品列表"""
    query = select(Dish).where(Dish.shop_id == shop_id)
    
    if category:
        query = query.where(Dish.category == category)
    if status:
        query = query.where(Dish.status == status)
    
    query = query.order_by(Dish.sort_order, Dish.id.desc())
    
    result = await db.execute(query)
    return result.scalars().all()


@router.put("/dishes/{dish_id}", response_model=DishResponse)
async def update_dish(
    dish_id: int,
    data: DishUpdate,
    db: AsyncSession = Depends(get_db)
):
    """更新菜品"""
    result = await db.execute(
        select(Dish).where(Dish.id == dish_id)
    )
    dish = result.scalar_one_or_none()
    if not dish:
        raise HTTPException(status_code=404, detail="菜品不存在")
    
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(dish, key, value)
    
    await db.flush()
    await db.refresh(dish)
    return dish


@router.delete("/dishes/{dish_id}", response_model=MessageResponse)
async def delete_dish(dish_id: int, db: AsyncSession = Depends(get_db)):
    """删除菜品"""
    result = await db.execute(
        select(Dish).where(Dish.id == dish_id)
    )
    dish = result.scalar_one_or_none()
    if not dish:
        raise HTTPException(status_code=404, detail="菜品不存在")
    
    await db.delete(dish)
    return MessageResponse(message="删除成功")


# ==================== 分类管理 ====================

@router.post("/shops/{shop_id}/categories", response_model=CategoryResponse)
async def create_category(
    shop_id: int,
    data: CategoryCreate,
    db: AsyncSession = Depends(get_db)
):
    """创建分类"""
    category = Category(shop_id=shop_id, name=data.name)
    db.add(category)
    await db.flush()
    await db.refresh(category)
    return category


@router.get("/shops/{shop_id}/categories", response_model=List[CategoryResponse])
async def list_categories(shop_id: int, db: AsyncSession = Depends(get_db)):
    """获取分类列表"""
    result = await db.execute(
        select(Category).where(Category.shop_id == shop_id).order_by(Category.sort_order)
    )
    return result.scalars().all()


# ==================== 餐桌管理 ====================

@router.post("/shops/{shop_id}/tables", response_model=TableResponse)
async def create_table(
    shop_id: int,
    data: TableCreate,
    db: AsyncSession = Depends(get_db)
):
    """创建餐桌"""
    table = Table(
        shop_id=shop_id,
        table_number=data.table_number,
        capacity=data.capacity
    )
    db.add(table)
    await db.flush()
    await db.refresh(table)
    
    # 生成二维码 URL
    # qr_url = f"http://localhost:3000/shop/{shop_slug}?table={table.id}"
    # table.qr_code = generate_qr_code(qr_url)
    
    return table


@router.get("/shops/{shop_id}/tables", response_model=List[TableResponse])
async def list_tables(shop_id: int, db: AsyncSession = Depends(get_db)):
    """获取餐桌列表"""
    result = await db.execute(
        select(Table).where(Table.shop_id == shop_id)
    )
    return result.scalars().all()


# ==================== 订单管理 ====================

@router.get("/shops/{shop_id}/orders", response_model=List[OrderResponse])
async def list_orders(
    shop_id: int,
    status: Optional[str] = None,
    limit: int = 50,
    db: AsyncSession = Depends(get_db)
):
    """获取订单列表"""
    query = select(Order).where(Order.shop_id == shop_id)
    
    if status:
        query = query.where(Order.status == status)
    
    query = query.order_by(Order.created_at.desc()).limit(limit)
    
    result = await db.execute(query)
    return result.scalars().all()


@router.put("/orders/{order_id}", response_model=OrderResponse)
async def update_order(
    order_id: int,
    data: OrderUpdate,
    db: AsyncSession = Depends(get_db)
):
    """更新订单状态"""
    result = await db.execute(
        select(Order).where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="订单不存在")
    
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(order, key, value)
    
    await db.flush()
    await db.refresh(order)
    return order


# ==================== 统计 ====================

@router.get("/shops/{shop_id}/stats")
async def get_shop_stats(shop_id: int, db: AsyncSession = Depends(get_db)):
    """获取店铺统计数据"""
    # 今日订单数
    today_orders = await db.execute(
        select(func.count(Order.id)).where(Order.shop_id == shop_id)
    )
    
    # 今日销售额
    today_sales = await db.execute(
        select(func.sum(Order.total_amount)).where(
            Order.shop_id == shop_id,
            Order.payment_status == "paid"
        )
    )
    
    # 菜品数量
    dish_count = await db.execute(
        select(func.count(Dish.id)).where(Dish.shop_id == shop_id)
    )
    
    return {
        "today_orders": today_orders.scalar() or 0,
        "today_sales": float(today_sales.scalar() or 0),
        "dish_count": dish_count.scalar() or 0
    }
