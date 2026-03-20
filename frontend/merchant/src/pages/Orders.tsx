import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, Table, Tag, Button, Select, message } from 'antd'
import dayjs from 'dayjs'
import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

const statusMap: Record<string, { text: string; color: string }> = {
  pending: { text: '待处理', color: 'orange' },
  preparing: { text: '制作中', color: 'blue' },
  ready: { text: '已完成', color: 'green' },
  completed: { text: '已送达', color: 'green' },
  cancelled: { text: '已取消', color: 'red' }
}

export default function Orders() {
  const queryClient = useQueryClient()
  
  const { data: orders, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const res = await api.get('/merchant/shops/1/orders')
      return res.data
    }
  })
  
  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api.put(`/merchant/orders/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      message.success('状态更新成功')
    }
  })
  
  const columns = [
    {
      title: '订单号',
      dataIndex: 'order_number',
      key: 'order_number'
    },
    {
      title: '菜品',
      dataIndex: 'items',
      key: 'items',
      render: (items: any[]) => (
        <div>
          {items?.map((item, i) => (
            <div key={i} className="text-sm">
              {item.name} x {item.quantity}
            </div>
          ))}
        </div>
      )
    },
    {
      title: '金额',
      dataIndex: 'total_amount',
      key: 'total_amount',
      render: (amount: number) => <span className="text-orange-500 font-medium">¥{amount}</span>
    },
    {
      title: '支付状态',
      dataIndex: 'payment_status',
      key: 'payment_status',
      render: (status: string) => (
        <Tag color={status === 'paid' ? 'green' : 'red'}>
          {status === 'paid' ? '已支付' : '未支付'}
        </Tag>
      )
    },
    {
      title: '订单状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={statusMap[status]?.color || 'default'}>
          {statusMap[status]?.text || status}
        </Tag>
      )
    },
    {
      title: '时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (time: string) => dayjs(time).format('MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: any) => (
        <Select
          value={record.status}
          style={{ width: 100 }}
          onChange={(value) => updateMutation.mutate({ id: record.id, status: value })}
          options={[
            { value: 'pending', label: '待处理' },
            { value: 'preparing', label: '制作中' },
            { value: 'ready', label: '已完成' },
            { value: 'completed', label: '已送达' }
          ]}
        />
      )
    }
  ]
  
  return (
    <div className="space-y-4">
      <Card>
        <h2 className="text-lg font-medium mb-4">订单管理</h2>
        <Table columns={columns} dataSource={orders} rowKey="id" loading={isLoading} />
      </Card>
    </div>
  )
}
