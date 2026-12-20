import {
  Alert,
  Button,
  Card,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Rate,
  Select,
  Spin,
  Table,
  Tabs,
  Tag,
  message,
} from 'antd'
import type { TableColumnsType } from 'antd'
import { motion } from 'framer-motion'
import {
  DollarSign,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  ShoppingCart,
  Star,
  Trash2,
} from 'lucide-react'
import KpiCard from '../components/KpiCard'
import { useEffect, useMemo, useState } from 'react'
import {
  useCreateProductMutation,
  useDeleteProductMutation,
  useGetCategoriesQuery,
  useGetProductsQuery,
  useGetShopOrdersQuery,
  useGetShopReviewsQuery,
  useReplyToReviewMutation,
  useUpdateOrderStatusMutation,
  useUpdateProductMutation,
} from '../store/api/apiSlice'
import { useAppSelector } from '../store/hooks'
import type { Order, OrderStatus, Product, Review } from '../types'
import { getErrorMessage } from '../utils/getErrorMessage'

interface ProductFormValues {
  title: string
  description: string
  price: number
  category: string
  image: string
  stock: number
}

const orderStatusOptions: { value: OrderStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
]

const paymentStatusColors: Record<string, string> = {
  paid: 'green',
  pending_cod: 'gold',
  refunded: 'purple',
}

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

