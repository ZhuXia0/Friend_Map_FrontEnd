// pages/settings/settings.js
const app = getApp();

Page({
  data: {
    notificationEnabled: true,
    locationSharingEnabled: true,
    themeName: '默认主题',
    languageName: '简体中文',
    cacheSize: '0KB',
    version: '1.0.0',
    isLoggedIn: false,
    showThemeModal: false,
    showLanguageModal: false,
    showPrivacyModal: false,
    currentTheme: 'default',
    currentLanguage: 'zh',
    themes: [
      { id: 'default', name: '默认主题' },
      { id: 'dark', name: '暗黑模式' },
      { id: 'light', name: '明亮模式' }
    ],
    languages: [
      { id: 'zh', name: '简体中文' },
    ],
    
  },

  onLoad: function() {
    this.loadSettings();
    this.checkLoginStatus();
    this.getCacheSize();
    this.getVersion();
    // 初始化当前选择的主题和语言
    const settings = wx.getStorageSync('appSettings') || {};
    this.setData({
      currentTheme: settings.theme || 'default',
      currentLanguage: settings.language || 'zh'
    });
  },

  // 加载用户设置
  loadSettings: function() {
    const settings = wx.getStorageSync('appSettings') || {};
    
    this.setData({
      notificationEnabled: settings.notificationEnabled !== false,
      locationSharingEnabled: settings.locationSharingEnabled || true,
      themeName: this.getThemeName(settings.theme || 'default'),
      languageName: this.getLanguageName(settings.language || 'zh')
    });
  },

  // 检查登录状态
  checkLoginStatus: function() {
    const userInfo = app.globalData.userInfo;
    this.setData({
      isLoggedIn: !!userInfo
    });
  },

  // 获取缓存大小
  getCacheSize: function() {
    wx.getStorageInfo({
      success: (res) => {
        const size = res.currentSize;
        let sizeText = '0KB';
        
        if (size < 1024) {
          sizeText = size + 'KB';
        } else {
          sizeText = (size / 1024).toFixed(2) + 'MB';
        }
        
        this.setData({
          cacheSize: sizeText
        });
      }
    });
  },

  // 获取版本信息
  getVersion: function() {
    if (wx.getAccountInfoSync) {
      const accountInfo = wx.getAccountInfoSync();
      this.setData({
        version: accountInfo.miniProgram.version || '1.0.0'
      });
    }
  },

  // 切换通知设置
  toggleNotification: function(e) {
    const enabled = e.detail.value;
    this.setData({ notificationEnabled: enabled });
    this.saveSetting('notificationEnabled', enabled);
  },

  // 切换位置共享
  toggleLocationSharing: function(e) {
    const enabled = e.detail.value;
    this.setData({ locationSharingEnabled: enabled });
    this.saveSetting('locationSharingEnabled', enabled);
  },

  // 保存设置
  saveSetting: function(key, value) {
    const settings = wx.getStorageSync('appSettings') || {};
    settings[key] = value;
    wx.setStorageSync('appSettings', settings);
    
    // 全局应用设置
    app.globalData.settings = settings;
  },








  // 导航到关于我们
  navigateToAboutUs: function() {
    wx.navigateTo({
      url: '/pages/about/about',
    });
  },

  // 清除缓存
  clearCache: function() {
    wx.showModal({
      title: '提示',
      content: '确定要清除所有缓存数据吗？',
      success: (res) => {
        if (res.confirm) {
          wx.clearStorage({
            success: () => {
              wx.showToast({
                title: '缓存已清除',
                icon: 'success'
              });
              this.setData({ cacheSize: '0KB' });
            }
          });
        }
      }
    });
  },

  // 确认退出登录
  confirmLogout: function() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          this.logout();
        }
      }
    });
  },

  // 退出登录
  logout: function() {
    // 清除用户数据
    app.globalData.userInfo = null;
    wx.removeStorageSync('userInfo');
    
    this.setData({ isLoggedIn: false });
    
    wx.showToast({
      title: '已退出登录',
      icon: 'success'
    });
  },

  // 获取主题名称
  getThemeName: function(themeId) {
    const theme = this.data.themes.find(item => item.id === themeId);
    return theme ? theme.name : '默认主题';
  },

  // 获取语言名称
  getLanguageName: function(languageId) {
    const language = this.data.languages.find(item => item.id === languageId);
    return language ? language.name : '简体中文';
  },
  // 显示主题弹窗
  showThemeModal: function() {
    this.setData({ showThemeModal: true });
  },
  
  // 隐藏主题弹窗
  hideThemeModal: function() {
    this.setData({ showThemeModal: false });
  },
  
  // 主题选择变化
  changeTheme: function(e) {
    this.setData({ currentTheme: e.detail.value });
  },
  
  // 确认主题更改
  confirmThemeChange: function() {
    const theme = this.data.currentTheme;
    
    // 1. 更新页面显示
    this.setData({
      themeName: this.getThemeName(theme),
      showThemeModal: false
    });
  
    // 2. 保存到本地存储
    this.saveSetting('theme', theme);
  
    // 3. 应用主题到全局
    this.applyTheme(theme);
  },
  
  // 新增方法：应用主题样式
  applyTheme: function(theme) {
    // 3.1 修改导航栏颜色
    wx.setNavigationBarColor({
      frontColor: theme === 'dark' ? '#ffffff' : '#000000',
      backgroundColor: theme === 'dark' ? '#000000' : '#ffffff'
    });
  
    // 3.2 修改窗口背景色（Android有效）
    wx.setBackgroundColor({
      backgroundColor: theme === 'dark' ? '#1a1a1a' : '#ffffff',
      backgroundColorTop: theme === 'dark' ? '#1a1a1a' : '#ffffff',
      backgroundColorBottom: theme === 'dark' ? '#1a1a1a' : '#ffffff'
    });
  
    // 3.3 通知其他页面更新（通过全局事件）
    if (app.globalEvent) {
      app.globalEvent.emit('themeChanged', theme);
    }
  },
  
  // 显示语言弹窗
  showLanguageModal: function() {
    this.setData({ showLanguageModal: true });
  },
  
  // 隐藏语言弹窗
  hideLanguageModal: function() {
    this.setData({ showLanguageModal: false });
  },
  
  // 语言选择变化
  changeLanguage: function(e) {
    this.setData({ currentLanguage: e.detail.value });
  },
  
  // 确认语言更改
  confirmLanguageChange: function() {
    const language = this.data.currentLanguage;
    const languageName = this.getLanguageName(language);
    
    this.setData({
      languageName: languageName,
      showLanguageModal: false
    });
    
    this.saveSetting('language', language);
    
    // 这里可以添加应用语言的逻辑
    wx.showToast({
      title: '语言已切换',
      icon: 'success'
    });
  },
  
  // 显示隐私政策弹窗
  showPrivacyModal: function() {
    this.setData({ showPrivacyModal: true });
  },
  
  // 隐藏隐私政策弹窗
  hidePrivacyModal: function() {
    this.setData({ showPrivacyModal: false });
  },
  
  // 阻止触摸穿透
  preventTouchMove: function() {
    return;
  }


});