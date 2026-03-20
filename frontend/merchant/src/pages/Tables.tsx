import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, Button, Table, Modal, Form, Input, InputNumber, message, QRCode } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { useState } from 'react'
import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

interface TableItem {
  id: number
  table_number: string
  capacity: number
  qr_code?: string
  status: string
}

export default function Tables() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [form] = Form.useForm()
  const queryClient = useQueryClient()
  
  const { data: tables, isLoading } = useQuery({
    queryKey: ['tables'],
    queryFn: async () => {
      const res = await api.get('/merchant/shops/1/tables')
      return res.data as TableItem[]
    }
  })
  
  const createMutation = useMutation({
    mutationFn: (data: { table_number: string; capacity: number }) =>
      api.post('/merchant/shops/1/tables', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] })
      setIsModalOpen(false)
      form.resetFields()
      message.success('创建成功')
    }
  })
  
  const columns = [
    {
      title: '桌号',
      dataIndex: 'table_number',
      key: 'table_number'
    },
    {
      title: '座位数',
      dataIndex: 'capacity',
      key: 'capacity'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <span className={status === 'available' ? 'text-green-500' : 'text-red-500'}>
          {status === 'available' ? '空闲' : '占用'}
        </span>
      )
    },
    {
      title: '二维码',
      key: 'qr',
      render: (_: any, record: TableItem) => (
        <div className="text-center">
          <QRCode 
            value={`http://localhost:3000/shop/demo?table=${record.id}`}
            size={80}
          />
          <p className="text-xs text-gray-400 mt-1">扫码点餐</p>
        </div>
      )
    }
  ]
  
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex justify-between mb-4">
          <h2 className="text-lg font-medium">餐桌管理</h2>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)}>
            添加餐桌
          </Button>
        </div>
        
        <Table columns={columns} dataSource={tables} rowKey="id" loading={isLoading} />
      </Card>
      
      <Modal
        title="添加餐桌"
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={() => form.validateFields().then(values => createMutation.mutate(values))}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="table_number" label="桌号" rules={[{ required: true }]}>
            <Input placeholder="如：1号桌、VIP1" />
          </Form.Item>
          <Form.Item name="capacity" label="座位数" initialValue={4}>
            <InputNumber min={1} className="w-full" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
