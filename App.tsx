
import React, { useState, useEffect, useMemo, memo, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { 
  Trash2, Zap, Box, FileUp, Database, 
  Cpu, Copy, Check, Sparkles, FileSpreadsheet, 
  Search, FileJson, CheckSquare, Square, 
  ChevronDown, Settings2, BarChart3, Tag, 
  Globe, TrendingUp, Edit3, X, CloudUpload, 
  CheckCircle, ShieldCheck, Activity, Layers,
  LayoutGrid, ListFilter, RefreshCw
} from 'lucide-react';
import { processMegaDataWithAI } from './services/geminiService';
import { pingStore, syncToEasyOrder, StoreConfig } from './services/storeService';
import { Product } from './types';

const DEFAULT_API_KEY = "0fa09913-60c4-4aea-807e-e1f9aa2a39e7";
const DEFAULT_BASE_URL = "https://api.easy-orders.net/api/v1/external-app";
const BATCH_SIZE = 50;

// محرر المنتج المتقدم (Advanced Product Editor Modal)
const ProductEditor = ({ item, onClose, onSave }: any) => {
  const [edited, setEdited] = useState({ ...item });
  const [copied, setCopied] = useState(false);

  const handleCopy = (txt: string) => {
    navigator.clipboard.writeText(txt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-md z-[2000] flex items-center justify-center p-6">
      <div className="bg-white rounded-[2.5rem] w-full max-w-6xl shadow-3xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="bg-slate-900 p-8 flex justify-between items-center text-white">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg"><Edit3 size={24}/></div>
            <div>
              <h3 className="text-xl font-bold">تعديل المنتج الاحترافي</h3>
              <p className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">ID: {edited.id.slice(0, 8)}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-white/10 rounded-full transition-all"><X /></button>
        </div>
        
        <div className="p-10 grid grid-cols-1 lg:grid-cols-2 gap-10 max-h-[70vh] overflow-y-auto bg-slate-50 custom-scrollbar">
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 mr-2 uppercase">اسم المنتج</label>
                <input value={edited.name} onChange={e => setEdited({...edited, name: e.target.value})} className="w-full px-6 py-4 bg-white border border-slate-200 rounded-2xl font-bold focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 mr-2 uppercase">السعر (EGP)</label>
                  <input type="number" value={edited.price} onChange={e => setEdited({...edited, price: Number(e.target.value)})} className="w-full px-6 py-4 bg-white border border-slate-200 rounded-2xl font-black text-indigo-600 outline-none" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 mr-2 uppercase">كود التخزين SKU</label>
                  <input value={edited.sku} onChange={e => setEdited({...edited, sku: e.target.value})} className="w-full px-6 py-4 bg-white border border-slate-200 rounded-2xl font-mono text-xs outline-none" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 mr-2 uppercase">وصف محركات البحث (Meta)</label>
                <textarea value={edited.meta_description} onChange={e => setEdited({...edited, meta_description: e.target.value})} className="w-full h-28 px-6 py-4 bg-white border border-slate-200 rounded-2xl text-sm leading-relaxed outline-none resize-none" />
              </div>
            </div>
          </div>
          <div className="space-y-2 flex flex-col h-full">
            <label className="text-xs font-bold text-slate-500 mr-2 uppercase">وصف HTML (محرر ذكي)</label>
            <textarea value={edited.description} onChange={e => setEdited({...edited, description: e.target.value})} className="w-full flex-1 min-h-[300px] p-6 bg-slate-900 text-emerald-400 rounded-2xl font-mono text-xs leading-relaxed outline-none shadow-inner" />
            <button onClick={() => handleCopy(edited.description)} className="mt-4 flex items-center justify-center gap-2 py-4 bg-slate-200 text-slate-700 rounded-xl font-bold text-xs hover:bg-indigo-600 hover:text-white transition-all">
              {copied ? <CheckCircle size={16}/> : <Copy size={16} />} نسخ كود الـ HTML
            </button>
          </div>
        </div>

        <div className="p-8 bg-white border-t border-slate-100 flex justify-end gap-4">
           <button onClick={onClose} className="px-8 py-4 text-slate-400 font-bold hover:text-slate-600 transition-all">تجاهل</button>
           <button onClick={() => { onSave(edited); onClose(); }} className="px-12 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl shadow-indigo-200 hover:bg-slate-900 transition-all">تحديث بيانات المنتج</button>
        </div>
      </div>
    </div>
  );
};

// بطاقة عرض المنتج (Nano Product Card)
const ProductCard = memo(({ item, isSelected, onToggle, onDelete, onEdit }: any) => {
  return (
    <div className={`group relative bg-white rounded-3xl border transition-all duration-500 flex flex-col h-full ${isSelected ? 'border-indigo-600 ring-8 ring-indigo-500/5 shadow-2xl scale-[1.02] z-10' : 'border-slate-100 hover:border-indigo-200 shadow-sm hover:shadow-xl'}`}>
      <button onClick={() => onToggle(item.id)} className={`absolute top-4 right-4 z-20 w-8 h-8 rounded-xl flex items-center justify-center transition-all ${isSelected ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white/80 text-slate-300 border border-slate-100 hover:text-indigo-600 hover:bg-white'}`}>
        {isSelected ? <CheckSquare size={20} /> : <Square size={20} />}
      </button>
      
      <div className="absolute top-4 left-4 z-20 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0">
         <button onClick={() => onEdit(item)} className="w-10 h-10 bg-white text-slate-900 border border-slate-100 rounded-xl shadow-xl hover:bg-indigo-600 hover:text-white flex items-center justify-center transition-all">
            <Edit3 size={16} />
         </button>
      </div>

      <div className="aspect-[4/3] bg-slate-50 relative overflow-hidden rounded-t-[1.8rem]">
        <img src={item.thumb} alt={item.name} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" loading="lazy" />
        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-slate-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>

      <div className="p-4 flex flex-col flex-1 gap-2 text-right">
        <h4 className="text-[11px] font-bold text-slate-800 line-clamp-2 h-8 leading-tight">{item.name}</h4>
        <div className="flex justify-between items-center mt-auto pt-2 border-t border-slate-50">
          <div className="flex flex-col">
            <span className="text-indigo-600 font-black text-sm">{item.price.toLocaleString()} <span className="text-[8px] opacity-60">EGP</span></span>
            {item.sale_price > 0 && <span className="text-[9px] text-slate-300 line-through">{item.sale_price.toLocaleString()}</span>}
          </div>
          <button onClick={() => onDelete(item.id)} className="text-slate-200 hover:text-rose-500 transition-colors p-2 rounded-lg hover:bg-rose-50"><Trash2 size={16} /></button>
        </div>
      </div>
    </div>
  );
});

export default function App() {
  const [activeTab, setActiveTab] = useState<'converter' | 'dashboard'>('converter');
  const [importQueue, setImportQueue] = useState<Product[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [showSettings, setShowSettings] = useState(false);
  const [isStoreOnline, setIsStoreOnline] = useState<boolean | null>(null);
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [aiInputText, setAiInputText] = useState('');

  const [storeConfig, setStoreConfig] = useState<StoreConfig>(() => {
    const saved = localStorage.getItem('industrial_product_flow_v1');
    if (saved) return JSON.parse(saved);
    return { apiKey: DEFAULT_API_KEY, baseUrl: DEFAULT_BASE_URL };
  });

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  }, []);

  useEffect(() => {
    localStorage.setItem('industrial_product_flow_v1', JSON.stringify(storeConfig));
    pingStore(storeConfig).then(setIsStoreOnline);
  }, [storeConfig]);

  // معالجة البيانات الضخمة (Mega Data Processing)
  const handleIndustrialImport = async () => {
    if (!aiInputText.trim()) return notify("يرجى إدخال البيانات الضخمة أولاً.", "error");
    setIsProcessing(true);
    setProgress({ current: 0, total: 1 });
    try {
      const results = await processMegaDataWithAI(aiInputText, (current, total) => {
        setProgress({ current, total });
      });
      const normalized = results.map(it => ({
        ...it,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        quantity: 100,
        hidden: false,
        track_stock: false
      }));
      setImportQueue(prev => [...normalized, ...prev]);
      notify(`نجاح المعالجة! تم استخراج ${normalized.length} منتج بدقة عالية.`);
      setAiInputText('');
    } catch (err: any) { notify(err.message, "error"); }
    finally { setIsProcessing(false); }
  };

  // تنظيف المكررات (Deduplication)
  const cleanData = () => {
    const seen = new Set();
    const beforeCount = importQueue.length;
    const cleaned = importQueue.filter(p => {
      const key = `${p.sku}-${p.name.toLowerCase().trim()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    setImportQueue(cleaned);
    notify(`تم تنظيف القائمة. تم حذف ${beforeCount - cleaned.length} منتجات مكررة.`);
  };

  const filteredQueue = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return importQueue.filter(p => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
  }, [importQueue, searchQuery]);

  const stats = useMemo(() => ({
    count: importQueue.length,
    totalValue: importQueue.reduce((acc, p) => acc + p.price, 0),
    avgPrice: importQueue.length ? Math.round(importQueue.reduce((acc, p) => acc + p.price, 0) / importQueue.length) : 0,
    seoCoverage: Math.round((importQueue.filter(p => p.meta_description).length / (importQueue.length || 1)) * 100)
  }), [importQueue]);

  return (
    <div className="min-h-screen bg-slate-50 font-['Cairo'] pb-40 text-right selection:bg-indigo-600 selection:text-white" dir="rtl">
      
      {/* Dynamic Header */}
      <header className="bg-white/80 backdrop-blur-xl border-b border-slate-100 h-24 sticky top-0 z-[100] px-12 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-6">
          <div className="w-14 h-14 bg-slate-900 rounded-[1.2rem] flex items-center justify-center shadow-2xl shadow-slate-900/20 transform -rotate-3 hover:rotate-0 transition-transform cursor-crosshair">
            <Layers size={32} className="text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase leading-none">Industrial <span className="text-indigo-600">Product</span> Manager</h1>
            <div className="flex items-center gap-2 mt-2">
               <span className={`w-2.5 h-2.5 rounded-full ${isStoreOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{isStoreOnline ? 'EasyOrder Link: ESTABLISHED' : 'Connection: ERROR'}</span>
            </div>
          </div>
        </div>

        <nav className="flex bg-slate-100/50 p-1.5 rounded-2xl border border-slate-200/50">
           <button onClick={() => setActiveTab('converter')} className={`px-10 py-3.5 rounded-xl text-xs font-black transition-all flex items-center gap-3 ${activeTab === 'converter' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-400 hover:text-slate-600'}`}>
             <Cpu size={18} /> محرك المعالجة العملاقة
           </button>
           <button onClick={() => setActiveTab('dashboard')} className={`px-10 py-3.5 rounded-xl text-xs font-black transition-all flex items-center gap-3 ${activeTab === 'dashboard' ? 'bg-white text-indigo-600 shadow-md' : 'text-slate-400 hover:text-slate-600'}`}>
             <BarChart3 size={18} /> لوحة الإحصائيات
           </button>
        </nav>

        <div className="flex items-center gap-4">
           <button onClick={() => setShowSettings(true)} className="w-12 h-12 flex items-center justify-center bg-white border border-slate-200 rounded-xl hover:border-indigo-600 hover:text-indigo-600 transition-all shadow-sm"><Settings2 size={22} /></button>
        </div>
      </header>

      <main className="max-w-[2400px] mx-auto px-12 py-16">
        
        {activeTab === 'converter' && (
          <div className="space-y-16 animate-in fade-in slide-in-from-top-4 duration-700">
             
             {/* Data Entry Zone */}
             <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                <div className="lg:col-span-9">
                   <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-2xl shadow-indigo-500/5 relative overflow-hidden group">
                      <div className="flex justify-between items-center mb-10">
                        <h2 className="text-3xl font-black text-slate-900 flex items-center gap-5">
                           <Sparkles size={38} className="text-indigo-600 animate-pulse" /> معالجة ذكية لـ 100 ألف سطر
                        </h2>
                        <div className="flex gap-4">
                           <button onClick={cleanData} className="flex items-center gap-3 px-8 py-4 bg-emerald-50 text-emerald-600 rounded-2xl font-black text-xs border border-emerald-100 hover:bg-emerald-600 hover:text-white transition-all shadow-sm">
                              <ShieldCheck size={20} /> تنظيف القائمة
                           </button>
                        </div>
                      </div>
                      <textarea 
                         className="w-full h-72 p-12 bg-slate-50/50 border-2 border-slate-100 rounded-[2.5rem] font-bold text-2xl outline-none focus:border-indigo-500 focus:bg-white transition-all placeholder:text-slate-300 leading-relaxed custom-scrollbar shadow-inner"
                         placeholder="ألصق هنا نصوصاً عشوائية، ملفات JSON عملاقة، أو قوائم أسعار... المحرك سيقوم بتجزئتها واستخراج كل التفاصيل تلقائياً."
                         value={aiInputText}
                         onChange={(e) => setAiInputText(e.target.value)}
                      />
                      <button onClick={handleIndustrialImport} className="w-full mt-10 py-10 bg-slate-900 text-white rounded-[2.5rem] font-black text-3xl shadow-3xl hover:bg-indigo-600 transition-all flex items-center justify-center gap-8 active:scale-[0.98] group">
                         <Cpu size={44} className="text-indigo-400 group-hover:rotate-180 transition-transform duration-1000" /> بدء استخراج وتحويل البيانات (AI Industrial Engine)
                      </button>
                   </div>
                </div>

                <div className="lg:col-span-3 space-y-8">
                   <div className="bg-gradient-to-br from-indigo-600 to-indigo-900 p-12 rounded-[3.5rem] text-white shadow-2xl relative overflow-hidden group">
                      <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 group-hover:scale-150 transition-transform duration-1000" />
                      <Box size={60} className="mb-6 text-indigo-200" />
                      <h3 className="text-xs font-black uppercase tracking-[0.4em] opacity-70">المنتجات الجاهزة</h3>
                      <div className="text-[9rem] font-black my-4 tracking-tighter leading-none">{importQueue.length}</div>
                      
                      <div className="grid grid-cols-1 gap-4 mt-12">
                         <button onClick={() => {
                            const ws = XLSX.utils.json_to_sheet(importQueue.map(p => ({
                               'ID': p.id, 'Name': p.name, 'Price': p.price, 'Sale Price': p.sale_price, 'SKU': p.sku, 'Link': p.slug, 'SEO Meta': p.meta_description, 'HTML Content': p.description
                            })));
                            const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
                            XLSX.writeFile(wb, `Mega_Batch_Export_${Date.now()}.xlsx`);
                            notify("تم استخراج شيت إكسيل احترافي.");
                         }} className="py-6 bg-white text-indigo-800 hover:bg-indigo-50 rounded-[1.8rem] text-[13px] font-black flex items-center justify-center gap-4 transition-all shadow-xl">
                            <FileSpreadsheet size={24} /> تصدير Excel احترافي
                         </button>
                         <button onClick={() => {
                            const blob = new Blob([JSON.stringify(importQueue, null, 2)], { type: 'application/json' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a'); a.href = url; a.download = `Product_JSON_Export.json`; a.click();
                            notify("تم تصدير JSON منظم.");
                         }} className="py-5 bg-white/10 text-white hover:bg-white/20 rounded-[1.8rem] text-[11px] font-black flex items-center justify-center gap-3 transition-all">
                            <FileJson size={20} /> تصدير JSON كود
                         </button>
                         <button onClick={() => setImportQueue([])} className="py-5 bg-rose-500/20 text-rose-300 hover:bg-rose-500 hover:text-white rounded-[1.8rem] text-[11px] font-black flex items-center justify-center gap-3 transition-all border border-rose-500/20">
                            <Trash2 size={20} /> مسح كل البيانات
                         </button>
                      </div>
                   </div>
                </div>
             </div>

             {/* Dynamic Filter & Action Bar */}
             <div className="bg-white/70 backdrop-blur-3xl p-8 rounded-[3.5rem] border border-slate-100 sticky top-28 z-[90] flex items-center justify-between shadow-2xl">
                <div className="flex items-center gap-12">
                   <button onClick={() => {
                      if(selectedIds.size === filteredQueue.length) setSelectedIds(new Set());
                      else setSelectedIds(new Set(filteredQueue.map(p => p.id)));
                   }} className="flex items-center gap-5 font-black text-slate-800 text-lg hover:text-indigo-600 transition-all">
                      {selectedIds.size === filteredQueue.length && filteredQueue.length > 0 ? <CheckSquare size={36} className="text-indigo-600" /> : <Square size={36} className="text-slate-200" />}
                      تحديد الكل ({filteredQueue.length})
                   </button>
                   {selectedIds.size > 0 && (
                     <div className="flex items-center gap-6 animate-in slide-in-from-right-10 duration-500">
                        <div className="w-px h-12 bg-slate-200 mx-4" />
                        <button onClick={async () => {
                           if (!isStoreOnline) return notify("المتجر غير متصل.", "error");
                           setIsProcessing(true);
                           const toUpload = importQueue.filter(p => selectedIds.has(p.id));
                           let successCount = 0;
                           for (let i = 0; i < toUpload.length; i++) {
                             setProgress({ current: i + 1, total: toUpload.length });
                             try {
                               await syncToEasyOrder(toUpload[i], storeConfig);
                               successCount++;
                             } catch (e) { console.error(e); }
                           }
                           setIsProcessing(false);
                           notify(`نجاح! تم رفع ${successCount} منتج للمتجر بنجاح.`);
                        }} className="flex items-center gap-4 px-12 py-5 bg-indigo-600 text-white rounded-[1.8rem] text-[13px] font-black hover:bg-slate-900 transition-all shadow-2xl shadow-indigo-300">
                           <CloudUpload size={24} /> رفع المختار للمتجر الآن
                        </button>
                     </div>
                   )}
                </div>

                <div className="relative group">
                   <Search className="absolute right-7 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-600 transition-colors" size={28} />
                   <input 
                     type="text" 
                     placeholder="ابحث بالاسم أو الـ SKU..." 
                     value={searchQuery}
                     onChange={(e) => setSearchQuery(e.target.value)}
                     className="pr-20 pl-10 py-6 bg-slate-100 border border-slate-100 rounded-[2.2rem] font-bold text-xl w-[600px] outline-none focus:border-indigo-500 focus:bg-white transition-all shadow-inner"
                   />
                </div>
             </div>

             {/* Results Grid with Virtual Simulation */}
             <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 2xl:grid-cols-12 gap-8">
                {filteredQueue.slice(0, visibleCount).map((item) => (
                  <ProductCard 
                    key={item.id} 
                    item={item} 
                    isSelected={selectedIds.has(item.id)} 
                    onToggle={(id: string) => {
                       setSelectedIds(prev => {
                          const next = new Set(prev);
                          if(next.has(id)) next.delete(id); else next.add(id);
                          return next;
                       });
                    }}
                    onDelete={(id: string) => setImportQueue(prev => prev.filter(p => p.id !== id))}
                    onEdit={setEditingProduct}
                  />
                ))}
             </div>
             
             {visibleCount < filteredQueue.length && (
               <button onClick={() => setVisibleCount(prev => prev + BATCH_SIZE)} className="w-full py-16 bg-white border-4 border-dashed border-slate-200 rounded-[4rem] text-slate-300 font-black text-3xl hover:border-indigo-600 hover:text-indigo-600 transition-all flex items-center justify-center gap-8 group">
                  <RefreshCw size={48} className="group-hover:rotate-180 transition-transform duration-700" /> عرض المزيد من المنتجات المستخرجة ({filteredQueue.length - visibleCount} متبقي)
               </button>
             )}
          </div>
        )}

        {/* Dashboard Tab UI */}
        {activeTab === 'dashboard' && (
           <div className="space-y-12 animate-in slide-in-from-bottom-6 duration-700">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
                {[
                  { label: 'إجمالي المنتجات', val: stats.count, icon: Database, color: 'text-indigo-600', bg: 'bg-indigo-50' },
                  { label: 'القيمة التقديرية (EGP)', val: stats.totalValue.toLocaleString(), icon: Tag, color: 'text-amber-500', bg: 'bg-amber-50' },
                  { label: 'تغطية SEO / Meta', val: `${stats.seoCoverage}%`, icon: Globe, color: 'text-emerald-500', bg: 'bg-emerald-50' },
                  { label: 'متوسط سعر الوحدة', val: stats.avgPrice.toLocaleString(), icon: TrendingUp, color: 'text-rose-500', bg: 'bg-rose-50' }
                ].map((stat, i) => (
                  <div key={i} className="bg-white p-16 rounded-[4.5rem] border border-slate-100 shadow-xl group hover:-translate-y-2 transition-transform duration-500">
                     <div className={`w-24 h-24 ${stat.bg} rounded-[2rem] flex items-center justify-center mb-10 shadow-inner group-hover:scale-110 transition-transform`}><stat.icon size={44} className={stat.color} /></div>
                     <div className="text-sm font-black text-slate-400 uppercase tracking-widest mb-4">{stat.label}</div>
                     <div className="text-7xl font-black text-slate-900 tracking-tighter">{stat.val}</div>
                  </div>
                ))}
              </div>

              <div className="bg-slate-900 rounded-[5rem] p-24 text-white relative overflow-hidden">
                 <div className="relative z-10 max-w-4xl">
                    <h2 className="text-6xl font-black mb-8 leading-tight">جاهز لنقل أعمالك للمستوى التالي؟</h2>
                    <p className="text-2xl text-slate-400 font-bold mb-12 leading-relaxed">بفضل تقنيات Gemini 3 Flash، يمكننا استخراج آلاف المنتجات من أي مصدر في ثوانٍ. جميع البيانات مهيأة تماماً لمحركات البحث وللعرض المباشر في متجر EasyOrder.</p>
                    <button onClick={() => setActiveTab('converter')} className="px-16 py-8 bg-indigo-600 text-white rounded-[2rem] font-black text-2xl hover:bg-white hover:text-slate-900 transition-all shadow-2xl">ابدأ التحويل الآن</button>
                 </div>
                 <Activity size={400} className="absolute -right-20 -bottom-20 text-white/5 rotate-12" />
              </div>
           </div>
        )}
      </main>

      {/* Industrial Progress Overlay */}
      {isProcessing && (
        <div className="fixed inset-0 bg-slate-900/98 backdrop-blur-3xl z-[9000] flex items-center justify-center p-12">
           <div className="bg-white p-24 rounded-[6rem] shadow-3xl flex flex-col items-center border border-white/10 w-full max-w-4xl animate-in zoom-in-95">
              <div className="relative mb-20 scale-150">
                 <div className="w-40 h-40 border-[15px] border-slate-50 border-t-indigo-600 rounded-full animate-spin" />
                 <Cpu className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-600" size={50} />
              </div>
              <h4 className="text-6xl font-black text-slate-900 mb-6 tracking-tighter uppercase">Mega Batch Engine</h4>
              <p className="text-slate-400 font-bold text-3xl text-center mb-16">جاري معالجة وتدقيق البيانات الكثيفة... الجزء ({progress.current} من {progress.total})</p>
              <div className="w-full bg-slate-100 h-8 rounded-full overflow-hidden shadow-inner p-1">
                 <div className="bg-gradient-to-r from-indigo-500 to-indigo-800 h-full rounded-full transition-all duration-1000 shadow-lg" style={{ width: `${(progress.current / progress.total) * 100}%` }} />
              </div>
              <div className="mt-8 text-indigo-600 font-black text-4xl">{Math.round((progress.current / progress.total) * 100)}%</div>
           </div>
        </div>
      )}

      {/* Global Notifications */}
      {notification && (
        <div className={`fixed bottom-12 left-12 px-16 py-8 rounded-[4rem] shadow-[0_35px_60px_-15px_rgba(0,0,0,0.3)] z-[8000] flex items-center gap-8 animate-in slide-in-from-bottom-20 duration-500 border-r-[24px] ${notification.type === 'success' ? 'bg-slate-900 text-white border-indigo-600' : 'bg-rose-600 text-white border-white/50'}`}>
           <CheckCircle size={48} className="text-indigo-400" />
           <div className="font-black text-4xl tracking-tight leading-none">{notification.message}</div>
        </div>
      )}

      {/* Editing Modal Logic */}
      {editingProduct && (
        <ProductEditor 
          item={editingProduct} 
          onClose={() => setEditingProduct(null)} 
          onSave={(upd: Product) => {
             setImportQueue(prev => prev.map(p => p.id === upd.id ? upd : p));
             notify("تم تحديث بيانات المنتج بنجاح.");
          }}
        />
      )}

      {/* Advanced Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-3xl z-[5000] flex items-center justify-center p-12">
           <div className="bg-white rounded-[5rem] w-full max-w-4xl p-24 shadow-3xl animate-in zoom-in-90">
              <div className="flex justify-between items-center mb-20">
                 <h2 className="text-6xl font-black text-slate-900">إعدادات المنصة</h2>
                 <button onClick={() => setShowSettings(false)} className="p-6 bg-slate-50 text-slate-300 hover:text-rose-600 rounded-full transition-all"><X size={44} /></button>
              </div>
              <div className="space-y-12">
                 <div className="space-y-6">
                    <label className="text-sm font-black text-slate-500 uppercase tracking-[0.5em] px-8">EasyOrder API Key (Global)</label>
                    <input type="password" value={storeConfig.apiKey} onChange={e => setStoreConfig({ ...storeConfig, apiKey: e.target.value })} className="w-full px-12 py-10 bg-slate-50 border-2 border-slate-100 rounded-[3rem] font-mono text-4xl outline-none focus:border-indigo-600 transition-all shadow-inner" placeholder="00000000-0000-0000-0000-000000000000" />
                 </div>
                 <div className="space-y-6">
                    <label className="text-sm font-black text-slate-500 uppercase tracking-[0.5em] px-8">Store API Endpoint</label>
                    <input type="text" value={storeConfig.baseUrl} onChange={e => setStoreConfig({ ...storeConfig, baseUrl: e.target.value })} className="w-full px-12 py-10 bg-slate-50 border-2 border-slate-100 rounded-[3rem] font-mono text-xl outline-none focus:border-indigo-600 transition-all shadow-inner" />
                 </div>
                 <button onClick={() => setShowSettings(false)} className="w-full py-10 bg-indigo-600 text-white rounded-[3.5rem] font-black text-3xl shadow-3xl hover:bg-slate-900 transition-all transform active:scale-95">حفظ وتفعيل الإعدادات</button>
              </div>
           </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 14px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 40px; border: 4px solid transparent; background-clip: content-box; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}</style>
    </div>
  );
}
