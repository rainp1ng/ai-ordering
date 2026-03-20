import Link from 'next/link'
import { Utensils, QrCode, Sparkles } from 'lucide-react'

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 bg-gradient-to-b from-orange-50 to-white">
      <div className="text-center space-y-8 max-w-md">
        <div className="flex items-center justify-center gap-3">
          <Utensils className="w-12 h-12 text-orange-500" />
          <h1 className="text-4xl font-bold text-gray-900">AI 点餐</h1>
        </div>
        
        <p className="text-gray-600 text-lg">
          扫码进入店铺，AI 智能推荐，轻松点餐
        </p>
        
        <div className="grid gap-4 pt-8">
          <Link 
            href="/shop/demo"
            className="flex items-center justify-center gap-3 bg-orange-500 text-white py-4 px-6 rounded-xl font-medium text-lg hover:bg-orange-600 transition-colors"
          >
            <QrCode className="w-5 h-5" />
            扫码点餐（演示）
          </Link>
          
          <Link 
            href="/chat"
            className="flex items-center justify-center gap-3 bg-white border-2 border-orange-200 text-orange-600 py-4 px-6 rounded-xl font-medium text-lg hover:bg-orange-50 transition-colors"
          >
            <Sparkles className="w-5 h-5" />
            AI 点餐助手
          </Link>
        </div>
        
        <p className="text-sm text-gray-400 pt-8">
          店铺码格式：/shop/{'{slug}'}?table={'{桌号}'}
        </p>
      </div>
    </main>
  )
}
