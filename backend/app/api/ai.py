"""
AI 服务 API 路由
"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
import json

from app.core.database import get_db, Dish, Shop
from app.schemas.schemas import (
    ChatRequest, ChatResponse,
    DishGenerateRequest, DishGenerateResponse,
    RecommendRequest, RecommendResponse,
    DishResponse
)
from app.core.config import settings

router = APIRouter()


# ==================== Mock AI 响应 ====================

MOCK_DISH_TEMPLATES = {
    "辣": {"category": "热菜", "price_range": (28, 58), "tags": ["辣", "招牌"]},
    "甜": {"category": "甜品", "price_range": (18, 38), "tags": ["甜", "人气"]},
    "肉": {"category": "荤菜", "price_range": (38, 88), "tags": ["肉食", "推荐"]},
    "素": {"category": "素菜", "price_range": (18, 38), "tags": ["健康", "清淡"]},
    "汤": {"category": "汤类", "price_range": (28, 48), "tags": ["滋补", "鲜"]},
    "面": {"category": "主食", "price_range": (15, 35), "tags": ["主食", "饱腹"]},
    "饭": {"category": "主食", "price_range": (18, 38), "tags": ["主食", "推荐"]},
    "饮料": {"category": "饮品", "price_range": (8, 28), "tags": ["饮品", "解渴"]},
    "default": {"category": "热菜", "price_range": (28, 48), "tags": ["推荐"]}
}

MOCK_RECOMMEND_RESPONSES = [
    "根据您的口味，我推荐这些菜品：",
    "这几道菜很受欢迎，您可以试试：",
    "根据当前时段，推荐您：",
    "很多客人都喜欢这些："
]


def parse_dish_description(description: str) -> dict:
    """解析菜品描述，提取关键信息"""
    result = {
        "name": description,
        "category": "热菜",
        "price": 38.0,
        "tags": ["推荐"],
        "description": description
    }
    
    # 匹配关键词
    for keyword, template in MOCK_DISH_TEMPLATES.items():
        if keyword in description:
            result["category"] = template["category"]
            min_p, max_p = template["price_range"]
            result["price"] = (min_p + max_p) / 2
            result["tags"] = template["tags"]
            break
    
    # 提取价格
    import re
    price_match = re.search(r'(\d+)元', description)
    if price_match:
        result["price"] = float(price_match.group(1))
    
    # 生成名称
    if "一份" in description:
        result["name"] = description.replace("一份", "").strip()
    if "辣" in description and "辣" not in result["name"]:
        result["name"] = "香辣" + result["name"]
        result["tags"].append("辣")
    
    return result


# ==================== AI 对话 ====================

@router.post("/chat", response_model=ChatResponse)
async def chat(
    data: ChatRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    AI 对话接口
    
    支持场景：
    - 商家添加菜品
    - 消费者点餐咨询
    - 菜品推荐
    """
    message = data.message.lower()
    
    # 获取店铺菜品信息（如果有）
    dishes = []
    if data.shop_id:
        result = await db.execute(
            select(Dish).where(Dish.shop_id == data.shop_id).limit(10)
        )
        dishes = result.scalars().all()
    
    # 简单的关键词匹配响应
    response_text = ""
    suggestions = []
    actions = []
    
    if any(kw in message for kw in ["推荐", "吃什么", "有什么", "招牌"]):
        # 推荐菜品
        if dishes:
            dish_names = [d.name for d in dishes[:3]]
            response_text = f"我推荐您试试：{', '.join(dish_names)}。这些都是我们店的招牌菜！"
            suggestions = ["再来一份", "有什么饮料", "多少钱"]
        else:
            response_text = "店里还没有菜品，请先添加菜品。"
    
    elif any(kw in message for kw in ["添加", "新增", "上架"]) and "菜品" in message:
        # 商家添加菜品
        response_text = "好的，请告诉我菜品的名称、价格和描述。例如：辣子鸡，38元，麻辣鲜香"
        actions = [{"type": "add_dish", "status": "waiting_input"}]
    
    elif "价格" in message or "多少钱" in message:
        # 价格咨询
        if dishes:
            price_info = [(d.name, d.price) for d in dishes[:5]]
            response_text = "菜品价格：" + "、".join([f"{n} {p}元" for n, p in price_info])
        else:
            response_text = "暂无菜品信息"
    
    elif "辣" in message:
        # 辣味菜品
        spicy_dishes = [d for d in dishes if d.tags and "辣" in d.tags]
        if spicy_dishes:
            response_text = f"辣味菜品有：{', '.join([d.name for d in spicy_dishes])}"
        else:
            response_text = "目前没有辣味菜品，要不上架一个？"
            suggestions = ["添加辣子鸡", "添加麻辣香锅"]
    
    elif any(kw in message for kw in ["下单", "点餐", "我要"]):
        response_text = "好的，请问您需要点什么？可以直接告诉我菜品名称。"
        actions = [{"type": "order", "status": "waiting_input"}]
    
    else:
        # 默认响应
        response_text = "您好！我是智能点餐助手，可以帮您推荐菜品、解答问题。您想了解什么？"
        suggestions = ["推荐菜品", "有什么辣的", "价格多少"]
    
    return ChatResponse(
        message=response_text,
        suggestions=suggestions if suggestions else None,
        actions=actions if actions else None
    )


