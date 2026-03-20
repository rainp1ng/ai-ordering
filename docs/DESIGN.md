# AI 扫码点餐系统 - 设计方案

## 产品定位

AI 驱动的智能点餐系统，通过自然语言交互简化商家管理和顾客点餐流程。

## 核心功能

### 商家端（管理后台 + AI 助手）

| 功能 | 描述 |
|------|------|
| AI 添加菜品 | 商家描述菜品，AI 自动生成名称、价格、分类、描述、图片 |
| 菜品管理 | 编辑、上下架、库存管理 |
| 订单管理 | 实时订单、历史订单、统计报表 |
| 二维码生成 | 每个餐桌独立二维码 |
| AI 客服 | 回复顾客咨询 |

### 消费者端（扫码点餐 + AI 助手）

| 功能 | 描述 |
|------|------|
| AI 推荐菜品 | 根据口味、人数、预算智能推荐 |
| AI 点餐 | 语音/文字沟通下单 |
| 购物车 | 修改数量、备注 |
| 订单追踪 | 实时查看订单状态 |
| 支付 | 微信支付 / 支付宝 |

## 技术架构

```
┌─────────────────────────────────────────────────────────┐
│                      前端应用                           │
├─────────────────────┬───────────────────────────────────┤
│   商家管理后台       │        消费者点餐页面            │
│   - React + AntD    │        - React + Tailwind         │
│   - AI 聊天组件     │        - AI 聊天组件              │
└─────────────────────┴───────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                    API Gateway                          │
│                  FastAPI + WebSocket                    │
└─────────────────────────────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        ▼                  ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│   商家服务    │  │   订单服务    │  │   AI 服务    │
│ - 菜品管理   │  │ - 下单/支付  │  │ - 推荐菜品   │
│ - 店铺管理   │  │ - 状态追踪   │  │ - 智能对话   │
└──────────────┘  └──────────────┘  └──────────────┘
        │                  │                  │
        └──────────────────┼──────────────────┘
                           ▼
              ┌────────────────────────┐
              │      数据存储          │
              │  PostgreSQL + Redis   │
              └────────────────────────┘
```

## 技术选型

### 前端

| 技术 | 用途 |
|------|------|
| React 18 | UI 框架 |
| Next.js 14 | 全栈框架 |
| Tailwind CSS | 样式 |
| Ant Design | 商家后台组件库 |
| shadcn/ui | 消费者端组件 |
| React Query | 数据请求 |

### 后端

| 技术 | 用途 |
|------|------|
| FastAPI | API 框架 |
| SQLAlchemy | ORM |
| PostgreSQL | 主数据库 |
| Redis | 缓存 + 会话 |
| WebSocket | 实时通信 |

### AI 能力

| 方案 | 用途 |
|------|------|
| DeepSeek API | 主力对话模型（性价比高） |
| 备选：Qwen API | 备用模型 |
| Embedding | 菜品语义搜索 |

### 支付

| 方案 | 说明 |
|------|------|
| 微信支付 | 需要商户号 |
| 支付宝 | 需要商户号 |
| 模拟支付 | MVP 测试用 |

## 数据模型

### 核心表

```sql
-- 商家/店铺
CREATE TABLE shops (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(50) UNIQUE,  -- 店铺短链接标识
    owner_id INTEGER REFERENCES users(id),
    qr_code VARCHAR(200),     -- 店铺二维码
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT NOW()
);

-- 菜品
CREATE TABLE dishes (
    id SERIAL PRIMARY KEY,
    shop_id INTEGER REFERENCES shops(id),
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50),
    price DECIMAL(10,2) NOT NULL,
    description TEXT,
    image_url VARCHAR(500),
    tags JSONB,              -- AI 生成的标签
    stock INTEGER DEFAULT -1, -- -1 表示无限
    status VARCHAR(20) DEFAULT 'available',
    created_at TIMESTAMP DEFAULT NOW()
);

-- 餐桌
CREATE TABLE tables (
    id SERIAL PRIMARY KEY,
    shop_id INTEGER REFERENCES shops(id),
    table_number VARCHAR(20) NOT NULL,
    qr_code VARCHAR(200),    -- 餐桌专属二维码
    status VARCHAR(20) DEFAULT 'available'
);

-- 订单
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    shop_id INTEGER REFERENCES shops(id),
    table_id INTEGER REFERENCES tables(id),
    order_number VARCHAR(20) UNIQUE,
    items JSONB NOT NULL,    -- 订单项
    total_amount DECIMAL(10,2),
    status VARCHAR(20) DEFAULT 'pending',
    customer_note TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- AI 对话历史
CREATE TABLE chat_sessions (
    id SERIAL PRIMARY KEY,
    shop_id INTEGER REFERENCES shops(id),
    session_type VARCHAR(20), -- 'merchant' or 'customer'
    context JSONB,            -- 对话上下文
    created_at TIMESTAMP DEFAULT NOW()
);
```

