import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Compass,
  Sparkles,
  BookOpen,
  Layout,
  Save,
  Plus,
  Trash2,
  Pencil,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  ArrowUpRight,
  Search,
  X,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { exploreCmsService } from '../../services/exploreCmsService';
import { adminService } from '../../services/adminService';
import ConfirmModal from '../../components/ui/ConfirmModal';
import s from '../../styles/pages/admin/AdminExploreCms.module.css';

const DEFAULT_HERO = {
  badgeText: 'Khám phá ẩm thực mỗi ngày',
  title: 'Thắp sáng niềm đam mê vào bếp',
  subtitle:
    'Tìm kiếm cảm hứng, biến tấu nguyên liệu thông minh và sẻ chia công thức độc đáo cùng hàng ngàn đầu bếp gia đình.',
  aiCardBadge: 'Trợ lý AI Bếp Thông Minh',
  aiCardTitle: 'Tủ lạnh đang có gì?',
  aiCardDescription:
    'Nhập nguyên liệu bạn đang có sẵn, AI Chef sẽ tự động gợi ý món ngon phù hợp trong vài giây.',
  guestCardBadge: 'Sổ tay vào bếp',
  guestCardTitle: 'Ghi lại nhật ký nấu nướng',
  guestCardDescription:
    'Lưu giữ kỷ niệm mỗi lần vào bếp, đo lường khẩu phần và tích lũy huy hiệu vinh danh ẩm thực.',
};

const DEFAULT_LAYOUT = {
  showSpotlight: true,
  showTopics: true,
  showEditorial: true,
  showLatest: true,
};

const EMPTY_STORY_FORM = {
  categoryLabel: 'Góc Bếp Trưởng • Kỹ thuật nấu nướng',
  title: '',
  excerpt: '',
  quote: '',
  content: '',
  tipTitle: 'Mẹo bếp trưởng',
  tipContent: '',
  authorName: 'Chef Tuấn Anh',
  authorRole: 'Cố vấn ẩm thực Smart Recipe',
  readMinutes: 3,
  skillLevel: 'Trung cấp',
  coverImageUrl: '',
  isActive: true,
};