# ==================== 菜品生成 ====================

@router.post("/generate-dish", response_model=DishGenerateResponse)
async def generate_dish(data: DishGenerateRequest):
    """
    根据描述生成菜品信息
    
    商家说："一份辣子鸡，辣一点的"
    AI 生成：名称、分类、价格、描述、标签
    """
    parsed = parse_dish_description(data.description)
    
    # 生成描述
    description = f"{parsed['name']}，精心烹制"
    if "辣" in parsed["tags"]:
        description += "，麻辣鲜香，回味无穷"
    if "甜" in parsed["tags"]:
        description += "，香甜可口，老少皆宜"
    
    return DishGenerateResponse(
        name=parsed["name"],
        category=parsed["category"],
        price=parsed["price"],
        description=description,
        tags=parsed["tags"]
    )


# ==================== 智能推荐 ====================

@router.post("/recommend", response_model=RecommendResponse)
async def recommend_dishes(
    data: RecommendRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    智能推荐菜品
    
    根据：
    - 口味偏好
    - 用餐人数
    - 预算
    - 历史订单
    """
    # 获取店铺菜品
    result = await db.execute(
        select(Dish).where(
            Dish.shop_id == data.shop_id,
            Dish.status == "available"
        ).limit(20)
    )
    all_dishes = result.scalars().all()
    
    if not all_dishes:
        return RecommendResponse(dishes=[], reason="暂无菜品")
    
    # 简单推荐逻辑
    preferences = data.preferences or {}
    
    recommended = []
    reason = "为您推荐以下菜品："
    
    # 根据口味筛选
    taste = preferences.get("taste", "")
    if taste:
        matching = [d for d in all_dishes if d.tags and taste in d.tags]
        if matching:
            recommended.extend(matching[:3])
            reason = f"根据您喜欢的{taste}口味，推荐："
    
    # 补充热门菜品
    if len(recommended) < 3:
        sorted_dishes = sorted(all_dishes, key=lambda x: x.sold_count, reverse=True)
        for d in sorted_dishes:
            if d not in recommended:
                recommended.append(d)
                if len(recommended) >= 5:
                    break
    
    return RecommendResponse(
        dishes=[DishResponse.model_validate(d) for d in recommended[:5]],
        reason=reason
    )


# ==================== 语音识别（预留） ====================

@router.post("/voice/transcribe")
async def transcribe_voice():
    """语音转文字（预留接口）"""
    return {
        "text": "我要一份辣子鸡",
        "confidence": 0.95
    }
