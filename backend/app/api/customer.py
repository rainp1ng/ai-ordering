"""
消费者端 API 路由
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
from datetime import datetime
import random
import string

from app.core.database import get_db, Shop, Dish, Table, Order
from app.schemas.schemas import (
    ShopResponse, DishResponse, OrderCreate, OrderResponse,
    RecommendRequest
)

router = APIRouter()


# ==================== 店铺信息 ====================

@router.get("/shops/{slug}", response_model=ShopResponse)
async def get_shop_by_slug(slug: str, db: AsyncSession = Depends(get_db)):
    """通过 slug 获取店铺信息（扫码进入）"""
    result = await db.execute(
        select(Shop).where(Shop.slug == slug, Shop.status == "active")
    )
    shop = result.scalar_one_or_none()
    if not shop:
        raise HTTPException(status_code=404, detail="店铺不存在或已关闭")
    return shop


# ==================== 菜品浏览 ====================

@router.get("/shops/{shop_id}/dishes", response_model=List[DishResponse])
async def list_customer_dishes(
    shop_id: int,
    category: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    """获取店铺菜品列表（消费者视角）"""
    query = select(Dish).where(
        Dish.shop_id == shop_id,
        Dish.status == "available"
    )
    
    if category:
        query = query.where(Dish.category == category)
    
    query = query.order_by(Dish.sort_order, Dish.sold_count.desc())
    
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/dishes/{dish_id}", response_model=DishResponse)
async def get_dish(dish_id: int, db: AsyncSession = Depends(get_db)):
    """获取菜品详情"""
    result = await db.execute(
        select(Dish).where(Dish.id == dish_id)
    )
    dish = result.scalar_one_or_none()
    if not dish:
        raise HTTPException(status_code=404, detail="菜品不存在")
    return dish


# ==================== 下单 ====================

def generate_order_number():
    """生成订单号"""
    date_str = datetime.now().strftime("%Y%m%d%H%M")
    random_str = ''.join(random.choices(string.digits, k=4))
    return f"{date_str}{random_str}"


@router.post("/orders", response_model=OrderResponse)
async def create_order(
    data: OrderCreate,
    shop_id: int,
    db: AsyncSession = Depends(get_db)
):
    """创建订单"""
    # 验证店铺
    shop = await db.execute(select(Shop).where(Shop.id == shop_id))
    if not shop.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="店铺不存在")
    
    # 计算总价
    total = sum(item.price * item.quantity for item in data.items)
    
    # 创建订单
    order = Order(
        shop_id=shop_id,
        table_id=data.table_id,
        order_number=generate_order_number(),
        items=[item.model_dump() for item in data.items],
        total_amount=total,
        customer_note=data.customer_note,
        customer_phone=data.customer_phone,
        status="pending",
        payment_status="unpaid"
    )
    db.add(order)
    await db.flush()
    await db.refresh(order)
    
    # 更新菜品销量
    for item in data.items:
        result = await db.execute(
            select(Dish).where(Dish.id == item.dish_id)
        )
        dish = result.scalar_one_or_none()
        if dish:
            dish.sold_count += item.quantity
    
    return order


@router.get("/orders/{order_number}", response_model=OrderResponse)
async def get_order(order_number: str, db: AsyncSession = Depends(get_db)):
    """查询订单"""
    result = await db.execute(
        select(Order).where(Order.order_number == order_number)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="订单不存在")
    return order


# ==================== 支付 ====================

@router.post("/orders/{order_id}/pay")
async def pay_order(
    order_id: int,
    payment_method: str,  # wechat/alipay
    db: AsyncSession = Depends(get_db)
):
    """发起支付（返回收款码）"""
    result = await db.execute(
        select(Order).where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="订单不存在")
    
    if order.payment_status == "paid":
        raise HTTPException(status_code=400, detail="订单已支付")
    
    # 获取店铺收款码
    shop_result = await db.execute(
        select(Shop).where(Shop.id == order.shop_id)
    )
    shop = shop_result.scalar_one_or_none()
    
    qr_url = None
    if payment_method == "wechat" and shop.wechat_qr:
        qr_url = shop.wechat_qr
    elif payment_method == "alipay" and shop.alipay_qr:
        qr_url = shop.alipay_qr
    
    # 更新支付方式
    order.payment_method = payment_method
    await db.flush()
    
    return {
        "order_number": order.order_number,
        "amount": order.total_amount,
        "payment_method": payment_method,
        "qr_code": qr_url,
        "message": "请扫码支付，支付完成后请告知服务员"
    }


@router.post("/orders/{order_id}/confirm-payment")
async def confirm_payment(order_id: int, db: AsyncSession = Depends(get_db)):
    """确认支付（商家手动确认）"""
    result = await db.execute(
        select(Order).where(Order.id == order_id)
    )
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="订单不存在")
    
    order.payment_status = "paid"
    order.paid_at = datetime.utcnow()
    order.status = "preparing"
    
    await db.flush()
    
    return {"message": "支付确认成功", "status": "preparing"}
