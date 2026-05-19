import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ReactFlow,
  Panel,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { 
  Plus, 
  Search, 
  Target, 
  Users, 
  MapPin, 
  Calendar, 
  ChevronRight, 
  Info,
  Facebook,
  Loader2,
  BarChart3,
  MousePointer2,
  Bell,
  Settings,
  HelpCircle,
  Megaphone,
  Layers,
  Sparkles,
  Network,
  ThumbsUp,
  MessageCircle,
  Share2,
  MoreHorizontal
} from 'lucide-react';

interface TargetingResult {
  audienceName: string;
  estimatedSize: {
    min: number;
    max: number;
    label: string;
  };
  demographics: {
    age: { min: number; max: number };
    genders: string[];
    locations: string[];
  };
  detailedTargeting: {
    interests: string[];
    behaviors: string[];
    demographics: string[];
  };
  adContentBrief: string;
  audiencePointer: number;
}

export default function App() {
  const [productName, setProductName] = useState('');
  const [userApiKey, setUserApiKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TargetingResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'mindmap'>('dashboard');
  const [showApiInput, setShowApiInput] = useState(false);

  const [nodes, setNodes, onNodesChange] = useNodesState<any>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<any>([]);
  const [editingNode, setEditingNode] = useState<{ id: string; label: string } | null>(null);

  const onNodeClick = (_: React.MouseEvent, node: any) => {
    setEditingNode({ id: node.id, label: node.data.label, source: node.data.source });
  };

  const handleUpdateNode = () => {
    if (editingNode && result) {
      // Update result state first to keep it in sync
      const newResult = { ...result };
      const [type, index] = (editingNode as any).source?.split('.') || [];
      
      if (type === 'interests') {
        newResult.detailedTargeting.interests[parseInt(index)] = editingNode.label;
      } else if (type === 'behaviors') {
        newResult.detailedTargeting.behaviors[parseInt(index)] = editingNode.label;
      } else if (type === 'demographics') {
        newResult.detailedTargeting.demographics[parseInt(index)] = editingNode.label;
      } else if (editingNode.id === 'locations') {
        // Remove prefix and split by comma
        const cleanVal = editingNode.label.replace(/^Vị trí:\s*/i, '');
        newResult.demographics.locations = cleanVal.split(',').map(s => s.trim()).filter(Boolean);
      } else if (editingNode.id === 'age') {
        const match = editingNode.label.match(/(\d+)\s*[–-]\s*(\d+)/);
        if (match) {
          newResult.demographics.age = { min: parseInt(match[1]), max: parseInt(match[2]) };
        }
      } else if (editingNode.id === 'genders') {
        const cleanVal = editingNode.label.replace(/^Giới tính:\s*/i, '');
        newResult.demographics.genders = cleanVal.split(',').map(s => s.trim()).filter(Boolean);
      } else if (editingNode.id === 'size') {
        const match = editingNode.label.match(/([\d.]+)\s*[–-]\s*([\d.]+)/);
        if (match) {
          const min = parseInt(match[1].replace(/\./g, ''));
          const max = parseInt(match[2].replace(/\./g, ''));
          newResult.estimatedSize = { ...newResult.estimatedSize, min, max };
        }
      }

      setResult(newResult);

      // Update nodes state
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id === editingNode.id) {
            return {
              ...node,
              data: {
                ...node.data,
                label: editingNode.label,
              },
            };
          }
          return node;
        })
      );
      setEditingNode(null);
    }
  };

  useEffect(() => {
    if (result) {
      const newNodes: any[] = [
        { 
          id: 'root', 
          data: { label: result.audienceName, source: 'audienceName' }, 
          position: { x: 250, y: 0 },
          style: { background: '#1877F2', color: '#fff', fontWeight: 'bold', borderRadius: '8px', padding: '10px' }
        },
        // Demographics
        { 
          id: 'demographics', 
          data: { label: 'Nhân khẩu học' }, 
          position: { x: 0, y: 150 },
          style: { background: '#f5f5f5', border: '1px solid #ddd', borderRadius: '8px' }
        },
        { 
          id: 'age', 
          data: { label: `Tuổi: ${result.demographics.age.min}-${result.demographics.age.max}`, source: 'age' }, 
          position: { x: -100, y: 250 } 
        },
        { 
          id: 'genders', 
          data: { label: `Giới tính: ${result.demographics.genders.join(', ')}`, source: 'genders' }, 
          position: { x: 0, y: 250 } 
        },
        { 
          id: 'locations', 
          data: { label: `Vị trí: ${result.demographics.locations.join(', ')}`, source: 'locations' }, // simplified loc source
          position: { x: 100, y: 250 } 
        },
        {
          id: 'size',
          data: { label: `Quy mô: ${result.estimatedSize.min.toLocaleString('vi-VN')} - ${result.estimatedSize.max.toLocaleString('vi-VN')}`, source: 'size' },
          position: { x: 250, y: 150 },
          style: { background: '#dcfce7', border: '1px solid #22c55e', borderRadius: '8px' }
        },
        
        // Detailed Targeting
        { 
          id: 'targeting', 
          data: { label: 'Nhắm mục tiêu chi tiết' }, 
          position: { x: 500, y: 150 },
          style: { background: '#f5f5f5', border: '1px solid #ddd', borderRadius: '8px' }
        },
      ];

      const newEdges: any[] = [
        { id: 'e-root-demo', source: 'root', target: 'demographics', animated: true },
        { id: 'e-demo-age', source: 'demographics', target: 'age' },
        { id: 'e-demo-gender', source: 'demographics', target: 'genders' },
        { id: 'e-demo-loc', source: 'demographics', target: 'locations' },
        { id: 'e-root-size', source: 'root', target: 'size', animated: true },
        { id: 'e-root-target', source: 'root', target: 'targeting', animated: true },
      ];

      // Interests
      result.detailedTargeting.interests.slice(0, 5).forEach((interest, i) => {
        const id = `interest-${i}`;
        newNodes.push({ id, data: { label: interest, source: `interests.${i}` }, position: { x: 400, y: 250 + i * 60 } });
        newEdges.push({ id: `e-target-${id}`, source: 'targeting', target: id });
      });

      // Behaviors
      result.detailedTargeting.behaviors.slice(0, 3).forEach((behavior, i) => {
        const id = `behavior-${i}`;
        newNodes.push({ id, data: { label: behavior, source: `behaviors.${i}` }, position: { x: 600, y: 250 + i * 60 } });
        newEdges.push({ id: `e-target-${id}`, source: 'targeting', target: id });
      });

      setNodes(newNodes);
      setEdges(newEdges);
    }
  }, [result, setNodes, setEdges]);

  const [copySuccess, setCopySuccess] = useState(false);

  const handleCopyTargeting = () => {
    if (!result) return;
    const text = `
DỰ KIẾN: ${result.estimatedSize.min.toLocaleString('vi-VN')} - ${result.estimatedSize.max.toLocaleString('vi-VN')} người
ĐỘ TUỔI: ${result.demographics.age.min} - ${result.demographics.age.max}
VỊ TRÍ: ${result.demographics.locations.join(', ')}
SỞ THÍCH: ${result.detailedTargeting.interests.join(', ')}
HÀNH VI: ${result.detailedTargeting.behaviors.join(', ')}
    `.trim();
    
    navigator.clipboard.writeText(text);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/generate-target', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-api-key': userApiKey
        },
        body: JSON.stringify({ productName }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Có lỗi xảy ra khi gọi Google Gemini API. Vui lòng kiểm tra lại Key.');
      }
      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Có lỗi xảy ra khi tạo target.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans">
      {/* Fake FB Ads Manager Top Nav */}
      <header className="bg-white border-b border-fb-border h-12 flex items-center justify-between px-4 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <div className="bg-fb-blue p-1 rounded-sm">
            <Facebook className="w-5 h-5 text-white" />
          </div>
          <div className="h-6 w-[1px] bg-fb-border mx-1" />
          <span className="font-semibold text-[15px] flex items-center gap-1">
            Trình quản lý quảng cáo <ChevronRight className="w-4 h-4 text-gray-400" /> Web App
          </span>
        </div>
        <div className="flex items-center gap-4 text-gray-600">
          <Search className="w-5 h-5 cursor-pointer hover:bg-gray-100 p-1 rounded-full bg-transparent" />
          <Bell className="w-5 h-5 cursor-pointer hover:bg-gray-100 p-1 rounded-full bg-transparent" />
          <HelpCircle className="w-5 h-5 cursor-pointer hover:bg-gray-100 p-1 rounded-full bg-transparent" />
          <Settings className="w-5 h-5 cursor-pointer hover:bg-gray-100 p-1 rounded-full bg-transparent" />
          <div className="w-6 h-6 rounded-full bg-gray-300 overflow-hidden" />
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Left Sidebar Icon Only Nav */}
        <aside className="w-12 bg-white border-r border-fb-border flex flex-col items-center py-4 gap-6">
          <BarChart3 className="w-6 h-6 text-fb-blue cursor-pointer" />
          <Layers className="w-6 h-6 text-gray-400 cursor-pointer hover:text-fb-blue" />
          <Megaphone className="w-6 h-6 text-gray-400 cursor-pointer hover:text-fb-blue" />
          <Users className="w-6 h-6 text-gray-400 cursor-pointer hover:text-fb-blue" />
        </aside>

        {/* Content Area */}
        <div className="flex-1 flex flex-col overflow-y-auto bg-[#F0F2F5] p-6">
          <div className="max-w-5xl mx-auto w-full">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="bg-fb-blue p-2 rounded-lg shadow-sm">
                  <Facebook className="text-white w-6 h-6" />
                </div>
                <div className="flex flex-col">
                  <span className="text-fb-blue font-bold text-lg leading-none">AdsToolkit</span>
                  <span className="text-[10px] text-gray-400 font-medium tracking-widest uppercase">Target Optimizer</span>
                </div>
              </div>
              <div className="flex bg-white rounded-lg p-1 border border-fb-border shadow-sm">
                <button 
                  onClick={() => setActiveTab('dashboard')}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'dashboard' ? 'bg-fb-blue text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                >
                  <BarChart3 className="w-4 h-4" /> Bảng điều khiển
                </button>
                <button 
                  onClick={() => setActiveTab('mindmap')}
                  className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'mindmap' ? 'bg-fb-blue text-white' : 'text-gray-600 hover:bg-gray-50'}`}
                >
                  <Network className="w-4 h-4" /> Sơ đồ tư duy
                </button>
              </div>
            </div>

            {activeTab === 'dashboard' && (
              <div className="space-y-6">
              {/* Main Content */}
              <div className="space-y-6">
                <div id="product-form" className="bg-white p-6 rounded-lg shadow-sm border border-fb-border">
                  <div className="flex items-center gap-2 mb-4 text-gray-700">
                    <Sparkles className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                    <h2 className="font-semibold">Nhập sản phẩm của bạn</h2>
                  </div>
                  <form onSubmit={handleGenerate} className="space-y-4">
                    <div>
                      <label htmlFor="product" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                        Tên sản phẩm / Dịch vụ
                      </label>
                      <input
                        id="product"
                        type="text"
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                        placeholder="VD: Kem chống nắng, Khóa học Tiếng Anh, Bất động sản..."
                        className="w-full p-3 border border-fb-border rounded focus:outline-none focus:ring-1 focus:ring-fb-blue text-sm transition-all"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading || !productName.trim()}
                      className="w-full bg-fb-blue text-white py-3 rounded font-bold hover:bg-blue-600 transition-all disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md"
                    >
                      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Phân tích & Gợi ý Target'}
                    </button>
                    {userApiKey && (
                      <p className="text-[10px] text-green-600 font-medium italic">Đang sử dụng API Key cá nhân (đã cấu hình ở Tab Sơ đồ tư duy).</p>
                    )}
                  </form>
                  {error && (
                    <div className="mt-4 p-3 bg-red-50 text-red-600 text-sm rounded border border-red-100 italic font-medium">
                      {error}
                    </div>
                  )}
                </div>

                <AnimatePresence mode="wait">
                  {result && (
                    <motion.div
                      initial="hidden"
                      animate="visible"
                      variants={{
                        visible: { transition: { staggerChildren: 0.1 } }
                      }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="space-y-6 pb-12"
                    >
                      <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }} className="flex justify-end">
                        <button 
                          onClick={handleCopyTargeting}
                          className="text-xs font-bold text-fb-blue bg-blue-50 px-3 py-1.5 rounded border border-blue-100 flex items-center gap-2 hover:bg-blue-100 transition-all cursor-pointer"
                        >
                          {copySuccess ? 'Đã sao chép!' : 'Sao chép toàn bộ Target'}
                        </button>
                      </motion.div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                        {/* Column 1: Summary Info */}
                        <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }} className="bg-white p-6 rounded-lg shadow-sm border border-fb-border space-y-6">
                          <div className="border-b border-gray-100 pb-4 mb-2">
                             <p className="text-[10px] font-bold text-fb-blue uppercase tracking-widest mb-1">Kết quả phân tích cho:</p>
                             <h2 className="text-xl font-bold text-gray-800 leading-tight">{productName}</h2>
                          </div>

                          <div className="bg-gray-50 rounded-xl p-6 border border-gray-100 shadow-inner">
                            <div className="relative h-28 mb-6">
                              <svg viewBox="0 0 100 50" className="w-full h-full">
                                <path 
                                  d="M 10 45 A 40 40 0 0 1 90 45" 
                                  fill="transparent" 
                                  stroke="#E4E6EB" 
                                  strokeWidth="6" 
                                  strokeLinecap="round" 
                                />
                                <path 
                                  d="M 10 45 A 40 40 0 0 1 90 45" 
                                  fill="transparent" 
                                  stroke="url(#fb-gradient-result)" 
                                  strokeWidth="6" 
                                  strokeLinecap="round"
                                  strokeDasharray="125"
                                  strokeDashoffset={125 - (result.audiencePointer * 1.25)}
                                  className="transition-all duration-1000 ease-out"
                                />
                                <defs>
                                  <linearGradient id="fb-gradient-result" x1="0%" y1="0%" x2="100%" y2="0%">
                                    <stop offset="0%" stopColor="#FACC15" />
                                    <stop offset="50%" stopColor="#22C55E" />
                                    <stop offset="100%" stopColor="#FACC15" />
                                  </linearGradient>
                                </defs>
                              </svg>
                              
                              <div 
                                className="absolute top-1/2 left-1/2 -ml-[2px] mt-[12px] transition-transform duration-1000"
                                style={{ 
                                  height: '35px', 
                                  transformOrigin: 'bottom center',
                                  transform: `translateX(-50%) rotate(${(result.audiencePointer * 1.8) - 130}deg)` 
                                }}
                              >
                                <div className="w-[3px] h-10 bg-gray-800 rounded-full shadow-sm" />
                              </div>

                              <div className="flex justify-between absolute bottom-0 left-0 right-0 text-[10px] font-bold text-gray-400 px-4">
                                  <span>HẸP</span>
                                  <span className="text-gray-500 uppercase tracking-tighter">CÂN BẰNG</span>
                                  <span>RỘNG</span>
                              </div>
                            </div>

                            <div className="space-y-1 bg-white p-4 rounded-lg border border-fb-border shadow-sm">
                                <div className="flex justify-between items-center mb-1">
                                  <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">Quy mô ước tính:</span>
                                  <HelpCircle className="w-3.5 h-3.5 text-gray-400" />
                                </div>
                                <p className="font-bold text-lg text-green-600 leading-none">
                                  {result.estimatedSize.min.toLocaleString('vi-VN')} - {result.estimatedSize.max.toLocaleString('vi-VN')}
                                </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-4">
                            <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                              <div className="p-2 bg-blue-50 rounded-lg">
                                <MapPin className="w-4 h-4 text-fb-blue" />
                              </div>
                              <div>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Vị trí</p>
                                <p className="text-[14px] font-semibold text-gray-800">{result.demographics.locations.join(', ')}</p>
                              </div>
                            </div>
                            <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                              <div className="p-2 bg-purple-50 rounded-lg">
                                <Calendar className="w-4 h-4 text-purple-600" />
                              </div>
                              <div>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Độ tuổi</p>
                                <p className="text-[14px] font-semibold text-gray-800">{result.demographics.age.min} - {result.demographics.age.max}</p>
                              </div>
                            </div>
                            <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                              <div className="p-2 bg-green-50 rounded-lg">
                                <Users className="w-4 h-4 text-green-600" />
                              </div>
                              <div>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Giới tính</p>
                                <p className="text-[14px] font-semibold text-gray-800">{result.demographics.genders.join(', ')}</p>
                              </div>
                            </div>
                          </div>
                        </motion.div>

                        {/* Column 2: Detailed Targeting Card */}
                        <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }} className="bg-white rounded-lg shadow-sm border border-fb-border overflow-hidden h-full">
                          <div className="bg-gray-50 px-6 py-4 border-b border-fb-border flex items-center justify-between">
                            <h3 className="font-bold text-sm text-gray-700">Nhắm mục tiêu chi tiết</h3>
                            <div className="bg-blue-100 p-1.5 rounded-full">
                              <Target className="w-4 h-4 text-fb-blue" />
                            </div>
                          </div>
                          <div className="p-6 space-y-8">
                            <section>
                              <div className="flex items-center gap-2 mb-4">
                                <div className="w-1.5 h-1.5 rounded-full bg-fb-blue" />
                                <h4 className="text-[13px] font-bold uppercase tracking-tight text-gray-500">Sở thích</h4>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {result.detailedTargeting.interests.map((item, idx) => (
                                  <span key={idx} className="bg-blue-50 text-fb-blue px-3 py-1.5 rounded-md text-xs font-semibold border border-blue-100 hover:bg-blue-100 transition-colors cursor-default">
                                    {item}
                                  </span>
                                ))}
                              </div>
                            </section>

                            <section>
                              <div className="flex items-center gap-2 mb-4">
                                <div className="w-1.5 h-1.5 rounded-full bg-green-600" />
                                <h4 className="text-[13px] font-bold uppercase tracking-tight text-gray-500">Hành vi</h4>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {result.detailedTargeting.behaviors.map((item, idx) => (
                                  <span key={idx} className="bg-green-50 text-green-700 px-3 py-1.5 rounded-md text-xs font-semibold border border-green-100 hover:bg-green-100 transition-colors cursor-default">
                                    {item}
                                  </span>
                                ))}
                              </div>
                            </section>

                            <section>
                              <div className="flex items-center gap-2 mb-4">
                                <div className="w-1.5 h-1.5 rounded-full bg-purple-600" />
                                <h4 className="text-[13px] font-bold uppercase tracking-tight text-gray-500">Nhân khẩu học</h4>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {result.detailedTargeting.demographics.map((item, idx) => (
                                  <span key={idx} className="bg-purple-50 text-purple-700 px-3 py-1.5 rounded-md text-xs font-semibold border border-purple-100 hover:bg-purple-100 transition-colors cursor-default">
                                    {item}
                                  </span>
                                ))}
                              </div>
                            </section>
                          </div>
                        </motion.div>
                      </div>

                      {/* Content Idea Card */}
                      <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }} className="bg-white p-6 rounded-lg shadow-sm border border-fb-border">
                        <div className="flex items-center gap-2 mb-4">
                          <div className="p-2 bg-red-50 rounded-lg">
                            <Megaphone className="w-5 h-5 text-red-500" />
                          </div>
                          <h3 className="font-bold text-[15px]">Gợi ý mẫu quảng cáo</h3>
                        </div>
                        <p className="text-[15px] text-gray-700 leading-relaxed italic border-l-4 border-fb-blue pl-6 py-4 bg-blue-50/50 rounded-r-lg pr-4 shadow-inner">
                          "{result.adContentBrief}"
                        </p>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
            )}

            {activeTab === 'mindmap' && (
              <div className="bg-white rounded-lg shadow-sm border border-fb-border flex flex-col h-[700px] overflow-hidden">
                <div className="p-4 border-b border-fb-border bg-gray-50 flex items-center justify-between">
                  <h3 className="font-bold text-sm text-gray-700 flex items-center gap-2">
                    <Network className="w-4 h-4 text-fb-blue" />
                    Sơ đồ tư duy đối tượng mục tiêu
                  </h3>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                       {showApiInput && (
                         <motion.div 
                           initial={{ width: 0, opacity: 0 }}
                           animate={{ width: 'auto', opacity: 1 }}
                           className="flex items-center bg-white border border-fb-border rounded-md shadow-sm overflow-hidden absolute right-full mr-2"
                         >
                            <input 
                              type="password"
                              value={userApiKey}
                              onChange={(e) => setUserApiKey(e.target.value)}
                              placeholder="Key..."
                              className="text-[10px] w-24 px-2 py-1 outline-none border-none bg-transparent font-medium"
                            />
                         </motion.div>
                       )}
                       <button 
                         onClick={() => setShowApiInput(!showApiInput)}
                         className={`p-1.5 rounded-full transition-all ${userApiKey ? 'text-green-500 bg-green-50' : 'text-gray-300 hover:text-gray-400'}`}
                         title="Cấu hình"
                       >
                         <Settings className={`w-3 h-3 ${userApiKey ? 'animate-pulse' : ''}`} />
                       </button>
                    </div>
                    {!result && <span className="text-xs text-gray-400">Nhập thông tin sản phẩm</span>}
                  </div>
                </div>
                <div className="flex-1 relative">
                  {result ? (
                    <>
                      <ReactFlow
                        nodes={nodes}
                        edges={edges}
                        onNodesChange={onNodesChange}
                        onEdgesChange={onEdgesChange}
                        onNodeClick={onNodeClick}
                        fitView
                      />
                      <AnimatePresence>
                        {editingNode && (
                          <motion.div 
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-sm z-50 p-4"
                          >
                            <div className="bg-white p-6 rounded-xl shadow-2xl border border-fb-border w-full max-w-sm">
                              <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                                <Settings className="w-4 h-4 text-fb-blue" />
                                Chỉnh sửa nội dung
                              </h4>
                              <textarea
                                value={editingNode.label}
                                onChange={(e) => setEditingNode({ ...editingNode, label: e.target.value })}
                                className="w-full p-3 border border-fb-border rounded-lg focus:ring-2 focus:ring-fb-blue outline-none text-sm mb-4 min-h-[100px]"
                                autoFocus
                              />
                              <div className="flex gap-2">
                                <button 
                                  onClick={() => setEditingNode(null)}
                                  className="flex-1 py-2 px-4 rounded-lg bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition-colors"
                                >
                                  Hủy
                                </button>
                                <button 
                                  onClick={handleUpdateNode}
                                  className="flex-1 py-2 px-4 rounded-lg bg-fb-blue text-white font-medium hover:bg-blue-600 transition-colors"
                                >
                                  Lưu thay đổi
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                      <Panel position="top-right" className="bg-white/80 p-2 rounded-lg border border-fb-border shadow-sm text-[10px] font-medium text-gray-500">
                        Click vào một ô để chỉnh sửa
                      </Panel>
                    </>
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 p-12 text-center">
                       <Sparkles className="w-12 h-12 mb-4 opacity-20" />
                       <p className="max-w-xs uppercase tracking-widest text-[10px] font-bold">Hãy nhập tên sản phẩm và tạo target trước khi xem sơ đồ tư duy</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* FB Bottom Hint */}
      <footer className="h-10 bg-white border-t border-fb-border px-6 flex items-center justify-between text-[11px] text-gray-500 shrink-0">
        <div className="flex gap-4">
          <span className="hover:underline cursor-pointer">Trung tâm trợ giúp</span>
          <span className="hover:underline cursor-pointer">Quyền riêng tư</span>
          <span className="hover:underline cursor-pointer">Điều khoản</span>
        </div>
        <div className="font-medium text-fb-blue">Targeting AI Engine v1.0</div>
      </footer>
    </div>
  );
}
