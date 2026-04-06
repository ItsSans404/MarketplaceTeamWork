'use client';

import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

const API_URL = 'http://localhost:3001/api';

type UserRole = 'user' | 'seller' | 'admin';

type UserProfile = {
  id: number | string;
  email: string;
  name: string | null;
  role: UserRole;
  avatar?: string | null;
};

type Category = {
  id: number;
  name: string;
};

type Product = {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  images?: string[] | null;
  isActive: boolean;
  rating: number;
  reviewsCount: number;
  categoryId?: number | null;
  category?: Category | null;
  createdAt: string;
};

type ProductsResponse = {
  items?: Product[];
  data?: Product[];
};

type Review = {
  id: number | string;
  rating: number;
  text: string;
  createdAt: string;
  user?: {
    id: number | string;
    email: string;
    name: string | null;
  };
};

type CartItem = {
  id: number | string;
  quantity: number;
  product?: Product;
  unitPrice?: number;
  totalPrice?: number;
};

type OrderItem = {
  id?: number | string;
  quantity: number;
  unitPrice?: number;
  totalPrice?: number;
  product?: Product;
};

type Order = {
  id: number | string;
  status?: string;
  totalAmount?: number;
  createdAt?: string;
  items?: OrderItem[];
};



type TabKey = 'home' | 'products' | 'reviews' | 'cart' | 'orders' | 'admin' | 'profile';

type ProductForm = {
  name: string;
  description: string;
  price: string;
  stock: string;
  categoryId: string;
  images: string;
  isActive: boolean;
};

const emptyForm: ProductForm = {
  name: '',
  description: '',
  price: '',
  stock: '0',
  categoryId: '',
  images: '',
  isActive: true,
};