const ShopDashboardPage = () => {
  const user = useAppSelector((state) => state.auth.user)
  const [productForm] = Form.useForm<ProductFormValues>()

  const {
    data: products = [],
    isLoading: isProductsLoading,
    isError: isProductsError,
  } = useGetProductsQuery()
  const { data: categories = [] } = useGetCategoriesQuery()
  const {
    data: shopOrders = [],
    isLoading: isOrdersLoading,
    isError: isOrdersError,
  } = useGetShopOrdersQuery()
  const {
    data: shopReviews = [],
    isLoading: isReviewsLoading,
    isError: isReviewsError,
  } = useGetShopReviewsQuery()

  const [createProduct, { isLoading: isCreatingProduct }] =
    useCreateProductMutation()
  const [updateProduct, { isLoading: isUpdatingProduct }] =
    useUpdateProductMutation()
  const [deleteProduct] = useDeleteProductMutation()
  const [updateOrderStatus] = useUpdateOrderStatusMutation()
  const [replyToReview, { isLoading: isReplying }] = useReplyToReviewMutation()

  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null)
  const [replyingReview, setReplyingReview] = useState<Review | null>(null)
  const [replyDraft, setReplyDraft] = useState('')

  const categoryOptions = categories.map((category) => ({
    value: category.name,
    label: category.name,
  }))

  const myProducts = useMemo(
    () => products.filter((product) => product.ownerId === user?.id),
    [products, user?.id],
  )

  const shopRevenue = useMemo(() => {
    const ownedProductIds = new Set(myProducts.map((product) => product.id))

    return shopOrders
      .filter((order) => order.status !== 'cancelled')
      .reduce(
        (total, order) =>
          total +
          order.items
            .filter((item) => ownedProductIds.has(item.productId))
            .reduce(
              (orderTotal, item) =>
                orderTotal + item.price * item.quantity,
              0,
            ),
        0,
      )
  }, [shopOrders, myProducts])

  useEffect(() => {
    if (!isProductModalOpen) {
      return
    }

    if (editingProduct) {
      productForm.setFieldsValue({
        title: editingProduct.title,
        description: editingProduct.description,
        price: editingProduct.price,
        category: editingProduct.category,
        image: editingProduct.image,
        stock: editingProduct.stock,
      })
    } else {
      productForm.resetFields()
    }
  }, [editingProduct, isProductModalOpen, productForm])

  const openCreateProduct = () => {
    setEditingProduct(null)
    setIsProductModalOpen(true)
  }

  const openEditProduct = (product: Product) => {
    setEditingProduct(product)
    setIsProductModalOpen(true)
  }

  const closeProductModal = () => {
    setIsProductModalOpen(false)
    setEditingProduct(null)
    productForm.resetFields()
  }

  const handleProductSubmit = async (values: ProductFormValues) => {
    try {
      if (editingProduct) {
        await updateProduct({ id: editingProduct.id, data: values }).unwrap()
        message.success('Product updated')
      } else {
        await createProduct(values).unwrap()
        message.success('Product created')
      }

      closeProductModal()
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not save the product'))
    }
  }

  const handleDeleteProduct = async (id: number) => {
    try {
      await deleteProduct(id).unwrap()
      message.success('Product deleted')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not delete the product'))
    }
  }

  const handleOrderStatusChange = async (
    id: number,
    status: OrderStatus,
  ) => {
    setUpdatingOrderId(id)

    try {
      await updateOrderStatus({ id, status }).unwrap()
      message.success('Order status updated')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not update the order'))
    } finally {
      setUpdatingOrderId(null)
    }
  }

  const openReplyModal = (review: Review) => {
    setReplyingReview(review)
    setReplyDraft(review.ownerReply ?? '')
  }

  const closeReplyModal = () => {
    setReplyingReview(null)
    setReplyDraft('')
  }

  const handleReply = async () => {
    if (!replyingReview) {
      return
    }

    const reply = replyDraft.trim()

    if (!reply) {
      message.warning('Please write a reply first')
      return
    }

    try {
      await replyToReview({ id: replyingReview.id, reply }).unwrap()
      message.success('Reply posted')
      closeReplyModal()
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not post the reply'))
    }
  }

  const productColumns: TableColumnsType<Product> = [
    {
      title: 'Product',
      key: 'product',
      render: (_, product) => (
        <div className="flex items-center gap-3">
          <img
            src={product.image}
            alt={product.title}
            className="h-12 w-12 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0">
            <p className="line-clamp-1 font-medium text-ink">
              {product.title}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{product.category}</p>
          </div>
        </div>
      ),
    },
    {
      title: 'Price',
      dataIndex: 'price',
      key: 'price',
      render: (price: number) => `$${price.toFixed(2)}`,
    },
    {
      title: 'Stock',
      dataIndex: 'stock',
      key: 'stock',
      render: (stock: number) => (
        <Tag color={stock > 0 ? 'green' : 'red'} className="m-0">
          {stock > 0 ? `${stock} in stock` : 'Out of stock'}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 200,
      render: (_, product) => (
        <div className="flex items-center gap-1">
          <Button
            type="link"
            icon={<Pencil size={15} />}
            onClick={() => openEditProduct(product)}
          >
            Edit
          </Button>
          <Popconfirm
            title="Delete this product?"
            description="This action cannot be undone."
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDeleteProduct(product.id)}
          >
            <Button type="link" danger icon={<Trash2 size={15} />}>
              Delete
            </Button>
          </Popconfirm>
        </div>
      ),
    },
  ]

  const orderColumns: TableColumnsType<Order> = [
    {
      title: 'Order',
      key: 'order',
      render: (_, order) => (
        <div>
          <p className="font-medium text-ink">#{order.id}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{formatDate(order.createdAt)}</p>
        </div>
      ),
    },
    {
      title: 'Customer',
      key: 'customer',
      render: (_, order) => (
        <div>
          <p className="font-medium text-ink">
            {order.user?.name || 'Customer'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{order.user?.email || '—'}</p>
        </div>
      ),
    },
    {
      title: 'Items',
      key: 'items',
      render: (_, order) => (
        <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
          {order.items.map((item, index) => (
            <li key={`${order.id}-${item.productId}-${index}`}>
              {item.quantity} × {item.title}
            </li>
          ))}
        </ul>
      ),
    },
    {
      title: 'Total',
      dataIndex: 'totalAmount',
      key: 'total',
      render: (total: number) => (
        <span className="font-semibold text-ink">
          ${total.toFixed(2)}
        </span>
      ),
    },
    {
      title: 'Payment',
      key: 'payment',
      render: (_, order) => (
        <Tag
          color={paymentStatusColors[order.paymentStatus ?? 'paid'] ?? 'default'}
          className="m-0"
        >
          {order.paymentStatus ?? 'paid'}
        </Tag>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      width: 170,
      render: (_, order) => (
        <Select<OrderStatus>
          value={order.status}
          options={orderStatusOptions}
          loading={updatingOrderId === order.id}
          onChange={(status) => handleOrderStatusChange(order.id, status)}
          className="w-full"
        />
      ),
    },
  ]

  const productsTab = (
    <Card variant="outlined" className="shadow-sm">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">My Products</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Products published under your shop appear here.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="primary"
            icon={<Plus size={16} />}
            onClick={openCreateProduct}
          >
            Add Product
          </Button>
        </div>
      </div>

      {isProductsError ? (
        <Alert
          type="error"
          showIcon
          message="Could not load your products"
          description="Please refresh the page and try again."
        />
      ) : (
        <Table<Product>
          rowKey="id"
          columns={productColumns}
          dataSource={myProducts}
          loading={isProductsLoading}
          pagination={{ pageSize: 8, hideOnSinglePage: true }}
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: (
              <Empty description="You have not published any products yet" />
            ),
          }}
        />
      )}
    </Card>
  )

  const ordersTab = (
    <Card variant="outlined" className="shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-ink">Customer Orders</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Orders containing at least one of your products.
        </p>
      </div>

      {isOrdersError ? (
        <Alert
          type="error"
          showIcon
          message="Could not load shop orders"
          description="Please refresh the page and try again."
        />
      ) : (
        <Table<Order>
          rowKey="id"
          columns={orderColumns}
          dataSource={shopOrders}
          loading={isOrdersLoading}
          pagination={{ pageSize: 8, hideOnSinglePage: true }}
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: <Empty description="No orders for your products yet" />,
          }}
        />
      )}
    </Card>
  )

  const reviewsTab = (
    <Card variant="outlined" className="shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-ink">
          Ratings &amp; Reviews
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Reply publicly to customer feedback on your products.
        </p>
      </div>

      {isReviewsLoading ? (
        <div className="flex justify-center py-12">
          <Spin />
        </div>
      ) : isReviewsError ? (
        <Alert
          type="error"
          showIcon
          message="Could not load reviews"
          description="Please refresh the page and try again."
        />
      ) : shopReviews.length === 0 ? (
        <Empty description="No reviews for your products yet" />
      ) : (
        <ul className="space-y-4">
          {shopReviews.map((review, index) => (
            <motion.li
              key={review.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{
                duration: 0.4,
                delay: Math.min(index * 0.05, 0.3),
                ease: [0.22, 1, 0.36, 1],
              }}
              className="rounded-2xl border border-line p-4 transition-shadow hover:shadow-md sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-ink">
                      {review.user.name}
                    </p>
                    <Rate
                      disabled
                      value={review.rating}
                      style={{ fontSize: 14 }}
                    />
                  </div>
                  {review.product && (
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <Package size={13} />
                      {review.product.title}
                    </p>
                  )}
                  <p className="mt-0.5 text-xs text-slate-400">
                    {formatDate(review.createdAt)}
                  </p>
                </div>

                <Button
                  icon={<MessageSquare size={15} />}
                  onClick={() => openReplyModal(review)}
                >
                  {review.ownerReply ? 'Edit Reply' : 'Reply'}
                </Button>
              </div>

              {review.comment?.trim() ? (
                <p className="mt-3 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">
                  {review.comment}
                </p>
              ) : (
                <Tag className="mt-3 !m-0 !border-line !bg-surface !text-slate-500 dark:text-slate-400">
                  Star rating only
                </Tag>
              )}

              {review.ownerReply && (
                <div className="mt-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/40 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                    Your reply
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-emerald-950 dark:text-emerald-100">
                    {review.ownerReply}
                  </p>
                </div>
              )}
            </motion.li>
          ))}
        </ul>
      )}
    </Card>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Shop Dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your products, orders, and customer reviews.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="My Products"
          value={myProducts.length}
          icon={Package}
          iconClassName="bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400"
        />
        <KpiCard
          label="Customer Orders"
          value={shopOrders.length}
          icon={ShoppingCart}
          iconClassName="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400"
          delay={0.07}
        />
        <KpiCard
          label="Order Revenue"
          value={shopRevenue}
          prefix="$"
          decimalPlaces={2}
          icon={DollarSign}
          iconClassName="bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
          delay={0.14}
        />
        <KpiCard
          label="Product Reviews"
          value={shopReviews.length}
          icon={Star}
          iconClassName="bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
          delay={0.21}
        />
      </div>

      <Tabs
        defaultActiveKey="products"
        items={[
          { key: 'products', label: 'My Products', children: productsTab },
          { key: 'orders', label: 'Customer Orders', children: ordersTab },
          { key: 'reviews', label: 'Ratings & Reviews', children: reviewsTab },
        ]}
      />

      <Modal
        title={editingProduct ? 'Edit product' : 'Add product'}
        open={isProductModalOpen}
        onCancel={closeProductModal}
        onOk={() => productForm.submit()}
        okText={editingProduct ? 'Save changes' : 'Create product'}
        confirmLoading={isCreatingProduct || isUpdatingProduct}
        destroyOnHidden
        width={640}
      >
        <Form<ProductFormValues>
          form={productForm}
          layout="vertical"
          onFinish={handleProductSubmit}
        >
          <Form.Item
            name="title"
            label="Title"
            rules={[{ required: true, message: 'Please enter a title' }]}
          >
            <Input placeholder="Wireless Headphones" />
          </Form.Item>

          <Form.Item
            name="description"
            label="Description"
            rules={[{ required: true, message: 'Please enter a description' }]}
          >
            <Input.TextArea rows={3} placeholder="Describe your product" />
          </Form.Item>

          <div className="grid gap-4 sm:grid-cols-2">
            <Form.Item
              name="price"
              label="Price"
              rules={[{ required: true, message: 'Please enter a price' }]}
            >
              <InputNumber min={0} prefix="$" className="w-full" />
            </Form.Item>

            <Form.Item
              name="stock"
              label="Stock"
              rules={[{ required: true, message: 'Please enter stock' }]}
            >
              <InputNumber min={0} className="w-full" />
            </Form.Item>
          </div>

          <Form.Item
            name="category"
            label="Category"
            rules={[{ required: true, message: 'Please select a category' }]}
          >
            <Select
              showSearch
              options={categoryOptions}
              placeholder="Select an existing category"
              optionFilterProp="label"
              notFoundContent="No categories available yet"
            />
          </Form.Item>

          <Form.Item
            name="image"
            label="Image URL"
            rules={[{ required: true, message: 'Please enter an image URL' }]}
          >
            <Input placeholder="https://example.com/product.jpg" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={replyingReview?.ownerReply ? 'Edit reply' : 'Reply to review'}
        open={Boolean(replyingReview)}
        onCancel={closeReplyModal}
        onOk={handleReply}
        okText={replyingReview?.ownerReply ? 'Update reply' : 'Post reply'}
        confirmLoading={isReplying}
        destroyOnHidden
      >
        {replyingReview && (
          <div className="space-y-4">
            <div className="rounded-xl bg-canvas p-3 text-sm text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-ink">
                {replyingReview.user.name}
              </span>{' '}
              wrote: {replyingReview.comment?.trim() || 'Star rating only'}
            </div>
            <Input.TextArea
              rows={4}
              value={replyDraft}
              placeholder="Write a public reply to this customer..."
              onChange={(event) => setReplyDraft(event.target.value)}
            />
          </div>
        )}
      </Modal>
    </div>
  )
}

export default ShopDashboardPage
