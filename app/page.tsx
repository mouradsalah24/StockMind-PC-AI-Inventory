import { db } from '@/lib/db';
import { products, inventoryTracking } from '@/lib/db/schema';
import { desc, sql } from 'drizzle-orm';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, TrendingUp, DollarSign, AlertTriangle, Bot, ExternalLink } from 'lucide-react';
import Link from 'next/link';

// هذه الدالة تجلب البيانات الحقيقية من قاعدة البيانات
async function getDashboardData() {
  const topProducts = await db.select().from(products).orderBy(products.aiRank).limit(10);
  
  const totalValue = await db.select({
    value: sql<number>`SUM(${products.stockQuantity} * ${products.costPrice})`
  }).from(products);

  const recentActivity = await db.select({
    productName: products.nameAr,
    action: inventoryTracking.actionType,
    qty: inventoryTracking.quantityChange,
    time: inventoryTracking.createdAt
  })
  .from(inventoryTracking)
  .innerJoin(products, sql`${products.id} = ${inventoryTracking.productId}`)
  .orderBy(desc(inventoryTracking.createdAt))
  .limit(5);

  return { topProducts, totalValue: totalValue[0]?.value || 0, recentActivity };
}

export default async function DashboardPage() {
  const data = await getDashboardData();

  return (
    <main className="p-8 bg-gray-50 min-h-screen" dir="rtl">
      {/* الهيدر */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">
          <Bot className="inline ml-2 text-blue-600" size={32} />
          StockMind PC | إدارة المخزون بالذكاء الاصطناعي
        </h1>
        <div className="bg-white p-3 rounded-lg shadow">
          <span className="text-sm text-gray-500">آخر تحديث للسوق:</span>
          <span className="font-bold mr-2">منذ 15 دقيقة</span>
        </div>
      </div>

      {/* بطاقات الإحصائيات */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي قيمة المخزون</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${data.totalValue.toLocaleString()}</div>
          </CardContent>
        </Card>
        {/* أضف باقي الكروت هنا... */}
      </div>

      {/* قائمة أعلى 10 منتجات (مع روابط الأفلييت) */}
      <h2 className="text-xl font-bold mb-4">🔥 أكثر 10 منتجات طلباً في السوق (توصيات AI)</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        {data.topProducts.map((p) => (
          <Card key={p.id} className="overflow-hidden border-t-4 border-t-blue-500">
            <CardHeader className="p-4">
              <CardTitle className="text-md">{p.nameAr}</CardTitle>
              <p className="text-xs text-gray-500">{p.sku}</p>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="flex justify-between items-center mb-2">
                <span className="text-lg font-bold">${p.sellingPrice}</span>
                <span className="text-sm bg-green-100 text-green-800 px-2 py-1 rounded">الطلب: مرتفع</span>
              </div>
              {p.bestAffiliateUrl ? (
                <a 
                  href={p.bestAffiliateUrl} 
                  target="_blank" 
                  className="w-full bg-blue-600 text-white p-2 rounded flex items-center justify-center gap-2 text-sm hover:bg-blue-700"
                >
                  <ExternalLink size={14} /> شراء بأفضل سعر ({p.bestAffiliatePlatform})
                </a>
              ) : (
                <div className="text-center text-gray-400 text-sm p-2 border border-dashed rounded">جاري جلب رابط الشراء...</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* جدول مسار التتبع */}
      <h2 className="text-xl font-bold mb-4">📋 مسار تتبع المخزون (آخر الحركات)</h2>
      <Card>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3 text-right">المنتج</th>
                <th className="p-3 text-right">الحدث</th>
                <th className="p-3 text-right">الكمية</th>
                <th className="p-3 text-right">التوقيت</th>
              </tr>
            </thead>
            <tbody>
              {data.recentActivity.map((act, i) => (
                <tr key={i} className="border-t">
                  <td className="p-3">{act.productName}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      act.action === 'ADD' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {act.action === 'ADD' ? '➕ إضافة' : '➖ خصم'}
                    </span>
                  </td>
                  <td className="p-3">{act.qty}</td>
                  <td className="p-3 text-gray-500">{act.time?.toLocaleString('ar-SA')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </main>
  );
}
