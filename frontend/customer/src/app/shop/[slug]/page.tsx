'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useParams, useSearchParams } from 'next/navigation'
import { 
  ShoppingCart, Plus, Minus, MessageCircle, 
  Utensils, ChefHat, Sparkles, ArrowLeft
} from 'lucide-react'
import Link from 'next/link'
import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

interface Dish {
  id: number
  name: string
  category: string
  price: number
  description: string
  image_url: string
  tags: string[]
  sold_count: number
}

interface CartItem extends Dish {
  quantity: number
  note?: string
}

export default function ShopPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const slug = params.slug as string
  const tableId = searchParams.get('table')
  
  const [cart, setCart] = useState<CartItem[]>([])
  const [showCart, setShowCart] = useState(false)
  
  // 获取店铺信息
  const { data: shop } = useQuery({
    queryKey: ['shop', slug],
    queryFn: async () => {
      const res = await api.get(`/customer/shops/${slug}`)
      return res.data
    }
  })
  
  // 获取菜品列表
  const { data: dishes, isLoading } = useQuery({
    queryKey: ['dishes', shop?.id],
    queryFn: async () => {
      if (!shop?.id) return []
      const res = await api.get(`/customer/shops/${shop.id}/dishes`)
      return res.data as Dish[]
    },
    enabled: !!shop?.id
  })
  
  // 购物车操作
  const addToCart = (dish: Dish) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === dish.id)
      if (existing) {
        return prev.map(item => 
          item.id === dish.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      return [...prev, { ...dish, quantity: 1 }]
    })
  }
  
  const removeFromCart = (dishId: number) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === dishId)
      if (existing && existing.quantity > 1) {
        return prev.map(item =>
          item.id === dishId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
      }
      return prev.filter(item => item.id !== dishId)
    })
  }
  
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)
  
  // 下单
  const handleOrder = async () => {
    if (!shop || cart.length === 0) return
    
    try {
      const res = await api.post(`/customer/orders?shop_id=${shop.id}`, {
        table_id: tableId ? parseInt(tableId) : null,
        items: cart.map(item => ({
          dish_id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          note: item.note
        }))
      })
      
      alert(`下单成功！订单号：${res.data.order_number}`)
      setCart([])
      setShowCart(false)
    } catch (error: any) {
      alert('下单失败：' + (error.response?.data?.detail || '未知错误'))
    }
  }
  
  if (!shop) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <ChefHat className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">加载中...</p>
        </div>
      </div>
    )
  }
  
  return (
    <main className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-gray-600">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="font-bold text-lg">{shop.name}</h1>
          <Link href={`/chat?shop_id=${shop.id}`} className="flex items-center gap-1 text-orange-500">
            <Sparkles className="w-5 h-5" />
          </Link>
        </div>
        
        {tableId && (
          <div className="max-w-lg mx-auto px-4 pb-2">
            <span className="text-sm text-gray-500">桌号：{tableId}</span>
          </div>
        )}
      </header>
      
      {/* AI 推荐横幅 */}
      <div className="max-w-lg mx-auto px-4 py-4">
        <Link 
          href={`/chat?shop_id=${shop.id}`}
          className="flex items-center gap-3 bg-gradient-to-r from-orange-500 to-red-500 text-white p-4 rounded-xl"
        >
          <Sparkles className="w-6 h-6" />
          <div>
            <p className="font-medium">AI 智能推荐</p>
            <p className="text-sm opacity-90">告诉 AI 你的口味，获取专属推荐</p>
          </div>
        </Link>
      </div>
      
      {/* 菜品列表 */}
      <div className="max-w-lg mx-auto px-4">
        {isLoading ? (
          <div className="text-center py-12 text-gray-500">加载菜品中...</div>
        ) : dishes?.length === 0 ? (
          <div className="text-center py-12">
            <Utensils className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">暂无菜品</p>
          </div>
        ) : (
          <div className="space-y-3">
            {dishes?.map(dish => (
              <div 
                key={dish.id} 
                className="bg-white rounded-xl p-4 flex gap-4"
              >
                {/* 菜品图片 */}
                <div className="w-24 h-24 bg-gray-100 rounded-lg flex-shrink-0 overflow-hidden">
                  {dish.image_url ? (
                    <img src={dish.image_url} alt={dish.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl">
                      🍽️
                    </div>
                  )}
                </div>
                
                {/* 菜品信息 */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 truncate">{dish.name}</h3>
                  <p className="text-sm text-gray-500 line-clamp-2 mt-1">{dish.description}</p>
                  
                  <div className="flex items-center justify-between mt-2">
                    <div>
                      <span className="text-orange-500 font-bold text-lg">¥{dish.price}</span>
                      {dish.sold_count > 0 && (
                        <span className="text-xs text-gray-400 ml-2">已售 {dish.sold_count}</span>
                      )}
                    </div>
                    
                    {/* 添加按钮 */}
                    <div className="flex items-center gap-2">
                      {cart.find(item => item.id === dish.id)?.quantity > 0 && (
                        <>
                          <button 
                            onClick={() => removeFromCart(dish.id)}
                            className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="w-6 text-center font-medium">
                            {cart.find(item => item.id === dish.id)?.quantity}
                          </span>
                        </>
                      )}
                      <button 
                        onClick={() => addToCart(dish)}
                        className="w-7 h-7 rounded-full bg-orange-500 text-white flex items-center justify-center"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  {/* 标签 */}
                  {dish.tags && dish.tags.length > 0 && (
                    <div className="flex gap-1 mt-2">
                      {dish.tags.map(tag => (
                        <span 
                          key={tag} 
                          className="text-xs px-2 py-0.5 bg-orange-50 text-orange-600 rounded"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      
      {/* 购物车浮层 */}
      {cartCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4">
          <div className="max-w-lg mx-auto flex items-center justify-between">
            <button 
              onClick={() => setShowCart(!showCart)}
              className="flex items-center gap-2"
            >
              <div className="relative">
                <ShoppingCart className="w-6 h-6 text-gray-700" />
                <span className="absolute -top-2 -right-2 w-5 h-5 bg-orange-500 text-white text-xs rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              </div>
              <span className="font-bold text-lg">¥{cartTotal.toFixed(2)}</span>
            </button>
            
            <button 
              onClick={handleOrder}
              className="bg-orange-500 text-white px-8 py-2 rounded-full font-medium"
            >
              去下单
            </button>
          </div>
        </div>
      )}
      
      {/* 购物车详情弹窗 */}
      {showCart && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end">
          <div className="bg-white w-full max-h-[70vh] rounded-t-2xl overflow-hidden">
            <div className="p-4 border-b flex justify-between items-center">
              <h2 className="font-bold text-lg">购物车</h2>
              <button onClick={() => setShowCart(false)} className="text-gray-500">关闭</button>
            </div>
            
            <div className="p-4 space-y-3 max-h-[50vh] overflow-auto">
              {cart.map(item => (
                <div key={item.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-gray-500">¥{item.price}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => removeFromCart(item.id)}
                      className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-6 text-center">{item.quantity}</span>
                    <button 
                      onClick={() => addToCart(item)}
                      className="w-7 h-7 rounded-full bg-orange-500 text-white flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="p-4 border-t">
              <button 
                onClick={handleOrder}
                className="w-full bg-orange-500 text-white py-3 rounded-full font-medium"
              >
                确认下单 · ¥{cartTotal.toFixed(2)}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
