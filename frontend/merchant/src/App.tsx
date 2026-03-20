import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom'
import { 
  Layout, Menu, 
  ShopOutlined, AppstoreOutlined, 
  TableOutlined, OrderedListOutlined, SettingOutlined 
} from 'antd'
import { Sparkles } from 'lucide-react'

import Dashboard from './pages/Dashboard'
import Dishes from './pages/Dishes'
import Tables from './pages/Tables'
import Orders from './pages/Orders'
import Settings from './pages/Settings'

const { Sider, Content, Header } = Layout
const queryClient = new QueryClient()

function AppLayout() {
  const location = useLocation()
  
  const menuItems = [
    { key: '/', icon: <ShopOutlined />, label: <Link to="/">概览</Link> },
    { key: '/dishes', icon: <AppstoreOutlined />, label: <Link to="/dishes">菜品管理</Link> },
    { key: '/tables', icon: <TableOutlined />, label: <Link to="/tables">餐桌管理</Link> },
    { key: '/orders', icon: <OrderedListOutlined />, label: <Link to="/orders">订单管理</Link> },
    { key: '/settings', icon: <SettingOutlined />, label: <Link to="/settings">店铺设置</Link> },
  ]
  
  return (
    <Layout className="min-h-screen">
      <Sider width={220} className="bg-white border-r">
        <div className="h-16 flex items-center justify-center border-b">
          <Sparkles className="w-6 h-6 text-orange-500 mr-2" />
          <span className="font-bold text-lg">AI 点餐商家端</span>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          className="border-none"
        />
      </Sider>
      <Layout>
        <Header className="bg-white px-6 flex items-center justify-between border-b">
          <h1 className="text-lg font-medium">
            {menuItems.find(item => item.key === location.pathname)?.label || '概览'}
          </h1>
        </Header>
        <Content className="p-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/dishes" element={<Dishes />} />
            <Route path="/tables" element={<Tables />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
