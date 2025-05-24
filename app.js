// app.js
App({
  globalData: {
    currentTheme: 'default' ,// 默认主题
    language: 'zh' // 默认中文
  },

  onLaunch() {
    // 读取保存的主题设置
    const settings = wx.getStorageSync('appSettings') || {};
    if (settings.theme) {
      this.globalData.currentTheme = settings.theme;
    }
    // 展示本地存储能力
    const logs = wx.getStorageSync('logs') || []
    logs.unshift(Date.now())
    wx.setStorageSync('logs', logs)

    // 登录
    wx.login({
      success: res => {
        // 发送 res.code 到后台换取 openId, sessionKey, unionId
      }
    })
    
  },
  globalData: {
    userInfo: null
  }
})
