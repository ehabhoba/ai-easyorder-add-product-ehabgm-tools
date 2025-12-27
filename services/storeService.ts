
import { Product, Category } from "../types";

export interface StoreConfig {
  apiKey: string;
  baseUrl: string;
}

/**
 * محرك طلبات API المطور مع معالجة أخطاء ذكية وتفصيلية
 */
async function easyApiRequest(endpoint: string, method: string, config: StoreConfig, body?: any) {
  const { apiKey, baseUrl } = config;
  
  const cleanBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const fullUrl = `${cleanBaseUrl}${cleanEndpoint}`;

  const options: RequestInit = {
    method,
    headers: {
      'Api-Key': apiKey,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  };

  try {
    const response = await fetch(fullUrl, options);
    const data = await response.json().catch(() => ({}));
    
    if (!response.ok) {
      let errorMessage = "حدث خطأ غير متوقع في الاتصال بالمتجر.";

      switch (response.status) {
        case 401:
          errorMessage = "مفتاح الـ API غير صالح. يرجى مراجعته في الإعدادات.";
          break;
        case 403:
          errorMessage = "عذراً، لا تمتلك الصلاحيات الكافية لهذا الإجراء (تأكد من باقة اشتراكك).";
          break;
        case 404:
          errorMessage = "المورد المطلوب غير موجود (404).";
          break;
        case 422:
          // تحليل أخطاء التحقق من البيانات بشكل عميق
          const serverMsg = (data.message || "").toLowerCase();
          const errors = data.errors || {};
          
          if (serverMsg.includes("sku") || JSON.stringify(errors).includes("sku")) {
            errorMessage = "كود المنتج (SKU) مستخدم بالفعل لمنتج آخر. يرجى تغييره.";
          } else if (serverMsg.includes("slug") || JSON.stringify(errors).includes("slug")) {
            errorMessage = "اسم المنتج (الرابط) مستخدم مسبقاً. يرجى تعديل الاسم.";
          } else if (serverMsg.includes("thumb") || serverMsg.includes("image") || JSON.stringify(errors).includes("image")) {
            errorMessage = "رابط الصورة غير صالح أو غير مدعوم. يرجى التأكد من أن الرابط مباشر وينتهي بصيغة (jpg/png).";
          } else if (serverMsg.includes("price") || JSON.stringify(errors).includes("price")) {
            errorMessage = "قيمة السعر غير منطقية أو خارج النطاق المسموح به.";
          } else {
            const detail = Object.values(errors).flat().join(' | ');
            errorMessage = `خطأ في البيانات: ${data.message}${detail ? ' - ' + detail : ''}`;
          }
          break;
        case 429:
          errorMessage = "لقد قمت بإرسال طلبات كثيرة جداً في وقت قصير. انتظر دقيقة ثم حاول مجدداً.";
          break;
        case 500:
          errorMessage = "خطأ تقني في خوادم المنصة (Internal Server Error). جاري العمل على إصلاحه.";
          break;
        default:
          errorMessage = data.message || `خطأ في الاتصال (كود: ${response.status})`;
      }
      throw new Error(errorMessage);
    }
    return data;
  } catch (error: any) {
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error("فشل الاتصال بالإنترنت. يرجى التأكد من اتصالك ومحاولة المحاولة.");
    }
    throw error;
  }
}

export const syncToEasyOrder = async (product: Partial<Product>, config: StoreConfig) => {
  const payload = {
    name: product.name,
    price: Number(product.price),
    sale_price: Number(product.sale_price || 0),
    description: product.description,
    slug: (product as any).slug || product.name?.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-'),
    sku: String(product.sku || (product as any).id || Date.now()),
    thumb: (product as any).image_link || (product as any).thumb,
    images: (product as any).image_link ? [(product as any).image_link] : (product.thumb ? [product.thumb] : []),
    quantity: Number((product as any).availability?.includes('in stock') ? 100 : ((product as any).quantity || 10)),
    track_stock: true,
    buy_now_text: "اطلب الآن"
  };
  return easyApiRequest('/products', 'POST', config, payload);
};

export const updateStoreProduct = async (id: string, product: Partial<Product>, config: StoreConfig) => {
  return easyApiRequest(`/products/${id}`, 'PATCH', config, product);
};

export const deleteStoreProduct = async (id: string, config: StoreConfig) => {
  return easyApiRequest(`/products/${id}`, 'DELETE', config);
};

export const fetchStoreProducts = async (config: StoreConfig) => {
  const res = await easyApiRequest('/products?limit=100', 'GET', config);
  return res.data || res;
};

export const fetchStoreOrders = async (config: StoreConfig) => {
  const res = await easyApiRequest('/orders?limit=50&sort=created_at,DESC', 'GET', config);
  return res.data || res;
};

export const updateOrderStatus = async (orderId: string, status: string, config: StoreConfig) => {
  return easyApiRequest(`/orders/${orderId}/status`, 'PATCH', config, { status });
};

export const fetchStoreCategories = async (config: StoreConfig): Promise<Category[]> => {
  const res = await easyApiRequest('/categories', 'GET', config);
  return res.data || res;
};

export const createStoreCategory = async (name: string, config: StoreConfig) => {
  return easyApiRequest('/categories', 'POST', config, { name });
};

export const deleteStoreCategory = async (id: string, config: StoreConfig) => {
  return easyApiRequest(`/categories/${id}`, 'DELETE', config);
};

// Fix: Adding missing updateStoreCategory to resolve compilation error in App.tsx
export const updateStoreCategory = async (id: string, name: string, config: StoreConfig) => {
  return easyApiRequest(`/categories/${id}`, 'PATCH', config, { name });
};

export const updateStoreShipping = async (cities: string, config: StoreConfig) => {
  return easyApiRequest('/shipping', 'PATCH', config, { is_active: true, cities: cities });
};

export const pingStore = async (config: StoreConfig): Promise<boolean> => {
  try {
    await easyApiRequest('/products?limit=1', 'GET', config);
    return true;
  } catch {
    return false;
  }
};
