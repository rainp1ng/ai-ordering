import { useQuery } from '@tanstack/react-query'
import { Card, Row, Col, Statistic } from 'antd'
import { ShoppingCartOutlined, DollarOutlined, AppstoreOutlined, TeamOutlined } from '@ant-design/icons'
import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export default function Dashboard() {
  // 获取店铺统计
  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: async () => {
      // 假设第一个店铺
      const res = await api.get('/merchant/shops/1/stats')
      return res.data
    }
  })
  
  // 获取今日订单
  const { data: orders } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const res = await api.get('/merchant/shops/1/orders?limit=5')
      return res.data
    }
  })
  
  return (
    <div className="space-y-6">
      {/* 统计卡片 */}
      <Row gutter={16}>
        <Col span={6}>
          <Card>
            <Statistic
              title="今日订单"
              value={stats?.today_orders || 0}
              prefix={<ShoppingCartOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="今日销售额"
              value={stats?.today_sales || 0}
              prefix={<DollarOutlined />}
              precision={2}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="菜品数量"
              value={stats?.dish_count || 0}
              prefix={<AppstoreOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="餐桌数量"
              value={0}
              prefix={<TeamOutlined />}
            />
          </Card>
        </Col>
      </Row>
      
      {/* 快捷操作 */}
      <Card title="快捷操作">
        <div className="flex gap-4">
          <a href="/dishes" className="text-blue-500 hover:underline">添加菜品</a>
          <a href="/tables" className="text-blue-500 hover:underline">管理餐桌</a>
          <a href="/orders" className="text-blue-500 hover:underline">查看订单</a>
        </div>
      </Card>
      
      {/* 最近订单 */}
      <Card title="最近订单">
        {orders?.length > 0 ? (
          <div className="space-y-2">
            {orders.map((order: any) => (
              <div key={order.id} className="flex justify-between py-2 border-b last:border-none">
                <span>{order.order_number}</span>
                <span>¥{order.total_amount}</span>
                <span className={
                  order.status === 'completed' ? 'text-green-500' :
                  order.status === 'preparing' ? 'text-blue-500' :
                  order.status === 'pending' ? 'text-orange-500' : 'text-gray-500'
                }>
                  {order.status === 'pending' ? '待处理' :
                   order.status === 'preparing' ? '制作中' :
                   order.status === 'ready' ? '已完成' :
                   order.status === 'completed' ? '已送达' : order.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-400">暂无订单</p>
        )}
      </Card>
    </div>
  )
}
