# AI 扫码点餐系统

AI 驱动的智能点餐系统，商家 AI 沟通添加菜品，消费者 AI 沟通点餐。

## 功能亮点

- 🤖 **AI 添加菜品** - 商家描述菜品，AI 自动生成信息
- 💬 **AI 智能推荐** - 根据顾客口味、人数、预算推荐
- 📱 **扫码点餐** - 每桌独立二维码，无需下载
- 💳 **在线支付** - 微信/支付宝支付

## 快速开始

```bash
# 后端
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python main.py

# 商家前端
cd frontend/merchant
npm install && npm run dev

# 消费者前端
cd frontend/customer
npm install && npm run dev
```

## 访问地址

| 端 | 地址 |
|---|------|
| 商家后台 | http://localhost:3001 |
| 消费者点餐 | http://localhost:3000 |
| API 文档 | http://localhost:8000/docs |

## 技术栈

- **前端**: React + Next.js + Tailwind + Ant Design
- **后端**: FastAPI + PostgreSQL + Redis
- **AI**: DeepSeek API

## 文档

- [设计方案](./docs/DESIGN.md)
- [部署文档](./docs/DEPLOYMENT.md)
