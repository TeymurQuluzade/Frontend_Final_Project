import {
  Alert,
  Badge,
  Button,
  Card,
  Drawer,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Table,
  Tabs,
  Tag,
  message,
} from 'antd'
import type { TableColumnsType } from 'antd'
import { motion } from 'framer-motion'
import {
  DollarSign,
  Package,
  Pencil,
  Plus,
  Send,
  ShoppingCart,
  Trash2,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import ChatBubbles from '../components/ChatBubbles'
import KpiCard from '../components/KpiCard'
import {
  useCreateCategoryMutation,
  useCreateProductMutation,
  useDeleteCategoryMutation,
  useDeleteContactMessageMutation,
  useDeleteProductMutation,
  useDeleteUserMutation,
  useGetAllOrdersQuery,
  useGetCategoriesQuery,
  useGetContactMessagesQuery,
  useGetProductsQuery,
  useGetUsersQuery,
  useMarkMessageReadMutation,
  useSendChatReplyMutation,
  useUpdateOrderStatusMutation,
  useUpdateProductMutation,
  useUpdateUserRoleMutation,
} from '../store/api/apiSlice'
import { useAppSelector } from '../store/hooks'
import type {
  Category,
  ContactMessage,
  Order,
  OrderStatus,
  Product,
  User,
  UserRole,
} from '../types'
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

const userRoleOptions: { value: UserRole; label: string }[] = [
  { value: 'user', label: 'User' },
  { value: 'shop', label: 'Shop' },
  { value: 'admin', label: 'Admin' },
]

const userRoleLabels: Record<UserRole, string> = {
  user: 'User',
  shop: 'Shop',
  admin: 'Admin',
}

const userRoleColors: Record<UserRole, string> = {
  user: 'blue',
  shop: 'gold',
  admin: 'purple',
}

const statusColors: Record<OrderStatus, string> = {
  pending: 'gold',
  processing: 'blue',
  shipped: 'cyan',
  delivered: 'green',
  cancelled: 'red',
}

const formatCurrency = (value: number) => `$${value.toFixed(2)}`

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

const AdminDashboardPage = () => {
  const [form] = Form.useForm<ProductFormValues>()
  const currentUser = useAppSelector((state) => state.auth.user)

  const {
    data: products = [],
    isLoading: isProductsLoading,
    isError: isProductsError,
  } = useGetProductsQuery()
  const {
    data: categories = [],
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
  } = useGetCategoriesQuery()
  const {
    data: orders = [],
    isLoading: isOrdersLoading,
    isError: isOrdersError,
  } = useGetAllOrdersQuery()
  const {
    data: users = [],
    isLoading: isUsersLoading,
    isError: isUsersError,
  } = useGetUsersQuery()
  const {
    data: messages = [],
    isLoading: isMessagesLoading,
    isError: isMessagesError,
  } = useGetContactMessagesQuery(undefined, {
    pollingInterval: 10000,
    refetchOnFocus: true,
  })

  const [createProduct, { isLoading: isCreatingProduct }] =
    useCreateProductMutation()
  const [updateProduct, { isLoading: isUpdatingProduct }] =
    useUpdateProductMutation()
  const [deleteProduct] = useDeleteProductMutation()
  const [updateOrderStatus] = useUpdateOrderStatusMutation()
  const [updateUserRole] = useUpdateUserRoleMutation()
  const [deleteUser] = useDeleteUserMutation()
  const [markMessageRead] = useMarkMessageReadMutation()
  const [deleteContactMessage] = useDeleteContactMessageMutation()
  const [sendChatReply, { isLoading: isSendingChat }] =
    useSendChatReplyMutation()
  const [createCategory, { isLoading: isCreatingCategory }] =
    useCreateCategoryMutation()
  const [deleteCategory] = useDeleteCategoryMutation()

  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null)
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null)
  const [markingMessageId, setMarkingMessageId] = useState<number | null>(null)
  const [activeChatId, setActiveChatId] = useState<number | null>(null)
  const [chatDraft, setChatDraft] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')

  const categoryOptions = categories.map((category) => ({
    value: category.name,
    label: category.name,
  }))

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((order) => order.status !== 'cancelled')
        .reduce((total, order) => total + order.totalAmount, 0),
    [orders],
  )

  useEffect(() => {
    if (!isProductModalOpen) {
      return
    }

    if (editingProduct) {
      form.setFieldsValue({
        title: editingProduct.title,
        description: editingProduct.description,
        price: editingProduct.price,
        category: editingProduct.category,
        image: editingProduct.image,
        stock: editingProduct.stock,
      })
    } else {
      form.resetFields()
    }
  }, [editingProduct, form, isProductModalOpen])

  const openCreateProductModal = () => {
    setEditingProduct(null)
    setIsProductModalOpen(true)
  }

  const openEditProductModal = (product: Product) => {
    setEditingProduct(product)
    setIsProductModalOpen(true)
  }

  const closeProductModal = () => {
    setIsProductModalOpen(false)
    setEditingProduct(null)
  }

  const handleProductSubmit = async (values: ProductFormValues) => {
    try {
      if (editingProduct) {
        await updateProduct({ id: editingProduct.id, data: values }).unwrap()
        message.success('Product updated successfully')
      } else {
        await createProduct(values).unwrap()
        message.success('Product created successfully')
      }

      setIsProductModalOpen(false)
      setEditingProduct(null)
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not save the product'))
    }
  }

  const handleDeleteProduct = async (id: number) => {
    try {
      await deleteProduct(id).unwrap()
      message.success('Product deleted successfully')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not delete the product'))
    }
  }

  const handleCreateCategory = async () => {
    const name = newCategoryName.trim()

    if (!name) {
      message.warning('Please enter a category name')
      return
    }

    try {
      await createCategory({ name }).unwrap()
      message.success('Category created successfully')
      setNewCategoryName('')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not create the category'))
    }
  }

  const handleDeleteCategory = async (id: number) => {
    try {
      await deleteCategory(id).unwrap()
      message.success('Category deleted successfully')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not delete the category'))
    }
  }

  const handleOrderStatusChange = async (id: number, status: OrderStatus) => {
    setUpdatingOrderId(id)

    try {
      await updateOrderStatus({ id, status }).unwrap()
      message.success('Order status updated')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not update the order status'))
    } finally {
      setUpdatingOrderId(null)
    }
  }

  const handleUserRoleChange = async (id: number, role: UserRole) => {
    setUpdatingUserId(id)

    try {
      await updateUserRole({ id, role }).unwrap()
      message.success('User role updated')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not update the user role'))
    } finally {
      setUpdatingUserId(null)
    }
  }

  const handleDeleteUser = async (id: number) => {
    try {
      await deleteUser(id).unwrap()
      message.success('User deleted successfully')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not delete the user'))
    }
  }

  const handleMarkMessageRead = async (id: number) => {
    setMarkingMessageId(id)

    try {
      await markMessageRead(id).unwrap()
      message.success('Message marked as read')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not update the message'))
    } finally {
      setMarkingMessageId(null)
    }
  }

  const handleDeleteMessage = async (id: number) => {
    try {
      await deleteContactMessage(id).unwrap()
      message.success('Chat deleted successfully')

      if (activeChatId === id) {
        setActiveChatId(null)
        setChatDraft('')
      }
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not delete the chat'))
    }
  }

  const openChat = (contactMessage: ContactMessage) => {
    setActiveChatId(contactMessage.id)
    setChatDraft('')

    if (!contactMessage.isRead) {
      markMessageRead(contactMessage.id).catch(() => {})
    }
  }

  const closeChat = () => {
    setActiveChatId(null)
    setChatDraft('')
  }

  const handleSendChat = async () => {
    if (!activeChatId) {
      return
    }

    const text = chatDraft.trim()

    if (!text) {
      message.warning('Please type a reply first')
      return
    }

    try {
      await sendChatReply({ id: activeChatId, text }).unwrap()
      setChatDraft('')
      message.success('Reply sent!')
    } catch (error) {
      message.error(getErrorMessage(error, 'Could not send the reply'))
    }
  }

  const productColumns: TableColumnsType<Product> = [
    {
      title: 'Product',
      dataIndex: 'title',
      key: 'title',
      render: (_, product) => (
        <div className="flex items-center gap-3">
          <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface">
            <img
              src={product.image}
              alt={product.title}
              className="h-full w-full object-cover"
            />
          </span>
          <span className="font-medium text-ink">{product.title}</span>
        </div>
      ),
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      render: (category: string) => (
        <Tag color="geekblue" className="m-0">
          {category}
        </Tag>
      ),
    },
    {
      title: 'Price',
      dataIndex: 'price',
      key: 'price',
      render: (price: number) => formatCurrency(price),
    },
    {
      title: 'Stock',
      dataIndex: 'stock',
      key: 'stock',
      render: (stock: number) => (
        <span className={stock === 0 ? 'font-medium text-red-500' : ''}>
          {stock}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 190,
      render: (_, product) => (
        <div className="flex items-center gap-1">
          <Button
            type="link"
            icon={<Pencil size={15} />}
            onClick={() => openEditProductModal(product)}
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
      title: 'Order ID',
      dataIndex: 'id',
      key: 'id',
      width: 100,
      render: (id: number) => (
        <span className="font-semibold text-ink">#{id}</span>
      ),
    },
    {
      title: 'Customer',
      key: 'customer',
      render: (_, order) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">
            {order.user?.name ?? 'Unknown customer'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{order.user?.email ?? '—'}</p>
        </div>
      ),
    },
    {
      title: 'Items',
      key: 'items',
      render: (_, order) => {
        const summary = order.items
          .map((item) => `${item.quantity}× ${item.title}`)
          .join(', ')

        return (
          <span className="block max-w-65 truncate" title={summary}>
            {summary || '—'}
          </span>
        )
      },
    },
    {
      title: 'Total',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (totalAmount: number) => (
        <span className="font-semibold text-ink">
          {formatCurrency(totalAmount)}
        </span>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (createdAt: string) => formatDate(createdAt),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: OrderStatus) => (
        <Tag color={statusColors[status]} className="m-0 capitalize">
          {status}
        </Tag>
      ),
    },
    {
      title: 'Update status',
      key: 'updateStatus',
      width: 170,
      render: (_, order) => (
        <Select<OrderStatus>
          value={order.status}
          options={orderStatusOptions}
          onChange={(status) => handleOrderStatusChange(order.id, status)}
          disabled={updatingOrderId === order.id}
          loading={updatingOrderId === order.id}
          className="w-36"
        />
      ),
    },
  ]

  const userColumns: TableColumnsType<User> = [
    {
      title: 'User ID',
      dataIndex: 'id',
      key: 'id',
      width: 90,
      render: (id: number) => (
        <span className="font-semibold text-ink">#{id}</span>
      ),
    },
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (name: string) => (
        <span className="font-medium text-ink">{name}</span>
      ),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      render: (role: UserRole) => (
        <Tag color={userRoleColors[role] ?? 'default'} className="m-0">
          {userRoleLabels[role] ?? role}
        </Tag>
      ),
    },
    {
      title: 'Change role',
      key: 'changeRole',
      width: 160,
      render: (_, user) => {
        const isSelf = currentUser?.id === user.id

        return (
          <Select<UserRole>
            value={user.role}
            options={userRoleOptions}
            onChange={(role) => handleUserRoleChange(user.id, role)}
            disabled={isSelf || updatingUserId === user.id}
            loading={updatingUserId === user.id}
            className="w-32"
          />
        )
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 130,
      render: (_, user) => {
        const isSelf = currentUser?.id === user.id

        return (
          <Popconfirm
            title="Delete this user?"
            description="This action cannot be undone."
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDeleteUser(user.id)}
            disabled={isSelf}
          >
            <Button
              type="link"
              danger
              icon={<Trash2 size={15} />}
              disabled={isSelf}
            >
              Delete
            </Button>
          </Popconfirm>
        )
      },
    },
  ]

  const categoryColumns: TableColumnsType<Category> = [
    {
      title: 'Category',
      dataIndex: 'name',
      key: 'name',
      render: (name: string) => (
        <span className="font-medium text-ink">{name}</span>
      ),
    },
    {
      title: 'Products',
      key: 'products',
      width: 120,
      render: (_, category) => {
        const productCount = products.filter(
          (product) =>
            product.category.toLowerCase() === category.name.toLowerCase(),
        ).length

        return (
          <Tag color="geekblue" className="m-0">
            {productCount}
          </Tag>
        )
      },
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (createdAt?: string) =>
        createdAt ? formatDate(createdAt) : '—',
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 130,
      render: (_, category) => (
        <Popconfirm
          title="Delete this category?"
          description="Products keep their label, but it will no longer be selectable."
          okText="Delete"
          okButtonProps={{ danger: true }}
          onConfirm={() => handleDeleteCategory(category.id)}
        >
          <Button type="link" danger icon={<Trash2 size={15} />}>
            Delete
          </Button>
        </Popconfirm>
      ),
    },
  ]

  const messageColumns: TableColumnsType<ContactMessage> = [
    {
      title: 'From',
      key: 'from',
      render: (_, contactMessage) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{contactMessage.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{contactMessage.email}</p>
        </div>
      ),
    },
    {
      title: 'Subject',
      dataIndex: 'subject',
      key: 'subject',
      render: (subject: string) => (
        <span className="font-medium text-ink">{subject}</span>
      ),
    },
    {
      title: 'Message',
      dataIndex: 'message',
      key: 'message',
      render: (_, contactMessage) => (
        <div className="max-w-[320px] space-y-1">
          <p className="truncate" title={contactMessage.message}>
            {contactMessage.message}
          </p>
          {contactMessage.adminReply && (
            <p className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1 text-xs text-emerald-700 dark:text-emerald-400">
              <span className="font-semibold">Admin reply:</span>{' '}
              <span className="line-clamp-2">{contactMessage.adminReply}</span>
            </p>
          )}
          {(contactMessage.replies?.length ?? 0) > 0 && (
            <p className="text-xs font-medium text-orange-600 dark:text-orange-400">
              {contactMessage.replies?.length} message
              {contactMessage.replies?.length === 1 ? '' : 's'} in chat
            </p>
          )}
        </div>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (createdAt: string) => formatDate(createdAt),
    },
    {
      title: 'Status',
      dataIndex: 'isRead',
      key: 'isRead',
      render: (isRead: boolean) => (
        <Tag color={isRead ? 'green' : 'gold'} className="m-0">
          {isRead ? 'Read' : 'New'}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 320,
      render: (_, contactMessage) => (
        <div className="flex items-center gap-1">
          <Button type="link" onClick={() => openChat(contactMessage)}>
            Open Chat
          </Button>
          <Button
            type="link"
            disabled={contactMessage.isRead}
            loading={markingMessageId === contactMessage.id}
            onClick={() => handleMarkMessageRead(contactMessage.id)}
          >
            Mark Read
          </Button>
          <Popconfirm
            title="Delete this entire chat?"
            description="All messages in this conversation will be removed."
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDeleteMessage(contactMessage.id)}
          >
            <Button type="link" danger icon={<Trash2 size={15} />}>
              Delete
            </Button>
          </Popconfirm>
        </div>
      ),
    },
  ]

  const activeChat =
    messages.find((contactMessage) => contactMessage.id === activeChatId) ??
    null

  const unreadMessageCount = messages.filter(
    (contactMessage) => !contactMessage.isRead,
  ).length

  const isSavingProduct = isCreatingProduct || isUpdatingProduct

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          Admin dashboard
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Manage your store, orders, users, and support messages from one place.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total revenue"
          value={totalRevenue}
          prefix="$"
          decimalPlaces={2}
          icon={DollarSign}
          iconClassName="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400"
        />
        <KpiCard
          label="Total orders"
          value={orders.length}
          icon={ShoppingCart}
          iconClassName="bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400"
          delay={0.07}
        />
        <KpiCard
          label="Total products"
          value={products.length}
          icon={Package}
          iconClassName="bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
          delay={0.14}
        />
        <KpiCard
          label="Total users"
          value={users.length}
          icon={Users}
          iconClassName="bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400"
          delay={0.21}
        />
      </div>

      <Tabs
        defaultActiveKey="products"
        items={[
          {
            key: 'products',
            label: 'Products',
            children: (
              <Card variant="outlined" className="shadow-sm">
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-ink">
                      Products
                    </h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Create, edit, and remove products from the catalog.
                    </p>
                  </div>
                  <Button
                    type="primary"
                    icon={<Plus size={16} />}
                    onClick={openCreateProductModal}
                  >
                    Add Product
                  </Button>
                </div>

                {isProductsError && (
                  <Alert
                    type="error"
                    showIcon
                    message="Could not load products"
                    description="Please refresh the page and try again."
                    className="mb-4"
                  />
                )}

                <Table<Product>
                  rowKey="id"
                  columns={productColumns}
                  dataSource={products}
                  loading={isProductsLoading}
                  pagination={{ pageSize: 8, showSizeChanger: false }}
                  scroll={{ x: 720 }}
                />
              </Card>
            ),
          },
          {
            key: 'orders',
            label: 'Orders',
            children: (
              <Card variant="outlined" className="shadow-sm">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold text-ink">
                    Orders
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Review every order and update its delivery status.
                  </p>
                </div>

                {isOrdersError && (
                  <Alert
                    type="error"
                    showIcon
                    message="Could not load orders"
                    description="Please refresh the page and try again."
                    className="mb-4"
                  />
                )}

                <Table<Order>
                  rowKey="id"
                  columns={orderColumns}
                  dataSource={orders}
                  loading={isOrdersLoading}
                  pagination={{ pageSize: 8, showSizeChanger: false }}
                  scroll={{ x: 1040 }}
                />
              </Card>
            ),
          },
          {
            key: 'users',
            label: 'Users',
            children: (
              <Card variant="outlined" className="shadow-sm">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold text-ink">
                    Users
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Manage user accounts and promote admins.
                  </p>
                </div>

                {isUsersError && (
                  <Alert
                    type="error"
                    showIcon
                    message="Could not load users"
                    description="Please refresh the page and try again."
                    className="mb-4"
                  />
                )}

                <Table<User>
                  rowKey="id"
                  columns={userColumns}
                  dataSource={users}
                  loading={isUsersLoading}
                  pagination={{ pageSize: 8, showSizeChanger: false }}
                  scroll={{ x: 860 }}
                />
              </Card>
            ),
          },
          {
            key: 'categories',
            label: 'Categories',
            children: (
              <Card variant="outlined" className="shadow-sm">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold text-ink">
                    Categories
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Create and remove the categories used by products across the
                    storefront.
                  </p>
                </div>

                <div className="mb-4 flex flex-col gap-2 sm:flex-row">
                  <Input
                    value={newCategoryName}
                    onChange={(event) => setNewCategoryName(event.target.value)}
                    onPressEnter={handleCreateCategory}
                    placeholder="New category name"
                    className="sm:max-w-xs"
                  />
                  <Button
                    type="primary"
                    icon={<Plus size={16} />}
                    loading={isCreatingCategory}
                    onClick={handleCreateCategory}
                  >
                    Add New Category
                  </Button>
                </div>

                {isCategoriesError && (
                  <Alert
                    type="error"
                    showIcon
                    message="Could not load categories"
                    description="Please refresh the page and try again."
                    className="mb-4"
                  />
                )}

                <Table<Category>
                  rowKey="id"
                  columns={categoryColumns}
                  dataSource={categories}
                  loading={isCategoriesLoading}
                  pagination={{ pageSize: 8, showSizeChanger: false }}
                  scroll={{ x: 620 }}
                />
              </Card>
            ),
          },
          {
            key: 'messages',
            label: (
              <span className="inline-flex items-center gap-2">
                Messages
                <Badge count={unreadMessageCount} size="small" />
              </span>
            ),
            children: (
              <Card variant="outlined" className="shadow-sm">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold text-ink">
                    Live Support Chats
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Open a chat to reply in real time. Unread badges clear when
                    you open a conversation.
                  </p>
                </div>

                {isMessagesError && (
                  <Alert
                    type="error"
                    showIcon
                    message="Could not load messages"
                    description="Please refresh the page and try again."
                    className="mb-4"
                  />
                )}

                <Table<ContactMessage>
                  rowKey="id"
                  columns={messageColumns}
                  dataSource={messages}
                  loading={isMessagesLoading}
                  pagination={{ pageSize: 8, showSizeChanger: false }}
                  scroll={{ x: 1020 }}
                />
              </Card>
            ),
          },
        ]}
      />

      <Modal
        title={editingProduct ? 'Edit product' : 'Add product'}
        open={isProductModalOpen}
        onCancel={closeProductModal}
        onOk={() => form.submit()}
        okText={editingProduct ? 'Save changes' : 'Create product'}
        confirmLoading={isSavingProduct}
        width={640}
        destroyOnHidden
      >
        <Form<ProductFormValues>
          form={form}
          layout="vertical"
          onFinish={handleProductSubmit}
          className="mt-4"
        >
          <Form.Item
            name="title"
            label="Title"
            rules={[{ required: true, message: 'Please enter a product title' }]}
          >
            <Input placeholder="e.g. Wireless Headphones" />
          </Form.Item>

          <Form.Item
            name="description"
            label="Description"
            rules={[
              { required: true, message: 'Please enter a product description' },
            ]}
          >
            <Input.TextArea
              rows={3}
              placeholder="Describe the product features and details"
            />
          </Form.Item>

          <div className="grid gap-4 sm:grid-cols-2">
            <Form.Item
              name="price"
              label="Price"
              rules={[
                { required: true, message: 'Please enter a price' },
                {
                  type: 'number',
                  min: 0,
                  message: 'Price must be greater than or equal to 0',
                },
              ]}
            >
              <InputNumber
                min={0}
                step={0.01}
                precision={2}
                prefix="$"
                className="w-full"
                placeholder="0.00"
              />
            </Form.Item>

            <Form.Item
              name="stock"
              label="Stock"
              rules={[
                { required: true, message: 'Please enter the stock quantity' },
                {
                  type: 'number',
                  min: 0,
                  message: 'Stock must be greater than or equal to 0',
                },
              ]}
            >
              <InputNumber
                min={0}
                precision={0}
                className="w-full"
                placeholder="0"
              />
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
              placeholder="Select a category"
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

      <Drawer
        title="Live Support Chat"
        open={Boolean(activeChat)}
        onClose={closeChat}
        size={560}
        destroyOnHidden
      >
        {activeChat && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="flex h-full flex-col gap-4"
          >
            <div className="rounded-xl border border-line bg-canvas p-3">
              <p className="text-sm font-semibold text-ink">
                {activeChat.subject}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {activeChat.name} · {activeChat.email}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Tag
                  color={activeChat.isRead ? 'green' : 'gold'}
                  className="m-0"
                >
                  {activeChat.isRead ? 'Read' : 'New user reply'}
                </Tag>
                <Tag className="m-0">
                  {activeChat.replies?.length ?? 0} messages
                </Tag>
              </div>
            </div>

            <div
              className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-line bg-canvas p-3 sm:p-4"
              style={{ maxHeight: '52vh' }}
            >
              <ChatBubbles contactMessage={activeChat} />
            </div>

            <div className="space-y-3.5 border-t border-line pt-4">
              <Input.TextArea
                autoSize={{ minRows: 2, maxRows: 5 }}
                value={chatDraft}
                placeholder="Write your reply to the customer..."
                onChange={(event) => setChatDraft(event.target.value)}
              />

              <div className="mt-3.5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Popconfirm
                  title="Delete entire chat?"
                  description="All messages in this conversation will be permanently removed."
                  okText="Delete chat"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => handleDeleteMessage(activeChat.id)}
                >
                  <Button
                    danger
                    icon={<Trash2 size={16} />}
                    className="min-h-11 w-full sm:w-auto"
                  >
                    Delete Entire Chat
                  </Button>
                </Popconfirm>

                <Button
                  type="primary"
                  icon={<Send size={16} />}
                  loading={isSendingChat}
                  onClick={handleSendChat}
                  className="min-h-11 w-full sm:w-auto"
                >
                  Send
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </Drawer>
    </div>
  )
}

export default AdminDashboardPage