## API 设计

### 商家端 API

```
POST   /api/merchant/shops              # 创建店铺
GET    /api/merchant/shops/{id}         # 获取店铺信息
POST   /api/merchant/dishes             # AI 添加菜品
PUT    /api/merchant/dishes/{id}        # 更新菜品
DELETE /api/merchant/dishes/{id}        # 删除菜品
GET    /api/merchant/orders             # 获取订单列表
PUT    /api/merchant/orders/{id}/status # 更新订单状态
GET    /api/merchant/tables             # 获取餐桌列表
POST   /api/merchant/tables/{id}/qrcode # 生成餐桌二维码
POST   /api/merchant/chat               # AI 对话（添加菜品等）
```

### 消费者端 API

```
GET    /api/customer/shops/{slug}       # 获取店铺信息（扫码进入）
GET    /api/customer/dishes             # 获取菜品列表
POST   /api/customer/orders             # 下单
GET    /api/customer/orders/{id}        # 查询订单
POST   /api/customer/chat               # AI 对话（推荐、点餐）
```

### AI 接口

```
POST   /api/ai/recommend                # 智能推荐菜品
POST   /api/ai/chat                     # 通用对话
POST   /api/ai/generate-dish            # 根据描述生成菜品信息
```

## MVP 开发计划

### 第一阶段：基础框架（2天）

- [ ] 项目初始化（前端 + 后端）
- [ ] 数据库设计与迁移
- [ ] 基础 API 框架
- [ ] 商家登录/注册

### 第二阶段：商家管理（3天）

- [ ] 店铺管理
- [ ] AI 添加菜品功能
- [ ] 菜品管理（列表、编辑、上下架）
- [ ] 餐桌二维码生成

### 第三阶段：消费者点餐（3天）

- [ ] 扫码进入店铺页面
- [ ] 菜品展示页面
- [ ] AI 推荐菜品功能
- [ ] 购物车 + 下单

### 第四阶段：订单与支付（2天）

- [ ] 订单管理
- [ ] 支付集成（模拟支付）
- [ ] 订单状态实时更新

### 第五阶段：AI 增强（2天）

- [ ] AI 对话优化
- [ ] 菜品推荐算法
- [ ] 商家 AI 助手

## 目录结构

```
ai-ordering/
├── frontend/
│   ├── merchant/          # 商家管理后台
│   │   ├── src/
│   │   │   ├── pages/
│   │   │   ├── components/
│   │   │   └── lib/
│   │   └── package.json
│   │
│   └── customer/          # 消费者点餐页面
│       ├── src/
│       │   ├── app/
│       │   ├── components/
│       │   └── lib/
│       └── package.json
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── merchant.py
│   │   │   ├── customer.py
│   │   │   └── ai.py
│   │   ├── models/
│   │   ├── services/
│   │   │   ├── ai_service.py
│   │   │   ├── dish_service.py
│   │   │   └── order_service.py
│   │   └── core/
│   ├── requirements.txt
│   └── main.py
│
├── docs/
│   ├── DESIGN.md
│   └── DEPLOYMENT.md
│
└── README.md
```

## 部署方案

### 开发环境

```bash
# 后端
cd backend && python main.py

# 商家前端
cd frontend/merchant && npm run dev

# 消费者前端
cd frontend/customer && npm run dev
```

### 生产环境

- 前端：Vercel / Netlify
- 后端：Railway / Render / 阿里云
- 数据库：Supabase / Neon (PostgreSQL)
- Redis：Upstash

## 预估成本

| 项目 | 费用 |
|------|------|
| 域名 | ¥50/年 |
| 云服务器 | ¥100-300/月 |
| AI API (DeepSeek) | ¥0.1-1/千次请求 |
| 数据库 | 免费 (Supabase 免费套餐) |

---

**确认此设计方案后开始开发。**
