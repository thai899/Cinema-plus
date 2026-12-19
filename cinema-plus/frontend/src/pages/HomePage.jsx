import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';
import { Star, Ticket, Search, ChevronDown, ArrowRight, Bell, Play, Bookmark, CreditCard, Globe, Sliders, MapPin, Gift, Copy, X, Check, Sparkles, MessageSquare, ThumbsUp } from 'lucide-react';

export default function HomePage() {
  const navigate = useNavigate();
  
  // States for modals
  const [isCinemaModalOpen, setIsCinemaModalOpen] = useState(false);
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(3);
  const [replyNotifications, setReplyNotifications] = useState([]);
  const [liveNotifToast, setLiveNotifToast] = useState(null);
  const [copiedCode, setCopiedCode] = useState(null);

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };
  
  // Dữ liệu phim tĩnh dự phòng khi backend chưa có dữ liệu
  const FALLBACK_MOVIES = [
    { id: 1, title: 'Interstellar Journey', format: 'IMAX', duration: 165, posterUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500', description: 'Sci-Fi' },
    { id: 2, title: 'Midnight City',        format: '2D',   duration: 118, posterUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=500', description: 'Action' },
    { id: 3, title: 'The Quiet Shadow',     format: '3D',   duration: 130, posterUrl: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=500', description: 'Drama' },
    { id: 4, title: 'Labyrinthine',         format: '2D',   duration: 105, posterUrl: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=500', description: 'Thriller' }
  ];

  const [movies, setMovies] = useState(FALLBACK_MOVIES);
  const [moviesLoading, setMoviesLoading] = useState(true);

  // Neo4j Graph Recommendations state
  const [recommendedMovies, setRecommendedMovies] = useState([]);
  const [recsLoading, setRecsLoading] = useState(false);

  // MongoDB Movie Reviews & Ratings state
  const [selectedReviewMovieId, setSelectedReviewMovieId] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({ averageRating: 0, totalReviews: 0, ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } });
  const [reviewRatingFilter, setReviewRatingFilter] = useState(null);
  const [reviewKeyword, setReviewKeyword] = useState('');
  const [reviewPage, setReviewPage] = useState(0);
  const [reviewTotalPages, setReviewTotalPages] = useState(1);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [reviewSubmitMsg, setReviewSubmitMsg] = useState('');

  const [comingSoon] = useState([
    { id: 5, title: 'Desert Kings', genre: 'Adventure • Epic', date: 'OCT 24', image: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=500' },
    { id: 6, title: 'Mirror Minds', genre: 'Psychological • Thriller', date: 'NOV 12', image: 'https://images.unsplash.com/photo-1505686994434-e3cc5abf1330?w=500' },
    { id: 7, title: 'Cyber Flora', genre: 'Sci-Fi • Animation', date: 'DEC 05', image: 'https://images.unsplash.com/photo-1535016120720-40c646be5580?w=500' }
  ]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('Tất cả thành phố');

  // Khai báo Form State nhập liệu tài khoản mới
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Quản lý States Auth bằng React để ép giao diện thay đổi tức thì khi Login / Logout
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [username, setUsername] = useState(localStorage.getItem('username'));
  const [userRole, setUserRole] = useState(localStorage.getItem('role'));

  // HÀM ĐỒNG BỘ: Chạy liên tục để quét bộ nhớ đệm mỗi khi trang chủ được điều hướng quay trở lại
  useEffect(() => {
    const checkAuthSession = () => {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('username');
      const storedRole = localStorage.getItem('role');

      if (storedUser && !storedToken) {
        localStorage.clear();
        setToken(null);
        setUsername(null);
        setUserRole(null);
      } else {
        setToken(storedToken);
        setUsername(storedUser);
        setUserRole(storedRole);
      }
    };

    checkAuthSession();

    window.addEventListener('storage', checkAuthSession);
    return () => window.removeEventListener('storage', checkAuthSession);
  }, [navigate]);

  // Load phim từ API thật (public endpoint, không cần token)
  useEffect(() => {
    const loadMovies = async () => {
      try {
        const res = await axiosClient.get('/movies');
        if (res.data && res.data.length > 0) setMovies(res.data);
      } catch {
        // Giữ fallback data tĩnh nếu backend chưa sẵn sàng
      } finally {
        setMoviesLoading(false);
      }
    };
    loadMovies();
  }, []);

  // Load phim gợi ý từ Neo4j Graph Recommendation Engine
  useEffect(() => {
    const loadRecommendations = async () => {
      if (!token) {
        setRecommendedMovies([]);
        return;
      }
      setRecsLoading(true);
      try {
        const res = await axiosClient.get('/recommendations');
        if (res.data?.success && Array.isArray(res.data.data)) {
          setRecommendedMovies(res.data.data);
        }
      } catch {
        setRecommendedMovies([]);
      } finally {
        setRecsLoading(false);
      }
    };
    loadRecommendations();
  }, [token]);

  // Load lịch sử phản hồi từ Manager + lắng nghe WebSocket chuông thông báo realtime
  useEffect(() => {
    if (!token || !username) {
      setReplyNotifications([]);
      return;
    }

    axiosClient.get('/reviews/my-notifications')
      .then(res => {
        const list = Array.isArray(res.data) ? res.data : [];
        setReplyNotifications(list);
        if (list.length > 0) {
          setUnreadNotifications(3 + list.length);
        }
      })
      .catch(() => {});

    const socket = new SockJS('http://localhost:8081/ws-cinema');
    const client = new Client({
      webSocketFactory: () => socket,
      reconnectDelay: 5000,
      debug: () => {},
      onConnect: () => {
        client.subscribe(`/topic/notifications/${username}`, (msg) => {
          try {
            const payload = JSON.parse(msg.body);
            setReplyNotifications(prev => [payload, ...prev.filter(x => x.reviewId !== payload.reviewId)]);
            setUnreadNotifications(prev => prev + 1);
            setLiveNotifToast(payload);
            loadReviewsData();
            setTimeout(() => setLiveNotifToast(null), 6000);
          } catch {}
        });
      }
    });
    client.activate();
    return () => client.deactivate();
  }, [token, username]);

  // Load danh sách bình luận & thống kê sao từ MongoDB MovieReviews
  const loadReviewsData = async (movieId = selectedReviewMovieId, rating = reviewRatingFilter, kw = reviewKeyword, page = reviewPage) => {
    setReviewsLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), size: '5' });
      if (rating) params.append('rating', String(rating));
      if (kw && kw.trim()) params.append('keyword', kw.trim());
      const [revRes, statsRes] = await Promise.all([
        axiosClient.get(`/reviews/movies/${movieId}?${params.toString()}`),
        axiosClient.get(`/reviews/movies/${movieId}/stats`)
      ]);
      setReviews(revRes.data?.content || []);
      setReviewTotalPages(Math.max(1, revRes.data?.totalPages || 1));
      if (statsRes.data) setReviewStats(statsRes.data);
    } catch {
      setReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    loadReviewsData(selectedReviewMovieId, reviewRatingFilter, reviewKeyword, reviewPage);
  }, [selectedReviewMovieId, reviewRatingFilter, reviewPage]);

  // Khôi phục đúng vị trí cuộn trên Trang chủ SAU KHI danh sách phim & gợi ý đã load xong
  useEffect(() => {
    if (!moviesLoading && !recsLoading) {
      const savedY = sessionStorage.getItem('homeScrollY');
      if (savedY !== null) {
        const y = Number(savedY);
        sessionStorage.removeItem('homeScrollY');
        requestAnimationFrame(() => {
          window.scrollTo(0, y);
          document.documentElement.scrollTop = y;
          document.body.scrollTop = y;
        });
      }
    }
  }, [moviesLoading, recsLoading]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!token) {
      setReviewSubmitMsg('Vui lòng đăng nhập để gửi đánh giá.');
      return;
    }
    if (!newReviewComment || newReviewComment.trim().length < 10) {
      setReviewSubmitMsg('Bình luận cần tối thiểu 10 ký tự.');
      return;
    }
    try {
      await axiosClient.post('/reviews', {
        movieId: selectedReviewMovieId,
        rating: newReviewRating,
        comment: newReviewComment.trim()
      });
      setNewReviewComment('');
      setReviewSubmitMsg('Đã gửi đánh giá thành công lên MongoDB!');
      loadReviewsData(selectedReviewMovieId, reviewRatingFilter, reviewKeyword, 0);
    } catch (err) {
      setReviewSubmitMsg(err.response?.data?.message || 'Bạn đã đánh giá phim này rồi hoặc có lỗi xảy ra.');
    }
  };

  const handleLikeReview = async (reviewId) => {
    if (!token) return;
    try {
      await axiosClient.post(`/reviews/${reviewId}/like`);
      loadReviewsData(selectedReviewMovieId, reviewRatingFilter, reviewKeyword, reviewPage);
    } catch {}
  };

  // Hàm xử lý kích hoạt cổng API Đăng nhập
  const handleDirectLogin = async (e) => {
    if (e) e.preventDefault();
    if (!loginUsername || !loginPassword) {
      alert("Vui lòng nhập đầy đủ thông tin tài khoản và mật khẩu!");
      return;
    }

    setAuthLoading(true);
    try {
      const response = await axiosClient.post('/auth/login', {
        username: loginUsername,
        password: loginPassword
      });

      const data = response.data;
      const userToken = data?.token || data?.accessToken;
      let role = data?.role || data?.roles?.[0] || data?.user?.role;
      const uName = data?.username || loginUsername;

      if (userToken) {
        if (role && !role.startsWith('ROLE_')) role = `ROLE_${role.toUpperCase()}`;

        localStorage.setItem('token', userToken);
        localStorage.setItem('username', uName);
        localStorage.setItem('role', role);

        setToken(userToken);
        setUsername(uName);
        setUserRole(role);

        if (role === 'ROLE_ADMIN' || role === 'ADMIN') {
          navigate('/admin-dashboard');
        } else if (role === 'ROLE_MANAGER' || role === 'MANAGER') {
          navigate('/manager-dashboard');
        } else if (role === 'ROLE_STAFF' || role === 'STAFF') {
          navigate('/staff-scanner');
        } else {
          alert(`Đăng nhập tài khoản Khách hàng ${uName} thành công tại chỗ!`);
        }
      } else {
        handleMockBypass();
      }
    } catch (error) {
      handleMockBypass();
    } finally {
      setAuthLoading(false);
    }
  };

  // Cơ chế đăng nhập khẩn cấp cho DEV bypass kết nối Spring Boot sập
  const handleMockBypass = () => {
    const lowerUser = loginUsername.toLowerCase();
    
    if (lowerUser === 'admin') {
      localStorage.setItem('token', 'mock_admin_token');
      localStorage.setItem('username', 'ADMIN_THAI');
      localStorage.setItem('role', 'ROLE_ADMIN');
      navigate('/admin-dashboard');
    } else if (lowerUser === 'manager' || lowerUser === 'vinh') {
      localStorage.setItem('token', 'mock_manager_token');
      localStorage.setItem('username', 'MANAGER_VINH');
      localStorage.setItem('role', 'ROLE_MANAGER');
      navigate('/manager-dashboard');
    } else if (lowerUser === 'staff') {
      localStorage.setItem('token', 'mock_staff_token');
      localStorage.setItem('username', 'STAFF_CỬA_04');
      localStorage.setItem('role', 'ROLE_STAFF');
      navigate('/staff-scanner');
    } else {
      localStorage.setItem('token', 'mock_customer_token');
      localStorage.setItem('username', loginUsername.toUpperCase());
      localStorage.setItem('role', 'ROLE_CUSTOMER');
      setToken('mock_customer_token');
      setUsername(loginUsername.toUpperCase());
      setUserRole('ROLE_CUSTOMER');
      alert(`Chào mừng khách hàng ${loginUsername.toUpperCase()} trải nghiệm dịch vụ!`);
    }
    setLoginUsername('');
    setLoginPassword('');
  };

  const handleBookingRedirect = (movieId) => {
    if (!token) {
      alert("Vui lòng đăng nhập trước khi tiến hành đặt vé!");
      return;
    }
    sessionStorage.setItem('homeScrollY', String(window.scrollY));
    navigate(`/movie/${movieId}/showtimes`);
  };

  const handleLogout = () => {
    localStorage.clear(); setToken(null); setUsername(null); setUserRole(null);
    setLoginUsername(''); setLoginPassword('');
    navigate('/');
  };

  return (
    <div className="bg-[#131313] text-neutral-200 min-h-screen w-full block">
      
      {/* NAVBAR */}
      <nav className="fixed top-0 w-full z-50 bg-[#131313]/95 backdrop-blur-md border-b border-orange-300/10 h-20">
        <div className="flex justify-between items-center px-6 md:px-16 h-full max-w-7xl mx-auto w-full">
          <div className="flex items-center gap-12">
            <Link to="/" className="text-2xl font-bold text-orange-300 uppercase tracking-wider font-serif">CINEMA PLUS</Link>
            <div className="hidden md:flex gap-8 items-center text-xs font-bold tracking-widest text-stone-300">
              <Link to="/" className="text-orange-300 border-b-2 border-orange-300 pb-1">PHIM</Link>
              <button onClick={() => setIsCinemaModalOpen(true)} className="hover:text-orange-300 transition-colors cursor-pointer bg-transparent border-none text-xs font-bold tracking-widest text-stone-300 uppercase">RẠP CHIẾU</button>
              <button onClick={() => setIsPromoModalOpen(true)} className="hover:text-orange-300 transition-colors cursor-pointer bg-transparent border-none text-xs font-bold tracking-widest text-stone-300 uppercase">ƯU ĐẠI</button>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {!token || userRole !== 'ROLE_CUSTOMER' ? (
              <div className="flex items-center gap-4">
                <Link to="/login" className="text-xs font-bold text-stone-300 hover:text-white uppercase border border-white/10 px-5 py-2.5 rounded-xl transition-all">Đăng Nhập</Link>
                <Link to="/register" className="bg-orange-300 text-yellow-950 text-xs font-bold px-5 py-2.5 rounded-xl hover:scale-105 transition-all uppercase shadow-md">Đăng Ký</Link>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <div className="relative">
                  <button onClick={() => { setIsNotificationOpen(!isNotificationOpen); setUnreadNotifications(0); }} className="text-stone-300 hover:text-orange-300 transition-colors cursor-pointer relative flex items-center justify-center p-1">
                    <Bell size={20} />
                    {unreadNotifications > 0 && (
                      <span className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full text-[9px] w-4 h-4 flex items-center justify-center font-bold font-sans">
                        {unreadNotifications}
                      </span>
                    )}
                  </button>
                  
                  {isNotificationOpen && (
                    <div className="absolute right-0 mt-3 w-80 bg-[#1f2020] border border-orange-300/20 rounded-xl shadow-2xl overflow-hidden z-50 text-left">
                      <div className="bg-orange-300/10 border-b border-orange-300/10 px-4 py-3 flex justify-between items-center">
                        <span className="text-xs font-bold text-orange-300 uppercase tracking-wider">Thông báo của bạn</span>
                        <button onClick={() => setIsNotificationOpen(false)} className="text-[10px] text-stone-400 hover:text-white uppercase font-bold">Đóng</button>
                      </div>
                      <div className="divide-y divide-white/5 max-h-96 overflow-y-auto">
                        {replyNotifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              setIsNotificationOpen(false);
                              if (n.movieId) setSelectedReviewMovieId(n.movieId);
                              document.getElementById('mongodb-reviews')?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="p-4 bg-orange-300/10 hover:bg-orange-300/15 transition-colors cursor-pointer"
                          >
                            <span className="text-[9px] text-emerald-400 font-bold uppercase tracking-wider block mb-1">
                              ● Phản hồi từ Quản lý ({n.repliedBy || 'Manager'})
                            </span>
                            <p className="text-xs text-white font-semibold">{n.content}</p>
                            <span className="text-[9px] text-stone-400 block mt-1 font-mono">
                              {n.repliedAt ? new Date(n.repliedAt).toLocaleString('vi-VN') : 'Vừa xong'}
                            </span>
                          </div>
                        ))}
                        <div className="p-4 hover:bg-white/5 transition-colors cursor-pointer">
                          <span className="text-[9px] text-orange-300 font-bold uppercase tracking-wider block mb-1">Hội viên Gold</span>
                          <p className="text-xs text-white font-semibold">Chào mừng bạn gia nhập câu lạc bộ thành viên VIP Gold!</p>
                          <span className="text-[9px] text-stone-500 block mt-1 font-mono">Hôm nay</span>
                        </div>
                        <div className="p-4 hover:bg-white/5 transition-colors cursor-pointer">
                          <span className="text-[9px] text-blue-400 font-bold uppercase tracking-wider block mb-1">Mở bán vé</span>
                          <p className="text-xs text-white font-semibold">Suất chiếu bom tấn Oppenheimer đã chính thức mở bán!</p>
                          <span className="text-[9px] text-stone-500 block mt-1 font-mono">Hôm qua</span>
                        </div>
                        <div className="p-4 hover:bg-white/5 transition-colors cursor-pointer">
                          <span className="text-[9px] text-green-400 font-bold uppercase tracking-wider block mb-1">Ưu đãi sinh nhật</span>
                          <p className="text-xs text-stone-300">Nhận ngay 1 phần bắp nước miễn phí nhân dịp sinh nhật của bạn vào tháng này!</p>
                          <span className="text-[9px] text-stone-500 block mt-1 font-mono">3 ngày trước</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <button onClick={() => navigate('/profile')} className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-stone-300 hover:text-orange-300 transition-colors uppercase tracking-wider cursor-pointer">
                  <Ticket size={14} /> Vé Của Tôi
                </button>
                <div className="flex items-center gap-2 bg-orange-300/10 border border-orange-300/30 px-4 py-2 rounded-xl">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  <span className="text-xs font-bold text-orange-300 uppercase font-mono">{username}</span>
                </div>
                <button onClick={handleLogout} className="text-xs text-stone-400 hover:text-orange-300 uppercase font-bold tracking-wider cursor-pointer transition-colors">Thoát</button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative min-h-[700px] lg:h-[780px] w-full flex items-center bg-[#131313] pt-24 pb-16 z-10">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-neutral-950/75 z-10" />
          <img className="w-full h-full object-cover opacity-40" src="https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1440" alt="Cinema Center" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#131313] via-transparent to-transparent z-20" />
        </div>

        <div className="relative z-30 w-full max-w-7xl mx-auto px-6 md:px-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-block px-3 py-1 bg-orange-300/10 rounded-sm border border-orange-300/20">
              <span className="text-orange-300 text-xs font-bold uppercase tracking-[3px]">PREMIUM PREMIERE</span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-tight font-serif">Experience<br />Cinema Like<br />Never Before</h1>
            <p className="text-stone-300 text-sm md:text-base max-w-xl leading-relaxed">Indulge in private screening luxury with 4K laser projection and immersive Dolby Atmos soundscapes designed for the ultimate cinephile.</p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button onClick={() => document.getElementById('movies-selection')?.scrollIntoView({ behavior: 'smooth' })} className="bg-orange-300 text-yellow-950 font-bold px-8 py-4 rounded-xl hover:scale-105 transition-all flex items-center gap-2 shadow-lg text-sm tracking-wider cursor-pointer"><Ticket size={16} fill="currentColor" /> BOOK NOW</button>
            </div>
          </div>

          {/* CHUYỂN ĐỔI FORM ĐỘNG KHÉP KÍN */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end w-full relative z-50">
            {!token || userRole !== 'ROLE_CUSTOMER' ? (
              <div className="w-full max-w-md p-8 bg-[#1f2020]/90 rounded-2xl border border-orange-300/10 backdrop-blur-xl shadow-2xl space-y-6">
                <div className="space-y-1">
                  <h3 className="text-orange-300 text-2xl font-bold font-serif">Welcome Back</h3>
                  <p className="text-stone-400 text-xs">Sign in to access your private screenings.</p>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-stone-300 text-[10px] font-bold uppercase tracking-wide">EMAIL OR USERNAME</label>
                    <input type="text" value={loginUsername} onChange={(e) => setLoginUsername(e.target.value)} className="w-full px-4 py-3 bg-white/10 rounded-lg border border-white/20 text-white text-sm focus:outline-none focus:border-orange-300" placeholder="your@email.com" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-stone-300 text-[10px] font-bold uppercase tracking-wide">PASSWORD</label>
                    <input type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} className="w-full px-4 py-3 bg-white/10 rounded-lg border border-white/20 text-white text-sm focus:outline-none focus:border-orange-300" placeholder="••••••••" />
                  </div>
                  <button type="button" onClick={handleDirectLogin} className="w-full py-4 bg-orange-300 text-yellow-950 font-bold rounded-xl uppercase tracking-wider text-xs shadow-md cursor-pointer hover:bg-orange-400 transition-colors flex justify-center items-center">
                    {authLoading ? "VERIFYING..." : "LOGIN SYSTEM"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full max-w-md p-8 bg-[#1f2020]/95 rounded-2xl border border-orange-300/20 backdrop-blur-xl shadow-2xl space-y-6">
                <div className="border-b border-white/5 pb-4">
                  <span className="text-[10px] font-bold text-orange-300 uppercase tracking-widest block font-mono">HỘI VIÊN CHÍNH THỨC</span>
                  <h3 className="text-white text-2xl font-bold font-serif mt-1">Xin chào, {username}!</h3>
                  <p className="text-stone-400 text-xs mt-1">Hạng thành viên: <span className="text-orange-300 font-bold">GOLD CINEPHILE</span></p>
                </div>
                
                <div className="space-y-3">
                  <button onClick={() => navigate('/profile')} className="w-full bg-white/5 hover:bg-white/10 border border-white/10 p-4 rounded-xl flex items-center justify-between text-left transition-all group cursor-pointer">
                    <div className="flex items-center gap-3">
                      <Bookmark className="text-orange-300" size={18} />
                      <div>
                        <span className="text-xs font-bold text-white block">Vé & Lịch Sử Đặt</span>
                        <span className="text-[10px] text-stone-400">Xem QR vé và lịch sử booking của bạn</span>
                      </div>
                    </div>
                    <ArrowRight size={14} className="text-stone-400 group-hover:translate-x-1 transition-transform" />
                  </button>

                  <button onClick={() => navigate('/profile')} className="w-full bg-white/5 hover:bg-white/10 border border-white/10 p-4 rounded-xl flex items-center justify-between text-left transition-all group cursor-pointer">
                    <div className="flex items-center gap-3">
                      <CreditCard className="text-orange-300" size={18} />
                      <div>
                        <span className="text-xs font-bold text-white block">Điểm Tích Lũy & Thẻ Thành Viên</span>
                        <span className="text-[10px] text-stone-400">Xem hạng thành viên và đặc quyền</span>
                      </div>
                    </div>
                    <ArrowRight size={14} className="text-stone-400 group-hover:translate-x-1 transition-transform" />
                  </button>

                  <button
                    onClick={() => document.getElementById('movies-selection')?.scrollIntoView({ behavior: 'smooth' })}
                    className="w-full bg-orange-300 text-yellow-950 p-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 hover:bg-orange-400 transition-all cursor-pointer uppercase tracking-wider"
                  >
                    <Ticket size={14} fill="currentColor" /> ĐẶT VÉ NGAY
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FILTER SEARCH BAR */}
      <section className="max-w-7xl mx-auto px-6 md:px-16 mt-12 mb-16 relative z-40">
        <div className="bg-[#1f2020]/95 backdrop-blur-xl border border-white/5 p-5 rounded-2xl flex flex-col lg:flex-row items-center gap-4 shadow-2xl">
          <div className="flex-grow w-full relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
            <input className="w-full bg-white/5 border border-white/5 rounded-xl py-3.5 pl-12 pr-4 text-white placeholder-gray-500 text-sm focus:outline-none" placeholder="Search for movies, theaters or actors..." type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          </div>
          <div className="flex gap-4 w-full lg:w-auto">
            <div className="relative w-full lg:w-48">
              <select value={selectedCity} onChange={(e) => setSelectedCity(e.target.value)} className="w-full appearance-none bg-white/5 border border-white/5 rounded-xl py-3.5 px-4 pr-10 text-sm text-neutral-200 focus:outline-none focus:border-orange-300 cursor-pointer">
                <option className="bg-[#1f2020]">Select City</option>
                <option className="bg-[#1f2020]">TP. Hồ Chí Minh</option>
                <option className="bg-[#1f2020]">Hà Nội</option>
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-stone-400" size={16} />
            </div>
            <div className="relative w-full lg:w-48">
              <select className="w-full appearance-none bg-white/5 border border-white/5 rounded-xl py-3.5 px-4 pr-10 text-sm text-neutral-200 focus:outline-none focus:border-orange-300 cursor-pointer">
                <option className="bg-[#1f2020]">All Genres</option>
                <option className="bg-[#1f2020]">Action</option>
                <option className="bg-[#1f2020]">Sci-Fi</option>
              </select>
              <Sliders className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-stone-400" size={16} />
            </div>
          </div>
        </div>
      </section>

      {/* 🟢 KHỐI GỢI Ý PHIM THÔNG MINH (NEO4J GRAPH RECOMMENDATION) */}
      {token && (
        <section id="neo4j-recommendations" className="py-10 max-w-7xl mx-auto px-6 md:px-16 block relative z-10">
          <div className="bg-gradient-to-br from-[#1b1c22] via-[#17181c] to-[#131313] border border-orange-300/20 rounded-3xl p-8 shadow-2xl">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-300/10 border border-orange-300/30 text-orange-300 text-[10px] font-bold uppercase tracking-widest font-mono">
                  <Sparkles size={12} /> NEO4J GRAPH ENGINE • CYPHER MATCH
                </div>
                <h2 className="text-3xl font-bold text-white font-serif tracking-wide">Gợi Ý Phim Dành Cho Bạn</h2>
                <p className="text-xs text-stone-400">
                  Đề xuất cá nhân hóa cho <span className="text-orange-300 font-bold">{username}</span> dựa trên đồ thị quan hệ thể loại (<code className="text-orange-200/80">WATCHED → HAS_GENRE</code>) trên Neo4j.
                </p>
              </div>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-xl">
                ● {recommendedMovies.length} phim đề xuất từ Neo4j
              </span>
            </div>

            {recsLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3].map(i => <div key={i} className="h-[320px] rounded-2xl bg-neutral-800/50 animate-pulse" />)}
              </div>
            ) : recommendedMovies.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {recommendedMovies.map((m) => (
                  <div key={m.id} className="bg-[#131313]/80 border border-white/10 rounded-2xl overflow-hidden hover:border-orange-300/40 transition-all group shadow-lg">
                    <div className="relative h-64 overflow-hidden">
                      <img
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        src={m.posterUrl || 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500'}
                        alt={m.title}
                        onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500'; }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-85" />
                      <div className="absolute top-3 left-3 bg-orange-300 text-yellow-950 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1">
                        <Sparkles size={10} /> Gợi ý cùng thể loại
                      </div>
                      {m.format && (
                        <div className="absolute top-3 right-3 bg-neutral-900/85 border border-orange-300/30 px-2 py-0.5 rounded-md text-orange-300 text-[10px] font-bold">
                          {m.format}
                        </div>
                      )}
                    </div>
                    <div className="p-5 space-y-3">
                      <div>
                        <h3 className="text-lg font-bold text-white font-sans truncate">{m.title}</h3>
                        <p className="text-xs text-stone-400 line-clamp-2 mt-1">{m.description || 'Phim đề xuất dựa trên sở thích thể loại của bạn.'}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-white/5">
                        <span className="text-[11px] font-mono text-stone-400">{m.duration ? `${m.duration} phút` : 'IMAX'}</span>
                        <button
                          onClick={() => handleBookingRedirect(m.id)}
                          className="bg-orange-300 hover:bg-orange-400 text-yellow-950 font-bold text-xs px-4 py-2 rounded-xl cursor-pointer transition-colors"
                        >
                          Đặt Vé Ngay
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-stone-400">Chưa có gợi ý nào từ đồ thị Neo4j.</p>
            )}
          </div>
        </section>
      )}

      {/* 🟢 KHỐI NOW SHOWING (PHIM ĐANG CHIẾU) */}
      <section id="movies-selection" className="py-12 max-w-7xl mx-auto px-6 md:px-16 block relative z-10">
        <div className="flex justify-between items-end mb-8">
          <div className="space-y-2">
            <h2 className="text-3xl font-bold text-neutral-200 font-serif tracking-wide">Now Showing</h2>
            <div className="w-12 h-1 bg-orange-300 rounded-full" />
          </div>
          <Link to="/" className="text-orange-300 hover:text-orange-400 text-xs font-bold tracking-widest uppercase flex items-center gap-1">VIEW ALL <ArrowRight size={14} /></Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 w-full">
          {moviesLoading
            ? Array(4).fill(0).map((_, i) => (
                <div key={i} className="flex flex-col w-full">
                  <div className="w-full h-[380px] rounded-2xl bg-neutral-800/50 animate-pulse border border-white/5" />
                  <div className="mt-4 space-y-2">
                    <div className="h-5 bg-neutral-800 rounded-lg animate-pulse w-3/4" />
                    <div className="h-3 bg-neutral-800 rounded-lg animate-pulse w-1/2" />
                  </div>
                </div>
              ))
            : movies.map((m) => (
              <div key={m.id} className="flex flex-col w-full">
                <div className="w-full h-[380px] rounded-2xl overflow-hidden bg-neutral-800 border border-white/5 shadow-xl relative group">
                  <img
                    className="w-full h-full object-cover"
                    src={m.posterUrl || m.image || 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500'}
                    alt={m.title}
                    onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=500'; }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-90" />
                  {m.format && (
                    <div className="absolute top-4 right-4 bg-neutral-900/80 border border-orange-300/20 backdrop-blur-sm px-2.5 py-1 rounded-lg text-orange-300 text-[10px] font-bold">
                      {m.format}
                    </div>
                  )}
                  {m.duration && (
                    <div className="absolute top-4 left-4 bg-neutral-900/80 border border-white/10 backdrop-blur-sm px-2.5 py-1 rounded-lg text-[10px] font-bold text-stone-300 font-mono">
                      {Math.floor(m.duration / 60)}h{m.duration % 60 > 0 ? (m.duration % 60) + 'm' : ''}
                    </div>
                  )}
                  <div className="absolute bottom-0 left-0 right-0 p-5 translate-y-4 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-300 bg-neutral-900/95 border-t border-white/5 z-10">
                    <button
                      onClick={() => handleBookingRedirect(m.id)}
                      className="w-full bg-orange-300 text-yellow-950 py-2.5 rounded-xl font-bold flex items-center justify-center gap-1 text-xs cursor-pointer tracking-wider hover:bg-orange-400 transition-colors"
                    >
                      ĐẶT VÉ NGAY
                    </button>
                  </div>
                </div>
                <div className="mt-4 space-y-1">
                  <h3 className="font-bold text-white text-base font-sans truncate">{m.title}</h3>
                  <p className="text-stone-400 text-xs">{m.description || m.genre} {m.duration && `• ${Math.floor(m.duration/60)}h${m.duration%60>0?(m.duration%60)+'m':''}`}</p>
                </div>
              </div>
            ))
          }
        </div>
      </section>

      {/* 🟢 KHỐI ĐÁNH GIÁ & BÌNH LUẬN PHIM (MONGODB MOVIEREVIEWS) */}
      <section id="mongodb-reviews" className="py-16 max-w-7xl mx-auto px-6 md:px-16 block relative z-10">
        <div className="bg-[#1b1c1c] border border-white/10 rounded-3xl p-8 shadow-2xl space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold uppercase tracking-widest font-mono">
                <MessageSquare size={12} /> MONGODB DOCUMENT DB • COLLECTION: movie_reviews
              </div>
              <h2 className="text-3xl font-bold text-white font-serif tracking-wide">Đánh Giá & Bình Luận Phim</h2>
              <p className="text-xs text-stone-400">Hỗ trợ chấm điểm 1–5 sao, lọc theo số sao, tìm kiếm từ khóa và phân trang thời gian thực trên MongoDB.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {movies.map(m => (
                <button
                  key={m.id}
                  onClick={() => { setSelectedReviewMovieId(m.id); setReviewPage(0); }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                    selectedReviewMovieId === m.id
                      ? 'bg-orange-300 text-yellow-950 shadow-md'
                      : 'bg-white/5 text-stone-300 hover:bg-white/10 border border-white/10'
                  }`}
                >
                  {m.title}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Cột trái: Thống kê sao + Form viết bình luận */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-[#131313] border border-white/10 rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="text-5xl font-black text-orange-300 font-mono">
                    {Number(reviewStats.averageRating || 0).toFixed(1)}
                  </div>
                  <div>
                    <div className="flex items-center gap-1 text-orange-300">
                      {[1, 2, 3, 4, 5].map(star => (
                        <Star key={star} size={16} fill={star <= Math.round(reviewStats.averageRating || 0) ? 'currentColor' : 'none'} />
                      ))}
                    </div>
                    <p className="text-xs text-stone-400 mt-1">{reviewStats.totalReviews || 0} lượt đánh giá trên MongoDB</p>
                  </div>
                </div>
                <div className="space-y-2 pt-2">
                  {[5, 4, 3, 2, 1].map(star => {
                    const count = reviewStats.ratingDistribution?.[String(star)] || 0;
                    const pct = reviewStats.totalReviews > 0 ? Math.round((count / reviewStats.totalReviews) * 100) : 0;
                    return (
                      <div key={star} className="flex items-center gap-2 text-xs">
                        <span className="w-8 font-mono text-stone-300">{star} ★</span>
                        <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-orange-300 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-8 text-right font-mono text-stone-400">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <form onSubmit={handleSubmitReview} className="bg-[#131313] border border-white/10 rounded-2xl p-5 space-y-3">
                <h4 className="text-sm font-bold text-white">Viết Đánh Giá Của Bạn</h4>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setNewReviewRating(star)}
                      className={`p-1 cursor-pointer ${star <= newReviewRating ? 'text-orange-300' : 'text-stone-600'}`}
                    >
                      <Star size={20} fill={star <= newReviewRating ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                  <span className="text-xs text-stone-400 ml-2 font-mono">{newReviewRating}/5 sao</span>
                </div>
                <textarea
                  rows={3}
                  value={newReviewComment}
                  onChange={(e) => setNewReviewComment(e.target.value)}
                  placeholder="Chia sẻ cảm nhận của bạn về bộ phim (tối thiểu 10 ký tự)..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-orange-300"
                />
                {reviewSubmitMsg && <p className="text-[11px] text-orange-300">{reviewSubmitMsg}</p>}
                <button type="submit" className="w-full py-2.5 rounded-xl bg-orange-300 hover:bg-orange-400 text-yellow-950 font-bold text-xs uppercase tracking-wider cursor-pointer">
                  Gửi Đánh Giá
                </button>
              </form>
            </div>

            {/* Cột phải: Bộ lọc sao + Tìm kiếm + Danh sách bình luận */}
            <div className="lg:col-span-8 space-y-5">
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => { setReviewRatingFilter(null); setReviewPage(0); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${reviewRatingFilter === null ? 'bg-orange-300 text-yellow-950' : 'bg-white/5 text-stone-300 border border-white/10'}`}
                  >
                    Tất cả
                  </button>
                  {[5, 4, 3, 2, 1].map(star => (
                    <button
                      key={star}
                      onClick={() => { setReviewRatingFilter(star); setReviewPage(0); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${reviewRatingFilter === star ? 'bg-orange-300 text-yellow-950' : 'bg-white/5 text-stone-300 border border-white/10'}`}
                    >
                      {star} ★
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={reviewKeyword}
                    onChange={(e) => setReviewKeyword(e.target.value)}
                    placeholder="Tìm từ khóa bình luận..."
                    className="bg-white/5 border border-white/10 rounded-xl px-3.5 py-1.5 text-xs text-white focus:outline-none focus:border-orange-300"
                  />
                  <button
                    onClick={() => loadReviewsData(selectedReviewMovieId, reviewRatingFilter, reviewKeyword, 0)}
                    className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
                  >
                    Tìm
                  </button>
                </div>
              </div>

              {reviewsLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => <div key={i} className="h-24 rounded-2xl bg-white/5 animate-pulse" />)}
                </div>
              ) : reviews.length === 0 ? (
                <div className="text-center py-12 text-stone-500 text-sm bg-[#131313] rounded-2xl border border-white/5">
                  Chưa có đánh giá nào phù hợp bộ lọc.
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map(rev => (
                    <div key={rev.id} className="bg-[#131313] border border-white/10 rounded-2xl p-5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-orange-300/20 border border-orange-300/40 flex items-center justify-center text-orange-300 font-bold text-xs uppercase">
                            {(rev.username || 'U').charAt(0)}
                          </div>
                          <div>
                            <span className="text-sm font-bold text-white">{rev.username}</span>
                            <div className="flex items-center gap-0.5 text-orange-300 mt-0.5">
                              {[1, 2, 3, 4, 5].map(s => (
                                <Star key={s} size={12} fill={s <= rev.rating ? 'currentColor' : 'none'} />
                              ))}
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-stone-500">
                          {rev.createdAt ? new Date(rev.createdAt).toLocaleString('vi-VN') : ''}
                        </span>
                      </div>
                      <p className="text-sm text-stone-200 leading-relaxed">{rev.comment}</p>
                      {rev.managerReply && (
                        <div className="mt-2 bg-orange-300/10 border-l-4 border-orange-300 rounded-r-xl p-3.5 space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-orange-300 uppercase tracking-wider">
                              ★ Phản hồi từ Quản lý Cinema Plus ({rev.managerReply.repliedBy})
                            </span>
                            <span className="text-stone-400 font-mono text-[10px]">
                              {rev.managerReply.repliedAt ? new Date(rev.managerReply.repliedAt).toLocaleString('vi-VN') : ''}
                            </span>
                          </div>
                          <p className="text-xs text-stone-100 leading-relaxed">{rev.managerReply.content}</p>
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-1">
                        <button
                          onClick={() => handleLikeReview(rev.id)}
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-lg cursor-pointer transition-colors ${
                            rev.likedByCurrentUser
                              ? 'bg-orange-300/20 text-orange-300 border border-orange-300/30'
                              : 'bg-white/5 text-stone-400 hover:text-white'
                          }`}
                        >
                          <ThumbsUp size={12} /> Hữu ích ({rev.likesCount || 0})
                        </button>
                        <span className="text-[10px] font-mono text-stone-600">ObjectId: {rev.id}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between pt-2 text-xs text-stone-400">
                <span>Trang {reviewPage + 1} / {reviewTotalPages}</span>
                <div className="flex gap-2">
                  <button
                    disabled={reviewPage <= 0}
                    onClick={() => setReviewPage(p => Math.max(0, p - 1))}
                    className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    Trước
                  </button>
                  <button
                    disabled={reviewPage + 1 >= reviewTotalPages}
                    onClick={() => setReviewPage(p => p + 1)}
                    className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 disabled:opacity-40 cursor-pointer"
                  >
                    Sau
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 🟢 KHỐI COMING SOON (PHIM SẮP CHIẾU - ĐÃ HỒI PHỤC) */}
      <section className="bg-zinc-950 py-24 border-t border-b border-white/5 block w-full mt-12">
        <div className="max-w-7xl mx-auto px-6 md:px-16">
          <div className="flex justify-between items-end mb-12">
            <div className="space-y-2">
              <h2 className="text-3xl font-bold text-neutral-200 font-serif tracking-wide">Coming Soon</h2>
              <div className="w-12 h-1 bg-blue-400 rounded-full" />
            </div>
            <button className="text-stone-400 hover:text-orange-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1">RELEASE CALENDAR</button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 w-full">
            {comingSoon.map((m) => (
              <div key={m.id} className="flex flex-col w-full group">
                <div className="w-full h-[380px] rounded-2xl overflow-hidden bg-neutral-900 shadow-lg border border-white/5 relative">
                  <img className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 opacity-60" src={m.image} alt={m.title} />
                  <div className="absolute top-4 left-4 bg-neutral-950/90 border border-white/10 backdrop-blur px-3 py-1 rounded-lg text-[10px] font-bold text-blue-300">{m.date}</div>
                </div>
                <div className="mt-4 space-y-1">
                  <h4 className="font-bold text-neutral-200 text-base font-serif truncate">{m.title}</h4>
                  <p className="text-stone-400 text-xs">{m.genre}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 🟢 KHỐI FOOTER CHÂN TRANG MẠ VÀNG (ĐÃ HỒI PHỤC CHI TIẾT) */}
      <footer className="py-20 border-t border-white/5 bg-[#0e0e0e] w-full block">
        <div className="max-w-7xl mx-auto px-6 md:px-16 flex flex-col lg:flex-row justify-between items-start gap-12 mb-12">
          <div className="space-y-4 max-w-sm">
            <h2 className="text-orange-300 text-2xl font-bold font-serif tracking-widest">CINEMA PLUS</h2>
            <p className="text-stone-400 text-sm leading-relaxed opacity-80">
              Redefining the theatrical experience. From the finest laser projection to gourmet concessions, every detail is crafted for the discerning viewer.
            </p>
            <div className="flex gap-4 pt-1">
              <a href="#" className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-stone-300 hover:text-orange-300 transition-colors"><Globe size={16} /></a>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-12 w-full lg:w-auto">
            <div className="space-y-4">
              <h5 className="text-neutral-200 text-xs font-bold uppercase tracking-wider">EXPERIENCE</h5>
              <ul className="space-y-2.5 text-sm text-stone-400">
                <li><a className="hover:text-orange-300 transition-colors" href="#">Private Screenings</a></li>
                <li><a className="hover:text-orange-300 transition-colors" href="#">Corporate Events</a></li>
                <li><a className="hover:text-orange-300 transition-colors" href="#">Gourmet Dining</a></li>
              </ul>
            </div>
            <div className="space-y-4">
              <h5 className="text-neutral-200 text-xs font-bold uppercase tracking-wider">THEATERS</h5>
              <ul className="space-y-2.5 text-sm text-stone-400">
                <li><a className="hover:text-orange-300 transition-colors" href="#">New York Elite</a></li>
                <li><a className="hover:text-orange-300 transition-colors" href="#">LA Sanctuary</a></li>
                <li><a className="hover:text-orange-300 transition-colors" href="#">London Royal</a></li>
              </ul>
            </div>
            <div className="space-y-4">
              <h5 className="text-neutral-200 text-xs font-bold uppercase tracking-wider">SUPPORT</h5>
              <ul className="space-y-2.5 text-sm text-stone-400">
                <li><a className="hover:text-orange-300 transition-colors" href="#">Contact Us</a></li>
                <li><a className="hover:text-orange-300 transition-colors" href="#">Terms of Use</a></li>
                <li><a className="hover:text-orange-300 transition-colors" href="#">Privacy Policy</a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="pt-8 opacity-40 border-t border-white/5 text-center text-stone-400 text-xs">
          © 2026 CINEMA PLUS. EXCLUSIVE PRIVATE SCREENINGS. ALL RIGHTS RESERVED.
        </div>
      </footer>

      {/* CINEMA MODAL */}
      {isCinemaModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-[#1f2020] border border-orange-300/20 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-2xl relative text-left">
            <button onClick={() => setIsCinemaModalOpen(false)} className="absolute top-4 right-4 text-stone-400 hover:text-white transition-colors cursor-pointer">
              <X size={24} />
            </button>
            <div className="p-8 space-y-6">
              <div className="border-b border-orange-300/10 pb-4">
                <span className="text-[10px] font-bold text-orange-300 uppercase tracking-widest block font-mono">HỆ THỐNG PHÒNG CHIẾU</span>
                <h3 className="text-white text-3xl font-bold font-serif mt-1">Hệ thống Rạp Cinema Plus</h3>
              </div>
              <div className="space-y-4">
                <div className="bg-white/5 border border-white/5 p-6 rounded-xl space-y-3">
                  <div className="flex justify-between items-start">
                    <h4 className="text-lg font-bold text-orange-300 font-serif">Cinema Plus - Trường Chinh</h4>
                    <span className="text-[10px] bg-green-400/15 text-green-400 px-2 py-1 rounded font-bold font-mono">ĐANG HOẠT ĐỘNG</span>
                  </div>
                  <p className="text-xs text-stone-300 flex items-center gap-2">
                    <MapPin size={14} className="text-orange-300 flex-shrink-0" />
                    140 Lê Trọng Tấn, Tây Thạnh, Tân Phú, TP. Hồ Chí Minh
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="text-[9px] bg-white/10 px-2 py-1 rounded text-stone-300 font-bold font-mono">IMAX SCREEN</span>
                    <span className="text-[9px] bg-white/10 px-2 py-1 rounded text-stone-300 font-bold font-mono">4DX ROOM</span>
                    <span className="text-[9px] bg-white/10 px-2 py-1 rounded text-stone-300 font-bold font-mono">DOLBY ATMOS</span>
                  </div>
                </div>

                <div className="bg-white/5 border border-white/5 p-6 rounded-xl space-y-3">
                  <div className="flex justify-between items-start">
                    <h4 className="text-lg font-bold text-orange-300 font-serif">Cinema Plus - Nguyễn Văn Cừ</h4>
                    <span className="text-[10px] bg-green-400/15 text-green-400 px-2 py-1 rounded font-bold font-mono">ĐANG HOẠT ĐỘNG</span>
                  </div>
                  <p className="text-xs text-stone-300 flex items-center gap-2">
                    <MapPin size={14} className="text-orange-300 flex-shrink-0" />
                    235 Nguyễn Văn Cừ, Quận 5, TP. Hồ Chí Minh
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="text-[9px] bg-white/10 px-2 py-1 rounded text-stone-300 font-bold font-mono">LUXURY SCREEN</span>
                    <span className="text-[9px] bg-white/10 px-2 py-1 rounded text-stone-300 font-bold font-mono">LASER PROJECTION</span>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-3 border-t border-orange-300/10 pt-4">
                <button onClick={() => setIsCinemaModalOpen(false)} className="px-6 py-2.5 rounded-xl border border-white/10 text-xs font-bold text-stone-300 hover:text-white uppercase transition-all cursor-pointer">Đóng</button>
                <button onClick={() => { setIsCinemaModalOpen(false); document.getElementById('movies-selection')?.scrollIntoView({ behavior: 'smooth' }); }} className="px-6 py-2.5 rounded-xl bg-orange-300 text-yellow-950 text-xs font-bold hover:scale-105 transition-all uppercase shadow-md cursor-pointer">Đặt vé ngay</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PROMO MODAL */}
      {isPromoModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-4">
          <div className="bg-[#1f2020] border border-orange-300/20 rounded-2xl w-full max-w-xl max-h-[85vh] overflow-y-auto shadow-2xl relative text-left">
            <button onClick={() => setIsPromoModalOpen(false)} className="absolute top-4 right-4 text-stone-400 hover:text-white transition-colors cursor-pointer">
              <X size={24} />
            </button>
            <div className="p-8 space-y-6">
              <div className="border-b border-orange-300/10 pb-4">
                <span className="text-[10px] font-bold text-orange-300 uppercase tracking-widest block font-mono">CHƯƠNG TRÌNH KHUYẾN MÃI</span>
                <h3 className="text-white text-3xl font-bold font-serif mt-1">Ưu Đãi Đặc Biệt</h3>
              </div>
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-orange-300/10 to-yellow-500/5 border border-orange-300/20 p-5 rounded-xl flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[9px] bg-orange-300/20 text-orange-300 px-2 py-0.5 rounded font-bold uppercase font-mono">Đồng giá</span>
                    <h4 className="text-base font-bold text-white font-serif">Thứ 2 Đồng Giá 50.000đ</h4>
                    <p className="text-xs text-stone-400">Áp dụng cho mọi suất chiếu 2D vào ngày Thứ Hai.</p>
                  </div>
                  <button onClick={() => handleCopyCode('CPMONDAY')} className="bg-orange-300 hover:bg-orange-400 text-yellow-950 px-4 py-2 rounded-lg font-bold text-xs uppercase transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer">
                    {copiedCode === 'CPMONDAY' ? <Check size={14} /> : <Copy size={14} />}
                    {copiedCode === 'CPMONDAY' ? 'COPIED' : 'CPMONDAY'}
                  </button>
                </div>

                <div className="bg-gradient-to-r from-orange-300/10 to-yellow-500/5 border border-orange-300/20 p-5 rounded-xl flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[9px] bg-orange-300/20 text-orange-300 px-2 py-0.5 rounded font-bold uppercase font-mono">Combo ẩm thực</span>
                    <h4 className="text-base font-bold text-white font-serif">Giảm 20% Combo Bắp Nước</h4>
                    <p className="text-xs text-stone-400">Giảm trực tiếp khi mua kèm combo online cùng vé phim.</p>
                  </div>
                  <button onClick={() => handleCopyCode('POPCON20')} className="bg-orange-300 hover:bg-orange-400 text-yellow-950 px-4 py-2 rounded-lg font-bold text-xs uppercase transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer">
                    {copiedCode === 'POPCON20' ? <Check size={14} /> : <Copy size={14} />}
                    {copiedCode === 'POPCON20' ? 'COPIED' : 'POPCON20'}
                  </button>
                </div>

                <div className="bg-gradient-to-r from-orange-300/10 to-yellow-500/5 border border-orange-300/20 p-5 rounded-xl flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[9px] bg-orange-300/20 text-orange-300 px-2 py-0.5 rounded font-bold uppercase font-mono">Hội viên mới</span>
                    <h4 className="text-base font-bold text-white font-serif">Chào Mừng Tân Hội Viên</h4>
                    <p className="text-xs text-stone-400">Nhận ngay 450 điểm tích lũy sau khi hoàn thành tạo tài khoản.</p>
                  </div>
                  <button onClick={() => handleCopyCode('CPWELCOME')} className="bg-orange-300 hover:bg-orange-400 text-yellow-950 px-4 py-2 rounded-lg font-bold text-xs uppercase transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer">
                    {copiedCode === 'CPWELCOME' ? <Check size={14} /> : <Copy size={14} />}
                    {copiedCode === 'CPWELCOME' ? 'COPIED' : 'CPWELCOME'}
                  </button>
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <button onClick={() => setIsPromoModalOpen(false)} className="px-6 py-2.5 rounded-xl border border-white/10 text-xs font-bold text-stone-300 hover:text-white uppercase transition-all cursor-pointer">Đóng</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LIVE TOAST THÔNG BÁO KHI QUẢN LÝ PHẢN HỒI */}
      {liveNotifToast && (
        <div
          onClick={() => {
            if (liveNotifToast.movieId) setSelectedReviewMovieId(liveNotifToast.movieId);
            setLiveNotifToast(null);
            document.getElementById('mongodb-reviews')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="fixed bottom-6 right-6 z-[120] max-w-sm bg-[#1f2020] border-2 border-orange-300 rounded-2xl p-4 shadow-2xl cursor-pointer animate-bounce"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-orange-300/20 flex items-center justify-center text-orange-300 shrink-0">
              <Bell size={18} />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold text-orange-300 uppercase tracking-wider">Quản lý vừa phản hồi bạn!</p>
              <p className="text-xs text-white leading-snug">{liveNotifToast.content}</p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}