function authHeaders(token: string | null, isJson = true) {
  return {
    ...(isJson ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function normalizeProducts(data: ProductsResponse | Product[]): Product[] {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.items)) return data.items;
  if (Array.isArray(data.data)) return data.data;
  return [];
}

function productImage(product: Product) {
  return product.images?.[0] || '';
}

function stockBadgeClass(stock: number) {
  if (stock <= 0) return 'out-stock';
  if (stock <= 5) return 'low-stock';
  return 'in-stock';
}

function stockLabel(stock: number) {
  if (stock <= 0) return 'Нет в наличии';
  if (stock <= 5) return 'Мало осталось';
  return 'В наличии';
}

export default function DashboardPage() {
  const router = useRouter();

  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<number | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [reviewsByProduct, setReviewsByProduct] = useState<Record<number, Review[]>>({});
  const [reviewText, setReviewText] = useState<Record<number, string>>({});
  const [reviewRating, setReviewRating] = useState<Record<number, number>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    slug: '',
    description: '',
    parentId: '',
  });
  const [profileForm, setProfileForm] = useState({ name: '', email: '' });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [avatarPreview, setAvatarPreview] = useState('');
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [checkoutForm, setCheckoutForm] = useState({
    city: '',
    street: '',
    zip: '',
    phone: '',
  });
  const [paymentForm, setPaymentForm] = useState({
    cardNumber: '',
    expiryMonth: '',
    expiryYear: '',
    cvv: '',
    cardHolder: '',
  });
  const [cartLoading, setCartLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);





  const isAdminPanelVisible = profile?.role === 'admin' || profile?.role === 'seller';

  const showToast = (text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(null), 2400);
  };

  const fetchProducts = async (searchValue = search) => {
    const params = new URLSearchParams();
    if (searchValue.trim()) params.set('search', searchValue.trim());
    params.set('limit', '50');
    params.set('sortBy', 'createdAt');
    params.set('order', 'DESC');

    const res = await fetch(`${API_URL}/products?${params.toString()}`);
    if (!res.ok) throw new Error('Не удалось загрузить товары');

    const data = await res.json();

    if (Array.isArray(data)) {
      setProducts(data);
      return;
    }

    if (Array.isArray(data.items)) {
      setProducts(data.items);
      return;
    }

    if (Array.isArray(data.data)) {
      setProducts(data.data);
      return;
    }

    setProducts([]);
  };

  const normalizeCart = (data: any): CartItem[] => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.cartItems)) return data.cartItems;
    return [];
  };

  const normalizeOrders = (data: any): Order[] => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.orders)) return data.orders;
    return [];
  };

  const fetchCart = async (jwt = token) => {
    if (!jwt) return;
    setCartLoading(true);
    try {
      const res = await fetch(`${API_URL}/cart`, {
        headers: authHeaders(jwt, false),
      });
      if (!res.ok) throw new Error('Не удалось загрузить корзину');
      const data = await res.json();
      setCartItems(normalizeCart(data));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка корзины');
    } finally {
      setCartLoading(false);
    }
  };

  const fetchOrders = async (jwt = token) => {
    if (!jwt) return;
    setOrdersLoading(true);
    try {
      const res = await fetch(`${API_URL}/orders`, {
        headers: authHeaders(jwt, false),
      });
      if (!res.ok) throw new Error('Не удалось загрузить заказы');
      const data = await res.json();
      setOrders(normalizeOrders(data));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка заказов');
    } finally {
      setOrdersLoading(false);
    }
  };

  const addToCart = async (productId: number) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/cart/`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ productId, quantity: 1 }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          Array.isArray(data?.message)
            ? data.message.join(', ')
            : data?.message || 'Не удалось добавить товар в корзину'
        );
      }

      await fetchCart();
      showToast('Товар добавлен в корзину');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка корзины');
    }
  };

  const updateCartQuantity = async (itemId: string, quantity: number) => {
    if (!token) return;

    if (quantity <= 0) {
      await removeCartItem(itemId);
      return;
    }

    try {
      const res = await fetch(`${API_URL}/cart/${itemId}`, {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify({ quantity }),
      });

      let data: any = {};
      if (typeof res.json === 'function') {
        data = await res.json().catch(() => ({}));
      }

      if (!res.ok) {
        throw new Error(
          Array.isArray(data?.message)
            ? data.message.join(', ')
            : data?.message || 'Не удалось обновить количество'
        );
      }

      await fetchCart();
      showToast('Количество обновлено');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка обновления корзины');
    }
  };

  const removeCartItem = async (itemId: number | string) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/cart/${itemId}`, {
        method: 'DELETE',
        headers: authHeaders(token, false),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Не удалось удалить товар из корзины');
      }

      await fetchCart();
      showToast('Товар удалён из корзины');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка удаления из корзины');
    }
  };

  const deleteOrder = async (orderId: string) => {
    if (!token) return;
    if (!window.confirm('Удалить заказ?')) return;

    try {
      const res = await fetch(`${API_URL}/orders/${orderId}`, {
        method: 'DELETE',
        headers: authHeaders(token, false),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Не удалось удалить заказ');
      }

      await fetchOrders();
      showToast('Заказ удалён');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка удаления заказа');
    }
  };

  const clearCart = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/cart`, {
        method: 'DELETE',
        headers: authHeaders(token, false),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || 'Не удалось очистить корзину');
      }

      await fetchCart();
      showToast('Корзина очищена');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка очистки корзины');
    }
  };

  const checkout = async () => {
    if (!token) return;

    if (!cartItems.length) {
      showToast('Корзина пустая');
      return;
    }

    if (
      !checkoutForm.city.trim() ||
      !checkoutForm.street.trim() ||
      !checkoutForm.zip.trim() ||
      !checkoutForm.phone.trim()
    ) {
      showToast('Заполни все поля доставки');
      return;
    }

    if (
      !paymentForm.cardNumber.trim() ||
      !paymentForm.expiryMonth.trim() ||
      !paymentForm.expiryYear.trim() ||
      !paymentForm.cvv.trim() ||
      !paymentForm.cardHolder.trim()
    ) {
      showToast('Заполни данные карты');
      return;
    }

    setPlacingOrder(true);

    try {
      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({
          shippingAddress: {
            city: checkoutForm.city.trim(),
            street: checkoutForm.street.trim(),
            zip: checkoutForm.zip.trim(),
            phone: checkoutForm.phone.trim(),
          },
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          Array.isArray(data?.message)
            ? data.message.join(', ')
            : data?.message || 'Не удалось оформить заказ'
        );
      }

      setCheckoutForm({
        city: '',
        street: '',
        zip: '',
        phone: '',
      });

      setPaymentForm({
        cardNumber: '',
        expiryMonth: '',
        expiryYear: '',
        cvv: '',
        cardHolder: '',
      });

      await Promise.all([fetchCart(), fetchOrders()]);
      setActiveTab('orders');
      showToast('Заказ успешно оформлен');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка оформления заказа');
    } finally {
      setPlacingOrder(false);
    }
  };


  const fetchCategories = async () => {
    const res = await fetch(`${API_URL}/categories`);
    if (!res.ok) return;
    const data = await res.json();
    setCategories(Array.isArray(data) ? data : []);
  };

  const fetchProfile = async (jwt: string) => {
    const res = await fetch(`${API_URL}/auth/me`, {
      headers: authHeaders(jwt, false),
    });

    if (!res.ok) {
      localStorage.removeItem('access_token');
      router.push('/');
      return;
    }

    const data: UserProfile = await res.json();
    setProfile(data);
    setProfileForm({
      name: data.name || '',
      email: data.email || '',
    });
    setAvatarPreview(data.avatar || '');

    if (data.name) localStorage.setItem('user_name', data.name);
    localStorage.setItem('user_email', data.email);
    localStorage.setItem('user_role', data.role);
  };

  const fetchReviews = async (productId: number) => {
    const res = await fetch(`${API_URL}/products/${productId}/reviews`);
    if (!res.ok) throw new Error('Не удалось загрузить отзывы');
    const data: Review[] = await res.json();
    setReviewsByProduct((prev) => ({ ...prev, [productId]: data }));
  };

  useEffect(() => {
    const jwt = localStorage.getItem('access_token');
    if (!jwt) {
      router.push('/');
      return;
    }

    setToken(jwt);

    Promise.all([fetchProfile(jwt), fetchProducts(''), fetchCategories(), fetchCart(jwt), fetchOrders(jwt),])
      .catch((err) => showToast(err instanceof Error ? err.message : 'Ошибка загрузки'))
      .finally(() => setLoading(false));
  }, [router]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        categoryFilter === 'all' ? true : product.categoryId === categoryFilter;
      return matchesCategory;
    });
  }, [products, categoryFilter]);

  const recommendedProducts = useMemo(() => {
    return [...filteredProducts]
      .sort((a, b) => {
        const scoreA = Number(a.rating) * 10 + (a.reviewsCount || 0);
        const scoreB = Number(b.rating) * 10 + (b.reviewsCount || 0);
        return scoreB - scoreA;
      })
      .slice(0, 4);
  }, [filteredProducts]);

  const latestReviews = useMemo(() => {
    return Object.values(reviewsByProduct)
      .flat()
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, 5);
  }, [reviewsByProduct]);

  const averageRating = useMemo(() => {
    if (!products.length) return '0.0';
    const sum = products.reduce((acc, item) => acc + Number(item.rating || 0), 0);
    return (sum / products.length).toFixed(1);
  }, [products]);

  const cartSummary = useMemo(() => {
    const count = cartItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const total = cartItems.reduce((sum, item) => {
      const rowTotal = Number(item.totalPrice ?? 0);
      if (rowTotal) return sum + rowTotal;
      return sum + Number(item.quantity || 0) * Number(item.product?.price || item.unitPrice || 0);
    }, 0);
    return { count, total };
  }, [cartItems]);

  const activeProductsCount = useMemo(
    () => products.filter((item) => item.isActive).length,
    [products],
  );

  const openReviews = async (productId: number) => {
    setSelectedProductId(productId === selectedProductId ? null : productId);
    if (!reviewsByProduct[productId]) {
      try {
        await fetchReviews(productId);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Не удалось открыть отзывы');
      }
    }
  };

  const submitReview = async (productId: number) => {
    if (!token) return;

    const payload = {
      rating: reviewRating[productId] || 5,
      text: (reviewText[productId] || '').trim(),
    };

    if (!payload.text) {
      showToast('Напиши текст отзыва');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/products/${productId}/reviews`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(', ')
            : data.message || 'Не удалось сохранить отзыв',
        );
      }

      setReviewText((prev) => ({ ...prev, [productId]: '' }));
      setReviewRating((prev) => ({ ...prev, [productId]: 5 }));
      await Promise.all([fetchProducts(), fetchReviews(productId)]);
      showToast('Отзыв сохранён');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка отправки отзыва');
    }
  };

  const submitProduct = async () => {
    if (!token) return;
    if (!form.name.trim() || !form.price.trim()) {
      showToast('Заполни название и цену');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        price: Number(form.price),
        stock: Number(form.stock || 0),
        categoryId: form.categoryId ? Number(form.categoryId) : undefined,
        images: form.images
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        isActive: form.isActive,
      };

      const url = editingId ? `${API_URL}/products/${editingId}` : `${API_URL}/products`;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(', ')
            : data.message || 'Не удалось сохранить товар',
        );
      }

      setForm(emptyForm);
      setEditingId(null);
      await fetchProducts();
      showToast(editingId ? 'Товар обновлён' : 'Товар создан');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка сохранения');
    } finally {
      setSaving(false);
    }
  };

  const submitCategory = async () => {
    if (!token) {
      showToast('Сначала войди в аккаунт');
      return;
    }

    if (profile?.role !== 'admin') {
      showToast('Только админ может создавать категории');
      return;
    }

    if (!categoryForm.name.trim() || !categoryForm.slug.trim()) {
      showToast('Название и slug обязательны');
      return;
    }

    try {
      const payload = {
        name: categoryForm.name.trim(),
        slug: categoryForm.slug.trim(),
        description: categoryForm.description.trim() || undefined,
        parentId: categoryForm.parentId
          ? Number(categoryForm.parentId)
          : undefined,
      };

      const res = await fetch(`${API_URL}/categories`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(', ')
            : data.message || 'Ошибка создания категории',
        );
      }

      setCategoryForm({
        name: '',
        slug: '',
        description: '',
        parentId: '',
      });

      await fetchCategories();
      showToast('Категория создана 🚀');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка');
    }
  };

  const startEdit = (product: Product) => {
    setActiveTab('admin');
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description || '',
      price: String(product.price),
      stock: String(product.stock),
      categoryId: product.categoryId ? String(product.categoryId) : '',
      images: (product.images || []).join(', '),
      isActive: product.isActive,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deleteProduct = async (id: number) => {
    if (!token) return;
    if (!window.confirm('Удалить этот товар?')) return;

    try {
      const res = await fetch(`${API_URL}/products/${id}`, {
        method: 'DELETE',
        headers: authHeaders(token, false),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Не удалось удалить товар');
      }

      if (editingId === id) {
        setEditingId(null);
        setForm(emptyForm);
      }
      await fetchProducts();
      showToast('Товар удалён');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка удаления');
    }
  };

  const handleAvatarLocalPreview = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarPreview(URL.createObjectURL(file));
    showToast('Превью аватара обновлено. Для сохранения нужен backend endpoint /users/me/avatar.');
  };

  const handleProfileSave = () => {
    showToast('Для сохранения профиля нужен backend endpoint PUT /users/me.');
  };

  const handlePasswordChange = () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      showToast('Заполни все поля пароля');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast('Новый пароль и подтверждение не совпадают');
      return;
    }
    showToast('Для смены пароля нужен backend endpoint POST /users/change-password.');
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    sessionStorage.setItem('from_logout', '1');
    router.push('/');
  };

  const renderStars = (rating: number) => {
    const rounded = Math.max(0, Math.min(5, Math.round(Number(rating || 0))));
    return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
  };

  if (loading) {
    return (
      <main className="dashboard-shell">
        <div className="dashboard-loader">Загрузка...</div>
      </main>
    );
  }

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <div>
          <div className="brand-mark">MS</div>
          <h1 className="brand-title">Marketplace Studio</h1>
          <p className="brand-subtitle">Каталог, отзывы и управление товарами</p>
        </div>

        <nav className="dashboard-nav">
          <button className={activeTab === 'home' ? 'active' : ''} onClick={() => setActiveTab('home')}>Главная</button>
          <button className={activeTab === 'products' ? 'active' : ''} onClick={() => setActiveTab('products')}>Товары</button>
          <button className={activeTab === 'cart' ? 'active' : ''} onClick={() => setActiveTab('cart')}>Корзина</button>
          <button className={activeTab === 'orders' ? 'active' : ''} onClick={() => setActiveTab('orders')}>Мои заказы</button>
          <button className={activeTab === 'reviews' ? 'active' : ''} onClick={() => setActiveTab('reviews')}>Отзывы</button>
          {isAdminPanelVisible && (
            <button className={activeTab === 'admin' ? 'active' : ''} onClick={() => setActiveTab('admin')}>Админ панель</button>
          )}
          <button className={activeTab === 'profile' ? 'active' : ''} onClick={() => setActiveTab('profile')}>Профиль</button>
        </nav>

        <button className="logout-btn" onClick={handleLogout}>Выйти</button>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-topbar">
          <div>
            <div className="topbar-title">{profile?.name || 'Пользователь'}</div>
            <div className="topbar-subtitle">{profile?.email} · роль: {profile?.role}</div>
          </div>

          <div className="topbar-actions">
            <input
              className="search-input"
              placeholder="Поиск по товарам..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="secondary-btn" onClick={() => fetchProducts()}>Найти</button>
          </div>
        </header>

        {activeTab === 'home' && (
          <>
            <section className="stats-grid">
              <div className="stat-card"><strong>{products.length}</strong><span>Товаров</span></div>
              <div className="stat-card"><strong>{averageRating}</strong><span>Средний рейтинг</span></div>
              <div className="stat-card"><strong>{products.reduce((sum, p) => sum + (p.reviewsCount || 0), 0)}</strong><span>Всего отзывов</span></div>
            </section>

            <section className="panel-card">
              <div className="section-head"><h2>Рекомендации</h2><span>Топ по рейтингу и отзывам</span></div>
              <div className="products-grid products-grid-compact">
                {recommendedProducts.map((product) => (
                  <article key={product.id} className="product-card clean-card">
                    <div className="product-body">
                      <div className="product-category">{product.category?.name || 'Без категории'}</div>
                      <div className="product-name">{product.name}</div>
                      <div className="product-rating">
                        <span className="rating-val">{renderStars(product.rating)}</span>
                        <span className="review-cnt">{Number(product.rating).toFixed(1)} ({product.reviewsCount})</span>
                      </div>
                      <p className="product-description clamp-two">{product.description || 'Описание пока не добавлено.'}</p>
                      <div className="product-footer">
                        <div className="product-price">{Number(product.price).toLocaleString()} ₸</div>
                        <button className="primary-btn" onClick={() => addToCart(product.id)}>  В корзину</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="panel-card">
              <div className="section-head"><h2>Последние отзывы</h2><span>Свежая активность покупателей</span></div>
              <div className="review-feed">
                {latestReviews.length === 0 ? (
                  <div className="empty-box">Отзывов пока нет. Открой товар и оставь первый отзыв.</div>
                ) : (
                  latestReviews.map((review) => (
                    <div key={review.id} className="review-row">
                      <div>
                        <div className="review-author">{review.user?.name || review.user?.email || 'Покупатель'}</div>
                        <div className="review-date">{new Date(review.createdAt).toLocaleString()}</div>
                      </div>
                      <div className="review-score">{renderStars(review.rating)}</div>
                      <p>{review.text}</p>
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}

        {activeTab === 'products' && (
          <section className="panel-card">
            <div className="section-head"><h2>Каталог товаров</h2><span>Нажми на товар, чтобы посмотреть отзывы</span></div>
            <div className="products-grid">
              {products.map((product) => {
                const reviews = reviewsByProduct[product.id] || [];
                const opened = selectedProductId === product.id;
                return (
                  <article key={product.id} className="product-card clean-card tall-card">
                    <div className="product-body">
                      <div className="product-category">{product.category?.name || 'Без категории'}</div>
                      <div className="product-name">{product.name}</div>
                      <div className="product-rating">
                        <span className="rating-val">{renderStars(product.rating)}</span>
                        <span className="review-cnt">{Number(product.rating).toFixed(1)} ({product.reviewsCount})</span>
                      </div>
                      <p className="product-description">{product.description || 'Описание пока не добавлено.'}</p>
                      <div className="product-meta-line">
                        <span>Остаток: {product.stock}</span>
                        <span>{Number(product.price).toLocaleString()} ₸</span>
                      </div>
                      <div className="card-actions">
                        <button className="secondary-btn" onClick={() => openReviews(product.id)}>{opened ? 'Скрыть отзывы' : 'Отзывы'}</button>
                        <button className="primary-btn" onClick={() => addToCart(product.id)}>
                          В корзину
                        </button>
                        {isAdminPanelVisible && <button className="secondary-btn" onClick={() => startEdit(product)}>Редактировать</button>}
                      </div>

                      {opened && (
                        <div className="reviews-box">
                          <div className="review-list">
                            {reviews.length === 0 ? (
                              <div className="empty-box">У этого товара пока нет отзывов.</div>
                            ) : (
                              reviews.map((review) => (
                                <div key={review.id} className="review-row compact">
                                  <div className="review-topline">
                                    <strong>{review.user?.name || review.user?.email || 'Пользователь'}</strong>
                                    <span>{renderStars(review.rating)}</span>
                                  </div>
                                  <small>{new Date(review.createdAt).toLocaleString()}</small>
                                  <p>{review.text}</p>
                                </div>
                              ))
                            )}
                          </div>

                          <div className="review-form">
                            <select
                              value={reviewRating[product.id] || 5}
                              onChange={(e) => setReviewRating((prev) => ({ ...prev, [product.id]: Number(e.target.value) }))}
                            >
                              {[5, 4, 3, 2, 1].map((value) => (
                                <option key={value} value={value}>{value} звёзд</option>
                              ))}
                            </select>
                            <textarea
                              placeholder="Напиши свой отзыв..."
                              value={reviewText[product.id] || ''}
                              onChange={(e) => setReviewText((prev) => ({ ...prev, [product.id]: e.target.value }))}
                            />
                            <button className="primary-btn" onClick={() => submitReview(product.id)}>Отправить отзыв</button>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {activeTab === 'cart' && (
          <section className="cart-layout">
            <div className="panel-card">
              <div className="section-head">
                <h2>Корзина</h2>
                <span>{cartSummary.count} товаров</span>
              </div>

              {cartLoading ? (
                <div className="empty-box">Загрузка корзины...</div>
              ) : cartItems.length === 0 ? (
                <div className="empty-box">Корзина пустая. Открой каталог и добавь товары.</div>
              ) : (
                <div className="cart-list">
                  {cartItems.map((item) => {
                    const unitPrice = Number(item.product?.price || item.unitPrice || 0);
                    const rowTotal = Number(item.totalPrice || unitPrice * Number(item.quantity || 0));

                    return (
                      <div className="cart-row" key={item.id}>
                        <div className="cart-row-main">
                          {item.product?.images?.[0] ? (
                            <img
                              src={item.product.images[0]}
                              alt={item.product.name}
                              className="cart-image"
                            />
                          ) : (
                            <div className="cart-image image-placeholder">Нет фото</div>
                          )}

                          <div>
                            <div className="cart-product-name">{item.product?.name || 'Товар'}</div>
                            <div className="cart-product-meta">
                              {item.product?.category?.name || 'Без категории'} · {unitPrice.toLocaleString()} ₸
                            </div>
                          </div>
                        </div>

                        <div className="cart-controls">
                          <button
                            className="secondary-btn small"
                            onClick={() => updateCartQuantity(item.id, Number(item.quantity) - 1)}
                          >
                            -
                          </button>
                          <span className="qty-pill">{item.quantity}</span>
                          <button
                            className="secondary-btn small"
                            onClick={() => updateCartQuantity(item.id, Number(item.quantity) + 1)}
                          >
                            +
                          </button>
                        </div>

                        <div className="cart-total">{rowTotal.toLocaleString()} ₸</div>

                        <button className="danger-btn small" onClick={() => removeCartItem(item.id)}>
                          Удалить
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="panel-card cart-summary-card">
              <div className="section-head">
                <h2>Оформление заказа</h2>
                <span>Доставка и подтверждение</span>
              </div>

              <div className="summary-line">
                <span>Товаров</span>
                <strong>{cartSummary.count}</strong>
              </div>

              <div className="summary-line">
                <span>Итого</span>
                <strong>{Number(cartSummary.total).toLocaleString()} ₸</strong>
              </div>

              <div className="checkout-grid">
                <div className="form-field">
                  <label>Город</label>
                  <input
                    type="text"
                    placeholder="Например: Алматы"
                    value={checkoutForm.city}
                    onChange={(e) =>
                      setCheckoutForm((prev) => ({ ...prev, city: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label>Улица / адрес</label>
                  <input
                    type="text"
                    placeholder="Например: ул. Абая, 25, кв. 11"
                    value={checkoutForm.street}
                    onChange={(e) =>
                      setCheckoutForm((prev) => ({ ...prev, street: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label>Почтовый индекс</label>
                  <input
                    type="text"
                    placeholder="Например: 050000"
                    value={checkoutForm.zip}
                    onChange={(e) =>
                      setCheckoutForm((prev) => ({ ...prev, zip: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label>Телефон</label>
                  <input
                    type="text"
                    placeholder="+7 777 123 45 67"
                    value={checkoutForm.phone}
                    onChange={(e) =>
                      setCheckoutForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div className="payment-grid">
                <div className="form-field wide-field">
                  <label>Номер карты</label>
                  <input
                    type="text"
                    placeholder="4444 3333 2222 1111"
                    value={paymentForm.cardNumber}
                    onChange={(e) =>
                      setPaymentForm((prev) => ({ ...prev, cardNumber: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label>Месяц</label>
                  <input
                    type="text"
                    placeholder="08"
                    value={paymentForm.expiryMonth}
                    onChange={(e) =>
                      setPaymentForm((prev) => ({ ...prev, expiryMonth: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label>Год</label>
                  <input
                    type="text"
                    placeholder="28"
                    value={paymentForm.expiryYear}
                    onChange={(e) =>
                      setPaymentForm((prev) => ({ ...prev, expiryYear: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label>CVV</label>
                  <input
                    type="password"
                    placeholder="123"
                    value={paymentForm.cvv}
                    onChange={(e) =>
                      setPaymentForm((prev) => ({ ...prev, cvv: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field wide-field">
                  <label>Имя держателя</label>
                  <input
                    type="text"
                    placeholder="SANS AWS"
                    value={paymentForm.cardHolder}
                    onChange={(e) =>
                      setPaymentForm((prev) => ({ ...prev, cardHolder: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div className="checkout-actions">
                <button
                  className="primary-btn"
                  onClick={checkout}
                  disabled={placingOrder || !cartItems.length}
                >
                  {placingOrder ? 'Оформление...' : 'Оформить заказ'}
                </button>

                <button
                  className="secondary-btn"
                  onClick={clearCart}
                  disabled={!cartItems.length}
                >
                  Очистить корзину
                </button>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'orders' && (
          <section className="panel-card">
            <div className="section-head">
              <h2>Мои заказы</h2>
              <span>История оформленных покупок</span>
            </div>

            {ordersLoading ? (
              <div className="empty-box">Загрузка заказов...</div>
            ) : orders.length === 0 ? (
              <div className="empty-box">Заказов пока нет. Оформи первый заказ через корзину.</div>
            ) : (
              <div className="orders-grid">
                {orders.map((order) => (
                  <article key={order.id} className="order-card">
                    <div className="order-top">
                      <div>
                        <div className="order-id">Заказ #{order.id}</div>
                        <div className="order-date">
                          {order.createdAt ? new Date(order.createdAt).toLocaleString() : 'Дата не указана'}
                        </div>
                      </div>
                      <span className="status-chip active">{order.status || 'new'}</span>
                    </div>

                    <div className="order-total">
                      Итого: <strong>{Number(order.totalAmount || 0).toLocaleString()} ₸</strong>
                    </div>
                    {profile?.role === 'admin' && (
                      <button
                        className="danger-btn small"
                        onClick={() => deleteOrder(String(order.id))}
                      >
                        Удалить заказ
                      </button>
                    )}
                    <div className="order-items">
                      {(order.items || []).length === 0 ? (
                        <div className="empty-box">Нет позиций</div>
                      ) : (
                        order.items?.map((item, idx) => (
                          <div className="order-item" key={item.id || idx}>
                            <span>{item.product?.name || 'Товар'}</span>
                            <span>
                              {item.quantity} × {Number(item.unitPrice || item.product?.price || 0).toLocaleString()} ₸
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
        {activeTab === 'reviews' && (
          <section className="panel-card">
            <div className="section-head"><h2>Все отзывы</h2><span>Последние отзывы по товарам</span></div>
            <div className="review-feed">
              {latestReviews.length === 0 ? (
                <div className="empty-box">Отзывов пока нет.</div>
              ) : (
                latestReviews.map((review) => (
                  <div key={review.id} className="review-row">
                    <div className="review-topline">
                      <strong>{review.user?.name || review.user?.email || 'Пользователь'}</strong>
                      <span>{renderStars(review.rating)}</span>
                    </div>
                    <small>{new Date(review.createdAt).toLocaleString()}</small>
                    <p>{review.text}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {activeTab === 'admin' && isAdminPanelVisible && (
          <section className="admin-layout">
            <div className="panel-card">
              <div className="section-head"><h2>{editingId ? 'Редактировать товар' : 'Создать товар'}</h2><span>Только для продавца и админа</span></div>
              <div className="admin-form-grid">
                <input placeholder="Название" value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} />
                <input placeholder="Цена" type="number" min="0" value={form.price} onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))} />
                <input placeholder="Остаток" type="number" min="0" value={form.stock} onChange={(e) => setForm((prev) => ({ ...prev, stock: e.target.value }))} />
                <select value={form.categoryId} onChange={(e) => setForm((prev) => ({ ...prev, categoryId: e.target.value }))}>
                  <option value="">Без категории</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
                <textarea className="wide-field" placeholder="Описание" value={form.description} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} />
                <input className="wide-field" placeholder="Картинки через запятую: /uploads/a.jpg, /uploads/b.jpg" value={form.images} onChange={(e) => setForm((prev) => ({ ...prev, images: e.target.value }))} />
                <label className="checkbox-line">
                  <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))} />
                  Показывать товар в каталоге
                </label>
                <div className="admin-actions wide-field">
                  <button className="primary-btn" onClick={submitProduct} disabled={saving}>{saving ? 'Сохранение...' : editingId ? 'Сохранить изменения' : 'Создать товар'}</button>
                  <button className="secondary-btn" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Очистить</button>
                </div>
              </div>
            </div>
            <div className="panel-card">
              <div className="section-head">
                <h2>Создание категории</h2>
                <span>Теперь с slug и вложенностью</span>
              </div>

              <div className="admin-form-grid">
                <div className="form-field">
                  <label>Название</label>
                  <input
                    value={categoryForm.name}
                    onChange={(e) =>
                      setCategoryForm({ ...categoryForm, name: e.target.value })
                    }
                  />
                </div>

                <div className="form-field">
                  <label>Slug</label>
                  <input
                    placeholder="elektronika"
                    value={categoryForm.slug}
                    onChange={(e) =>
                      setCategoryForm({ ...categoryForm, slug: e.target.value })
                    }
                  />
                </div>

                <div className="form-field wide-field">
                  <label>Описание</label>
                  <textarea
                    value={categoryForm.description}
                    onChange={(e) =>
                      setCategoryForm({
                        ...categoryForm,
                        description: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="form-field">
                  <label>Родительский ID</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Например: 1"
                    value={categoryForm.parentId}
                    onChange={(e) =>
                      setCategoryForm((prev) => ({ ...prev, parentId: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="table-actions">
                <button className="primary-btn" onClick={submitCategory}>
                  Создать категорию
                </button>
              </div>
            </div>
            <div className="panel-card">
              <div className="section-head"><h2>Управление товарами</h2><span>Быстрое редактирование и удаление</span></div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Название</th>
                      <th>Цена</th>
                      <th>Остаток</th>
                      <th>Рейтинг</th>
                      <th>Статус</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id}>
                        <td>{product.name}</td>
                        <td>{Number(product.price).toLocaleString()} ₸</td>
                        <td>{product.stock}</td>
                        <td>{Number(product.rating).toFixed(1)} / 5</td>
                        <td>{product.isActive ? 'Активен' : 'Скрыт'}</td>
                        <td className="table-actions">
                          <button className="secondary-btn small" onClick={() => startEdit(product)}>Изменить</button>
                          <button className="danger-btn small" onClick={() => deleteProduct(product.id)}>Удалить</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'profile' && (
          <section className="profile-layout">
            <div className="panel-card profile-hero-card">
              <div className="profile-hero-left">
                <div className="profile-avatar-wrap">
                  <div className="profile-avatar">
                    {profile?.name?.[0]?.toUpperCase() ||
                      profile?.email?.[0]?.toUpperCase() ||
                      'U'}
                  </div>
                  <button className="avatar-edit-btn">✎</button>
                </div>

                <div className="profile-hero-info">
                  <h2>{profile?.name || 'Пользователь без имени'}</h2>
                  <p>{profile?.email}</p>
                  <div className="profile-role-badges">
                    <span className="role-chip role-main">{profile?.role}</span>
                    <span className="role-chip">{token ? 'Авторизован' : 'Без токена'}</span>
                  </div>
                </div>
              </div>

              
            </div>

            <div className="profile-sections">
              <div className="panel-card profile-section-card">
                <div className="section-head">
                  <h2>Личные данные</h2>
                  <span>Редактирование основной информации</span>
                </div>

                <div className="profile-form-grid">
                  <div className="form-field">
                    <label>Имя</label>
                    <input
                      type="text"
                      defaultValue={profile?.name || ''}
                      placeholder="Введите имя"
                    />
                  </div>

                  <div className="form-field">
                    <label>Email</label>
                    <input
                      type="email"
                      defaultValue={profile?.email || ''}
                      placeholder="Введите email"
                    />
                  </div>

                  <div className="form-field">
                    <label>Роль</label>
                    <input
                      type="text"
                      value={profile?.role || ''}
                      disabled
                    />
                  </div>

                  <div className="form-field">
                    <label>ID пользователя</label>
                    <input
                      type="text"
                      value={profile?.id || ''}
                      disabled
                    />
                  </div>
                </div>
              </div>


              <div className="panel-card profile-section-card">
                <div className="section-head">
                  <h2>Быстрая статистика</h2>
                  <span>Краткая информация по аккаунту</span>
                </div>

                <div className="profile-stats-grid">
                  <div className="mini-stat-card">
                    <strong>{products.length}</strong>
                    <span>Товаров в каталоге</span>
                  </div>
                  <div className="mini-stat-card">
                    <strong>{products.reduce((sum, p) => sum + (p.reviewsCount || 0), 0)}</strong>
                    <span>Всего отзывов</span>
                  </div>
                  <div className="mini-stat-card">
                    <strong>{averageRating}</strong>
                    <span>Средний рейтинг</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </section>

      {toast && <div className="toast-box">{toast}</div>}
    </main>
  );
}