export default function AdminExploreCms() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('hero'); // 'hero' | 'spotlight' | 'stories'
  const [saving, setSaving] = useState(false);

  // Tab 1: Hero & Layout
  const [heroForm, setHeroForm] = useState(DEFAULT_HERO);
  const [layoutForm, setLayoutForm] = useState(DEFAULT_LAYOUT);

  // Tab 2: Spotlight
  const [spotlightMode, setSpotlightMode] = useState('AUTO');
  const [spotlightBadge, setSpotlightBadge] = useState('👑 #1 Tâm điểm tuần này');
  const [pinnedRecipes, setPinnedRecipes] = useState([]);
  const [recipeSearch, setRecipeSearch] = useState('');

  // Tab 3: Editorial Stories
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [editingStoryId, setEditingStoryId] = useState(null);
  const [storyForm, setStoryForm] = useState(EMPTY_STORY_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const cmsQuery = useQuery({
    queryKey: ['adminExploreCms'],
    queryFn: exploreCmsService.getAdminExploreCms,
  });

  const publicRecipesQuery = useQuery({
    queryKey: ['adminExplorePublicRecipes', recipeSearch],
    queryFn: () => adminService.getAdminRecipes('PUBLIC', 0, 15, recipeSearch),
    enabled: activeTab === 'spotlight',
  });

  useEffect(() => {
    const data = cmsQuery.data;
    if (!data) return;
    if (data.heroConfig) {
      setHeroForm({ ...DEFAULT_HERO, ...data.heroConfig });
    }
    if (data.layoutFlags) {
      setLayoutForm({ ...DEFAULT_LAYOUT, ...data.layoutFlags });
    }
    if (data.spotlightConfig) {
      setSpotlightMode(data.spotlightConfig.mode || 'AUTO');
      setSpotlightBadge(data.spotlightConfig.badgeLabel || '👑 #1 Tâm điểm tuần này');
      setPinnedRecipes(data.spotlightConfig.pinnedRecipes || []);
    }
  }, [cmsQuery.data]);

  const invalidateAllCms = () => {
    queryClient.invalidateQueries({ queryKey: ['adminExploreCms'] });
    queryClient.invalidateQueries({ queryKey: ['publicExploreCms'] });
  };

  // ── Save Hero & Layout ───────────────────────────────────
  const handleSaveSiteConfig = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await exploreCmsService.updateSiteConfig({
        heroConfig: heroForm,
        layoutFlags: layoutForm,
      });
      invalidateAllCms();
      toast.success('Đã lưu cấu hình Hero & Bố cục trang Khám phá!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể lưu cấu hình Hero.');
    } finally {
      setSaving(false);
    }
  };

  // ── Spotlight handlers ───────────────────────────────────
  const handleAddPinned = (recipe) => {
    if (pinnedRecipes.some((r) => r.id === recipe.id)) return;
    if (pinnedRecipes.length >= 5) {
      toast.warning('Chỉ có thể ghim tối đa 5 công thức Tâm điểm.');
      return;
    }
    setPinnedRecipes((prev) => [...prev, recipe]);
  };

  const handleRemovePinned = (recipeId) => {
    setPinnedRecipes((prev) => prev.filter((r) => r.id !== recipeId));
  };

  const handleMovePinned = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= pinnedRecipes.length) return;
    const next = [...pinnedRecipes];
    [next[index], next[target]] = [next[target], next[index]];
    setPinnedRecipes(next);
  };

  const handleSaveSpotlight = async () => {
    if (spotlightMode === 'MANUAL' && pinnedRecipes.length === 0) {
      toast.warning('Vui lòng chọn ít nhất 1 công thức khi bật chế độ ghim thủ công.');
      return;
    }
    setSaving(true);
    try {
      await exploreCmsService.updateSpotlight({
        mode: spotlightMode,
        badgeLabel: spotlightBadge,
        pinnedRecipeIds: pinnedRecipes.map((r) => r.id),
      });
      invalidateAllCms();
      toast.success('Đã cập nhật cấu hình Món Tâm điểm!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể lưu cấu hình Tâm điểm.');
    } finally {
      setSaving(false);
    }
  };

  // ── Story handlers ───────────────────────────────────────
  const openCreateStory = () => {
    setEditingStoryId(null);
    setStoryForm(EMPTY_STORY_FORM);
    setStoryModalOpen(true);
  };

  const openEditStory = (story) => {
    setEditingStoryId(story.id);
    setStoryForm({
      categoryLabel: story.categoryLabel || '',
      title: story.title || '',
      excerpt: story.excerpt || '',
      quote: story.quote || '',
      content: story.content || '',
      tipTitle: story.tipTitle || '',
      tipContent: story.tipContent || '',
      authorName: story.authorName || '',
      authorRole: story.authorRole || '',
      readMinutes: story.readMinutes || 3,
      skillLevel: story.skillLevel || 'Trung cấp',
      coverImageUrl: story.coverImageUrl || '',
      isActive: Boolean(story.isActive),
    });
    setStoryModalOpen(true);
  };

  const handleSaveStory = async (e) => {
    e.preventDefault();
    if (!storyForm.title.trim() || !storyForm.content.trim()) {
      toast.warning('Vui lòng nhập tiêu đề và nội dung chi tiết bài viết.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...storyForm,
        readMinutes: Number(storyForm.readMinutes) || 3,
      };
      if (editingStoryId) {
        await exploreCmsService.updateStory(editingStoryId, payload);
        toast.success('Đã cập nhật bài viết Góc Bếp Trưởng!');
      } else {
        await exploreCmsService.createStory(payload);
        toast.success('Đã tạo bài viết mới!');
      }
      setStoryModalOpen(false);
      invalidateAllCms();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể lưu bài viết.');
    } finally {
      setSaving(false);
    }
  };

  const handleActivateStory = async (id) => {
    try {
      await exploreCmsService.activateStory(id);
      invalidateAllCms();
      toast.success('Đã chọn bài viết này hiển thị ngoài Trang Khám phá!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể kích hoạt bài viết.');
    }
  };

  const handleConfirmDeleteStory = async () => {
    if (!deleteTarget) return;
    try {
      await exploreCmsService.deleteStory(deleteTarget.id);
      invalidateAllCms();
      toast.success('Đã xóa bài viết.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Không thể xóa bài viết.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleCoverFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.warning('Vui lòng chọn đúng định dạng file ảnh.');
      return;
    }
    setUploadingImage(true);
    try {
      const res = await exploreCmsService.uploadImage(file);
      const url = res?.imageUrl;
      if (url) {
        setStoryForm((prev) => ({ ...prev, coverImageUrl: url }));
        toast.success('Đã tải ảnh bìa từ máy lên thành công!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Tải ảnh thất bại. Vui lòng thử lại.');
    } finally {
      setUploadingImage(false);
    }
  };

  const stories = cmsQuery.data?.stories || [];
  const candidateRecipes = publicRecipesQuery.data?.data?.content || [];

  return (
    <div className={s.page}>
      {/* Header */}
      <div className={s.header}>
        <div className={s.headerTopRow}>
          <div className={s.titleRow}>
            <h1 className={s.title}>Quản lý Trang Khám Phá</h1>
            <span className={s.titleBadge}>
              <Compass size={13} /> Explore CMS
            </span>
          </div>

          <Link to="/" target="_blank" rel="noopener noreferrer" className={s.previewLink}>
            Xem trước Trang Khám phá <ArrowUpRight size={14} />
          </Link>
        </div>

        <p className={s.subtitle}>
          Điều chỉnh nội dung Hero, ghim món Tâm điểm và quản lý bài viết Góc Bếp Trưởng cho khách vãng lai.
        </p>
      </div>

      {/* Tabs */}
      <div className={s.tabsBar} role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'hero'}
          className={`${s.tabBtn} ${activeTab === 'hero' ? s.tabActive : ''}`}
          onClick={() => setActiveTab('hero')}
        >
          <Layout size={16} /> Hero & Bố cục
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'spotlight'}
          className={`${s.tabBtn} ${activeTab === 'spotlight' ? s.tabActive : ''}`}
          onClick={() => setActiveTab('spotlight')}
        >
          <Sparkles size={16} /> Món Tâm điểm ({pinnedRecipes.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'stories'}
          className={`${s.tabBtn} ${activeTab === 'stories' ? s.tabActive : ''}`}
          onClick={() => setActiveTab('stories')}
        >
          <BookOpen size={16} /> Góc Bếp Trưởng ({stories.length})
        </button>
      </div>

      {/* TAB 1: Hero & Layout */}
      {activeTab === 'hero' && (
        <form onSubmit={handleSaveSiteConfig} className={s.panel}>
          <div className={s.panelHeader}>
            <div>
              <h2 className={s.panelTitle}>Nội dung Hero & Thẻ giới thiệu</h2>
              <p className={s.panelDesc}>Chỉnh sửa tiêu đề đầu trang và bật/tắt các khối hiển thị trên trang Khám phá.</p>
            </div>
            <button type="submit" disabled={saving} className={s.btnPrimary}>
              <Save size={16} /> {saving ? 'Đang lưu...' : 'Lưu cấu hình'}
            </button>
          </div>

          <div className={s.grid2}>
            <div className={s.field}>
              <label className={s.label} htmlFor="hero-badge">Nhãn trên tiêu đề (Badge)</label>
              <input
                id="hero-badge"
                className={s.input}
                value={heroForm.badgeText}
                onChange={(e) => setHeroForm({ ...heroForm, badgeText: e.target.value })}
              />
            </div>
            <div className={s.field}>
              <label className={s.label} htmlFor="hero-title">Tiêu đề chính (Hero Headline)</label>
              <input
                id="hero-title"
                className={s.input}
                value={heroForm.title}
                onChange={(e) => setHeroForm({ ...heroForm, title: e.target.value })}
              />
            </div>
          </div>

          <div className={s.field}>
            <label className={s.label} htmlFor="hero-subtitle">Mô tả phụ (Hero Subtitle)</label>
            <textarea
              id="hero-subtitle"
              className={s.textarea}
              value={heroForm.subtitle}
              onChange={(e) => setHeroForm({ ...heroForm, subtitle: e.target.value })}
            />
          </div>

          <div className={s.grid2}>
            <div className={s.field}>
              <label className={s.label} htmlFor="ai-card-title">Tiêu đề thẻ AI (Cột phải Bento)</label>
              <input
                id="ai-card-title"
                className={s.input}
                value={heroForm.aiCardTitle}
                onChange={(e) => setHeroForm({ ...heroForm, aiCardTitle: e.target.value })}
              />
            </div>
            <div className={s.field}>
              <label className={s.label} htmlFor="guest-card-title">Tiêu đề thẻ Khách vãng lai</label>
              <input
                id="guest-card-title"
                className={s.input}
                value={heroForm.guestCardTitle}
                onChange={(e) => setHeroForm({ ...heroForm, guestCardTitle: e.target.value })}
              />
            </div>
          </div>

          <div className={s.grid2}>
            <div className={s.field}>
              <label className={s.label} htmlFor="ai-card-desc">Mô tả thẻ AI</label>
              <textarea
                id="ai-card-desc"
                className={s.textarea}
                value={heroForm.aiCardDescription}
                onChange={(e) => setHeroForm({ ...heroForm, aiCardDescription: e.target.value })}
              />
            </div>
            <div className={s.field}>
              <label className={s.label} htmlFor="guest-card-desc">Mô tả thẻ Khách vãng lai</label>
              <textarea
                id="guest-card-desc"
                className={s.textarea}
                value={heroForm.guestCardDescription}
                onChange={(e) => setHeroForm({ ...heroForm, guestCardDescription: e.target.value })}
              />
            </div>
          </div>

          <div>
            <h3 className={s.label} style={{ marginBottom: '0.65rem' }}>Bật / Tắt các khối hiển thị trên Trang Khám phá</h3>
            <div className={s.switchGrid}>
              <label className={s.switchCard}>
                <div className={s.switchInfo}>
                  <strong>Khối Tâm điểm (Bento Spotlight)</strong>
                  <span>Carousel món nổi bật & 2 thẻ tiện ích</span>
                </div>
                <input
                  type="checkbox"
                  className={s.toggleInput}
                  checked={layoutForm.showSpotlight}
                  onChange={(e) => setLayoutForm({ ...layoutForm, showSpotlight: e.target.checked })}
                />
              </label>

              <label className={s.switchCard}>
                <div className={s.switchInfo}>
                  <strong>Chủ đề ẩm thực & Thanh trượt món</strong>
                  <span>7 thẻ chủ đề gợi ý + bộ lọc nhanh</span>
                </div>
                <input
                  type="checkbox"
                  className={s.toggleInput}
                  checked={layoutForm.showTopics}
                  onChange={(e) => setLayoutForm({ ...layoutForm, showTopics: e.target.checked })}
                />
              </label>

              <label className={s.switchCard}>
                <div className={s.switchInfo}>
                  <strong>Góc Bếp Trưởng (Editorial Banner)</strong>
                  <span>Banner bài viết mẹo & kỹ thuật nấu nướng</span>
                </div>
                <input
                  type="checkbox"
                  className={s.toggleInput}
                  checked={layoutForm.showEditorial}
                  onChange={(e) => setLayoutForm({ ...layoutForm, showEditorial: e.target.checked })}
                />
              </label>

              <label className={s.switchCard}>
                <div className={s.switchInfo}>
                  <strong>Món ăn mới nhất được đăng tải</strong>
                  <span>Lưới công thức cộng đồng mới chia sẻ</span>
                </div>
                <input
                  type="checkbox"
                  className={s.toggleInput}
                  checked={layoutForm.showLatest}
                  onChange={(e) => setLayoutForm({ ...layoutForm, showLatest: e.target.checked })}
                />
              </label>
            </div>
          </div>
        </form>
      )}

      {/* TAB 2: Spotlight Recipes */}
      {activeTab === 'spotlight' && (
        <div className={s.panel}>
          <div className={s.panelHeader}>
            <div>
              <h2 className={s.panelTitle}>Cấu hình Món Tâm điểm (#1 Bento)</h2>
              <p className={s.panelDesc}>Chọn tự động theo lượt thích hoặc ghim thủ công tối đa 5 công thức PUBLIC.</p>
            </div>
            <button type="button" onClick={handleSaveSpotlight} disabled={saving} className={s.btnPrimary}>
              <Save size={16} /> {saving ? 'Đang lưu...' : 'Lưu Tâm điểm'}
            </button>
          </div>

          <div className={s.modeSelector}>
            <button
              type="button"
              onClick={() => setSpotlightMode('AUTO')}
              className={`${s.modeCard} ${spotlightMode === 'AUTO' ? s.modeCardActive : ''}`}
            >
              <strong>Tự động theo Lượt thích (AUTO)</strong>
              <p className={s.panelDesc}>Hệ thống tự lấy Top 3 món công khai nhiều lượt thích nhất.</p>
            </button>
            <button
              type="button"
              onClick={() => setSpotlightMode('MANUAL')}
              className={`${s.modeCard} ${spotlightMode === 'MANUAL' ? s.modeCardActive : ''}`}
            >
              <strong>Admin ghim thủ công (MANUAL)</strong>
              <p className={s.panelDesc}>Hiển thị đúng danh sách công thức và thứ tự do Admin chọn.</p>
            </button>
          </div>

          <div className={s.field}>
            <label className={s.label} htmlFor="spotlight-badge">Nhãn huy hiệu cho món #1</label>
            <input
              id="spotlight-badge"
              className={s.input}
              value={spotlightBadge}
              onChange={(e) => setSpotlightBadge(e.target.value)}
              placeholder="VD: 👑 #1 Tâm điểm tuần này"
            />
          </div>

          {spotlightMode === 'MANUAL' && (
            <div className={s.grid2}>
              <div>
                <h3 className={s.label} style={{ marginBottom: '0.5rem' }}>
                  Danh sách đang ghim ({pinnedRecipes.length}/5)
                </h3>
                {pinnedRecipes.length === 0 ? (
                  <div className={s.switchCard}>
                    <span>Chưa chọn công thức nào. Hãy chọn từ cột bên phải.</span>
                  </div>
                ) : (
                  <div className={s.pinnedList}>
                    {pinnedRecipes.map((recipe, idx) => (
                      <div key={recipe.id} className={s.pinnedItem}>
                        <div className={s.pinnedMeta}>
                          <span className={s.rankBadge}>#{idx + 1}</span>
                          {recipe.imageUrl && <img src={recipe.imageUrl} alt={recipe.title} className={s.thumb} />}
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ display: 'block', fontSize: '0.9rem' }}>{recipe.title}</strong>
                            <span style={{ fontSize: '0.78rem', color: '#78716c' }}>
                              ID #{recipe.id} • {recipe.likeCount || 0} thích
                            </span>
                          </div>
                        </div>
                        <div className={s.itemActions}>
                          <button
                            type="button"
                            className={s.btnSecondary}
                            onClick={() => handleMovePinned(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Đưa lên"
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            type="button"
                            className={s.btnSecondary}
                            onClick={() => handleMovePinned(idx, 1)}
                            disabled={idx === pinnedRecipes.length - 1}
                            aria-label="Đưa xuống"
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button
                            type="button"
                            className={s.btnDanger}
                            onClick={() => handleRemovePinned(recipe.id)}
                            aria-label={`Bỏ ghim ${recipe.title}`}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className={s.label} style={{ marginBottom: '0.5rem' }}>
                  Chọn từ công thức PUBLIC
                </h3>
                <div style={{ position: 'relative', marginBottom: '0.65rem' }}>
                  <Search
                    size={15}
                    style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#8b716c' }}
                  />
                  <input
                    className={s.input}
                    style={{ paddingLeft: '2.2rem' }}
                    value={recipeSearch}
                    onChange={(e) => setRecipeSearch(e.target.value)}
                    placeholder="Tìm tên món ăn công khai..."
                  />
                </div>
                <div className={s.recipePickerList}>
                  {candidateRecipes.map((recipe) => {
                    const alreadyPinned = pinnedRecipes.some((p) => p.id === recipe.id);
                    return (
                      <div key={recipe.id} className={s.pickerItem}>
                        <div className={s.pinnedMeta}>
                          {recipe.imageUrl && <img src={recipe.imageUrl} alt={recipe.title} className={s.thumb} />}
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ display: 'block', fontSize: '0.88rem' }}>{recipe.title}</strong>
                            <span style={{ fontSize: '0.76rem', color: '#78716c' }}>
                              {recipe.author?.displayName || recipe.author?.username || 'Tác giả'} • {recipe.likeCount || 0} thích
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className={s.btnSecondary}
                          disabled={alreadyPinned}
                          onClick={() => handleAddPinned(recipe)}
                        >
                          {alreadyPinned ? 'Đã ghim' : '+ Ghim'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Editorial Stories */}
      {activeTab === 'stories' && (
        <div className={s.panel}>
          <div className={s.panelHeader}>
            <div>
              <h2 className={s.panelTitle}>Bài viết Góc Bếp Trưởng</h2>
              <p className={s.panelDesc}>Chỉ 1 bài viết đang kích hoạt (Active) được hiển thị trên banner Trang Khám phá.</p>
            </div>
            <button type="button" onClick={openCreateStory} className={s.btnPrimary}>
              <Plus size={16} /> Tạo bài viết mới
            </button>
          </div>

          {stories.length === 0 ? (
            <div className={s.switchCard}>
              <span>
                Chưa có bài viết CMS nào — Trang Khám phá đang hiển thị bài viết mặc định (Chef Tuấn Anh). Hãy bấm &quot;Tạo bài viết mới&quot; để thay đổi.
              </span>
            </div>
          ) : (
            <div className={s.storyList}>
              {stories.map((story) => (
                <div key={story.id} className={s.storyCard}>
                  <div className={s.pinnedMeta}>
                    {story.coverImageUrl && (
                      <img src={story.coverImageUrl} alt={story.title} className={s.thumb} />
                    )}
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '0.96rem' }}>{story.title}</strong>
                        {story.isActive ? (
                          <span className={s.activePill}>
                            <CheckCircle2 size={12} /> Đang hiển thị
                          </span>
                        ) : (
                          <span className={s.draftPill}>Lưu trữ</span>
                        )}
                      </div>
                      <span style={{ fontSize: '0.8rem', color: '#78716c' }}>
                        {story.authorName} • {story.readMinutes || 3} phút đọc • {story.categoryLabel}
                      </span>
                    </div>
                  </div>

                  <div className={s.itemActions}>
                    {!story.isActive && (
                      <button
                        type="button"
                        className={s.btnSecondary}
                        onClick={() => handleActivateStory(story.id)}
                      >
                        <CheckCircle2 size={14} /> Hiển thị
                      </button>
                    )}
                    <button
                      type="button"
                      className={s.btnSecondary}
                      onClick={() => openEditStory(story)}
                      aria-label={`Sửa ${story.title}`}
                    >
                      <Pencil size={14} /> Sửa
                    </button>
                    <button
                      type="button"
                      className={s.btnDanger}
                      onClick={() => setDeleteTarget(story)}
                      aria-label={`Xóa ${story.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal tạo/sửa Editorial Story */}
      {storyModalOpen && (
        <div className={s.modalBackdrop} onClick={() => setStoryModalOpen(false)}>
          <form
            className={s.modalBox}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveStory}
          >
            <div className={s.modalHeader}>
              <div>
                <h3 className={s.panelTitle}>
                  {editingStoryId ? 'Chỉnh sửa bài viết Góc Bếp Trưởng' : 'Thêm bài viết Góc Bếp Trưởng'}
                </h3>
                <p className={s.panelDesc}>Thông tin hiển thị ngoài Banner và nội dung chi tiết khi người dùng bấm đọc.</p>
              </div>
              <button type="button" className={s.btnSecondary} onClick={() => setStoryModalOpen(false)} aria-label="Đóng modal">
                <X size={16} />
              </button>
            </div>

            <div className={s.modalScrollBody}>
              <div className={s.modalColumns}>
                {/* Cột trái: Ảnh bìa, Thông tin hiển thị Banner & Tác giả */}
                <div className={s.modalCol}>
                  <div className={s.field}>
                    <label className={s.label} htmlFor="story-cover-upload">Ảnh bìa bài viết (Chọn ảnh trên máy)</label>
                    <div className={s.imageUploadBox}>
                      {storyForm.coverImageUrl ? (
                        <img
                          src={storyForm.coverImageUrl}
                          alt="Xem trước ảnh bìa"
                          className={s.imagePreviewLarge}
                        />
                      ) : (
                        <div
                          className={s.imagePreviewLarge}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8b716c', background: '#f6ece5' }}
                        >
                          <ImageIcon size={24} />
                        </div>
                      )}
                      <div className={s.uploadControls}>
                        <label htmlFor="story-cover-upload" className={s.btnSecondary}>
                          <Upload size={14} />
                          {uploadingImage ? 'Đang tải ảnh lên...' : (storyForm.coverImageUrl ? 'Đổi ảnh khác' : 'Chọn ảnh từ máy')}
                        </label>
                        <input
                          id="story-cover-upload"
                          type="file"
                          accept="image/*"
                          className={s.hiddenFileInput}
                          disabled={uploadingImage}
                          onChange={handleCoverFileChange}
                        />
                        {storyForm.coverImageUrl && (
                          <button
                            type="button"
                            className={s.btnDanger}
                            onClick={() => setStoryForm((prev) => ({ ...prev, coverImageUrl: '' }))}
                            aria-label="Xóa ảnh bìa"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className={s.field}>
                    <label className={s.label}>Chuyên mục</label>
                    <input
                      className={s.input}
                      value={storyForm.categoryLabel}
                      onChange={(e) => setStoryForm({ ...storyForm, categoryLabel: e.target.value })}
                    />
                  </div>

                  <div className={s.field}>
                    <label className={s.label}>Tiêu đề bài viết *</label>
                    <input
                      className={s.input}
                      required
                      value={storyForm.title}
                      onChange={(e) => setStoryForm({ ...storyForm, title: e.target.value })}
                    />
                  </div>

                  <div className={s.field}>
                    <label className={s.label}>Tóm tắt hiển thị trên Banner</label>
                    <textarea
                      className={s.textarea}
                      style={{ minHeight: '84px' }}
                      value={storyForm.excerpt}
                      onChange={(e) => setStoryForm({ ...storyForm, excerpt: e.target.value })}
                    />
                  </div>

                  <div className={s.grid2}>
                    <div className={s.field}>
                      <label className={s.label}>Tác giả</label>
                      <input
                        className={s.input}
                        value={storyForm.authorName}
                        onChange={(e) => setStoryForm({ ...storyForm, authorName: e.target.value })}
                      />
                    </div>
                    <div className={s.field}>
                      <label className={s.label}>Vai trò tác giả</label>
                      <input
                        className={s.input}
                        value={storyForm.authorRole}
                        onChange={(e) => setStoryForm({ ...storyForm, authorRole: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className={s.grid2}>
                    <div className={s.field}>
                      <label className={s.label}>Thời gian đọc (phút)</label>
                      <input
                        type="number"
                        min={1}
                        className={s.input}
                        value={storyForm.readMinutes}
                        onChange={(e) => setStoryForm({ ...storyForm, readMinutes: e.target.value })}
                      />
                    </div>
                    <div className={s.field}>
                      <label className={s.label}>Cấp độ kỹ năng</label>
                      <input
                        className={s.input}
                        value={storyForm.skillLevel}
                        onChange={(e) => setStoryForm({ ...storyForm, skillLevel: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* Cột phải: Trích dẫn, Nội dung chi tiết & Mẹo bếp trưởng */}
                <div className={s.modalCol}>
                  <div className={s.field}>
                    <label className={s.label}>Trích dẫn mở đầu (tuỳ chọn)</label>
                    <input
                      className={s.input}
                      value={storyForm.quote}
                      onChange={(e) => setStoryForm({ ...storyForm, quote: e.target.value })}
                    />
                  </div>

                  <div className={s.field}>
                    <label className={s.label}>Nội dung chi tiết * (Ngăn cách các đoạn bằng 1 dòng trống)</label>
                    <textarea
                      className={s.textarea}
                      style={{ minHeight: '240px' }}
                      required
                      value={storyForm.content}
                      onChange={(e) => setStoryForm({ ...storyForm, content: e.target.value })}
                    />
                  </div>

                  <div className={s.field}>
                    <label className={s.label}>Tiêu đề mẹo cuối bài</label>
                    <input
                      className={s.input}
                      value={storyForm.tipTitle}
                      onChange={(e) => setStoryForm({ ...storyForm, tipTitle: e.target.value })}
                    />
                  </div>

                  <div className={s.field}>
                    <label className={s.label}>Nội dung mẹo cuối bài</label>
                    <textarea
                      className={s.textarea}
                      style={{ minHeight: '76px' }}
                      value={storyForm.tipContent}
                      onChange={(e) => setStoryForm({ ...storyForm, tipContent: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className={s.modalFooter}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  className={s.toggleInput}
                  checked={storyForm.isActive}
                  onChange={(e) => setStoryForm({ ...storyForm, isActive: e.target.checked })}
                />
                Hiển thị bài viết này ngay trên Trang Khám phá
              </label>

              <div className={s.modalFooterActions}>
                <button type="button" className={s.btnSecondary} onClick={() => setStoryModalOpen(false)}>
                  Hủy
                </button>
                <button type="submit" disabled={saving || uploadingImage} className={s.btnPrimary}>
                  <Save size={15} /> {saving ? 'Đang lưu...' : 'Lưu bài viết'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Xóa bài viết Góc Bếp Trưởng?"
        message={`Bạn có chắc chắn muốn xóa bài viết "${deleteTarget?.title || ''}" không?`}
        confirmText="Xóa bài viết"
        variant="danger"
        onConfirm={handleConfirmDeleteStory}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
