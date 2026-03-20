import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, Form, Input, Button, message, Upload, Divider } from 'antd'
import { UploadOutlined } from '@ant-design/icons'
import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

export default function Settings() {
  const [form] = Form.useForm()
  const queryClient = useQueryClient()
  
  const { data: shop } = useQuery({
    queryKey: ['shop'],
    queryFn: async () => {
      const res = await api.get('/merchant/shops/1')
      form.setFieldsValue(res.data)
      return res.data
    }
  })
  
  const updateMutation = useMutation({
    mutationFn: (data: any) => api.put('/merchant/shops/1', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shop'] })
      message.success('保存成功')
    }
  })
  
  return (
    <div className="space-y-4 max-w-2xl">
      <Card title="基本信息">
        <Form form={form} layout="vertical" onFinish={(values) => updateMutation.mutate(values)}>
          <Form.Item name="name" label="店铺名称" rules={[{ required: true }]}>
            <Input placeholder="输入店铺名称" />
          </Form.Item>
          
          <Form.Item name="description" label="店铺介绍">
            <Input.TextArea rows={3} placeholder="介绍一下您的店铺..." />
          </Form.Item>
          
          <Form.Item name="address" label="店铺地址">
            <Input placeholder="店铺地址" />
          </Form.Item>
          
          <Form.Item name="phone" label="联系电话">
            <Input placeholder="联系电话" />
          </Form.Item>
          
          <Button type="primary" htmlType="submit" loading={updateMutation.isPending}>
            保存
          </Button>
        </Form>
      </Card>
      
      <Card title="收款设置（个人商家）">
        <p className="text-gray-500 mb-4">
          上传您的微信/支付宝收款码，顾客下单后扫码支付
        </p>
        
        <Form layout="vertical">
          <Form.Item label="微信收款码">
            <Upload maxCount={1} accept="image/*">
              <Button icon={<UploadOutlined />}>上传收款码</Button>
            </Upload>
          </Form.Item>
          
          <Form.Item label="支付宝收款码">
            <Upload maxCount={1} accept="image/*">
              <Button icon={<UploadOutlined />}>上传收款码</Button>
            </Upload>
          </Form.Item>
        </Form>
        
        <Divider />
        
        <div className="bg-orange-50 p-4 rounded">
          <p className="text-sm text-orange-700">
            💡 提示：使用个人收款码时，需要手动确认顾客是否已支付。
            如需自动确认支付，可接入第三方聚合支付（如虎皮椒、XorPay）。
          </p>
        </div>
      </Card>
      
      <Card title="店铺链接">
        <div className="space-y-2">
          <p>
            <span className="text-gray-500">店铺页面：</span>
            <a href={`http://localhost:3000/shop/${shop?.slug}`} target="_blank" className="ml-2 text-blue-500">
              http://localhost:3000/shop/{shop?.slug}
            </a>
          </p>
          <p className="text-sm text-gray-400">
            顾客扫码或访问此链接即可进入店铺点餐
          </p>
        </div>
      </Card>
    </div>
  )
}
