import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { 
  Card, Button, Table, Modal, Form, Input, InputNumber, 
  Select, Image, Tag, message, Popconfirm, Space 
} from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { Sparkles } from 'lucide-react'
import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

interface Dish {
  id: number
  name: string
  category: string
  price: number
  original_price?: number
  description?: string
  image_url?: string
  tags?: string[]
  stock: number
  status: string
}

export default function Dishes() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isAIModalOpen, setIsAIModalOpen] = useState(false)
  const [editingDish, setEditingDish] = useState<Dish | null>(null)
  const [aiDescription, setAIDescription] = useState('')
  const [form] = Form.useForm()
  const queryClient = useQueryClient()
  
  // 获取菜品列表
  const { data: dishes, isLoading } = useQuery({
    queryKey: ['dishes'],
    queryFn: async () => {
      const res = await api.get('/merchant/shops/1/dishes')
      return res.data as Dish[]
    }
  })
  
  // 创建/更新菜品
  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (editingDish) {
        return api.put(`/merchant/dishes/${editingDish.id}`, data)
      }
      return api.post('/merchant/shops/1/dishes', data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dishes'] })
      setIsModalOpen(false)
      setEditingDish(null)
      form.resetFields()
      message.success('保存成功')
    },
    onError: (error: any) => {
      message.error(error.response?.data?.detail || '保存失败')
    }
  })
  
  // 删除菜品
  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/merchant/dishes/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dishes'] })
      message.success('删除成功')
    }
  })
  
  // AI 生成菜品
  const generateMutation = useMutation({
    mutationFn: async (description: string) => {
      const res = await api.post('/ai/generate-dish', { description })
      return res.data
    },
    onSuccess: (data) => {
      form.setFieldsValue({
        name: data.name,
        category: data.category,
        price: data.price,
        description: data.description,
        tags: data.tags
      })
      setIsAIModalOpen(false)
      setIsModalOpen(true)
      message.success('AI 已生成菜品信息，请确认后保存')
    }
  })
  
  const handleEdit = (dish: Dish) => {
    setEditingDish(dish)
    form.setFieldsValue(dish)
    setIsModalOpen(true)
  }
  
  const handleSubmit = () => {
    form.validateFields().then(values => {
      saveMutation.mutate(values)
    })
  }
  
  const columns = [
    {
      title: '菜品',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: Dish) => (
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center text-2xl">
            🍽️
          </div>
          <div>
            <p className="font-medium">{name}</p>
            {record.description && (
              <p className="text-sm text-gray-400 truncate max-w-xs">{record.description}</p>
            )}
          </div>
        </div>
      )
    },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category'
    },
    {
      title: '价格',
      dataIndex: 'price',
      key: 'price',
      render: (price: number, record: Dish) => (
        <div>
          <span className="text-orange-500 font-medium">¥{price}</span>
          {record.original_price && (
            <span className="text-gray-400 line-through ml-2">¥{record.original_price}</span>
          )}
        </div>
      )
    },
    {
      title: '库存',
      dataIndex: 'stock',
      key: 'stock',
      render: (stock: number) => stock === -1 ? '无限' : stock
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'available' ? 'green' : 'red'}>
          {status === 'available' ? '上架中' : '已下架'}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: Dish) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Popconfirm title="确定删除？" onConfirm={() => deleteMutation.mutate(record.id)}>
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]
  
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex justify-between mb-4">
          <h2 className="text-lg font-medium">菜品列表</h2>
          <div className="flex gap-2">
            <Button 
              type="default" 
              icon={<Sparkles className="w-4 h-4" />}
              onClick={() => setIsAIModalOpen(true)}
            >
              AI 添加菜品
            </Button>
            <Button 
              type="primary" 
              icon={<PlusOutlined />}
              onClick={() => {
                setEditingDish(null)
                form.resetFields()
                setIsModalOpen(true)
              }}
            >
              添加菜品
            </Button>
          </div>
        </div>
        
        <Table 
          columns={columns} 
          dataSource={dishes} 
          rowKey="id"
          loading={isLoading}
        />
      </Card>
      
      {/* 添加/编辑菜品弹窗 */}
      <Modal
        title={editingDish ? '编辑菜品' : '添加菜品'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onOk={handleSubmit}
        confirmLoading={saveMutation.isPending}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="菜品名称" rules={[{ required: true }]}>
            <Input placeholder="输入菜品名称" />
          </Form.Item>
          
          <Form.Item name="category" label="分类">
            <Select placeholder="选择分类">
              <Select.Option value="热菜">热菜</Select.Option>
              <Select.Option value="凉菜">凉菜</Select.Option>
              <Select.Option value="主食">主食</Select.Option>
              <Select.Option value="汤类">汤类</Select.Option>
              <Select.Option value="饮品">饮品</Select.Option>
              <Select.Option value="甜品">甜品</Select.Option>
            </Select>
          </Form.Item>
          
          <Form.Item name="price" label="价格" rules={[{ required: true }]}>
            <InputNumber min={0} precision={2} className="w-full" />
          </Form.Item>
          
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} placeholder="菜品描述" />
          </Form.Item>
          
          <Form.Item name="stock" label="库存" initialValue={-1}>
            <InputNumber min={-1} className="w-full" />
            <span className="text-gray-400 text-sm ml-2">-1 表示无限</span>
          </Form.Item>
        </Form>
      </Modal>
      
      {/* AI 生成菜品弹窗 */}
      <Modal
        title="AI 智能添加菜品"
        open={isAIModalOpen}
        onCancel={() => setIsAIModalOpen(false)}
        onOk={() => generateMutation.mutate(aiDescription)}
        confirmLoading={generateMutation.isPending}
      >
        <div className="space-y-4">
          <p className="text-gray-600">描述您想添加的菜品，AI 会自动生成菜品信息：</p>
          <Input.TextArea 
            rows={3}
            placeholder="例如：一份辣子鸡，辣一点的，大概 40 元左右"
            value={aiDescription}
            onChange={e => setAIDescription(e.target.value)}
          />
          <p className="text-sm text-gray-400">
            示例：宫保鸡丁、麻婆豆腐、回锅肉、酸辣土豆丝...
          </p>
        </div>
      </Modal>
    </div>
  )
}
